---
title: TanStack Router
subtitle: 100% type-safe file-based routing, auto code-splitting, Zod search-param state, beforeLoad RBAC guards, and TanStack Query loaders
track: ecosystem
area: Enterprise Libraries
readMinutes: 9
relatedQuestions: 7, 25, 46, 57, 75, 83
---

## The Problem: Why Untyped String Routes Break in Large Enterprise SPAs

With plain React (Lessons 01–09), your entire app lives at a single URL (`/`). Once you add client-side routing, traditional string-based routers still leave major gaps at enterprise scale:

1. **Silent broken links & params:** Renaming `/accounts/:id` to `/accounts/:accountId` compiles with zero TypeScript errors and fails only when a customer clicks the link in production.
2. **Untyped URL query strings:** Parsing `?page=2&sort=desc&minAmount=500` by hand with `URLSearchParams` turns every number and boolean into `string | null`, leading to fragile boilerplate across every filterable table.
3. **Fetch-on-render waterfalls:** Waiting for a lazy route component to download and mount before starting API calls adds hundreds of milliseconds to every navigation.

**TanStack Router** (`@tanstack/react-router`) solves all three with **100% inferred end-to-end TypeScript safety**, first-class validated search params as state, automatic Vite code-splitting, and built-in intent preloading.

---

## Step 1: File-Based Routing & Automatic Code Splitting (`vite.config.ts`)

Modern TanStack Router pairs the Vite bundler plugin (`@tanstack/router-plugin/vite`) with `createFileRoute`. The plugin watches your `src/routes/` folder, generates `routeTree.gen.ts` automatically, and — when `autoCodeSplitting: true` is enabled — automatically splits your heavy UI components into lazy chunks while keeping route loaders fast and synchronous to start.

```ts
// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { tanstackRouter } from '@tanstack/router-plugin/vite';

export default defineConfig({
  plugins: [
    // Must come before the React plugin
    tanstackRouter({
      target: 'react',
      autoCodeSplitting: true,
    }),
    react(),
  ],
});
```

### Registering the Router for Global Type Safety

Create the root route with typed dependency injection (`createRootRouteWithContext`) so every route's `beforeLoad` and `loader` automatically receives your `queryClient` and `auth` state without globals:

```tsx
// src/routes/__root.tsx
import { createRootRouteWithContext, Link, Outlet } from '@tanstack/react-router';
import type { QueryClient } from '@tanstack/react-query';

export interface RouterContext {
  queryClient: QueryClient;
  auth: {
    isAuthenticated: boolean;
    roles: string[];
  };
}

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
});

function RootLayout() {
  return (
    <div className="min-h-screen">
      <nav className="flex gap-4 border-b px-6 py-3">
        {/* `preload="intent"` prefetches chunk + loader data on hover/focus */}
        <Link to="/" preload="intent">Overview</Link>
        <Link to="/accounts" search={{ page: 1, sort: 'desc' }} preload="intent">
          Accounts
        </Link>
      </nav>
      <Outlet />
    </div>
  );
}
```

---

## Step 2: URL Search Params as Validated State (`validateSearch` + Standard Schema)

TanStack Router treats URL search parameters as a **first-class state manager**. Because it natively supports **Standard Schema** (Zod v4, Valibot, ArkType), you can pass a Zod schema straight into `validateSearch` with zero adapter wrappers.

```tsx
// src/routes/accounts/index.tsx
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { z } from 'zod';

const accountsSearchSchema = z.object({
  page: z.number().int().min(1).catch(1),
  sort: z.enum(['asc', 'desc']).catch('desc'),
  query: z.string().optional().catch(undefined),
});

export const Route = createFileRoute('/accounts/')({
  validateSearch: accountsSearchSchema,
  component: AccountsPage,
});

function AccountsPage() {
  // Fully typed: page is `number`, sort is `'asc' | 'desc'`, query is `string | undefined`
  const { page, sort, query } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });

  const goToNextPage = () => {
    void navigate({
      // Functional updater preserves `sort` and `query` while updating only `page`
      search: (prev) => ({ ...prev, page: prev.page + 1 }),
    });
  };

  return (
    <section>
      <p>Page {page} · Sort: {sort} · Filter: {query ?? 'All'}</p>
      <button type="button" onClick={goToNextPage}>Next Page</button>
    </section>
  );
}
```

Notice `.catch(...)` on the Zod schema: if a user edits the URL manually to `?page=abc`, Zod gracefully falls back to `page: 1` instead of crashing the route.

---

## Step 3: RBAC Protected Routes with `beforeLoad` & `redirect`

Instead of rendering a wrapper component that flashes unauthorized UI before redirecting in an effect, TanStack Router runs **`beforeLoad`** *before* any child loaders or components execute. Use pathless layout routes (prefixed with `_`, e.g., `src/routes/_authenticated.tsx`) to guard entire feature trees cleanly:

```tsx
// src/routes/_authenticated.tsx
import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: ({ context, location }) => {
    if (!context.auth.isAuthenticated) {
      throw redirect({
        to: '/login',
        // Preserve intended destination & replace history so Back won't loop
        search: { redirectTo: location.href },
        replace: true,
      });
    }

    const canAccess = context.auth.roles.some((r) =>
      ['admin', 'analyst'].includes(r),
    );
    if (!canAccess) {
      throw redirect({ to: '/unauthorized', replace: true });
    }
  },
  component: () => <Outlet />,
});
```

Any route placed inside `src/routes/_authenticated/` (like `src/routes/_authenticated/accounts/$accountId.tsx`) automatically inherits this guard **without** adding `/_authenticated` to the public URL.

---

## Step 4: Eliminating Waterfalls with `loader` + TanStack Query

Pairing TanStack Router's `loader` with TanStack Query's `queryClient.ensureQueryData(...)` (covered deeply in Lesson 12) gives you **zero fetch waterfalls** *and* **full reactive caching**:

```tsx
// src/routes/_authenticated/accounts/$accountId.tsx
import { createFileRoute } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';

const accountQueryOptions = (accountId: string) =>
  queryOptions({
    queryKey: ['account', accountId] as const,
    queryFn: ({ signal }) =>
      fetch(`/api/accounts/${accountId}`, { signal }).then((r) => r.json()),
    staleTime: 60_000,
  });

export const Route = createFileRoute('/_authenticated/accounts/$accountId')({
  // Starts fetching in parallel with the auto-split component chunk (or on Link hover!)
  loader: ({ context: { queryClient }, params }) =>
    queryClient.ensureQueryData(accountQueryOptions(params.accountId)),
  errorComponent: ({ error }) => (
    <div role="alert">Failed to load account: {error.message}</div>
  ),
  component: AccountDetailPage,
});

function AccountDetailPage() {
  const { accountId } = Route.useParams();
  const { data: account } = useSuspenseQuery(accountQueryOptions(accountId));
  return <h1>{account.holderName}</h1>;
}
```

---

## Senior Takeaways & Common Pitfalls

- **Client guards are UX only:** `beforeLoad` keeps unauthorized views out of the UI, but your backend API must independently verify authentication and RBAC on every request.
- **Always use `replace: true` after login or guard redirects:** Standard navigation (`replace: false`, i.e., history `push`) leaves `/login` in browser history so clicking Back bounces a signed-in user back to the login screen.
- **Use `Route.useSearch({ select })` for performance:** Just like Redux/Zustand selectors, passing a `select` function ensures your component only re-renders when the specific search param it cares about changes.
- **Set `defaultPreload: 'intent'` on `createRouter`:** Hovering or focusing any `<Link>` preloads both the lazy JS chunk and the `loader` query in the background, making clicks feel instantaneous.
