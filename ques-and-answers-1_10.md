
# Interview Questions: React & Modern JavaScript (1-10)

---

### 1. What are the key new features in React 18, 19, and 19.2 (including React Compiler 1.0), and how do they impact enterprise development?

**Verbal Answer:**

From React 18 through React 19.2 and React Compiler 1.0 (now mainstream in 2026), React evolved from manual performance tuning and imperative effects toward declarative concurrency, automatic memoization, and cleaner state/async primitives.

**React 18 Foundation:**
*   **Concurrent Rendering:** Allows React to interrupt, pause, and prioritize UI renders so urgent user input stays responsive while heavier updates render in the background.
*   **Automatic Batching:** State updates inside promises, timers, and native event handlers are batched into a single re-render.
*   **Transitions (`useTransition`, `useDeferredValue`):** Mark non-urgent UI updates (like filtering large grids) as transitions so typing never lags.

**React 19 Highlights:**
*   **Actions & Async Transitions:** Form and mutation flows handle pending states, errors, and optimistic UI natively with `useActionState`, `useFormStatus`, and `useOptimistic`.
*   **The `use()` API:** Reads Promises (integrating with `<Suspense>`) or Context inside render—even conditionally inside `if` blocks or loops.
*   **`ref` as a regular prop:** Functional components accept `ref` directly in props, eliminating `forwardRef` boilerplate across component libraries like shadcn/ui.
*   **React Server Components (RSC) & Document Metadata:** Zero-bundle server components plus native `<title>`/`<meta>` hoisting.

**React 19.2 & React Compiler 1.0 (Late 2025–2026):**
*   **React Compiler 1.0:** Build-time automatic memoization of components, values, and callbacks based on the Rules of React—eliminating most manual `useMemo`, `useCallback`, and `React.memo` boilerplate while catching impure render bugs via `eslint-plugin-react-hooks`.
*   **`<Activity mode="visible" | "hidden">`:** Preserves DOM and component state when hidden (unlike conditional unmounting) while automatically unmounting/pausing effects and deprioritizing background updates (unlike CSS `display: none`). Ideal for multi-tab enterprise dashboards, drawers, and pre-rendering likely next routes.
*   **`useEffectEvent`:** Extracts non-reactive logic from `useEffect` so callbacks always read the latest props/state without forcing subscriptions or WebSockets to reconnect whenever unrelated UI state (like `theme`) changes.
*   **Performance Tracks in DevTools:** Native scheduler and transition tracks in Chrome/React DevTools for diagnosing INP and render bottlenecks.

**Common Interviewer Follow-ups:**
*   *Does React Compiler mean you never write `useMemo` again?* Mostly yes, except as an explicit escape hatch when stabilizing values for third-party non-React libraries or complex effect dependencies.
*   *How does `<Activity mode="hidden">` differ from `display: none`?* `<Activity>` unmounts effects (stopping polling/timers/WebSocket listeners) and defers re-renders until idle, while keeping form state and DOM alive.

**Supporting Code Snippet (React 19 Actions + TypeScript):**

```tsx
import { useActionState, useOptimistic } from 'react';

type TransferState = { error: string | null; count: number };

async function submitTransfer(
  prevState: TransferState,
  formData: FormData,
): Promise<TransferState> {
  const amount = Number(formData.get('amount'));
  if (!amount || amount <= 0) {
    return { ...prevState, error: 'Enter a valid transfer amount.' };
  }
  await new Promise((resolve) => setTimeout(resolve, 600));
  return { error: null, count: prevState.count + 1 };
}

export function QuickTransferForm() {
  const [state, formAction, isPending] = useActionState(submitTransfer, {
    error: null,
    count: 0,
  });
  const [optimisticCount, addOptimistic] = useOptimistic(
    state.count,
    (current, delta: number) => current + delta,
  );

  return (
    <form
      action={(formData) => {
        addOptimistic(1);
        formAction(formData);
      }}
    >
      <input name="amount" type="number" placeholder="Amount" />
      <button type="submit" disabled={isPending}>
        {isPending ? 'Submitting...' : 'Submit Transfer'}
      </button>
      <p>Submitted transfers: {optimisticCount}</p>
      {state.error && <p role="alert">{state.error}</p>}
    </form>
  );
}
```

---

### 2. Explain the difference between `useMemo` and `useCallback`. When would you use each?

**Verbal Answer:**

Both `useMemo` and `useCallback` are hooks used for performance optimization in React by memoizing values. The key difference lies in *what* they memoize.

- **`useMemo`** memoizes the *result* of a function call. It takes a function and a dependency array as arguments. The function is only re-executed if one of the dependencies has changed. This is useful for two primary scenarios:
    1.  **Expensive Calculations:** For things like filtering or transforming large arrays, where you don't want to re-compute the value on every render.
    2.  **Preserving Referential Equality:** For memoizing objects or arrays that are passed as props to child components wrapped in `React.memo`. Since objects and arrays are re-created on every render, `useMemo` ensures the child component doesn't re-render unnecessarily.

- **`useCallback`** memoizes the *function itself*. It also takes a function and a dependency array. It returns a memoized version of the callback that only changes if one of the dependencies has changed. This is particularly useful when passing callbacks to optimized child components that rely on reference equality to prevent unnecessary re-renders (e.g., components wrapped in `React.memo`).

In short:
- Use `useMemo` to avoid re-calculating expensive values and to preserve the identity of objects/arrays passed as props.
- Use `useCallback` to avoid re-creating functions, especially when passing them as props to child components.

A common mistake is to wrap every function in `useCallback`. This can be an anti-pattern, as the overhead of the hook itself can outweigh the benefits if the component is not re-rendering often or if the child component is not memoized.

**2026 Senior Context (React Compiler 1.0):**
In codebases running **React Compiler 1.0**, the compiler automatically memoizes derived values, JSX elements, and callback references at build time—making manual `useMemo`, `useCallback`, and `React.memo` unnecessary in most components. However, senior engineers still need to understand referential equality for:
1. Codebases that haven't enabled React Compiler yet.
2. Debugging why the compiler bailed out on a component (e.g., mutating props/refs during render).
3. Explicitly stabilizing references passed to non-React imperative APIs or effect dependencies.

**Supporting Code Snippet:**

```javascript
import React, { useState, useMemo, useCallback } from 'react';

const ChildComponent = React.memo(({ onIncrement, style }) => {
  console.log('ChildComponent re-rendered');
  return <button style={style} onClick={onIncrement}>Increment</button>;
});

function ParentComponent() {
  const [count, setCount] = useState(0);
  const [theme, setTheme] = useState('dark');

  // useCallback to memoize the function for the child component
  const handleIncrement = useCallback(() => {
    setCount(c => c + 1);
  }, []); // No dependencies, so the function is created only once

  // useMemo to memoize the style object for the child component
  const buttonStyle = useMemo(() => ({
    backgroundColor: theme === 'dark' ? 'black' : 'white',
    color: theme === 'dark' ? 'white' : 'black',
  }), [theme]);

  return (
    <div>
      <button onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}>
        Toggle Theme
      </button>
      <p>Count: {count}</p>
      <ChildComponent onIncrement={handleIncrement} style={buttonStyle} />
    </div>
  );
}
```

---

### 3. What is the purpose of `useEffect` and what are some common pitfalls?

**Verbal Answer:**

The `useEffect` hook lets you perform side effects in functional components. Side effects are operations that affect something outside of the component's render scope, such as:
- Data fetching from an API
- Setting up subscriptions (e.g., to a WebSocket)
- Manually changing the DOM

`useEffect` takes a function (the "effect") and a dependency array. The effect function runs after every render if the dependency array is not provided. If the dependency array is empty (`[]`), the effect runs only once after the initial render. If the dependency array has values, the effect runs whenever any of those values change.

**Common Pitfalls:**

1.  **Missing Dependencies:** Forgetting to include all dependencies in the dependency array. This can lead to stale data or effects not running when they should. ESLint rules often help catch this.
2.  **Infinite Loops:** If you update a state variable inside `useEffect` and that same variable is in the dependency array, you can create an infinite loop of re-renders.
3.  **No Cleanup:** Forgetting to return a cleanup function from `useEffect` when setting up subscriptions or event listeners. This can lead to memory leaks. The cleanup function runs when the component unmounts or before the effect runs again.
4.  **Using Objects or Arrays as Dependencies:** Objects and arrays are created new on every render, so they will cause the effect to run on every render if they are in the dependency array. To fix this, you can either memoize the object/array with `useMemo` or stringify it.

**Supporting Code Snippet:**

```javascript
import React, { useState, useEffect } from 'react';

function UserData({ userId }) {
  const [user, setUser] = useState(null);

  useEffect(() => {
    // 1. Data fetching side effect
    const fetchUser = async () => {
      const response = await fetch(`https://api.example.com/users/${userId}`);
      const data = await response.json();
      setUser(data);
    };

    fetchUser();

    // 2. Cleanup function for a subscription (example)
    const subscription = someService.subscribe(userId, (data) => {
      console.log('Received data:', data);
    });

    return () => {
      // This runs when the component unmounts or before the effect runs again
      subscription.unsubscribe();
    };
  }, [userId]); // Dependency array - effect runs when userId changes

  if (!user) {
    return <div>Loading...</div>;
  }

  return <div>{user.name}</div>;
}
```

---

### 4. How does TanStack Query (formerly React Query) simplify data fetching and state management, and what is prefetching?

**Verbal Answer:**

TanStack Query is a powerful data-fetching library that simplifies how you fetch, cache, and update data in your React applications. It treats server state as a separate concern from client state.

Here's how it simplifies things:

1.  **Declarative Data Fetching:** You declare your data fetching logic using the `useQuery` hook. TanStack Query handles the rest: loading states, error states, and caching. This removes a lot of boilerplate code for managing `isLoading`, `error`, and `data` states yourself.
2.  **Automatic Caching:** TanStack Query automatically caches data. If you request the same data again, it will be served from the cache first, making your application feel much faster. It has smart defaults for when to refetch data in the background to keep it fresh.
3.  **Background Refetching:** It can automatically refetch data in the background when the window is refocused, the network reconnects, or on a configurable interval. This helps keep the data on the screen up-to-date without any manual intervention.
4.  **Mutations and Optimistic Updates:** For creating, updating, or deleting data, you use the `useMutation` hook. This simplifies handling the loading and error states of mutations. It also supports "optimistic updates," where you update the UI *before* the server responds, making the application feel incredibly responsive. If the mutation fails, TanStack Query will automatically roll back the UI to its previous state.
5.  **Pagination and Infinite Scrolling:** In **TanStack Query v5**, paginated tables stay flicker-free using `placeholderData: keepPreviousData` (replacing v4's `keepPreviousData: true`), and infinite feeds use `useInfiniteQuery` with `initialPageParam`.
6.  **Type-Safe `queryOptions()` Factories (Enterprise Standard):** Defining shared query keys and fetchers with `queryOptions(...)` lets you reuse the exact same typed config across `useQuery`, `useSuspenseQuery`, `prefetchQuery`, and `queryClient.getQueryData`.
7.  **`staleTime` vs. `gcTime`:** `staleTime` controls how long cached data is considered fresh (no background refetch); `gcTime` (renamed from `cacheTime` in v5) controls how long unused/inactive cache entries remain in memory before garbage collection.

**What is Prefetching?**

Prefetching fetches data *before* the user navigates to a view using `queryClient.prefetchQuery` (on link hover, route loader, or parent render). When the user clicks, the data is already warm in the cache for instant rendering.

**Supporting Code Snippet (TanStack Query v5 + TypeScript + `queryOptions`):**

```tsx
import {
  keepPreviousData,
  queryOptions,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import axios from 'axios';

interface AccountSummary {
  id: string;
  name: string;
  balanceCents: number;
}

// Reusable, type-safe query factory (TanStack Query v5 best practice)
export const accountQueries = {
  list: (page: number) =>
    queryOptions({
      queryKey: ['accounts', { page }] as const,
      queryFn: async ({ signal }): Promise<AccountSummary[]> => {
        const { data } = await axios.get<AccountSummary[]>('/api/accounts', {
          params: { page },
          signal, // Automatic request cancellation on unmount/param change
        });
        return data;
      },
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      placeholderData: keepPreviousData,
    }),
  detail: (id: string) =>
    queryOptions({
      queryKey: ['accounts', id] as const,
      queryFn: async ({ signal }): Promise<AccountSummary> => {
        const { data } = await axios.get<AccountSummary>(`/api/accounts/${id}`, {
          signal,
        });
        return data;
      },
      staleTime: 60_000,
    }),
};

export function AccountList({ page }: { page: number }) {
  const queryClient = useQueryClient();
  const { data: accounts, isPending, isError } = useQuery(accountQueries.list(page));

  const handlePrefetch = (id: string) => {
    void queryClient.prefetchQuery(accountQueries.detail(id));
  };

  if (isPending) return <div>Loading accounts...</div>;
  if (isError) return <div>Failed to load accounts.</div>;

  return (
    <ul>
      {accounts.map((account) => (
        <li key={account.id} onMouseEnter={() => handlePrefetch(account.id)}>
          {account.name}
        </li>
      ))}
    </ul>
  );
}
```

---

### 5. Explain the concept of "prop drilling" and how you can avoid it.

**Verbal Answer:**

Prop drilling is the process of passing props down through multiple levels of nested components to get to a component that actually needs the data. This can make your code harder to read, maintain, and refactor. If a component in the middle of the chain doesn't need the prop, it's still forced to accept it and pass it down.

There are several ways to avoid prop drilling:

1.  **React Context API:** This is the most common solution. You can create a "context" that holds the data and provides a way for components to access it without having to pass it down through props. You wrap a parent component in a `Provider` and then any child component can use the `useContext` hook to access the data. This is great for global state like user authentication, theme, or language.

2.  **State Management Libraries (Redux, Zustand, etc.):** For more complex application state, libraries like Redux provide a centralized store for your state. Components can "connect" to the store and access the data they need directly, without having to rely on props.

3.  **Component Composition:** Sometimes you can avoid prop drilling by restructuring your components. Instead of passing data down, you can pass components *as props*. For example, a `Layout` component could accept a `Sidebar` and `Content` component as props, and the parent component that knows about the data can compose them together.

4.  **Higher-Order Components (HOCs) or Render Props:** These are more advanced patterns where you can wrap components to provide them with data. While less common now with the advent of hooks, they are still a valid way to solve this problem.

The best solution depends on the specific use case. For simple, global state, the Context API is often sufficient. For more complex, application-wide state, a dedicated state management library is usually a better choice.

**Supporting Code Snippet:**

**Prop Drilling (Bad):**

```javascript
function App() {
  const [user, setUser] = useState({ name: 'Alice' });
  return <Layout user={user} />;
}

function Layout({ user }) {
  return <Header user={user} />;
}

function Header({ user }) {
  return <UserInfo user={user} />;
}

function UserInfo({ user }) {
  return <span>{user.name}</span>;
}
```

**Using Context API (Good):**

```javascript
import React, { createContext, useContext, useState } from 'react';

const UserContext = createContext(null);

function App() {
  const [user, setUser] = useState({ name: 'Alice' });
  return (
    <UserContext.Provider value={user}>
      <Layout />
    </UserContext.Provider>
  );
}

function Layout() {
  return <Header />;
}

function Header() {
  return <UserInfo />;
}

function UserInfo() {
  const user = useContext(UserContext);
  return <span>{user.name}</span>;
}
```

---

### 6. What are controlled and uncontrolled components in React?

**Verbal Answer:**

The terms "controlled" and "uncontrolled" components usually refer to form inputs in React. The difference is where the "single source of truth" for the form data is stored.

-   **Controlled Components:** In a controlled component, the form data is handled by the React component's state. The value of the input element is driven by the component's state, and any changes to the input are handled by an `onChange` event handler that updates the state. This gives you more control over the form data, allowing you to validate it, format it, or conditionally disable the input. This is the recommended approach in React for most cases.

-   **Uncontrolled Components:** In an uncontrolled component, the form data is handled by the DOM itself. You don't manage the state of the input in your component. Instead, you use a `ref` to get the value from the DOM when you need it (e.g., when the form is submitted). This can be simpler for very simple forms, but you lose the ability to easily react to changes in the input's value.

**When to use which:**

-   Use **controlled components** most of the time. They make it easier to implement things like instant validation, conditional logic, and dynamic inputs.
-   Use **uncontrolled components** for very simple forms where you don't need to do anything with the data until the form is submitted, or when you are integrating with non-React code that manages its own state. The `react-hook-form` library often uses an uncontrolled approach for performance benefits.

**Supporting Code Snippet:**

**Controlled Component:**

```javascript
import React, { useState } from 'react';

function ControlledForm() {
  const [value, setValue] = useState('');

  const handleChange = (e) => {
    setValue(e.target.value.toUpperCase()); // Example of controlling the data
  };

  return (
    <form>
      <input type="text" value={value} onChange={handleChange} />
      <p>Current value: {value}</p>
    </form>
  );
}
```

**Uncontrolled Component:**

```javascript
import React, { useRef } from 'react';

function UncontrolledForm() {
  const inputRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    alert(`Input value: ${inputRef.current.value}`);
  };

  return (
    <form onSubmit={handleSubmit}>
      <input type="text" ref={inputRef} />
      <button type="submit">Submit</button>
    </form>
  );
}
```

---

### 7. How would you design a secure routing system for an enterprise application with different user roles?

**Verbal Answer:**

Designing a secure routing system for an enterprise app involves several layers of protection. Here's the modern approach using **TanStack Router**:

1.  **Authentication & Typed Router Context:** First, you authenticate the user via an HttpOnly session cookie (BFF pattern) and expose the auth state (`isAuthenticated`, `roles`) into TanStack Router using `createRootRouteWithContext<RouterContext>()`. Every route guard receives strongly typed `context.auth` without relying on ad-hoc globals.

2.  **Pathless Layout Guards (`beforeLoad`):** Instead of rendering a wrapper component that mounts first and redirects inside an effect (causing UI flash), TanStack Router runs `beforeLoad` **before** child loaders or components ever execute. Placing protected screens under a pathless layout route (e.g., `src/routes/_authenticated.tsx`) guards the entire subtree cleanly while keeping `/_authenticated` out of the public URL.

3.  **Role-Based Access Control (RBAC):** Inside `beforeLoad`, check both authentication and required roles. If unauthenticated, `throw redirect({ to: '/login', search: { redirectTo: location.href }, replace: true })`. If authenticated but lacking the required role (e.g., `'admin'`), `throw redirect({ to: '/unauthorized', replace: true })`. Using `replace: true` ensures the Back button doesn't trap users in a redirect loop.

4.  **Nested Role Subtrees:** You can nest further pathless guards—for example, `src/routes/_authenticated/_admin.tsx` for admin-only views—so access rules remain declarative, composable, and co-located with the file-based route tree.

5.  **Server-Side Authorization:** It's crucial to remember that client-side routing is for UI/UX purposes only. You **must** also enforce authentication and authorization checks on your backend API. The client can always be manipulated, so your API must verify the session and user roles on every request before returning data or performing mutations.

**Supporting Code Snippet (TanStack Router):**

```tsx
// src/routes/__root.tsx
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router';

export interface RouterContext {
  auth: {
    isAuthenticated: boolean;
    roles: string[];
  };
}

export const Route = createRootRouteWithContext<RouterContext>()({
  component: () => <Outlet />,
});

// src/routes/_authenticated.tsx (guards all child routes in /_authenticated/*)
import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: ({ context, location }) => {
    if (!context.auth.isAuthenticated) {
      throw redirect({
        to: '/login',
        search: { redirectTo: location.href },
        replace: true,
      });
    }
  },
  component: () => <Outlet />,
});

// src/routes/_authenticated/_admin.tsx (nested RBAC guard for admin-only routes)
export const AdminLayoutRoute = createFileRoute('/_authenticated/_admin')({
  beforeLoad: ({ context }) => {
    if (!context.auth.roles.includes('admin')) {
      throw redirect({ to: '/unauthorized', replace: true });
    }
  },
  component: () => <Outlet />,
});
```

---

### 8. What is the Virtual DOM and how does it work?

**Verbal Answer:**

The Virtual DOM (VDOM) is a programming concept where a virtual representation of a UI is kept in memory and synced with the "real" DOM. It's a key part of what makes React and other modern JavaScript frameworks performant.

Here's how it works:

1.  **Representation:** The Virtual DOM is a lightweight JavaScript object that is a copy of the real DOM. It has all the same properties as the real DOM elements, but it can be created and manipulated much more quickly because it's not attached to the browser's rendering engine.

2.  **State Change:** When the state of a component changes (e.g., a user clicks a button and `setState` is called), React creates a *new* Virtual DOM tree.

3.  **Diffing:** React then compares this new Virtual DOM tree with the previous one. This process is called "diffing" or "reconciliation." React uses a highly efficient diffing algorithm to find the minimal number of changes that need to be made to the real DOM.

4.  **Batching Updates:** React batches these changes together and then updates the real DOM in a single, efficient operation. This is much faster than manipulating the real DOM directly for every single state change, as direct DOM manipulation is slow and can cause performance bottlenecks.

By using the Virtual DOM, React abstracts away the direct manipulation of the DOM, allowing developers to write declarative code that describes what the UI *should* look like for a given state, and React takes care of updating the real DOM in the most efficient way possible.

---

### 9. Describe a scenario where you would use `react-hook-form` with `zod` for form validation.

**Verbal Answer:**

`react-hook-form` is a library for managing forms in React, and `zod` is a TypeScript-first schema declaration and validation library. They work together beautifully to create robust and type-safe forms.

**Scenario:** Imagine you are building a user registration form for a SaaS platform. The form has fields for `email`, `password`, and `confirmPassword`.

Here's how you would use `react-hook-form` and `zod`:

1.  **Define the Schema with Zod:** First, you would use `zod` to define the shape of your form data and the validation rules. This schema serves as the single source of truth for your validation logic. You can define rules like:
    *   `email` must be a valid email address.
    *   `password` must be at least 8 characters long.
    *   `confirmPassword` must match the `password`.

2.  **Integrate with `react-hook-form`:** You would then use the `@hookform/resolvers/zod` package to connect your `zod` schema with `react-hook-form`. You pass the schema to the `useForm` hook.

3.  **Build the Form:** You build your form component as you normally would with `react-hook-form`, using the `register` function to connect your inputs to the form state and `formState.errors` to display validation messages.

**Benefits of this approach:**

-   **Type Safety:** Because `zod` is TypeScript-first, the data you get from the form is automatically typed according to your schema. This gives you great autocompletion and helps prevent bugs.
-   **Declarative Validation:** Your validation rules are declared in a clear and concise way in the `zod` schema, separate from your component's rendering logic.
-   **Performance:** `react-hook-form` is very performant because it uses an uncontrolled component approach by default, which minimizes re-renders.
-   **Server-Side Validation:** You can reuse the same `zod` schema on your backend (e.g., in a Node.js server) to validate the data on the server side, ensuring consistency and security.

**Supporting Code Snippet:**

```typescript
import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

// 1. Define the Zod schema
const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  confirmPassword: z.string(),
}).refine(data => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'], // path of error
});

type FormData = z.infer<typeof schema>;

function RegistrationForm() {
  // 2. Integrate with react-hook-form
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = (data: FormData) => {
    console.log(data);
  };

  // 3. Build the form
  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <input {...register('email')} placeholder="Email" />
      {errors.email && <p>{errors.email.message}</p>}

      <input {...register('password')} type="password" placeholder="Password" />
      {errors.password && <p>{errors.password.message}</p>}

      <input {...register('confirmPassword')} type="password" placeholder="Confirm Password" />
      {errors.confirmPassword && <p>{errors.confirmPassword.message}</p>}

      <button type="submit">Register</button>
    </form>
  );
}
```

---

### 10. What are some performance optimization techniques for a large React application?

**Verbal Answer:**

Optimizing a large React application is crucial for a good user experience. Here are some key techniques:

1.  **Memoization:**
    *   **`React.memo`:** Wrap components that render the same output given the same props in `React.memo` to prevent unnecessary re-renders.
    *   **`useMemo`:** Memoize the result of expensive calculations.
    *   **`useCallback`:** Memoize callback functions that are passed to child components.

2.  **Code Splitting:** Use `React.lazy` and `Suspense` to split your code into smaller chunks. This allows you to load code on demand for different routes or components, reducing the initial bundle size and improving the initial load time.

3.  **Windowing / Virtualization:** For long lists or large tables, use a library like `react-window` or `react-virtualized`. These libraries only render the items that are currently visible in the viewport, which can dramatically improve performance for lists with thousands of items.

4.  **State Management Optimization:**
    *   **Colocate State:** Keep state as close as possible to where it's needed. Don't put everything in a global store if it's only used by a small part of your application.
    *   **Use Selectors:** When using a state management library like Redux, use selectors (e.g., with `reselect`) to compute derived data and prevent components from re-rendering if the data they care about hasn't changed.

5.  **Bundle Size Analysis:** Use tools like `webpack-bundle-analyzer` to analyze your bundle and identify large dependencies that you might be able to replace with smaller alternatives or remove entirely.

6.  **Efficient Data Fetching:** Use a library like TanStack Query to handle caching, background refetching, and prevent redundant API calls.

7.  **Use `useTransition` and `useDeferredValue`:** For non-urgent UI updates, use these React 18 features to keep your application responsive to user input while rendering new content in the background.

8.  **Optimize Images:** Compress and resize images, and use modern formats like WebP. Use lazy loading for images that are off-screen.

By applying these techniques, you can significantly improve the performance and responsiveness of a large-scale React application.
