---
title: TanStack Query v5
subtitle: Cache lifecycle, queryOptions factories, optimistic mutations, real-time WebSocket sync, and global error policies
track: ecosystem
area: Enterprise Libraries
readMinutes: 9
relatedQuestions: 4, 35, 53, 56, 83, 87, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100
---

## 1. Why This Library Exists (The Problem)

Fetching data inside `useEffect` (from Lesson 08) breaks quickly in real apps: you end up writing duplicate `isLoading`/`error`/`data` state in every component, firing redundant identical API calls across widgets, dealing with stale responses overwriting newer ones (race conditions), and getting zero caching, background refresh, or retry backoff.

**TanStack Query v5** solves this by treating server data as a **shared, time-aware cache** completely separate from client UI state.

---

## 2. The Cache Lifecycle (`staleTime` vs. `gcTime`)

1. **`fresh`:** For `staleTime` ms after fetch (default `0`), new components reading the same `queryKey` get instant cached data with **zero HTTP requests**.
2. **`stale`:** After `staleTime` passes, cached data is still displayed immediately while a silent background refetch keeps it fresh on mount/focus/reconnect.
3. **`inactive` → GC:** Once the *last* component using that key unmounts, `gcTime` (default `5 min`, renamed from `cacheTime`) counts down before purging memory.

| v5 Concept | What to Remember in Interviews |
| :--- | :--- |
| **`queryOptions()` + Key Factory** | Define hierarchical keys (`['accounts', 'list', filters]`) once; share across `useQuery`, `useSuspenseQuery`, `prefetchQuery`, and router loaders |
| **`isPending` vs `isLoading` vs `isFetching`** | `isPending` = no data yet; `isFetching` = any request in flight; `isLoading` = `isPending && isFetching` |
| **Dependent & Parallel Queries** | Use `skipToken` for type-safe conditional queries and `useQueries({ queries, combine })` for parallel fan-out |
| **Pagination & Infinite Scroll** | `placeholderData: keepPreviousData` prevents page flicker; `useInfiniteQuery` requires `initialPageParam` |
| **Optimistic Mutations** | Prefer UI-based (`variables`/`useMutationState`) for single views; use `onMutate` (`cancelQueries` → snapshot → `setQueryData`) + `onError` rollback + `onSettled` invalidation for multi-widget caches |
| **WebSocket / Polling** | Patch live events with `setQueryData` (zero HTTP refetch); return `false` from `refetchInterval(query)` when async jobs reach `'completed'` |
| **Global Errors & Smart Retries** | `useQuery` removed `onError` in v5—centralize toasts in `QueryCache({ onError })` and skip retrying `4xx` errors |

---

## 3. Production Pattern: Key Factory + `queryOptions` + `AbortSignal`

```typescript
import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import axios from 'axios';

export const accountKeys = {
  all: ['accounts'] as const,
  lists: () => [...accountKeys.all, 'list'] as const,
  list: (page: number) => [...accountKeys.lists(), { page }] as const,
  detail: (id: string) => [...accountKeys.all, 'detail', id] as const,
};

export const accountQueries = {
  list: (page: number) =>
    queryOptions({
      queryKey: accountKeys.list(page),
      queryFn: async ({ signal }) =>
        (await axios.get('/api/accounts', { params: { page }, signal })).data,
      staleTime: 30_000,
      placeholderData: keepPreviousData,
    }),
};
```

---

## 4. Two Tricky Traps to Never Miss
* **`initialData` vs. `placeholderData`:** `initialData` writes to the cache (so with `staleTime > 0` it can skip fetching missing detail fields!); `placeholderData` never enters the cache and always fetches full data in the background.
* **Testing isolation:** Always create a fresh `new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })` per test with MSW.
