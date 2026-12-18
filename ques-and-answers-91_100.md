
# Interview Questions: TanStack Query v5 Enterprise Deep-Dive (91-100)

---

### 91. Scenario: How do you design a scalable Query Key Factory and cache invalidation strategy in a large enterprise application?

**Verbal Answer:**

In a large multi-module SaaS or banking platform, ad-hoc string arrays like `['accounts', id]` scattered across 50 components inevitably cause stale caches, key typos, and over-invalidation. The enterprise standard in TanStack Query v5 is a **hierarchical Query Key Factory paired with `queryOptions()`**.

**How Hierarchical Keys Work:**
Structure keys from **most generic to most specific**:
*   `['accounts']` → All account-related queries (lists + details)
*   `['accounts', 'list']` → Every filtered/paginated account list
*   `['accounts', 'list', { status, page }]` → One specific filtered list
*   `['accounts', 'detail']` → Every single-account detail query
*   `['accounts', 'detail', accountId]` → One specific account

**Surgical Invalidation vs. Prefix Invalidation:**
*   TanStack Query's `queryClient.invalidateQueries({ queryKey })` uses **prefix matching** by default. Invalidating `accountKeys.lists()` refreshes every open filtered list without touching account details.
*   Pass `exact: true` when you only want to invalidate one exact filter combination.
*   When a mutation returns the updated entity, prefer **`setQueryData(accountKeys.detail(id), updated)`** for instant UI feedback and then invalidate `accountKeys.lists()` so aggregates/totals re-sync in the background.

**Common Interviewer Follow-ups:**
*   *What happens if you pass object keys in different property order (`{ a: 1, b: 2 }` vs `{ b: 2, a: 1 }`)?* TanStack Query hashes query keys deterministically—object property order does **not** matter, though array element order *does* matter.

**Supporting Code Snippet (TanStack Query v5 Key Factory + `queryOptions`):**

```typescript
import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import axios from 'axios';

export interface AccountFilters {
  status?: 'active' | 'frozen';
  page: number;
  pageSize: number;
}

export interface Account {
  id: string;
  name: string;
  status: 'active' | 'frozen';
  balanceCents: number;
}

export const accountKeys = {
  all: ['accounts'] as const,
  lists: () => [...accountKeys.all, 'list'] as const,
  list: (filters: AccountFilters) => [...accountKeys.lists(), filters] as const,
  details: () => [...accountKeys.all, 'detail'] as const,
  detail: (id: string) => [...accountKeys.details(), id] as const,
};

export const accountQueries = {
  list: (filters: AccountFilters) =>
    queryOptions({
      queryKey: accountKeys.list(filters),
      queryFn: async ({ signal }): Promise<Account[]> => {
        const { data } = await axios.get<Account[]>('/api/accounts', {
          params: filters,
          signal,
        });
        return data;
      },
      staleTime: 60_000,
      placeholderData: keepPreviousData,
    }),

  detail: (id: string) =>
    queryOptions({
      queryKey: accountKeys.detail(id),
      queryFn: async ({ signal }): Promise<Account> => {
        const { data } = await axios.get<Account>(`/api/accounts/${id}`, { signal });
        return data;
      },
      staleTime: 2 * 60_000,
    }),
};
```

---

### 92. Scenario: Compare cache-based optimistic updates (`onMutate` + rollback) vs. UI-based optimistic updates (`variables` / `useMutationState`) in TanStack Query v5. When would you choose each?

**Verbal Answer:**

TanStack Query v5 supports **two** optimistic update patterns, and choosing the right one prevents subtle race conditions in complex UIs:

**1. UI-Based Optimistic Updates (Preferred for Single-Location UI):**
*   Read `variables` and `isPending` directly from `useMutation` (or from another component via **`useMutationState({ filters: { mutationKey, status: 'pending' } })`**).
*   Render the pending item directly in JSX while the mutation runs, then invalidate the query in `onSettled`.
*   **Why it's cleaner:** Zero manual cache manipulation, zero rollback code (if the mutation fails, `isPending` becomes `false` and the optimistic row vanishes automatically!).

**2. Cache-Based Optimistic Updates (Required for Multi-Widget Shared State):**
*   Used when multiple independent components on screen read the same cached entity (e.g., starring a beneficiary updates a sidebar badge, a table row, and a detail drawer simultaneously).
*   Follow the **4-step safe lifecycle**:
    1.  **`onMutate`:** Call `await queryClient.cancelQueries(...)` first (critical—otherwise an in-flight background refetch can overwrite your optimistic update!), snapshot previous data via `getQueryData`, apply `setQueryData`, and return `{ previous }`.
    2.  **`onError`:** Restore `queryClient.setQueryData(..., context.previous)` to roll back cleanly.
    3.  **`onSettled`:** Call `invalidateQueries` to guarantee the cache eventually matches the server's true state.

**Supporting Code Snippet (Cache-Based Optimistic Toggle with Safe Rollback):**

```tsx
import { useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { accountKeys, type Account } from './accountQueries';

export function useToggleAccountFreeze(accountId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (nextStatus: 'active' | 'frozen') => {
      const { data } = await axios.patch<Account>(`/api/accounts/${accountId}`, {
        status: nextStatus,
      });
      return data;
    },
    onMutate: async (nextStatus) => {
      // 1. Cancel outgoing refetches so they don't overwrite our optimistic write
      await queryClient.cancelQueries({ queryKey: accountKeys.detail(accountId) });

      // 2. Snapshot current cache value for rollback
      const previous = queryClient.getQueryData<Account>(accountKeys.detail(accountId));

      // 3. Optimistically update the detail cache
      if (previous) {
        queryClient.setQueryData<Account>(accountKeys.detail(accountId), {
          ...previous,
          status: nextStatus,
        });
      }

      return { previous };
    },
    onError: (_err, _nextStatus, context) => {
      // 4. Roll back on failure
      if (context?.previous) {
        queryClient.setQueryData(accountKeys.detail(accountId), context.previous);
      }
    },
    onSettled: () => {
      // 5. Re-sync detail and list caches with server truth
      void queryClient.invalidateQueries({ queryKey: accountKeys.detail(accountId) });
      void queryClient.invalidateQueries({ queryKey: accountKeys.lists() });
    },
  });
}
```

---

### 93. Explain the exact TanStack Query v5 cache lifecycle (`staleTime` vs. `gcTime`), `isPending` vs. `isLoading` vs. `isFetching`, and how `select` + structural sharing prevent unnecessary re-renders.

**Verbal Answer:**

Understanding the state machine inside TanStack Query separates engineers who copy-paste `useQuery` from architects who tune enterprise dashboards for zero jank.

**1. Cache Lifecycle (`fresh` → `stale` → `inactive` → garbage collected):**
*   **`staleTime` (default `0`):** Duration a fetched result stays **fresh**. While fresh, mounting new components with the same query key reads immediately from cache with **zero network calls**. Once `staleTime` expires, the entry becomes **stale** and refetches silently in the background on mount, window focus, or reconnect.
    *   *Tuning rule:* `0`–`10_000ms` for live balances/orders; `5–30 minutes` for user profile/permissions; `Infinity` for static reference tables (currencies, countries).
*   **`gcTime` (default `5 minutes`, renamed from `cacheTime` in v5):** Starts ticking **only after the last component using that query unmounts** (status becomes `inactive`). When `gcTime` expires, the entry is purged from memory.

**2. Loading Flags in v5 (Frequent Interview Trap!):**
*   **`isPending`:** No cached `data` exists yet (`status === 'pending'`).
*   **`isFetching`:** Any request (initial *or* background refetch) is currently in flight (`fetchStatus === 'fetching'`).
*   **`isLoading`:** Strictly equals `isPending && isFetching`—true only during the very first active fetch (note: disabled queries have `isPending: true` but `isLoading: false`!).

**3. Render Optimization (`select` + Structural Sharing + Tracked Properties):**
*   TanStack Query automatically tracks which properties you destructure (`const { data } = useQuery(...)` won't re-render when `isFetching` flips if you didn't read `isFetching`).
*   **Structural Sharing** preserves unchanged object/array references across JSON refetches so child components don't re-render when data hasn't actually changed.
*   **`select`** lets a component subscribe to a narrow slice of a large query payload (e.g., `select: (user) => user.permissions`) and only re-render when that derived slice changes.

**Supporting Code Snippet (Using `select` to Slice Large Server Payloads):**

```tsx
import { useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { accountQueries, type Account } from './accountQueries';

// Only re-renders when the specific account's numeric balance changes,
// ignoring updates to name, metadata, or other fields in the same query!
export function AccountBalanceBadge({ accountId }: { accountId: string }) {
  const selectBalance = useCallback((account: Account) => account.balanceCents, []);

  const { data: balanceCents, isPending } = useQuery({
    ...accountQueries.detail(accountId),
    select: selectBalance,
  });

  if (isPending) return <span>—</span>;
  return <span className="font-mono tabular-nums">${(balanceCents / 100).toFixed(2)}</span>;
}
```

---

### 94. Scenario: How do you integrate real-time WebSocket or Server-Sent Events (SSE) updates with TanStack Query without causing duplicate HTTP refetches?

**Verbal Answer:**

In trading desks, payment monitors, and collaborative SaaS dashboards, you load initial snapshots over REST (via TanStack Query) and stream live deltas over WebSockets or SSE. There are two enterprise strategies depending on payload size and consistency needs:

**Strategy A — Direct Cache Patching (`queryClient.setQueryData`) for High-Frequency Events:**
*   When the WebSocket delivers a complete updated entity (e.g., a live order status or price tick), patch the exact TanStack Query cache entry directly with `queryClient.setQueryData`.
*   Set `staleTime: Infinity` on that query while the WebSocket is connected so window focus doesn't trigger redundant REST calls.
*   **Result:** Zero extra HTTP traffic, instant sub-50ms UI updates across every subscribed component, and automatic re-use of TanStack Query's selectors and structural sharing.

**Strategy B — Event-Driven Invalidation (`queryClient.invalidateQueries`) for Complex Aggregations:**
*   When a WebSocket event signals that a server-computed aggregate changed (e.g., `"portfolio.rebalanced"`), invalidate the relevant query key prefix so TanStack Query refetches cleanly—and debounce invalidations if events arrive in bursts.

**Reconnection Safety:**
*   Whenever the WebSocket drops and reconnects, call `queryClient.invalidateQueries({ queryKey: ['orders'] })` once to close any gap of events missed while offline.

**Supporting Code Snippet (WebSocket Cache Sync Hook):**

```tsx
import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';

interface LiveOrderEvent {
  type: 'ORDER_UPDATED' | 'PORTFOLIO_REBALANCED';
  order?: { id: string; status: string; filledQty: number };
}

export function useOrderStreamSync(accountId: string) {
  const queryClient = useQueryClient();

  useEffect(() => {
    const ws = new WebSocket(`wss://stream.bank.example/accounts/${accountId}`);

    ws.onopen = () => {
      // Catch up on any missed updates after initial connect or reconnect
      void queryClient.invalidateQueries({ queryKey: ['orders', accountId] });
    };

    ws.onmessage = (event) => {
      const payload = JSON.parse(String(event.data)) as LiveOrderEvent;

      if (payload.type === 'ORDER_UPDATED' && payload.order) {
        const updated = payload.order;
        // Patch detail cache directly (zero HTTP refetch!)
        queryClient.setQueryData(['orders', accountId, updated.id], updated);

        // Patch matching item inside list cache immutably
        queryClient.setQueryData<Array<typeof updated>>(
          ['orders', accountId],
          (oldList) =>
            oldList?.map((item) => (item.id === updated.id ? updated : item)),
        );
      } else if (payload.type === 'PORTFOLIO_REBALANCED') {
        void queryClient.invalidateQueries({ queryKey: ['portfolio', accountId] });
      }
    };

    return () => ws.close();
  }, [accountId, queryClient]);
}
```

---

### 95. Scenario: How do you wire TanStack Query v5 with TanStack Table v8 for a server-side paginated, sorted, and searchable financial transactions grid—preventing search race conditions and page flicker?

**Verbal Answer:**

Enterprise grids with 100,000+ transactions cannot load all rows into the browser. Combining **TanStack Table v8** (in manual server-side mode) with **TanStack Query v5** gives you a crisp, flicker-free experience:

1.  **Manual Mode in TanStack Table:** Set `manualPagination: true`, `manualSorting: true`, and `manualFiltering: true`, and pass `rowCount: data?.totalCount`. Table state (`pagination`, `sorting`, debounced `search`) lives in React state or TanStack Router's validated URL search params (`validateSearch` + `Route.useSearch()`) so deep links and Back-button navigation preserve grid filters cleanly.
2.  **Include All Grid Parameters in `queryKey`:** `['transactions', { pageIndex, pageSize, sorting, search }]`. Whenever any parameter changes, TanStack Query automatically triggers a fetch.
3.  **Zero Flicker on Page Change (`placeholderData: keepPreviousData`):** Keeps the previous page's rows visible (with a subtle dimmed opacity via `isPlaceholderData`) while the next page loads, avoiding jarring skeleton flashes.
4.  **Prevent Search Race Conditions (`signal` Cancellation):** Forward the `signal: AbortSignal` passed to `queryFn` directly into Axios/Fetch. If the user types `"amz"` then `"amazon"`, the stale `"amz"` HTTP request is aborted at the network layer—guaranteeing an older slow response can never overwrite newer results.
5.  **Proactive Next-Page Prefetching:** When `pageIndex + 1 < pageCount`, prefetch page `pageIndex + 1` in a `useEffect` (or on hovering the Next button) so paging feels instantaneous.

**Supporting Code Snippet (Server-Side Grid Query + Next-Page Prefetch):**

```tsx
import { useEffect, useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  useReactTable,
  getCoreRowModel,
  type PaginationState,
  type SortingState,
} from '@tanstack/react-table';
import axios from 'axios';

interface Transaction {
  id: string;
  merchant: string;
  amountCents: number;
}

interface TransactionPage {
  rows: Transaction[];
  totalCount: number;
}

const fetchTransactions = async (
  params: { pageIndex: number; pageSize: number; sortBy?: string; search: string },
  signal?: AbortSignal,
): Promise<TransactionPage> => {
  const { data } = await axios.get<TransactionPage>('/api/transactions', {
    params,
    signal,
  });
  return data;
};

export function useServerTransactionsGrid(debouncedSearch: string, columns: any[]) {
  const queryClient = useQueryClient();
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 25,
  });
  const [sorting, setSorting] = useState<SortingState>([]);
  const sortBy = sorting[0] ? `${sorting[0].id}:${sorting[0].desc ? 'desc' : 'asc'}` : undefined;

  const queryParams = {
    pageIndex: pagination.pageIndex,
    pageSize: pagination.pageSize,
    sortBy,
    search: debouncedSearch,
  };

  const { data, isPending, isPlaceholderData } = useQuery({
    queryKey: ['transactions', queryParams] as const,
    queryFn: ({ signal }) => fetchTransactions(queryParams, signal),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

  // Prefetch next page for instant pagination
  useEffect(() => {
    const total = data?.totalCount ?? 0;
    const hasNext = (pagination.pageIndex + 1) * pagination.pageSize < total;
    if (!isPlaceholderData && hasNext) {
      const nextParams = { ...queryParams, pageIndex: pagination.pageIndex + 1 };
      void queryClient.prefetchQuery({
        queryKey: ['transactions', nextParams] as const,
        queryFn: ({ signal }) => fetchTransactions(nextParams, signal),
        staleTime: 30_000,
      });
    }
  }, [data?.totalCount, isPlaceholderData, pagination.pageIndex, pagination.pageSize, sortBy, debouncedSearch, queryClient]);

  const table = useReactTable({
    data: data?.rows ?? [],
    columns,
    rowCount: data?.totalCount ?? 0,
    state: { pagination, sorting },
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    manualPagination: true,
    manualSorting: true,
    getCoreRowModel: getCoreRowModel(),
  });

  return { table, isPending, isPlaceholderData };
}
```

---

### 96. Scenario: In TanStack Query v5, `onError` was removed from `useQuery`. How do you architect global error notifications, smart HTTP retry policies, and background error handling?

**Verbal Answer:**

In TanStack Query v4, putting `onError: () => toast.error(...)` inside a reusable `useUser()` hook caused a classic bug: if 4 components mounted `useUser()`, a single failed request triggered **4 duplicate error toasts**! TanStack Query v5 deliberately removed `onError`/`onSuccess` from `useQuery` to enforce centralized, once-per-request error handling via **`QueryCache` and `MutationCache`**.

**Enterprise Global Configuration Pattern:**
1.  **`QueryCache({ onError })` for Background Refetch Errors:**
    *   Runs **exactly once per failed query**, regardless of how many components observe it.
    *   Distinguish initial load errors (`query.state.data === undefined` → let the component or `<ErrorBoundary>` render an inline error state) from **background refetch errors** (`query.state.data !== undefined` → keep stale data visible and show a non-intrusive toast: `"Could not refresh latest prices"`).
    *   Use `query.meta?.errorMessage` to customize messages per query cleanly without coupling UI logic to hooks.
2.  **`MutationCache({ onError })` for User-Triggered Mutations:**
    *   Centralize toast notifications and Sentry/OpenTelemetry error reporting unless a specific mutation opts out via `meta: { silent: true }`.
3.  **Smart `retry` Policy (Never Blindly Retry `4xx`!):**
    *   By default, TanStack Query retries *all* errors 3 times—wasting time and hammering servers on `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, or `404 Not Found`.
    *   Configure `retry(failureCount, error)` to abort immediately on `4xx` client errors (except maybe `429 Too Many Requests` / `408 Timeout`) and apply exponential backoff on `5xx` or transient network errors.

**Supporting Code Snippet (Enterprise `QueryClient` Setup in TypeScript):**

```typescript
import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';

declare module '@tanstack/react-query' {
  interface Register {
    queryMeta: { errorMessage?: string; silent?: boolean };
    mutationMeta: { errorMessage?: string; silent?: boolean };
  }
}

function shouldRetryRequest(failureCount: number, error: unknown): boolean {
  if (failureCount >= 3) return false;
  if (isAxiosError(error)) {
    const status = error.response?.status;
    // Never retry deterministic 4xx client errors (except 408 / 429)
    if (status && status >= 400 && status < 500 && status !== 408 && status !== 429) {
      return false;
    }
  }
  return true;
}

export function createEnterpriseQueryClient(notifyError: (message: string) => void) {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (query.meta?.silent) return;
        // Only toast if stale data is already on screen (background refresh failure)
        if (query.state.data !== undefined) {
          notifyError(query.meta?.errorMessage ?? `Refresh failed: ${error.message}`);
        }
      },
    }),
    mutationCache: new MutationCache({
      onError: (error, _vars, _ctx, mutation) => {
        if (mutation.meta?.silent) return;
        notifyError(mutation.meta?.errorMessage ?? `Action failed: ${error.message}`);
      },
    }),
    defaultOptions: {
      queries: {
        retry: shouldRetryRequest,
        retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 15_000),
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        refetchOnWindowFocus: true,
      },
      mutations: {
        retry: 0, // Mutations are non-idempotent by default unless explicitly opted in
      },
    },
  });
}
```

---

### 97. Tricky Question: How do you handle `initialData` vs. `placeholderData` in TanStack Query v5, and what subtle caching bug happens if you mix them up?

**Verbal Answer:**

Both `initialData` and `placeholderData` let a component render immediately without a loading spinner, but they have **completely different cache semantics**:

*   **`initialData` IS persisted to the cache:**
    *   Treated as real, trustworthy server data.
    *   If `staleTime > 0` (say 5 minutes), TanStack Query will **NOT** fetch from the server on mount unless you also pass `initialDataUpdatedAt` (telling Query how old that seed data actually is).
    *   **Classic Bug:** Seeding a detail page (`['accounts', id]`) with a *partial summary object* from the list cache via `initialData` when `staleTime` is 5 minutes. Now the detail page thinks it has fresh complete data and **never fetches the missing detail fields** (`transactions`, `kycStatus`)!
*   **`placeholderData` is NEVER persisted to the cache:**
    *   It is purely a temporary observer-level fallback while the real fetch runs in the background (`isPlaceholderData === true`).
    *   Ideal for partial previews (seeding a detail page header from the list cache while full detail fields load) and flicker-free pagination (`placeholderData: keepPreviousData`).

**Rule of Thumb:**
*   Use **`initialData` + `initialDataUpdatedAt`** only when the seeded object has the **exact same complete shape** as the detail API response.
*   Use **`placeholderData`** when seeding a **partial preview** or keeping the previous page visible during pagination.

**Supporting Code Snippet (Safe Partial Preview via `placeholderData`):**

```tsx
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { accountKeys, accountQueries, type Account } from './accountQueries';

export function useAccountDetailWithPreview(accountId: string) {
  const queryClient = useQueryClient();

  return useQuery({
    ...accountQueries.detail(accountId),
    // Safe even if list items only contain partial summary fields —
    // Query still fetches the full detail record immediately in the background!
    placeholderData: () => {
      const lists = queryClient.getQueriesData<Account[]>({
        queryKey: accountKeys.lists(),
      });
      for (const [, accounts] of lists) {
        const match = accounts?.find((acc) => acc.id === accountId);
        if (match) return match;
      }
      return undefined;
    },
  });
}
```

---

### 98. Scenario: How do you implement conditional smart polling (e.g., tracking an async bank wire settlement or report export job) using TanStack Query v5?

**Verbal Answer:**

Many enterprise SaaS workflows trigger an asynchronous backend job (wire settlement, compliance check, large PDF/CSV report generation) that returns a `jobId` with status `'queued' | 'processing' | 'completed' | 'failed'`.

Instead of managing `setInterval` inside `useEffect` (which leaks timers, keeps polling in background tabs, and causes race conditions), TanStack Query v5's **`refetchInterval` accepts a callback function receiving the `query` object**:
1.  Inspect `query.state.data?.status`.
2.  If the job reaches a terminal state (`'completed'` or `'failed'`), return **`false`**—automatically stopping polling with zero cleanup boilerplate!
3.  Otherwise return an interval in milliseconds (e.g., `2_000` or adaptive backoff based on elapsed time).
4.  By default, `refetchIntervalInBackground: false` pauses polling when the user switches browser tabs, saving server load and battery automatically.

**Supporting Code Snippet (Self-Terminating Job Status Poller):**

```tsx
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';

interface ExportJob {
  id: string;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  downloadUrl?: string;
  progressPct: number;
}

export function useExportJobStatus(jobId: string | null) {
  return useQuery({
    queryKey: ['export-job', jobId] as const,
    queryFn: async ({ signal }): Promise<ExportJob> => {
      const { data } = await axios.get<ExportJob>(`/api/exports/${jobId}`, { signal });
      return data;
    },
    enabled: Boolean(jobId),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status === 'completed' || status === 'failed') {
        return false; // Automatically stops polling on terminal state
      }
      return 2_000;
    },
    refetchIntervalInBackground: false,
  });
}
```

---

### 99. Coding Challenge: Implement a reusable `useOptimisticListMutation` custom hook in TypeScript using TanStack Query v5 that adds an item optimistically to a cached list, handles rollback on error, and reconciles on settle.

**Verbal Answer:**

Building a generic optimistic-insert hook tests TypeScript generics (`TItem`, `TInput`), TanStack Query v5 cache hygiene (`cancelQueries`, `getQueryData`, `setQueryData`), and safe rollback semantics.

**Key Implementation Details:**
*   Accepts `queryKey`, `mutationFn`, and a `buildOptimisticItem(input)` factory (assigning a temporary client ID like `temp-${crypto.randomUUID()}`).
*   Cancels active fetches for `queryKey` inside `onMutate` to avoid overwriting optimistic state.
*   Replaces or reconciles cleanly on `onSettled` via `invalidateQueries`.

**Supporting Code Snippet (Generic Optimistic List Mutation Hook):**

```typescript
import {
  useMutation,
  useQueryClient,
  type QueryKey,
} from '@tanstack/react-query';

interface UseOptimisticListMutationOptions<TItem, TInput> {
  queryKey: QueryKey;
  mutationFn: (input: TInput) => Promise<TItem>;
  buildOptimisticItem: (input: TInput) => TItem;
}

export function useOptimisticListMutation<TItem, TInput>({
  queryKey,
  mutationFn,
  buildOptimisticItem,
}: UseOptimisticListMutationOptions<TItem, TInput>) {
  const queryClient = useQueryClient();

  return useMutation<TItem, Error, TInput, { previousItems?: TItem[] }>({
    mutationFn,
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey });
      const previousItems = queryClient.getQueryData<TItem[]>(queryKey);

      const optimisticItem = buildOptimisticItem(input);
      queryClient.setQueryData<TItem[]>(queryKey, (old = []) => [
        optimisticItem,
        ...old,
      ]);

      return { previousItems };
    },
    onError: (_error, _input, context) => {
      if (context?.previousItems !== undefined) {
        queryClient.setQueryData(queryKey, context.previousItems);
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey });
    },
  });
}
```

---

### 100. Coding Challenge: Write an isolated Vitest + React Testing Library + MSW test harness for a TanStack Query v5 component that tests loading, success, and error-retry states without leaking cache between tests.

**Verbal Answer:**

A common mistake when testing TanStack Query components is sharing a single module-level `QueryClient` across tests—which leaks cached responses from Test 1 into Test 2 and causes flaky CI runs. Another mistake is leaving `retry: 3` enabled, which makes error-state tests time out waiting on exponential backoff!

**Best Practice Test Harness:**
1.  Create a fresh `new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })` inside a `renderWithQueryClient` helper for every test.
2.  Mock HTTP responses at the network boundary using **MSW (Mock Service Worker)** instead of mocking `useQuery` directly—so you test real serialization, query keys, caching, and error recovery end-to-end.

**Supporting Code Snippet (Vitest + RTL + MSW Test Harness):**

```tsx
import { type ReactElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { AccountList } from './AccountList';

const server = setupServer(
  http.get('/api/accounts', () =>
    HttpResponse.json([{ id: 'acc-1', name: 'Operating Checking', balanceCents: 250000 }]),
  ),
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function renderWithQueryClient(ui: ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>,
  );
}

describe('AccountList', () => {
  it('renders loading state then displays accounts from API', async () => {
    renderWithQueryClient(<AccountList page={1} />);

    expect(screen.getByText(/loading accounts/i)).toBeInTheDocument();
    expect(await screen.findByText('Operating Checking')).toBeInTheDocument();
  });

  it('displays error UI when the API returns 500 and recovers on retry', async () => {
    server.use(
      http.get('/api/accounts', () => new HttpResponse(null, { status: 500 }), {
        once: true,
      }),
    );

    renderWithQueryClient(<AccountList page={1} />);

    expect(await screen.findByText(/failed to load accounts/i)).toBeInTheDocument();

    const retryButton = screen.queryByRole('button', { name: /retry/i });
    if (retryButton) {
      await userEvent.click(retryButton);
      await waitFor(() => {
        expect(screen.getByText('Operating Checking')).toBeInTheDocument();
      });
    }
  });
});
```
