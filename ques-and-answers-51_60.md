
# Interview Questions: React & Modern JavaScript (51-60)

---

### 51. How would you design a performant and scalable data grid component in React from scratch, and what are the key considerations for handling large datasets?

**Verbal Answer:**

This is an excellent architectural question. Building a performant data grid for large datasets requires careful consideration of several factors to avoid performance bottlenecks and ensure a smooth user experience.

First, the most critical technique for handling large datasets is **virtualization**, also known as windowing. Instead of rendering thousands of rows at once, which would create a huge number of DOM nodes and slow down the browser, we only render the rows that are currently visible in the viewport (the "window"). As the user scrolls, we calculate which rows should be visible and re-render the component with the new set of rows. This keeps the DOM size small and the application responsive. Libraries like `react-window` or `react-virtualized` are great for this, but for a from-scratch implementation, you'd calculate the visible rows based on scroll position, row height, and container height.

Second, **state management** is crucial. The grid's state, including sorting, filtering, and pagination information, should be managed efficiently. For a complex grid, it's often best to lift the state up to a parent component or use a state management library like Redux Toolkit. This makes the grid component itself more of a "presentational" component and easier to test and reuse.

Third, the **API design** of the data grid component is important for its usability. The component should accept props for the data, column definitions, and callbacks for events like sorting and filtering. The column definitions should be flexible enough to allow for custom cell renderers, so the user of the component can display different types of data (e.g., text, numbers, dates, custom components).

Fourth, for **performance**, we need to minimize re-renders. We should use `React.memo` on the row and cell components to prevent them from re-rendering if their props haven't changed. When passing callbacks to the grid, like `onSort` or `onFilter`, they should be memoized with `useCallback` to prevent unnecessary re-renders of the grid component.

Finally, consider **features** like sorting, filtering, and pagination. These should be implemented in a way that they can be handled either on the client-side for smaller datasets or on the server-side for very large datasets. The component's API should allow the user to specify whether these operations are client-side or server-side.

**Supporting Code Snippet (Typed Virtualized Grid with Stable Memoized Row):**

```tsx
import React, { useMemo, useState, type CSSProperties, type UIEvent } from 'react';

interface Column<T> {
  key: keyof T;
  name: string;
}

interface VirtualRowProps<T extends { id: string | number }> {
  item: T;
  columns: Column<T>[];
  style: CSSProperties;
}

// CRITICAL: Define memoized Row OUTSIDE DataGrid so its component identity
// stays stable across renders (defining it inside would remount rows on every scroll!).
function RowInner<T extends { id: string | number }>({
  item,
  columns,
  style,
}: VirtualRowProps<T>) {
  return (
    <div style={style} className="flex items-center border-b">
      {columns.map((column) => (
        <div key={String(column.key)} className="flex-1 px-3 truncate">
          {String(item[column.key])}
        </div>
      ))}
    </div>
  );
}

const MemoizedRow = React.memo(RowInner) as typeof RowInner;

function useVirtualization(itemCount: number, itemHeight: number, containerHeight: number, overscan = 4) {
  const [scrollTop, setScrollTop] = useState(0);

  const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
  const endIndex = Math.min(
    itemCount - 1,
    Math.ceil((scrollTop + containerHeight) / itemHeight) + overscan,
  );

  const visibleItems = useMemo(() => {
    const items: { index: number; style: CSSProperties }[] = [];
    for (let i = startIndex; i <= endIndex; i++) {
      items.push({
        index: i,
        style: {
          position: 'absolute',
          top: 0,
          transform: `translateY(${i * itemHeight}px)`, // GPU-friendly positioning
          width: '100%',
          height: `${itemHeight}px`,
        },
      });
    }
    return items;
  }, [startIndex, endIndex, itemHeight]);

  const handleScroll = (e: UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  };

  return { visibleItems, handleScroll };
}

export function DataGrid<T extends { id: string | number }>({
  data,
  columns,
  itemHeight,
  containerHeight,
}: {
  data: T[];
  columns: Column<T>[];
  itemHeight: number;
  containerHeight: number;
}) {
  const { visibleItems, handleScroll } = useVirtualization(
    data.length,
    itemHeight,
    containerHeight,
  );

  return (
    <div style={{ height: containerHeight, overflowY: 'auto' }} onScroll={handleScroll}>
      <div style={{ position: 'relative', height: data.length * itemHeight }}>
        {visibleItems.map(({ index, style }) => {
          const item = data[index];
          return (
            <MemoizedRow key={item.id} item={item} columns={columns} style={style} />
          );
        })}
      </div>
    </div>
  );
}
```

---

### 52. How do you test a custom hook in React?

**Verbal Answer:**

A custom hook cannot be called outside a React component, so in React 18/19 you test it using `renderHook` built directly into **`@testing-library/react`** (the standalone `@testing-library/react-hooks` package and `react-dom/test-utils` are deprecated/removed).

Here is the modern workflow with **Vitest** and **React Testing Library**:
1.  Import `renderHook`, `act`, and `waitFor` from `@testing-library/react` (or `act` directly from `react`).
2.  Call `renderHook((props) => useMyHook(props), { initialProps, wrapper })`. Use `wrapper` whenever the hook depends on a Context Provider (such as TanStack Query's `QueryClientProvider` or Redux `Provider`).
3.  Inspect the latest return value via `result.current`.
4.  Wrap state transitions in `act(() => { ... })` and assert asynchronous updates using `await waitFor(() => expect(...))`.
5.  Use `rerender(nextProps)` to verify how the hook reacts when inputs change, and `unmount()` to verify cleanup logic (such as aborting fetches or removing listeners).

**Supporting Code Snippet (Vitest + `@testing-library/react`):**

```tsx
import { describe, expect, it } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useCounter } from './useCounter';

describe('useCounter', () => {
  it('increments and resets with updated initial props', () => {
    const { result, rerender } = renderHook(
      ({ initial }: { initial: number }) => useCounter(initial),
      { initialProps: { initial: 0 } },
    );

    act(() => {
      result.current.increment();
    });

    expect(result.current.count).toBe(1);

    rerender({ initial: 10 });
    act(() => {
      result.current.reset();
    });

    expect(result.current.count).toBe(10);
  });
});
```

---

### 53. You are tasked with building a feature that requires fetching data from multiple dependent API endpoints (e.g., fetch user, then use user ID to fetch posts, then use post IDs to fetch comments). How would you handle this complex data fetching and caching scenario using TanStack Query in a performant and maintainable way?

**Verbal Answer:**

This is a common and practical scenario in many applications. Handling dependent queries efficiently is one of the strengths of TanStack Query. The key is to use the `enabled` option in `useQuery` to control when a query should be executed.

Here's how I would approach this:

1.  **First Query (User):** I would start by fetching the user data. This query would be enabled by default.

2.  **Second Query (Posts):** The query to fetch the user's posts depends on the user's ID. I would use a `useQuery` for the posts, but I would set the `enabled` option to `!!userId`. This means the query will only run when the `userId` is available (i.e., after the first query has successfully completed). The `userId` would be passed as part of the query key to ensure that if the user changes, the posts are re-fetched.

3.  **Third Query (Comments):** The query to fetch comments for the posts depends on the post IDs. This is a bit more complex because we have multiple posts. I would use `useQueries` to fetch the comments for each post in parallel. `useQueries` takes an array of query options and returns an array of query results. I would map over the `posts` data and create a query option for each post. The `enabled` option for these queries would be `!!posts`.

This approach has several advantages:
-   **Declarative:** The dependencies between the queries are clearly defined.
-   **Performant:** TanStack Query will cache the data for each query. If the user navigates away and comes back, the data will be served from the cache, and a background refetch will be triggered if the data is stale.
-   **Parallelism:** By using `useQueries` for the comments, we can fetch them in parallel, which is faster than fetching them one by one.
-   **Maintainable:** The code is easy to read and understand. Each data fetching concern is separated into its own `useQuery` or `useQueries` call.

**Supporting Code Snippet (TanStack Query v5 `skipToken` + `useQueries` `combine`):**

```tsx
import { skipToken, useQueries, useQuery } from '@tanstack/react-query';
import axios from 'axios';

interface User { id: string; name: string }
interface Post { id: string; title: string }
interface Comment { id: string; body: string }

const fetchUser = async (): Promise<User> =>
  (await axios.get<User>('/api/user')).data;

const fetchPosts = async (userId: string): Promise<Post[]> =>
  (await axios.get<Post[]>('/api/posts', { params: { userId } })).data;

const fetchComments = async (postId: string): Promise<Comment[]> =>
  (await axios.get<Comment[]>('/api/comments', { params: { postId } })).data;

export function UserDashboard() {
  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: fetchUser,
  });

  // TanStack Query v5 `skipToken` keeps `user.id` strictly narrowed to `string`
  const { data: posts = [] } = useQuery({
    queryKey: ['posts', user?.id],
    queryFn: user ? () => fetchPosts(user.id) : skipToken,
  });

  // `combine` maps parallel query results cleanly by postId (UseQueryResult has no `.queryKey`)
  const commentsByPostId = useQueries({
    queries: posts.map((post) => ({
      queryKey: ['comments', post.id] as const,
      queryFn: () => fetchComments(post.id),
      staleTime: 60_000,
    })),
    combine: (results) => {
      const map: Record<string, { data?: Comment[]; isPending: boolean }> = {};
      posts.forEach((post, index) => {
        map[post.id] = {
          data: results[index]?.data,
          isPending: results[index]?.isPending ?? true,
        };
      });
      return map;
    },
  });

  return (
    <div>
      {user && <h1>{user.name}&apos;s Dashboard</h1>}
      {posts.map((post) => {
        const entry = commentsByPostId[post.id];
        return (
          <section key={post.id}>
            <h3>{post.title}</h3>
            {entry?.isPending ? (
              <p>Loading comments...</p>
            ) : (
              entry?.data?.map((comment) => <p key={comment.id}>{comment.body}</p>)
            )}
          </section>
        );
      })}
    </div>
  );
}
```

---

### 54. Explain the concept of "Islands Architecture" in the context of web development.

**Verbal Answer:**

Islands Architecture is a design pattern for building websites that aims to reduce the amount of JavaScript shipped to the client. The main idea is to render HTML on the server and then "hydrate" small, interactive "islands" of functionality on the client.

Think of a web page as a sea of static HTML. Most of the page is just content that doesn't need to be interactive. The interactive parts, like a button, a form, or a search bar, are the "islands."

Here's how it works:
1.  The server renders the entire page as static HTML.
2.  The client receives the HTML and displays it immediately.
3.  The client then loads and executes small, targeted JavaScript bundles for each "island" of interactivity.

This is different from the traditional Single Page Application (SPA) model, where the client loads a large JavaScript bundle that then renders the entire page.

The benefits of Islands Architecture are:
- **Improved Performance:** The initial page load is much faster because the client doesn't have to wait for a large JavaScript bundle to download and execute.
- **Better SEO:** Because the page is rendered on the server, it's easier for search engines to crawl and index.
- **Good User Experience:** The user sees content right away and can start interacting with the "islands" as they become available.

Frameworks like Astro and Fresh are built around the Islands Architecture pattern.

---

### 55. What are the most impactful advanced features of Zod (including Zod v4 updates) for enterprise applications?

**Verbal Answer:**

Zod is the standard runtime-validation and TypeScript inference layer for enterprise forms (`react-hook-form`) and API boundary validation. **Zod v4** (released in 2025 and standard in 2026) rewrote the core engine for dramatically faster runtime parsing (up to 6x–14x faster) and up to 100x fewer TypeScript type instantiations—fixing IDE slowdowns on large monorepos.

Key features I rely on in enterprise apps:
*   **Top-Level Tree-Shakeable Formats & `zod/mini` (Zod v4):** Format validators like `z.email()`, `z.uuid()`, and `z.url()` are top-level functions, and `zod/mini` (~2 KB gzipped) offers a functional, tree-shakeable API for bundle-sensitive client apps.
*   **Native JSON Schema Conversion (`z.toJSONSchema()`):** Zod v4 converts schemas to standard JSON Schema natively—ideal for OpenAPI specs, backend contracts, or structured AI outputs without third-party plugins.
*   **`z.discriminatedUnion`:** Validates polymorphic API responses or payment methods (e.g., `'ach' | 'wire' | 'card'`) in O(1) lookup time with precise error reporting.
*   **`refine` / `superRefine`:** Cross-field business rules (e.g., `password === confirmPassword`, or ensuring `endDate > startDate`) with exact field-level error paths.
*   **`transform` & `z.file()`:** Coerce/normalize payloads after validation (trimming strings, parsing currency strings to integer cents) and validate browser `File` uploads natively with size/MIME constraints.
*   **Schema Composition (`.extend()`, `.pick()`, `.omit()`):** Derive form create/update DTOs from a single domain entity schema so types never drift.

**Supporting Code Snippet (Zod v4 + TypeScript):**

```typescript
import { z } from 'zod';

// Top-level Zod v4 formats + unified `error` parameter
const BaseUserSchema = z.object({
  id: z.uuid(),
  email: z.email({ error: 'Enter a valid corporate email' }),
  name: z.string().trim().min(2),
});

// Extend schema + cross-field validation
const RegistrationSchema = BaseUserSchema.omit({ id: true })
  .extend({
    password: z.string().min(12),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    error: 'Passwords do not match',
    path: ['confirmPassword'],
  });

// Fast O(1) discriminated union for payment methods
const PaymentMethodSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('ach'), routingNumber: z.string().length(9), accountNumber: z.string() }),
  z.object({ type: z.literal('wire'), swiftCode: z.string().min(8), iban: z.string() }),
]);

// Native Zod v4 JSON Schema generation
const paymentJsonSchema = z.toJSONSchema(PaymentMethodSchema);
export type RegistrationInput = z.infer<typeof RegistrationSchema>;
export { paymentJsonSchema };
```

---

### 56. How would you implement a "load more" button with TanStack Query v5?

**Verbal Answer:**

Implementing a "Load More" paginated feed uses **`useInfiniteQuery`** from TanStack Query v5:
1.  Provide a mandatory **`initialPageParam`** (introduced in v5, replacing default parameter values in `queryFn`)—such as `1` for page numbers or `null` for cursor-based APIs.
2.  In `queryFn({ pageParam, signal })`, forward the cursor/page and `AbortSignal` to your API client.
3.  Define **`getNextPageParam(lastPage)`** to return the next cursor/page number, or `undefined` when no further pages exist (which sets `hasNextPage` to `false`).
4.  Render pages from `data?.pages` (always guarding `data` while `isPending` is true, and using stable page indices or cursor keys—never `page.nextPage`, which is `undefined` on the final page).
5.  Trigger `fetchNextPage()` from the button while disabling it when `!hasNextPage || isFetchingNextPage`.

**Supporting Code Snippet (TanStack Query v5 + TypeScript):**

```tsx
import React from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import axios from 'axios';

interface Project {
  id: string;
  name: string;
}

interface ProjectsPage {
  projects: Project[];
  nextCursor: string | null;
}

const fetchProjects = async ({
  pageParam,
  signal,
}: {
  pageParam: string | null;
  signal: AbortSignal;
}): Promise<ProjectsPage> => {
  const { data } = await axios.get<ProjectsPage>('/api/projects', {
    params: { cursor: pageParam ?? undefined },
    signal,
  });
  return data;
};

export function ProjectsFeed() {
  const {
    data,
    isPending,
    isError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ['projects'],
    queryFn: fetchProjects,
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });

  if (isPending) return <p>Loading projects...</p>;
  if (isError) return <p>Failed to load projects.</p>;

  return (
    <div>
      {data.pages.map((page, pageIndex) => (
        <React.Fragment key={pageIndex}>
          {page.projects.map((project) => (
            <p key={project.id}>{project.name}</p>
          ))}
        </React.Fragment>
      ))}
      <button
        type="button"
        onClick={() => void fetchNextPage()}
        disabled={!hasNextPage || isFetchingNextPage}
      >
        {isFetchingNextPage
          ? 'Loading more...'
          : hasNextPage
            ? 'Load More'
            : 'All projects loaded'}
      </button>
    </div>
  );
}
```

---

### 57. What is the difference between `push` and `replace` navigation in TanStack Router?

**Verbal Answer:**

In TanStack Router, navigating programmatically with `useNavigate()`, redirecting inside `beforeLoad`/`loader` via `redirect()`, or clicking a `<Link>` all update the browser's History API. By default, navigation uses **`push`** (`replace: false`), whereas passing **`replace: true`** overwrites the current history entry:

- **`push` (default, `replace: false`):** Appends a new entry onto the browser's history stack. When the user clicks the browser Back button, they return cleanly to the previous URL (ideal for drilling from `/accounts` into `/accounts/42`).

- **`replace` (`replace: true`):** Replaces the current entry in the history stack instead of adding a new one. Clicking Back skips the replaced route completely and goes to the entry before it.

You should use `replace: true` whenever returning to the previous route would create a broken UX or redirect loop:
- **Post-login or auth guard redirects:** After signing in at `/login` (or redirecting an unauthenticated user inside `beforeLoad`), use `replace: true` so hitting Back doesn't drop an authenticated user back onto the login page.
- **High-frequency URL search-param updates:** When syncing debounced filter or sort inputs to search params (`navigate({ search: (prev) => ({ ...prev, q }), replace: true })`), replacing avoids polluting the user's Back button with 20 keystroke entries.

**Supporting Code Snippet (TanStack Router):**

```tsx
import { Link, useNavigate } from '@tanstack/react-router';

export function LoginButton() {
  const navigate = useNavigate();

  const handleLogin = async () => {
    await signIn();
    // Replace /login in history so Back button does not return to the login screen
    await navigate({ to: '/dashboard', replace: true });
  };

  return <button type="button" onClick={handleLogin}>Log In</button>;
}

export function AccountNavigation({ accountId }: { accountId: string }) {
  return (
    // Default behavior pushes onto history so Back returns to the accounts list
    <Link to="/accounts/$accountId" params={{ accountId }} preload="intent">
      Open Account
    </Link>
  );
}
```

---

### 58. Tricky Question: How does React decide when to re-run a `useEffect` hook, and how do you correctly optimize a component that uses it?

**Verbal Answer:**

This is a great question that gets to the heart of React's rendering and optimization. React re-runs a `useEffect` hook if any of the values in its dependency array have changed since the last render. The comparison is done using the `Object.is` algorithm.

-   For primitive values (strings, numbers, booleans), this is a simple value comparison.
-   For non-primitive values (objects, arrays, functions), `Object.is` checks for **referential equality**. This means it checks if the value is the exact same instance in memory, not just if it has the same contents.

This is where the trick lies. If you create a new object, array, or function on every render, React will see it as a new value and re-run the effect, even if the contents are identical. This is a common source of performance issues.

To correctly optimize a component that uses an effect with non-primitive dependencies, you need a two-part strategy:

1.  **Memoize the dependency in the parent component:** You must ensure that the prop being passed to the child component has a stable reference. For objects and arrays, you use the `useMemo` hook in the parent. For functions, you use `useCallback`. This ensures you're not creating a new instance on every parent re-render.

2.  **Memoize the child component itself:** This is the part that's often missed. Even if you memoize the prop in the parent, the child component will still re-render by default whenever the parent re-renders. To prevent this "wasted" render, you must wrap the child component in `React.memo`. `React.memo` is a higher-order component that performs a shallow comparison of the component's props and prevents it from re-rendering if the props haven't changed.

So, the complete solution is a combination: `useMemo`/`useCallback` in the parent to stabilize the dependency's reference, and `React.memo` on the child to prevent it from re-rendering when that stable dependency hasn't changed. Using only one of these is an incomplete optimization.

**Supporting Code Snippet:**

Here is a code snippet that demonstrates the problem and the complete, two-part solution.

```typescript
import React, { useState, useEffect, useMemo } from 'react';

// --- Child Component ---

// Props type for our component
type SearchComponentProps = {
  filters: { searchTerm: string };
};

// Best practice: The component is wrapped in React.memo
const SearchComponent = React.memo(({ filters }: SearchComponentProps) => {
  // This console.log will now only appear when the component *actually* renders
  console.log('SearchComponent rendered');

  useEffect(() => {
    // This effect will now only run when the `filters` object reference actually changes
    console.log('Fetching data with filters:', filters);
    // fetch data...
  }, [filters]);

  return <div>Searching for: {filters.searchTerm}</div>;
});


// --- Parent Component ---

const ParentComponent = () => {
    const [searchTerm, setSearchTerm] = useState('');
    // This state is here to demonstrate re-rendering the parent
    const [otherState, setOtherState] = useState(0);

    // This object is memoized. It is only recreated when `searchTerm` changes.
    // This is Step 1 of the optimization.
    const filterOptions = useMemo(() => ({ searchTerm }), [searchTerm]);

    return (
        <div>
            <p>Type in the search box. The API call will only be logged when you stop typing.</p>
            <p>Clicking the button below will re-render the parent, but NOT the optimized search component.</p>
            <input value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="Search..." />
            <button onClick={() => setOtherState(c => c + 1)}>Re-render Parent</button>

            <hr />

            {/* This is Step 2 of the optimization: using the memoized component */}
            <SearchComponent filters={filterOptions} />
        </div>
    )
}
```

---

### 59. Coding Challenge: Create a `usePrevious` hook that returns the previous value of a prop or state.

**Verbal Answer:**

This is a classic custom hook that is very useful in many situations. The `usePrevious` hook takes a value and returns the value from the previous render.

Here's how you can implement it:
1.  Create a `ref` to store the previous value.
2.  Use a `useEffect` hook to update the `ref` with the current value *after* every render.
3.  Return the `ref.current` value.

The key here is that the `useEffect` hook runs *after* the component has rendered. This means that when the component re-renders, the `ref` will still have the value from the previous render. After the render is complete, the `useEffect` hook will run and update the `ref` with the new value.

**Supporting Code Snippet:**

```typescript
import { useEffect, useRef } from 'react';

export function usePrevious<T>(value: T): T | undefined {
  const ref = useRef<T>();

  useEffect(() => {
    ref.current = value;
  }, [value]);

  return ref.current;
}

// Example usage:
function Counter() {
  const [count, setCount] = useState(0);
  const prevCount = usePrevious(count);

  return (
    <div>
      <p>Current count: {count}</p>
      <p>Previous count: {prevCount}</p>
      <button onClick={() => setCount(count + 1)}>Increment</button>
    </div>
  );
}
```

---

### 60. Coding Challenge: Implement a `useToggle` hook that provides a boolean state and a function to toggle it.

**Verbal Answer:**

This is another simple but very useful custom hook. The `useToggle` hook should provide a boolean state value and a function to toggle that value.

Here's how you can implement it:
1.  Use the `useState` hook to create a boolean state variable.
2.  Create a `toggle` function that calls the `setState` function with the opposite of the current value.
3.  Return the state value and the `toggle` function.

This is a great example of how you can encapsulate simple logic into a reusable custom hook.

**Supporting Code Snippet:**

```typescript
import { useState, useCallback } from 'react';

export function useToggle(initialState = false): [boolean, () => void] {
  const [state, setState] = useState(initialState);

  const toggle = useCallback(() => {
    setState((prevState) => !prevState);
  }, []);

  return [state, toggle];
}

// Example usage:
function MyComponent() {
  const [isOpen, toggleOpen] = useToggle(false);

  return (
    <div>
      <button onClick={toggleOpen}>{isOpen ? 'Close' : 'Open'}</button>
      {isOpen && <div>Content</div>}
    </div>
  );
}
```
