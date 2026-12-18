
# Interview Questions: React & Modern JavaScript (71-80)

---

### 71. What are React Server Components (RSCs), and how do they differ from traditional Server-Side Rendering (SSR)? Explain a scenario where you would choose RSCs over SSR for a specific part of your application.

**Verbal Answer:**

React Server Components (RSCs) are a new architecture in React that allows components to run exclusively on the server. This is fundamentally different from traditional Server-Side Rendering (SSR).

The key difference is that **SSR renders a component on the server to produce initial HTML**, but the component's code (including its JavaScript) is still sent to the client so it can become interactive through a process called hydration. With SSR, you pay the cost of sending the component's JavaScript to the client and the cost of hydration.

**React Server Components, on the other hand, run *only* on the server.** Their code is never sent to the client, and they don't have state or lifecycle hooks like `useState` or `useEffect`. They produce a serialized, virtual DOM format that is streamed to the client and merged with the work of client components.

Here's a breakdown of the differences:
-   **JavaScript Bundle Size:** RSCs have zero impact on the client-side JavaScript bundle size, which is their biggest advantage. SSR components still contribute to the bundle.
-   **Interactivity:** RSCs cannot be interactive. They can't have state or event listeners. To make a UI interactive, you must use a "Client Component" (which is just a normal React component) inside an RSC.
-   **Data Fetching:** RSCs can fetch data directly on the server, using `async/await` right in the component. This simplifies data fetching logic and allows direct access to server-side resources like databases or internal APIs without exposing them to the client.
-   **Environment:** RSCs run in a Node.js or edge environment, while SSR components run on both the server (initially) and the client (during hydration and subsequent updates).

**Scenario for choosing RSCs over SSR:**

Imagine you are building a product detail page for an e-commerce site. The main product information (name, description, price, images) is fetched from a database and doesn't need to be interactive. Below that, you have a "Customer Reviews" section that is also read-only.

-   **Without RSCs (SSR approach):** You would fetch the data on the server, render the HTML, and send it to the client. However, the JavaScript for the product info and reviews components would still be downloaded and parsed by the client, even though they are not interactive.
-   **With RSCs:** You would make the main page component a Server Component. It could directly `await` the database query for the product details and reviews. Since this component and its data-fetching code never ship to the client, you save a significant amount of JavaScript. For the interactive parts, like an "Add to Cart" button, you would create a separate Client Component (`<AddToCartButton />`) and use it within your RSC. This gives you the best of both worlds: the zero-bundle-size benefit of static sites for the non-interactive parts and the full interactivity of a SPA for the parts that need it.

---

### 72. Explain the purpose of the `satisfies` operator in TypeScript. Provide a practical React example where using `satisfies` improves type safety and developer experience without changing the underlying type of an object.

**Verbal Answer:**

The `satisfies` operator, introduced in TypeScript 4.9, is a powerful tool for validating that an expression matches a certain type **without changing the resulting type of that expression**.

Before `satisfies`, if you wanted to ensure an object conformed to a type, you would typically use a type annotation (e.g., `const myObject: MyType = ...`). The problem with this is that the type of `myObject` becomes `MyType`, and TypeScript "forgets" the more specific, inferred type of the object literal.

The `satisfies` operator solves this. It allows you to have your cake and eat it too: you can validate that your object is compatible with a broader type while preserving its specific, inferred type.

This is incredibly useful in React for configuration objects or theme objects. For example, you might have a `theme` object with specific color values. You want to ensure this object has all the required properties of a `Theme` type (like `primary` and `secondary` colors), but you also want to retain the specific string literal types of your colors (e.g., `'#FF5733'` instead of just `string`) so you can use them elsewhere with full type inference.

Using `satisfies` gives you both:
1.  **Validation:** It throws an error if the object doesn't conform to the `Theme` type.
2.  **Inference:** It preserves the specific types of the object's properties, improving autocompletion and type safety in the rest of your app.

**Supporting Code Snippet:**

```typescript
import React from 'react';

// Define a broad type for our theme
type Theme = {
  colors: Record<string, string>;
  spacing: Record<string, number>;
};

// --- The OLD way (loses specific types) ---
const oldTheme: Theme = {
  colors: {
    primary: '#007bff',
    secondary: '#6c757d',
  },
  spacing: {
    small: 8,
    medium: 16,
  },
};
// Problem: typeof oldTheme.colors.primary is just `string`, not `'#007bff'`.

// --- The NEW way (with `satisfies`) ---
const newTheme = {
  colors: {
    primary: '#007bff',
    secondary: '#6c757d',
  },
  spacing: {
    small: 8,
    medium: 16,
  },
} satisfies Theme; // Validate against Theme but keep the inferred type

// Now, we get the best of both worlds:
// 1. Validation: If we forget `spacing`, TypeScript will error here.
// 2. Inference: The type of `newTheme.colors.primary` is `'#007bff'`, not `string`.

// A React component that benefits from the specific inferred type
const Button = ({ color }: { color: keyof typeof newTheme.colors }) => {
  const style = {
    backgroundColor: newTheme.colors[color],
    // ... other styles
  };
  return <button style={style}>Click me</button>;
};

const App = () => {
  return (
    <div>
      {/* This works and is type-safe. `color` can only be 'primary' or 'secondary'. */}
      <Button color="primary" />
      {/* If we used `oldTheme`, this would be less safe, as `keyof` would be `string`. */}
    </div>
  );
};
```

---

### 73. What is `useTransition`? Explain how it helps in keeping the UI responsive and provide a code example of a feature (like a search input that filters a large list) that would benefit from it.

**Verbal Answer:**

`useTransition` is a hook introduced in React 18 that allows you to mark certain state updates as "transitions." This tells React that these updates are not urgent and can be interrupted if a more urgent update (like typing in an input) comes in. Its primary purpose is to keep the user interface responsive and prevent it from freezing during expensive re-renders.

The hook returns two values:
1.  `isPending`: A boolean that tells you whether the transition is currently in progress. You can use this to show a loading spinner or provide other visual feedback.
2.  `startTransition`: A function that you wrap your non-urgent state update in.

A classic use case is a search input that filters a very large list of items. Without `useTransition`, every keystroke would trigger an immediate re-render of the large list. If the list is big enough, this can be slow and cause the input to feel laggy or frozen because the main thread is blocked by the rendering work.

By wrapping the state update that filters the list in `startTransition`, you are telling React: "The most important thing is to keep the input field responsive. Update the list when you have a chance, but don't block the user from typing."

This allows React to prioritize the urgent update (updating the input field's value) and handle the non-urgent transition (re-rendering the filtered list) concurrently. The UI remains snappy, and you can use the `isPending` flag to show a loading indicator to the user while the list is being filtered in the background.

**Supporting Code Snippet:**

```typescript
import React, { useState, useTransition } from 'react';

// Assume this is a very large array of items
const allItems = Array.from({ length: 20000 }, (_, i) => `Item ${i + 1}`);

const FilterableList = () => {
  const [isPending, startTransition] = useTransition();
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredItems, setFilteredItems] = useState(allItems);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // The input value update is urgent and happens immediately
    setSearchTerm(e.target.value);

    // The list filtering is a "transition" and can be interrupted
    startTransition(() => {
      setFilteredItems(
        allItems.filter(item =>
          item.toLowerCase().includes(e.target.value.toLowerCase())
        )
      );
    });
  };

  return (
    <div>
      <input
        type="text"
        value={searchTerm}
        onChange={handleInputChange}
        placeholder="Search a very long list..."
      />
      {isPending && <p>Filtering list...</p>}
      <ul style={{ opacity: isPending ? 0.5 : 1 }}>
        {filteredItems.map(item => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
};
```

---

### 74. Scenario: In a financial application, you are using TanStack Table to display a large, sortable, and filterable list of transactions. You need to add column-level filtering inputs in the table header. How would you implement this feature using TanStack Table's API?

**Verbal Answer:**

This is a perfect use case for TanStack Table, as its headless nature gives you complete control over rendering, including adding custom UI like filter inputs into the table header.

Here's the step-by-step implementation:

1.  **Manage Column Filter State:** First, we need to manage the state for our column filters. TanStack Table can do this for us. We'll use the `useState` hook to create a `columnFilters` state variable and pass it to the `useReactTable` hook's `state` option. We also need to provide the `onColumnFiltersChange` updater function so the table can manage the state.

2.  **Enable Column Filtering:** We need to import the `getFilteredRowModel` function from TanStack Table and add it to the `useReactTable` hook's options. This enables the filtering functionality.

3.  **Render Filter Inputs in the Header:** The core of the solution is to render an input element within each header cell. In the `thead` mapping, for each `header` object, we can check `header.column.getCanFilter()`. If true, we can render a custom filter component.

4.  **Create a Reusable Filter Component:** It's best practice to create a dedicated `Filter` component that takes the `column` object as a prop. This component will:
    *   Get the current filter value using `column.getFilterValue()`.
    *   Get the function to update the filter value using `column.setFilterValue()`.
    *   Render an `<input>` element, binding its `value` and `onChange` event to these functions from the column API. Using a debounced input for performance is also a great idea here to avoid triggering re-filters on every single keystroke.

This approach cleanly integrates column filtering directly into the table header. TanStack Table's API provides all the necessary state and functions, and we just need to wire them up to our custom input components.

**Supporting Code Snippet:**

```typescript
import React, { useState, useEffect } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  flexRender,
  Column,
} from '@tanstack/react-table';

// A debounced input component for better performance
const DebouncedInput = ({ value: initialValue, onChange, debounce = 500, ...props }) => {
  const [value, setValue] = useState(initialValue);

  useEffect(() => {
    setValue(initialValue);
  }, [initialValue]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      onChange(value);
    }, debounce);

    return () => clearTimeout(timeout);
  }, [value]);

  return <input {...props} value={value} onChange={e => setValue(e.target.value)} />;
};

// The filter component to be rendered in the header
const Filter = ({ column }: { column: Column<any, any> }) => {
  const columnFilterValue = column.getFilterValue();

  return (
    <DebouncedInput
      type="text"
      value={(columnFilterValue ?? '') as string}
      onChange={value => column.setFilterValue(value)}
      placeholder={`Search...`}
    />
  );
};

const TransactionTable = ({ data, columns }) => {
  const [columnFilters, setColumnFilters] = useState([]);

  const table = useReactTable({
    data,
    columns,
    state: {
      columnFilters,
    },
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(), // Enable filtering
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <table>
      <thead>
        {table.getHeaderGroups().map(headerGroup => (
          <tr key={headerGroup.id}>
            {headerGroup.headers.map(header => (
              <th key={header.id} colSpan={header.colSpan}>
                <div>
                  {flexRender(header.column.columnDef.header, header.getContext())}
                </div>
                {/* Render the filter component if the column can be filtered */}
                {header.column.getCanFilter() ? (
                  <div>
                    <Filter column={header.column} />
                  </div>
                ) : null}
              </th>
            ))}
          </tr>
        ))}
      </thead>
      {/* ...tbody rendering... */}
    </table>
  );
};
```

---

### 75. How would you approach unit testing and integration testing for a modern React application built with TanStack Router, Redux Toolkit, and TanStack Query? Describe the tools you would use (e.g., Vitest, React Testing Library) and how you would handle mocking for API calls and routing.

**Verbal Answer:**

Testing a modern React stack requires a strategy that can handle components, state management, routing, and asynchronous data fetching in isolation (unit tests) and together (integration tests). My preferred toolset is **Vitest** as the test runner and **React Testing Library (RTL)** for rendering and interacting with components.

**Overall Strategy:**
The philosophy of RTL is to test components the way a user would interact with them. I would focus on testing behavior, not implementation details.

**1. Unit Testing Simple/Presentational Components:**
For components that just receive props and render UI, the tests are straightforward. I'd use RTL's `render` function, and then use queries like `getByRole`, `getByText`, etc., to assert that the component renders correctly based on the props it receives.

**2. Testing Components with Hooks (Redux & TanStack Router):**
When a component is connected to Redux or TanStack Router, you can't test it in complete isolation. You need to provide the necessary context.
*   **TanStack Router:** For components that use `<Link>`, `useNavigate`, `Route.useParams()`, or `Route.useSearch()`, I'd create an isolated router instance using `createMemoryHistory({ initialEntries: ['/accounts/42'] })` and `createRouter({ routeTree, history, context })`, then render `<RouterProvider router={router} />` inside my test helper. Because TanStack Router loads routes asynchronously, I'd `await router.load()` (or use RTL's `findBy...` queries) to assert on the rendered screen and verify navigation transitions cleanly without a real browser URL bar.
*   **Redux Toolkit:** For components connected to Redux, I'd create a reusable `renderWithProviders` test utility. This function would wrap the component in a Redux `<Provider>` with a real Redux store created specifically for the test. I can pass a `preloadedState` to this function to test the component with different initial store states.

**3. Testing Asynchronous Code (TanStack Query & API Calls):**
This is the most complex part. The key is to mock the API calls so you're not making real network requests in your tests.
*   **Mocking Library:** I would use **Mock Service Worker (MSW)**. MSW is powerful because it intercepts requests at the network level, meaning my components and hooks (like TanStack Query) don't even know they're being mocked. This is far superior to mocking `fetch` or `axios` directly.
*   **Test Flow:** In my test file, I'd define MSW handlers for the specific API endpoints my component will call. The test would then render the component (using `renderWithProviders` if needed). I'd use RTL's `findBy...` queries, which automatically wait for the UI to update, to assert that the loading state disappears and the data from my mock handler is rendered correctly. For TanStack Query, I'd also wrap my component in a `QueryClientProvider` with a fresh `QueryClient` (with `retry: false`) for each test to ensure tests are isolated.

**Integration Testing:**
For integration tests, I'd assemble a full page or feature (e.g., a login form that redirects on success) and test the entire flow. The setup is the same (using TanStack Router's `createMemoryHistory` + `RouterProvider`, a Redux provider, a fresh `QueryClient`, and MSW), and the test asserts the end-to-end behavior. For example: "When the user fills out the form and clicks submit, an API call is made, and upon a successful response, `router.state.location.pathname` updates to `/dashboard` and the dashboard heading appears."

This multi-layered approach, using RTL, Vitest, and MSW, allows for robust and maintainable testing of all aspects of a modern React application.

---

### 76. What is "tree shaking" and how does it work in the context of a modern JavaScript bundler like Vite or Webpack? What steps can you take as a developer to ensure your code is as "shakeable" as possible to reduce bundle size?

**Verbal Answer:**

Tree shaking is a dead code elimination process used by modern JavaScript bundlers like Webpack and Vite. The term is a metaphor: imagine your application and its dependencies are a tree. Each branch and leaf is a piece of code. Tree shaking "shakes" this tree to make the "dead" or unused leaves (code) fall off, resulting in a smaller, more optimized final bundle.

**How it Works:**
Tree shaking relies on the static structure of **ES Modules** (the `import` and `export` syntax). Because `import` and `export` statements are static (you can't dynamically create them in an `if` block, for example), the bundler can analyze the entire dependency graph of your application at build time.

The process generally involves two steps:
1.  **Marking:** The bundler goes through all the files, identifies all the code that is exported, and then figures out which of those exports are actually imported and used in other parts of the application. It marks all the unused exports as "dead."
2.  **Sweeping:** During the final bundling and minification process (often using a tool like Terser), the code that was marked as "dead" is completely removed from the output file.

**How to Write "Shakeable" Code:**

As a developer, you can write your code in a way that makes it easier for the bundler to perform tree shaking effectively.

1.  **Use ES Modules:** This is the most important step. Always use `import` and `export` syntax. Avoid using CommonJS (`require`/`module.exports`), as its dynamic nature makes static analysis much harder.

2.  **Avoid Side Effects in Modules:** A side effect is when a module does something just by being imported, rather than by one of its exports being called (e.g., modifying a global variable, adding a CSS rule, etc.). Bundlers have a hard time determining if a module with side effects is safe to remove, because even if none of its exports are used, the side effect itself might be necessary. If you have a module with side effects (like a polyfill or a global stylesheet), you should explicitly mark it in your `package.json` using the `"sideEffects": ["./path/to/file.css"]` property.

3.  **Prefer Named Exports:** When you can, prefer named exports (`export const myFunc = ...`) over default exports (`export default myFunc`). While modern bundlers can often tree-shake default exports, named exports are generally more explicit and can be easier for the bundler to analyze. It also helps you import only what you need (`import { myFunc } from './utils'`) instead of the entire module.

4.  **Be Mindful of Library Imports:** When using utility libraries like Lodash, import specific functions directly to help the bundler. For example, use `import debounce from 'lodash/debounce'` instead of `import { debounce } from 'lodash'`. The former only brings in the code for `debounce`, while the latter might pull in the entire library if it's not configured correctly for tree shaking.

By following these practices, you help the bundler do its job, which leads to smaller bundle sizes and better application performance.

---

### 77. Real-world Scenario: Your SaaS application has a feature that allows users to export large datasets as a CSV file. This operation can take a long time and block the main thread, freezing the UI. How would you implement this feature in a non-blocking way, providing feedback to the user, without using a server-side solution?

**Verbal Answer:**

This is a classic problem of a long-running, CPU-intensive task on the client-side. The key to solving this without a server is to move the work off the main thread using a **Web Worker**.

A Web Worker is a JavaScript script that runs in the background on a separate thread. This means it can perform heavy computations without blocking the main thread, so the UI remains fully responsive.

Here's my implementation plan:

1.  **Create a Web Worker Script:** I would create a separate JavaScript file, for example, `csv.worker.js`. This script will listen for messages from the main thread. When it receives the large dataset, it will be responsible for converting the JSON data into a CSV string. This is the heavy lifting that we want to move off the main thread. Once the CSV string is generated, the worker will post a message back to the main thread containing the result.

2.  **Initiate from the React Component:** In my React component, when the user clicks the "Export CSV" button, I would:
    *   Instantiate the worker: `const worker = new Worker('./csv.worker.js');`
    *   Show some loading feedback to the user, for example, by setting a state variable `isExporting` to `true`.
    *   Send the large dataset to the worker using `worker.postMessage(largeDataset);`.

3.  **Listen for Results:** I would set up an `onmessage` event listener on the worker instance. When the worker finishes its job and sends the CSV string back, this listener will fire. Inside the listener, I would:
    *   Take the resulting CSV string.
    *   Create a `Blob` from the string with the type `text/csv`.
    *   Create a temporary URL for the Blob using `URL.createObjectURL()`.
    *   Create a temporary `<a>` element, set its `href` to the object URL, set the `download` attribute to the desired filename (e.g., `export.csv`), and programmatically click it to trigger the browser's download prompt.
    *   Clean up by revoking the object URL using `URL.revokeObjectURL()` and terminating the worker with `worker.terminate()` to free up resources.
    *   Finally, set `isExporting` back to `false` to hide the loading feedback.

4.  **Error Handling:** I would also add an `onerror` listener to the worker to catch any errors that might occur during the CSV generation and display an appropriate message to the user.

This approach ensures a smooth user experience. The user can continue to interact with the application while the export is being prepared in the background, and they receive clear feedback throughout the process.

---

### 78. Explain the concept of "atomic design" as a methodology for structuring a React component library. Describe the different levels (atoms, molecules, organisms, etc.) and how this approach promotes reusability and consistency.

**Verbal Answer:**

Atomic design is a methodology for creating design systems and component libraries, conceptualized by Brad Frost. It uses an analogy from chemistry to break down user interfaces into smaller, simpler parts, and then progressively combines them to build larger, more complex structures. This approach is excellent for building React component libraries because it promotes reusability, consistency, and a clear separation of concerns.

The five levels of atomic design are:

1.  **Atoms:** These are the fundamental building blocks of the UI. They cannot be broken down any further. In React, these are your most basic components, like a `<Button>`, an `<Input>`, a `<Label>`, or an icon. They often map directly to individual HTML tags and don't have any state of their own.

2.  **Molecules:** Molecules are groups of atoms bonded together to form a simple, reusable unit that serves a specific purpose. For example, a search form molecule might consist of a `<Label>` atom, an `<Input>` atom, and a `<Button>` atom. It encapsulates a single, simple piece of functionality.

3.  **Organisms:** Organisms are more complex UI components created by combining molecules and/or atoms. They represent a distinct section of an interface. A good example is a site header or a navigation bar. It might be composed of a logo molecule (an image atom), a primary navigation molecule (a list of link atoms), and a search form molecule.

4.  **Templates:** Templates are page-level objects that place organisms into a layout. They focus on the structure and layout of a page, acting as a wireframe. At this stage, you use placeholder content instead of real data. For example, a "Product Page Template" would define where the product image gallery organism, the product details organism, and the customer reviews organism will be placed.

5.  **Pages:** Pages are specific instances of templates where the placeholder content is replaced with real, representative content. This is the most concrete level, and it's what the user will actually see and interact with. This stage is crucial for testing the design system against real-world data and scenarios.

**How it Promotes Reusability and Consistency:**
By building from the bottom up, you ensure that your fundamental building blocks (atoms) are highly reusable. Because complex organisms are built from the same set of atoms and molecules, the design remains incredibly consistent. A `<Button>` atom will look and behave the same whether it's in a search form molecule or a modal organism. This structured approach makes the component library easier to understand, maintain, and scale.

---

### 79. Coding Challenge: Create a `useIntersectionObserver` custom hook. This hook should take a ref to an element and a callback function. The callback should be invoked when the element enters or leaves the viewport. It should also accept options for the `IntersectionObserver` (like `root`, `rootMargin`, and `threshold`).

**Verbal Answer:**

This is a great practical hook for implementing features like infinite scrolling or lazy-loading images. The `IntersectionObserver` API is the modern, performant way to detect when an element is visible, and encapsulating it in a custom hook is the idiomatic React way to use it.

Here's the plan for the `useIntersectionObserver` hook:
1.  The hook will accept an options object containing the `ref` of the element to observe, the `callback` to fire, and the standard `IntersectionObserver` options (`root`, `rootMargin`, `threshold`).
2.  We'll use a `useEffect` hook to create and manage the observer instance. The effect will re-run if any of the options change.
3.  Inside the `useEffect`, we'll first check if the `ref.current` element exists. If it doesn't, we do nothing.
4.  We'll create a new `IntersectionObserver` instance. The observer's callback will receive a list of `entries`. We'll loop through the entries and invoke our hook's `callback` function, passing the entry to it so the consumer can know if the element is intersecting, its ratio, etc.
5.  After creating the observer, we'll call `observer.observe(ref.current)` to start observing the element.
6.  Crucially, the `useEffect` must return a cleanup function. This function will call `observer.disconnect()` to stop observing when the component unmounts or the dependencies change. This prevents memory leaks.

This hook provides a clean, declarative API for using the `IntersectionObserver`, hiding the imperative setup and cleanup logic from the component that uses it.

**Supporting Code Snippet:**

```typescript
import { useEffect, RefObject } from 'react';

interface ObserverOptions extends IntersectionObserverInit {
  ref: RefObject<Element>;
  callback: (entry: IntersectionObserverEntry) => void;
}

export function useIntersectionObserver({
  ref,
  callback,
  root = null,
  rootMargin = '0px',
  threshold = 0,
}: ObserverOptions) {
  useEffect(() => {
    const element = ref.current;

    // Ensure the element exists before trying to observe it
    if (!element) {
      return;
    }

    const observerCallback: IntersectionObserverCallback = (entries) => {
      // The API gives an array of entries, but we are only observing one element
      const [entry] = entries;
      if (entry) {
        callback(entry);
      }
    };

    const observer = new IntersectionObserver(observerCallback, {
      root,
      rootMargin,
      threshold,
    });

    observer.observe(element);

    // Cleanup function to disconnect the observer
    return () => {
      observer.disconnect();
    };
  }, [ref, callback, root, rootMargin, threshold]); // Re-create the observer if options change
}

// Example Usage: Lazy-loading an image
const LazyImage = ({ src, alt }) => {
  const [isVisible, setIsVisible] = useState(false);
  const imageRef = React.useRef<HTMLImageElement>(null);

  useIntersectionObserver({
    ref: imageRef,
    callback: (entry) => {
      // When the image is intersecting (visible), set isVisible to true
      if (entry.isIntersecting) {
        setIsVisible(true);
      }
    },
    // Only trigger the callback once
    threshold: 0.1,
  });

  return (
    <img
      ref={imageRef}
      src={isVisible ? src : 'placeholder.jpg'} // Load the real image when visible
      alt={alt}
      style={{ minHeight: '300px', backgroundColor: '#eee' }}
    />
  );
};
```

---

### 80. Coding Challenge: Implement a simple "Toast" notification system. You should have a `ToastProvider` that manages the state of all toasts and a `useToasts` hook that allows any component to add a new toast. The toasts should automatically disappear after a few seconds.

**Verbal Answer:**

This is a fantastic problem that combines context, providers, hooks, and state management.

Here's my architectural plan:
1.  **`ToastProvider`:** This will be the heart of the system.
    *   It will use `useState` to manage an array of toast objects. Each toast object will have a unique `id`, a `message`, and maybe a `type` (e.g., 'success', 'error').
    *   It will expose a function, `addToast`, that can be called from anywhere in the app to add a new toast to the state array. When a toast is added, this function will also use `setTimeout` to automatically remove that same toast from the array after a certain delay (e.g., 3 seconds).
    *   It will use a React Context to provide the `toasts` array and the `addToast` function to its children.

2.  **`useToasts` Hook:** This will be a simple custom hook that just consumes the context provided by `ToastProvider` and returns the `addToast` function. This provides a clean and convenient API for components to trigger toasts without needing to know about the context itself.

3.  **Rendering the Toasts:** The `ToastProvider` itself will be responsible for rendering the visible toast components. It will read the `toasts` from its own state, map over them, and render a `Toast` component for each one, usually in a portal so they can be displayed in a fixed position (e.g., top-right corner) outside the normal DOM flow.

This architecture effectively decouples the toast-triggering logic from the toast-rendering and state-management logic. Any component can easily show a toast, and the `ToastProvider` handles all the complexity of managing and rendering them.

**Supporting Code Snippet:**

```typescript
import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface Toast {
  id: number;
  message: string;
  type: 'success' | 'error';
}

interface ToastContextType {
  addToast: (message: string, type: Toast['type']) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((message: string, type: Toast['type']) => {
    const id = Date.now();
    setToasts(prevToasts => [...prevToasts, { id, message, type }]);

    // Automatically remove the toast after 3 seconds
    setTimeout(() => {
      setToasts(prevToasts => prevToasts.filter(toast => toast.id !== id));
    }, 3000);
  }, []);

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      {/* Render toasts in a portal */}
      {createPortal(
        <div className="toast-container">
          {toasts.map(toast => (
            <div key={toast.id} className={`toast ${toast.type}`}>
              {toast.message}
            </div>
          ))}
        </div>,
        document.body
      )}
    </ToastContext.Provider>
  );
};

// The custom hook to access the addToast function
export const useToasts = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToasts must be used within a ToastProvider');
  }
  return context;
};

// Example Usage:
// In your main App.tsx
// <ToastProvider>
//   <MyComponent />
// </ToastProvider>

function MyComponent() {
  const { addToast } = useToasts();

  const handleSuccessClick = () => {
    addToast('Profile saved successfully!', 'success');
  };

  const handleErrorClick = () => {
    addToast('Failed to save profile.', 'error');
  };

  return (
    <div>
      <button onClick={handleSuccessClick}>Show Success Toast</button>
      <button onClick={handleErrorClick}>Show Error Toast</button>
    </div>
  );
}
```
