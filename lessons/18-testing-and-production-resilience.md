---
title: Testing, Error Boundaries & Production Resilience
subtitle: Bulletproofing React apps with Vitest, React Testing Library, MSW, granular Error Boundaries, Web Workers, and Core Web Vitals
track: ecosystem
area: Quality, Performance & Ops
readMinutes: 10
relatedQuestions: 23, 25, 26, 42, 44, 52, 75, 76, 77, 87, 100
---

## The Problem: Why "It Works on My Machine" Fails in Enterprise Production

You now have the full modern React 19.2 stack — fundamentals, TypeScript, routing, TanStack Query, Redux Toolkit, forms, API security, virtualized grids, and shadcn/ui. Before shipping a banking or enterprise SaaS product, four production failures must be engineered away:

1. **White screen of death (WSOD):** One null property inside a secondary chart crashes the entire React tree, locking the customer out of their account.
2. **Brittle unit tests:** Tests that mock internal hooks or assert on component state pass when the UI is broken and break every time you refactor cleanly.
3. **Frozen main thread (poor INP):** Generating a 50,000-row compliance CSV export or heavy JSON diff on the UI thread locks every button and scroll bar for 3 seconds.
4. **Silent regressions in production:** Real users on mid-tier laptops experience layout shifts (`CLS`), slow paint (`LCP`), or broken keyboard navigation that never showed up on a developer's M-series MacBook.

---

## Step 1: Behavior-Driven Testing with Vitest, Testing Library & MSW

Test components **the way users interact with them** (accessible roles, labels, keyboard events, real network interception via **Mock Service Worker (MSW)**), never by asserting on internal implementation details.

### Testing a Custom Hook That Uses TanStack Query

Always create a **fresh `QueryClient` per test** with `retry: false` so tests never leak cache between cases or hang waiting on exponential backoff.

```tsx
// src/hooks/useAccountBalance.test.tsx
import { describe, it, expect } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { server } from '@/test/mswServer';
import { useAccountBalance } from './useAccountBalance';

function createTestWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
    },
  });

  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    );
  };
}

describe('useAccountBalance', () => {
  it('returns parsed minor-unit balance from the API', async () => {
    server.use(
      http.get('/api/accounts/acct_1/balance', () =>
        HttpResponse.json({ amountMinor: 425000, currency: 'USD' }),
      ),
    );

    const { result } = renderHook(() => useAccountBalance('acct_1'), {
      wrapper: createTestWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({ amountMinor: 425000, currency: 'USD' });
  });
});
```

Notice we import `renderHook` directly from `@testing-library/react` (the legacy `@testing-library/react-hooks` package is deprecated) and stub HTTP at the network boundary with MSW so Axios, Zod schemas, and TanStack Query are all tested together.

---

## Step 2: Granular Error Boundaries + `QueryErrorResetBoundary`

In React, an uncaught render error unmounts the entire tree up to the nearest **Error Boundary**. Don't wrap only `<App />` — place **granular boundaries** around independent dashboard widgets (e.g., Portfolio Chart, Recent Wires, Notifications) so a failure in one panel never takes down the whole workspace.

Use `react-error-boundary` (so your app code stays 100% functional) paired with TanStack Query's `<QueryErrorResetBoundary>` so clicking "Try Again" actually retries failed queries instead of immediately re-throwing the cached error.

```tsx
import { ErrorBoundary, type FallbackProps } from 'react-error-boundary';
import { QueryErrorResetBoundary } from '@tanstack/react-query';

function WidgetErrorFallback({ error, resetErrorBoundary }: FallbackProps) {
  return (
    <div role="alert" className="rounded-lg border border-red-200 p-4">
      <p className="font-medium text-red-700">Unable to load this widget.</p>
      <p className="mt-1 text-xs text-slate-600">
        {error instanceof Error ? error.message : 'Unexpected rendering error'}
      </p>
      <button
        type="button"
        onClick={resetErrorBoundary}
        className="mt-3 rounded border px-3 py-1.5 text-xs font-medium"
      >
        Retry
      </button>
    </div>
  );
}

export function ResilientWidgetShell({ children }: { children: React.ReactNode }) {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <ErrorBoundary
          onReset={reset}
          FallbackComponent={WidgetErrorFallback}
          onError={(err, info) => {
            // Forward sanitized error + component stack to Sentry/Datadog
            reportClientError(err, info.componentStack);
          }}
        >
          {children}
        </ErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  );
}
```

Remember: Error Boundaries catch **render, lifecycle, and constructor errors** — they do **not** catch errors inside event handlers (`onClick`) or unawaited promises. Handle event-handler failures with `try/catch` or React Query `onError` callbacks.

---

## Step 3: Keeping the Main Thread Responsive (Web Workers & Core Web Vitals)

JavaScript in the browser runs on a single UI thread shared by React rendering, layout, paint, and user clicks. Google's **Core Web Vitals** measure how healthy that thread is:

| Metric | What It Measures | Target | Top React Fixes |
| :--- | :--- | :--- | :--- |
| **LCP** (Largest Contentful Paint) | Main hero/content load speed | `<= 2.5s` | Route-level code splitting (`React.lazy`), preload critical fonts/images, avoid client request waterfalls |
| **INP** (Interaction to Next Paint) | Responsiveness to clicks & typing | `<= 200ms` | `useTransition` for heavy filters, list virtualization (Lesson 16), offload CPU work to Web Workers |
| **CLS** (Cumulative Layout Shift) | Unexpected visual jumping | `<= 0.1` | Explicit dimensions on images/skeletons, `font-display: swap`, reserve space for async banners |

### Offloading Heavy Work to a Web Worker (Vite Native Syntax)

```ts
// src/workers/csvExport.worker.ts
self.onmessage = (event: MessageEvent<Array<Record<string, unknown>>>) => {
  const rows = event.data;
  if (rows.length === 0) {
    self.postMessage('');
    return;
  }
  const headers = Object.keys(rows[0]);
  const csvLines = [
    headers.join(','),
    ...rows.map((row) =>
      headers.map((h) => JSON.stringify(row[h] ?? '')).join(','),
    ),
  ];
  self.postMessage(csvLines.join('\n'));
};
```

```tsx
// Triggered from a functional component without freezing the UI thread
export function exportLedgerCsvInWorker(rows: Array<Record<string, unknown>>) {
  return new Promise<Blob>((resolve, reject) => {
    const worker = new Worker(
      new URL('../workers/csvExport.worker.ts', import.meta.url),
      { type: 'module' },
    );
    worker.onmessage = (event: MessageEvent<string>) => {
      resolve(new Blob([event.data], { type: 'text/csv;charset=utf-8;' }));
      worker.terminate();
    };
    worker.onerror = (err) => {
      reject(err);
      worker.terminate();
    };
    worker.postMessage(rows);
  });
}
```

---

## Senior Takeaways & Common Pitfalls

- **The Testing Trophy over the Testing Pyramid:** For modern React apps, invest most heavily in **static types (TypeScript)** + **integration tests (Vitest + RTL + MSW)** + a focused set of **Playwright E2E tests** for critical money-movement journeys (login, wire transfer, approval).
- **Accessibility is a release gate, not a polish task:** Every interactive element must be reachable via `Tab`, activatable via `Enter`/`Space`, expose clear focus rings, and announce async errors via `role="alert"` or `aria-live="polite"`.
- **Always `worker.terminate()`:** Leaving finished Web Workers alive leaks memory across repeated exports.
- **You've completed the full 0-to-Hero Syllabus!** Jump into the **Study Bank**, **Flashcards**, or **Coding Challenges** to drill the 100 senior interview questions mapped to these 18 lessons.
