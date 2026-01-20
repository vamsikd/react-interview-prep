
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

**Supporting Code Snippet:**

Here is a simplified example of a virtualized grid using a custom hook for the virtualization logic.

```typescript
import React, { useState, useCallback, useMemo } from 'react';

// Custom hook for virtualization
const useVirtualization = (itemCount, itemHeight, containerHeight) => {
  const [scrollTop, setScrollTop] = useState(0);

  const startIndex = Math.floor(scrollTop / itemHeight);
  const endIndex = Math.min(
    itemCount - 1,
    Math.floor((scrollTop + containerHeight) / itemHeight)
  );

  const visibleItems = useMemo(() => {
    const items = [];
    for (let i = startIndex; i <= endIndex; i++) {
      items.push({
        index: i,
        style: {
          position: 'absolute',
          top: `${i * itemHeight}px`,
          width: '100%',
          height: `${itemHeight}px`,
        },
      });
    }
    return items;
  }, [startIndex, endIndex, itemHeight]);

  const handleScroll = (e) => {
    setScrollTop(e.currentTarget.scrollTop);
  };

  return { visibleItems, handleScroll };
};

const DataGrid = ({ data, columns, itemHeight, containerHeight }) => {
  const { visibleItems, handleScroll } = useVirtualization(
    data.length,
    itemHeight,
    containerHeight
  );

  const Row = React.memo(({ item, style }) => {
    return (
      <div style={style}>
        {columns.map((column) => (
          <div key={column.key}>{item[column.key]}</div>
        ))}
      </div>
    );
  });

  return (
    <div
      style={{ height: `${containerHeight}px`, overflowY: 'auto' }}
      onScroll={handleScroll}
    >
      <div
        style={{
          position: 'relative',
          height: `${data.length * itemHeight}px`,
        }}
      >
        {visibleItems.map(({ index, style }) => (
          <Row key={index} item={data[index]} style={style} />
        ))}
      </div>
    </div>
  );
};

// Example Usage
const MyLargeTable = () => {
    const largeData = useMemo(() => Array.from({ length: 10000 }, (_, i) => ({ id: i, name: `User ${i}` })), []);
    const columns = useMemo(() => [{ key: 'id', name: 'ID' }, { key: 'name', name: 'Name' }], []);

    return <DataGrid data={largeData} columns={columns} itemHeight={30} containerHeight={500} />
}
```

---

### 52. How do you test a custom hook in React?

**Verbal Answer:**

Testing a custom hook is a bit different from testing a component because a hook can't be rendered on its own. You need to test it within the context of a component. The recommended way to do this is with the `@testing-library/react-hooks` library, which provides a `renderHook` function.

The `renderHook` function allows you to render a hook in isolation and test its return values and any updates to them. It returns a `result` object that contains the current value of your hook.

Here's the general process:
1.  Import `renderHook` from `@testing-library/react-hooks` and `act` from `react-dom/test-utils`.
2.  Call `renderHook` with a callback function that calls your custom hook.
3.  Use the `result.current` property to access the hook's return value.
4.  If your hook has any asynchronous updates, you can use `waitForNextUpdate` to wait for them to complete.
5.  If you need to trigger an update, you can wrap it in an `act` call.

This approach allows you to test the logic of your custom hook in isolation, without needing to create a dummy component just for testing.

**Supporting Code Snippet:**

```typescript
import { renderHook, act } from '@testing-library/react-hooks';
import { useCounter } from './useCounter'; // A simple custom hook

describe('useCounter', () => {
  it('should increment the counter', () => {
    const { result } = renderHook(() => useCounter());

    act(() => {
      result.current.increment();
    });

    expect(result.current.count).toBe(1);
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

**Supporting Code Snippet:**

```typescript
import { useQuery, useQueries } from '@tanstack/react-query';
import axios from 'axios';

const fetchUser = async () => {
  const { data } = await axios.get('/api/user');
  return data;
};

const fetchPosts = async (userId) => {
  const { data } = await axios.get(`/api/posts?userId=${userId}`);
  return data;
};

const fetchComments = async (postId) => {
  const { data } = await axios.get(`/api/comments?postId=${postId}`);
  return data;
};

function UserDashboard() {
  const { data: user } = useQuery({ queryKey: ['user'], queryFn: fetchUser });
  const userId = user?.id;

  const { data: posts } = useQuery({
    queryKey: ['posts', userId],
    queryFn: () => fetchPosts(userId),
    enabled: !!userId, // Only run this query when userId is available
  });
  const postIds = posts?.map(post => post.id);

  const commentQueries = useQueries({
    queries: (postIds ?? []).map(postId => {
      return {
        queryKey: ['comments', postId],
        queryFn: () => fetchComments(postId),
        enabled: !!postIds, // Only run when postIds are available
      }
    })
  })

  return (
    <div>
      {user && <h1>{user.name}'s Dashboard</h1>}
      {posts && (
        <div>
          <h2>Posts</h2>
          {posts.map(post => (
            <div key={post.id}>
              <h3>{post.title}</h3>
              {/* Find the corresponding comment query for this post */}
              {commentQueries.find(q => q.queryKey[1] === post.id)?.data?.map(comment => (
                <p key={comment.id}>{comment.body}</p>
              ))}
            </div>
          ))}
        </div>
      )}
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

### 55. What are some advanced features of Zod that you find useful?

**Verbal Answer:**

Zod is a powerful validation library, and it has some advanced features that are very useful in complex applications.

- **`refine` and `superRefine`:** These allow you to add custom validation logic that depends on multiple fields. For example, you can use `refine` to check if a `password` and `confirmPassword` field match. `superRefine` is a more powerful version that gives you more control over the error messages.
- **`transform`:** This allows you to transform the data after it has been validated. For example, you could use `transform` to convert a string to a number or to create a new object from the validated data.
- **`merge`:** You can use `merge` to combine two schemas into a new schema. This is useful for creating variations of a base schema.
- **`discriminatedUnion`:** This is a powerful feature for validating objects that can have different shapes based on a "discriminator" field. For example, you could have an `event` object that has different properties depending on the `eventType`.
- **`preprocess`:** This allows you to modify the data *before* it's validated. For example, you could use `preprocess` to trim whitespace from a string or to convert an empty string to `undefined`.

These features make Zod a very flexible and powerful tool for data validation, both on the client and the server.

**Supporting Code Snippet:**

```typescript
import { z } from 'zod';

const UserSchema = z.object({
  name: z.string(),
  email: z.string().email(),
});

const UserWithPasswordSchema = UserSchema.merge(z.object({
  password: z.string().min(8),
}));

const TransformedSchema = z.string().transform((val) => val.length);

const RefinedSchema = z.object({
  password: z.string(),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});
```

---

### 56. How would you implement a "load more" button with TanStack Query?

**Verbal Answer:**

Implementing a "load more" button with TanStack Query is a common use case for infinite scrolling. The `useInfiniteQuery` hook is designed specifically for this purpose.

Here's how it works:
1.  You use `useInfiniteQuery` instead of `useQuery`.
2.  In your query function, you receive a `pageParam` that you can use to fetch the correct page of data.
3.  You need to provide a `getNextPageParam` function that tells TanStack Query how to get the `pageParam` for the next page. This function receives the last page of data and should return the next page number or `undefined` if there are no more pages.
4.  The `useInfiniteQuery` hook returns a `fetchNextPage` function that you can call to fetch the next page of data. You would typically call this function when the user clicks a "load more" button.
5.  The `data` returned by the hook is an object that contains a `pages` array. Each item in the `pages` array is a page of data.

This approach makes it easy to implement infinite scrolling in a declarative way, and TanStack Query handles all the complexity of managing the pages of data and the loading states.

**Supporting Code Snippet:**

```typescript
import { useInfiniteQuery } from '@tanstack/react-query';
import axios from 'axios';

const fetchProjects = async ({ pageParam = 1 }) => {
  const { data } = await axios.get(`/api/projects?page=${pageParam}`);
  return data;
};

function Projects() {
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ['projects'],
    queryFn: fetchProjects,
    getNextPageParam: (lastPage, pages) => lastPage.nextPage,
  });

  return (
    <div>
      {data.pages.map((page) => (
        <React.Fragment key={page.nextPage}>
          {page.projects.map((project) => (
            <p key={project.id}>{project.name}</p>
          ))}
        </React.Fragment>
      ))}
      <button
        onClick={() => fetchNextPage()}
        disabled={!hasNextPage || isFetchingNextPage}
      >
        {isFetchingNextPage
          ? 'Loading more...'
          : hasNextPage
          ? 'Load More'
          : 'Nothing more to load'}
      </button>
    </div>
  );
}
```

---

### 57. What is the difference between `push` and `replace` in React Router?

**Verbal Answer:**

In React Router, both `push` and `replace` are used for navigation, but they have a key difference in how they affect the browser's history stack.

- **`push`:** When you use `push`, you are adding a new entry to the history stack. This is the most common type of navigation. When the user clicks the back button, they will go back to the previous page.

- **`replace`:** When you use `replace`, you are replacing the current entry in the history stack. This means that when the user clicks the back button, they will not go back to the page they were just on. Instead, they will go back to the page before that.

You would use `replace` in situations where you don't want the user to be able to go back to the current page. For example:
- After a user logs in, you might want to `replace` the login page with the dashboard. You don't want the user to be able to click the back button and go back to the login page.
- If you have a multi-step form, you might want to `replace` the current step with the next step.

In most cases, you will use `push`. You should only use `replace` when you have a specific reason to modify the history stack.

**Supporting Code Snippet:**

```javascript
import { useNavigate } from 'react-router-dom';

function Login() {
  const navigate = useNavigate();

  const handleLogin = () => {
    // After login, replace the /login route with /dashboard
    navigate('/dashboard', { replace: true });
  };

  return <button onClick={handleLogin}>Log In</button>;
}

function SomeOtherComponent() {
    const navigate = useNavigate();

    const handleClick = () => {
        // Navigate to /some-page and add it to the history
        navigate('/some-page');
    }

    return <button onClick={handleClick}>Go to some page</button>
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
