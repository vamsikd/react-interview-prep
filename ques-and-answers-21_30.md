
# Interview Questions: React & Modern JavaScript (21-30)

---

### 21. What is the difference between `localStorage`, `sessionStorage`, and cookies?

**Verbal Answer:**

`localStorage`, `sessionStorage`, and cookies are all ways to store data on the client-side, but they have different use cases, limitations, and security implications.

-   **`localStorage`:**
    *   **Persistence:** Stores data with no expiration date. The data will persist even after the browser window is closed and reopened.
    *   **Storage Limit:** Around 5-10MB per domain, depending on the browser.
    *   **Accessibility:** Accessible from any window or tab from the same origin.
    *   **Use Case:** Good for storing user preferences or data that needs to be available across sessions.

-   **`sessionStorage`:**
    *   **Persistence:** Stores data for only one session. The data is cleared when the tab or window is closed.
    *   **Storage Limit:** Around 5-10MB per domain.
    *   **Accessibility:** Accessible only within the same tab or window that it was set in.
    *   **Use Case:** Good for storing temporary data that is relevant to the current session, like form data that you don't want to lose on a page refresh.

-   **Cookies:**
    *   **Persistence:** Can have an expiration date. If no expiration date is set, it behaves like a session cookie.
    *   **Storage Limit:** Much smaller, around 4KB per cookie.
    *   **Accessibility:** Sent with every HTTP request to the server. This can impact performance if you store a lot of data in cookies.
    *   **Use Case:** Primarily used for authentication and tracking user sessions. Because they are sent with every request, they are the standard way to manage sessions with a server.

**Security:**

-   `localStorage` and `sessionStorage` are accessible via JavaScript, which makes them vulnerable to Cross-Site Scripting (XSS) attacks. If an attacker can run JavaScript on your site, they can read the data in `localStorage`.
-   Cookies can be made more secure by using the `HttpOnly` flag, which prevents them from being accessed by JavaScript. This makes them a better choice for storing sensitive information like session tokens.

---

### 22. Explain the concept of state management design for a large enterprise application. What are the pros and cons of different approaches?

**Verbal Answer:**

State management in a large enterprise application is about how you organize, store, and access the data that your application needs to function. There are several approaches, each with its own trade-offs.

**1. Global State Management (e.g., Redux, Zustand):**

-   **Description:** You have a single, centralized store for your entire application's state. Components can subscribe to changes in the store and dispatch actions to update the state.
-   **Pros:**
    *   **Single Source of Truth:** Makes it easy to reason about the state of your application.
    *   **Predictable State Changes:** Actions and reducers make state changes predictable and traceable.
    *   **Good for Complex State:** Excellent for managing complex, shared state that is needed by many parts of the application.
-   **Cons:**
    *   **Boilerplate:** Can involve a lot of boilerplate code, although libraries like Redux Toolkit have reduced this.
    *   **Can be Overkill:** For simple applications, a global store can be more complex than necessary.

**2. Server State Management (e.g., TanStack Query, SWR):**

-   **Description:** You treat the state that comes from your server as a separate concern. These libraries handle caching, refetching, and synchronization of server state.
-   **Pros:**
    *   **Simplified Data Fetching:** Dramatically simplifies data fetching logic.
    *   **Improved Performance:** Caching and background refetching make the application feel faster.
    *   **Reduces Global State:** You don't need to store server state in your global client-side store.
-   **Cons:**
    *   **Not for Client-Side State:** These libraries are not designed for managing purely client-side state (like the state of a modal).

**3. Local Component State (`useState`, `useReducer`):**

-   **Description:** You keep state within the components that need it. This is the simplest form of state management.
-   **Pros:**
    *   **Simple and Easy:** Very easy to use for simple cases.
    *   **Colocation:** State is located with the component that uses it, which can make it easier to understand.
-   **Cons:**
    *   **Prop Drilling:** Can lead to prop drilling if you need to share state between components that are far apart in the component tree.

**4. Context API:**

-   **Description:** Allows you to share state with a tree of components without prop drilling.
-   **Pros:**
    *   **Avoids Prop Drilling:** Solves the prop drilling problem for sharing state.
    *   **Built into React:** No need for external libraries.
-   **Cons:**
    *   **Performance:** Can cause performance issues if the context value changes frequently, as all components that consume the context will re-render.

**Recommended Approach for an Enterprise App:**

For a large enterprise application, you would typically use a **combination** of these approaches:

-   **TanStack Query** for managing all server state.
-   **Zustand or Redux Toolkit** for managing global client-side state that is shared across the application (e.g., user settings, theme).
-   **`useState` and `useReducer`** for managing local component state that is not needed anywhere else.
-   **Context API** for sharing state within a specific part of the component tree, where a global store would be overkill.

---

### 23. What is the Event Loop in JavaScript?

**Verbal Answer:**

The Event Loop is a fundamental concept in JavaScript that allows it to be non-blocking and handle asynchronous operations, even though it is a single-threaded language.

Here's how it works:

1.  **The Call Stack:** This is where JavaScript keeps track of the functions that are currently being executed. When a function is called, it is pushed onto the stack. When the function returns, it is popped off the stack.

2.  **The Web APIs / Node.js APIs:** When you call an asynchronous function (like `setTimeout`, a `fetch` request, or a DOM event), it is handed off to the browser's Web APIs (or Node.js APIs). These APIs run outside of the JavaScript engine and can handle multiple operations at once.

3.  **The Callback Queue (or Task Queue):** When the asynchronous operation is complete, the callback function associated with it is placed in the Callback Queue.

4.  **The Event Loop:** The Event Loop is a process that constantly checks if the Call Stack is empty. If the Call Stack is empty, it takes the first callback from the Callback Queue and pushes it onto the Call Stack to be executed.

**Microtasks and Macrotasks:**

To make things a bit more complex, there are actually two queues: the **Microtask Queue** and the **Macrotask Queue** (or just Task Queue).

-   **Microtasks:** Include things like `Promise.then()`, `await`, and `queueMicrotask()`. Microtasks are executed after the current task is finished and before the next macrotask begins.
-   **Macrotasks:** Include things like `setTimeout`, `setInterval`, and I/O operations.

The Event Loop will always process all of the microtasks in the Microtask Queue before it processes the next macrotask from the Macrotask Queue. This is why `Promise.then()` will always execute before `setTimeout` with a delay of 0.

Understanding the Event Loop is crucial for writing correct and performant asynchronous code in JavaScript.

---

### 24. How would you approach component design for a large, reusable component library?

**Verbal Answer:**

Building a reusable component library requires a focus on flexibility, consistency, and developer experience.

1.  **Atomic Design Principles:** I would start with the principles of Atomic Design. This means breaking down the UI into its smallest parts:
    *   **Atoms:** The basic building blocks, like buttons, inputs, and labels.
    *   **Molecules:** Combinations of atoms, like a search form (an input and a button).
    *   **Organisms:** More complex components made up of molecules, like a header or a sidebar.
    *   **Templates and Pages:** The overall layout and structure of the application.

2.  **Clear API and Props:** Each component should have a clear and well-documented API. The props should be designed to be as flexible as possible, allowing consumers to customize the component's behavior and appearance.
    *   **Use TypeScript:** Use TypeScript to define the props for each component. This provides type safety and autocompletion.
    *   **Composition over Configuration:** Favor composition over configuration. Instead of having a lot of boolean props to control the component's behavior, allow consumers to pass in other components as props.

3.  **Styling:**
    *   **CSS-in-JS or Utility-First:** Choose a styling solution that allows for easy customization. A CSS-in-JS library like `styled-components` or a utility-first framework like Tailwind CSS are good choices.
    *   **Theming:** Provide a theming mechanism that allows consumers to easily change the colors, fonts, and spacing of the components to match their own brand.

4.  **Accessibility:** All components should be accessible out of the box. This means following WAI-ARIA standards, providing keyboard navigation, and ensuring good color contrast.

5.  **Documentation:** Good documentation is crucial. I would use a tool like Storybook to create a living style guide for the component library. Storybook allows you to develop and test components in isolation and provides a great way to document their props and usage.

6.  **Testing:** Each component should have a comprehensive set of tests, including unit tests, integration tests, and visual regression tests.

---

### 25. What are React.lazy and Suspense, and how can you improve performance by splitting routes?

**Verbal Answer:**

`React.lazy` and `Suspense` are two features that work together to enable code-splitting in a React application in a very declarative way. This is one of the most effective methods for improving initial page load performance.

**The Problem:** By default, bundlers like Webpack create a single JavaScript file containing all the code for your entire application. As your app grows, this bundle can become very large, and the user has to download the entire app just to see the first page, which can be slow.

**The Solution: Code-Splitting**

The idea is to split that large bundle into smaller "chunks" that can be loaded on demand. Route-based code-splitting is the most common and impactful strategy.

1.  **`React.lazy()`**: This is a function that lets you render a dynamically imported component as a regular component. It takes one argument: a function that must call a dynamic `import()`. The dynamic import returns a Promise that resolves to a module with a `default` export containing the React component. `React.lazy` handles this promise for you, loading the component's code chunk when it's first needed.

2.  **`<Suspense>`**: A lazy-loaded component's code might take some time to load over the network. The `<Suspense>` component is required to wrap a lazy component. It has a `fallback` prop that accepts any React elements (like a loading spinner or a simple message) that you want to display while the lazy component's code is being fetched.

**How to Implement for Routes:**

The best place to implement code-splitting is at the route level. When a user navigates to a new page, they are already expecting a small loading delay, which makes it a perfect time to fetch the code for that page.

With **TanStack Router**, route-level code splitting goes one step further than manual `React.lazy()` wrappers. Enabling `autoCodeSplitting: true` in `@tanstack/router-plugin/vite` automatically splits every route's `component`, `pendingComponent`, and `errorComponent` into separate lazy chunks while keeping the route's critical `loader` and `validateSearch` logic ready to execute immediately—so data fetching and JS chunk downloading happen in parallel instead of creating a waterfall. For heavy sub-widgets *inside* a route (such as a charting library or PDF viewer), you still pair `React.lazy()` with `<Suspense fallback={...}>`.

**Supporting Code Snippet (TanStack Router `autoCodeSplitting` + Component `React.lazy`):**

```tsx
// 1. vite.config.ts — automatic route-level code splitting
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { tanstackRouter } from '@tanstack/router-plugin/vite';

export default defineConfig({
  plugins: [
    tanstackRouter({ target: 'react', autoCodeSplitting: true }),
    react(),
  ],
});

// 2. src/routes/dashboard.tsx — route chunk is split automatically by the plugin
import { Suspense, lazy } from 'react';
import { createFileRoute } from '@tanstack/react-router';

// Heavy widget inside the route is still split on demand with React.lazy + Suspense
const PortfolioChart = lazy(() => import('../components/PortfolioChart'));

export const Route = createFileRoute('/dashboard')({
  pendingComponent: () => <div>Loading dashboard...</div>,
  component: DashboardPage,
});

function DashboardPage() {
  return (
    <section>
      <h1>Dashboard</h1>
      <Suspense fallback={<div>Loading chart...</div>}>
        <PortfolioChart />
      </Suspense>
    </section>
  );
}
```

---

### 26. Real-world Scenario: You have a SaaS platform with a complex dashboard that is slow to load. What steps would you take to diagnose and fix the performance issues?

**Verbal Answer:**

Diagnosing and fixing performance issues in a complex dashboard requires a systematic approach.

1.  **Measure First:** The first step is to measure the performance of the dashboard to identify the bottlenecks. I would use the following tools:
    *   **Lighthouse:** Run a Lighthouse audit in Chrome DevTools to get a high-level overview of the performance issues (e.g., First Contentful Paint, Time to Interactive).
    *   **React DevTools Profiler:** Use the React DevTools Profiler to identify which components are rendering too often or taking a long time to render.
    *   **Webpack Bundle Analyzer:** Use this tool to analyze the size of the JavaScript bundle and identify any large dependencies that could be contributing to the slow load time.
    *   **Network Tab:** Use the Network tab in Chrome DevTools to check for slow API requests or large assets.

2.  **Common Bottlenecks and Solutions:**

    *   **Large Bundle Size:**
        *   **Code Splitting:** Use `React.lazy` and `Suspense` to split the code for different parts of the dashboard into separate chunks. This way, the user only downloads the code they need for the initial view.
        *   **Tree Shaking:** Ensure that tree shaking is working correctly to remove unused code.
        *   **Optimize Dependencies:** Look for large dependencies in the bundle and see if they can be replaced with smaller alternatives.

    *   **Slow API Requests:**
        *   **Caching:** Use a library like TanStack Query to cache API responses and avoid redundant requests.
        *   **Pagination/Infinite Scrolling:** If the dashboard is displaying a large amount of data, use pagination or infinite scrolling to only fetch the data that is needed for the current view.
        *   **Backend Optimization:** Work with the backend team to optimize the performance of the API endpoints.

    *   **Unnecessary Re-renders:**
        *   **Memoization:** Use `React.memo`, `useMemo`, and `useCallback` to prevent unnecessary re-renders of components.
        *   **State Colocation:** Make sure that state is located as close as possible to the components that use it to avoid cascading re-renders.

    *   **Long Lists:**
        *   **Virtualization:** If the dashboard has long lists or tables, use a library like `react-window` to only render the items that are visible in the viewport.

3.  **Iterate and Measure Again:** After implementing a fix, I would measure the performance again to see if it has improved. Performance optimization is an iterative process, and it's important to continuously monitor and improve the performance of the application.

---

### 27. What is Axios and why might you choose it over the native `fetch` API?

**Verbal Answer:**

Axios is a popular JavaScript library for making HTTP requests from the browser or Node.js. While the native `fetch` API is built into modern browsers and is very capable, there are several reasons why you might choose to use Axios:

1.  **Browser Compatibility:** Axios works in older browsers (like IE11) that do not support the `fetch` API. If you need to support older browsers, Axios is a good choice.

2.  **Automatic JSON Transformation:** Axios automatically stringifies your data when you send it in a request and parses the JSON response for you. With `fetch`, you have to do this manually (`JSON.stringify()` for the body and `response.json()` for the response).

3.  **Error Handling:** Axios handles HTTP errors by rejecting the promise for any status code outside of the 2xx range. With `fetch`, the promise is only rejected for network errors. You have to check the `response.ok` property to see if the request was successful.

4.  **Interceptors:** Axios has the concept of interceptors, which allow you to run code before a request is sent or after a response is received. This is very useful for things like adding authentication tokens to requests, logging, or global error handling.

5.  **Request Timeouts:** Axios makes it easy to set a timeout for a request. With `fetch`, you have to implement this yourself using `AbortController`.

6.  **Progress Monitoring:** Axios provides support for monitoring the progress of requests, which is useful for things like file uploads.

While `fetch` is a great, low-level API, Axios provides a more convenient and feature-rich interface for making HTTP requests, which can lead to cleaner and more maintainable code.

**Supporting Code Snippet:**

**Fetch:**

```javascript
fetch('https://api.example.com/users')
  .then(response => {
    if (!response.ok) {
      throw new Error('Network response was not ok');
    }
    return response.json();
  })
  .then(data => console.log(data))
  .catch(error => console.error('Error:', error));
```

**Axios:**

```javascript
import axios from 'axios';

axios.get('https://api.example.com/users')
  .then(response => console.log(response.data))
  .catch(error => console.error('Error:', error));
```

---

### 28. Tricky Question: What is the difference between a React Element and a React Component?

**Verbal Answer:**

This is a great question that gets to the heart of how React works. The distinction is subtle but important.

-   **A React Element** is a plain JavaScript object that describes what you want to see on the screen. It's a lightweight description of a DOM node or another component. For example, `<h1>Hello</h1>` written in JSX is compiled into a React Element like this:

    ```javascript
    React.createElement('h1', null, 'Hello');
    ```

    React Elements are immutable. You can't change them after they are created. When the state of your application changes, you create a new tree of React Elements.

-   **A React Component** is a function or a class that accepts props and returns a React Element. Components are the building blocks of a React application. They can have their own state and lifecycle methods (or hooks).

**The relationship between them:**

A component is like a blueprint or a factory for creating elements. When you use a component in your code (e.g., `<MyComponent />`), you are not actually using the component itself. You are creating a React Element that tells React to render an instance of that component.

So, to summarize:

-   **Element:** An object describing a DOM node or a component.
-   **Component:** A function or class that creates elements.

You can think of it like this: a component is the recipe, and an element is the cake that is baked from that recipe.

---

### 29. Coding Challenge: Write a function that takes a nested object and a path string (e.g., 'a.b.c') and returns the value at that path. If the path is invalid, it should return `undefined`.

**Verbal Answer:**

This is a common utility function that is often found in libraries like Lodash (as `_.get`). Here's how you could implement it:

1.  The function will take two arguments: the `object` and the `path` string.
2.  First, it will split the `path` string by the dot (`.`) to get an array of keys.
3.  Then, it will use a loop or a `reduce` function to iterate over the keys and traverse the object.
4.  In each iteration, it will try to access the next key in the object. If at any point the value is `null` or `undefined`, it should stop and return `undefined`.
5.  If the loop completes successfully, it will return the final value.

**Supporting Code Snippet:**

```javascript
function get(obj, path) {
  // Split the path into an array of keys
  const keys = path.split('.');

  // Use reduce to traverse the object
  let result = obj;
  for (const key of keys) {
    // Check if the current value is an object
    if (result === null || typeof result !== 'object') {
      return undefined;
    }
    // Move to the next level
    result = result[key];
  }

  return result;
}

// Example usage:
const obj = {
  a: {
    b: {
      c: 123,
    },
  },
};

console.log(get(obj, 'a.b.c')); // 123
console.log(get(obj, 'a.b'));   // { c: 123 }
console.log(get(obj, 'a.x.y')); // undefined
```

---

### 30. What are the pros and cons of using TypeScript with React?

**Verbal Answer:**

Using TypeScript with React has become very popular, and for good reason. But it's important to understand the trade-offs.

**Pros:**

1.  **Type Safety:** This is the biggest benefit. TypeScript catches a whole class of bugs at compile time, before your code even runs. This includes things like typos in prop names, passing the wrong type of data to a component, and accessing properties that don't exist.

2.  **Improved Developer Experience:**
    *   **Autocompletion:** Your code editor can provide much better autocompletion for props, state, and component APIs.
    *   **Refactoring:** TypeScript makes it much easier and safer to refactor your code. If you change the shape of a prop, TypeScript will tell you all the places where you need to update it.
    *   **Self-documenting Code:** The types themselves serve as a form of documentation for your components.

3.  **Better for Large Teams and Codebases:** In a large application with many developers, TypeScript can help ensure consistency and prevent bugs.

**Cons:**

1.  **Learning Curve:** There is a learning curve to TypeScript. You need to learn the syntax and how to properly type your components, props, and state.

2.  **Increased Boilerplate:** Sometimes, you have to write more code to satisfy the type checker. This can feel a bit verbose at times, especially for simple components.

3.  **Integration with Third-Party Libraries:** While most popular libraries have good TypeScript support, you can sometimes run into issues with libraries that are not well-typed.

4.  **Slower Compilation:** The TypeScript compilation step adds a bit of time to your build process.

Overall, for any non-trivial React application, the benefits of using TypeScript far outweigh the cons. The initial learning curve and extra boilerplate are a small price to pay for the increased confidence and maintainability that TypeScript provides.
