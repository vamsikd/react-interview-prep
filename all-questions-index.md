# All Interview Questions

### React & Modern JavaScript (1-10)

1. What are the key new features in React 18, 19, and 19.2 (including React Compiler 1.0), and how do they impact enterprise development?
2. Explain the difference between `useMemo` and `useCallback`. When would you use each?
3. What is the purpose of `useEffect` and what are some common pitfalls?
4. How does TanStack Query (formerly React Query) simplify data fetching and state management?
5. Explain the concept of "prop drilling" and how you can avoid it.
6. What are controlled and uncontrolled components in React?
7. How would you design a secure routing system for an enterprise application with different user roles?
8. What is the Virtual DOM and how does it work?
9. Describe a scenario where you would use `react-hook-form` with `zod` for form validation.
10. What are some performance optimization techniques for a large React application?

### React & Modern JavaScript (11-20)

11. Explain the differences between `rem`, `em`, and `px` in CSS. When would you use each?
12. What are conventions used by Tailwind CSS utility clases for margin, boarders, width/height and padding?
13. What is some Redux Toolkit selection best practices for objects/premitives so that we will have ninimum re-renders od the components?
14. How do you handle API call design in a large enterprise application?
15. What are different ways of creating types from other defined types in TypeScript?
16. What are some of the most common used array functions in latest javascriot with clear examples?
17. How would you implement logging and tracing in a large-scale React application?
18. What is TanStack Table and how does it help in building complex tables?
19. Tricky Question: Why is it generally not recommended to use an index as a `key` when rendering a list of components in React?
20. Coding Challenge: Create a custom hook `useDebounce` that takes a value and a delay and returns the debounced value.

### React & Modern JavaScript (21-30)

21. What is the difference between `localStorage`, `sessionStorage`, and cookies?
22. Explain the concept of state management design for a large enterprise application. What are the pros and cons of different approaches?
23. What is the Event Loop in JavaScript?
24. How would you approach component design for a large, reusable component library?
25. What are React.lazy and Suspense, and how can you improve performance by splitting routes?
26. Real-world Scenario: You have a SaaS platform with a complex dashboard that is slow to load. What steps would you take to diagnose and fix the performance issues?
27. What is Axios and why might you choose it over the native `fetch` API?
28. Tricky Question: What is the difference between a React Element and a React Component?
29. Coding Challenge: Write a function that takes a nested object and a path string (e.g., 'a.b.c') and returns the value at that path. If the path is invalid, it should return `undefined`.
30. What are the pros and cons of using TypeScript with React?

### React & Modern JavaScript (31-40)

31. What is the difference between `useLayoutEffect` and `useEffect`? When would you use `useLayoutEffect`?
32. Explain the concept of "render props" in React. How does it compare to custom hooks?
33. What are `<Activity />` and `useEffectEvent` in React 19.2, and what real enterprise UI problems do they solve?
34. You are building a feature that requires a complex, multi-step form (a wizard). How would you manage the state and validation for this form?
35. What is Suspense for Data Fetching, and how does it compare to a useEffect approach?
36. How can you use the Context API as a state management solution for simple use cases?
37. What is the difference between `redux-thunk` and `redux-saga`? When would you choose one over the other?
38. Tricky Question: Can you explain what "hydration" is in the context of a server-rendered React application?
39. Coding Challenge: Create a custom hook `useClickOutside` that takes a ref and a callback function. The callback should be called when the user clicks outside of the referenced element.
40. Coding Challenge: Implement a simple `Tabs` component with `Tab` and `TabPanel` components. The state of the active tab should be managed by the `Tabs` component.

### React & Modern JavaScript (41-50)

41. What is the difference between Shadow DOM and Virtual DOM?
42. How do you handle accessibility (a11y) in a React application? What are some common tools and best practices?
43. How does passing `ref` to custom components work in React 19 vs. `React.forwardRef` in React 18?
44. Real-world Scenario: You are tasked with building a real-time chat feature in a SaaS application. What technologies and architectural patterns would you use?
45. What are higher-order components (HOCs)? How do they compare to custom hooks and render props?
46. How does TanStack Router handle route matching, dynamic parameters, and nested rendering?
47. What is the purpose of `useImperativeHandle`? Provide a use case.
48. Tricky Question: If you call `setState` multiple times in a single function, does React re-render the component for each call? Explain why or why not.
49. Coding Challenge: Create a custom hook `useLocalStorage` that mimics the `useState` hook but persists the state in `localStorage`.
50. Coding Challenge: Implement a simple "infinite scroll" component that fetches more data as the user scrolls to the bottom of the list.

### React & Modern JavaScript (51-60)

51. How would you design a performant and scalable data grid component in React from scratch, and what are the key considerations for handling large datasets?
52. How do you test a custom hook in React?
53. You are tasked with building a feature that requires fetching data from multiple dependent API endpoints (e.g., fetch user, then use user ID to fetch posts, then use post IDs to fetch comments). How would you handle this complex data fetching and caching scenario using TanStack Query in a performant and maintainable way?
54. Explain the concept of "Islands Architecture" in the context of web development.
55. What are the most impactful advanced features of Zod (including Zod v4 updates) for enterprise applications?
56. How would you implement a "load more" button with TanStack Query v5?
57. What is the difference between `push` and `replace` navigation in TanStack Router?
58. Tricky Question: How does React decide when to re-run a `useEffect` hook, and how do you correctly optimize a component that uses it?
59. Coding Challenge: Create a `usePrevious` hook that returns the previous value of a prop or state.
60. Coding Challenge: Implement a `useToggle` hook that provides a boolean state and a function to toggle it.

### React & Modern JavaScript (61-70)

61. (React 18+/TypeScript): Explain the concept of type narrowing in TypeScript and provide a practical example of how you would use it in a React component that handles different types of props.
62. (React 18+/TypeScript): What is the `useId` hook in React 18, and what specific problem does it solve? Provide a code example where `useId` is essential for accessibility and hydration.
63. (Hooks): Tricky Question: You have a `useReducer` hook managing a complex state object. How can you optimize performance to prevent components that only read a small part of the state from re-rendering when an unrelated part of the state changes?
64. (External Libraries/Scenario): Scenario: You are building a settings page where a user can update their profile. The form has several fields, and you need to provide real-time validation as the user types. The "Save" button should only be enabled if the entire form is valid. How would you implement this using `react-hook-form` and `zod`?
65. (Modern SPA Patterns): From a security perspective, what are the most critical vulnerabilities to be aware of in a modern Single Page Application (SPA), and what are the best practices in a React application to mitigate them? (Focus on XSS and CSRF).
66. (Performance Optimization): Explain the "Cost of Abstraction" in React. Give an example of a common React pattern that can lead to performance issues if not used carefully, and describe how to mitigate it.
67. (Real-world SaaS Scenario): Real-world Scenario: You are working on a SaaS platform where users can build custom dashboards by adding and arranging various widgets. How would you architect the state management for the dashboard layout and the individual state of each widget, ensuring it's performant and scalable?
68. (Best Practices/Coding Scenario): What is the difference between composition and inheritance in React, and why is composition generally preferred? Provide a code example of solving a problem with a Higher-Order Component (an inheritance-like pattern) and then refactoring it to use a custom hook (a composition-based pattern).
69. (Coding Challenge): Create a generic and type-safe `useFetch` custom hook using TypeScript. It should handle loading, error, and data states. It should also accept a URL and optional request options.
70. (Coding Challenge): Implement a `TreeView` component in React. The component should take a nested data structure and render it as a collapsible tree. The state of which nodes are open or closed should be managed within the component.

### React & Modern JavaScript (71-80)

71. (React 18+/TypeScript): What are React Server Components (RSCs), and how do they differ from traditional Server-Side Rendering (SSR)? Explain a scenario where you would choose RSCs over SSR for a specific part of your application.
72. (React 18+/TypeScript): Explain the purpose of the `satisfies` operator in TypeScript. Provide a practical React example where using `satisfies` improves type safety and developer experience without changing the underlying type of an object.
73. (Hooks): What is `useTransition`? Explain how it helps in keeping the UI responsive and provide a code example of a feature (like a search input that filters a large list) that would benefit from it.
74. (External Libraries/Scenario): Scenario: In a financial application, you are using TanStack Table to display a large, sortable, and filterable list of transactions. You need to add column-level filtering inputs in the table header. How would you implement this feature using TanStack Table's API?
75. (Modern SPA Patterns/Unit Testing): How would you approach unit testing and integration testing for a modern React application built with TanStack Router, Redux Toolkit, and TanStack Query? Describe the tools you would use (e.g., Vitest, React Testing Library) and how you would handle mocking for API calls and routing.
76. (Performance Optimization): What is "tree shaking" and how does it work in the context of a modern JavaScript bundler like Vite or Webpack? What steps can you take as a developer to ensure your code is as "shakeable" as possible to reduce bundle size?
77. (Real-world SaaS Scenario): Real-world Scenario: Your SaaS application has a feature that allows users to export large datasets as a CSV file. This operation can take a long time and block the main thread, freezing the UI. How would you implement this feature in a non-blocking way, providing feedback to the user, without using a server-side solution?
78. (Best Practices/Coding Scenario): Explain the concept of "atomic design" as a methodology for structuring a React component library. Describe the different levels (atoms, molecules, organisms, etc.) and how this approach promotes reusability and consistency.
79. (Coding Challenge): Create a `useIntersectionObserver` custom hook. This hook should take a ref to an element and a callback function. The callback should be invoked when the element enters or leaves the viewport. It should also accept options for the `IntersectionObserver` (like `root`, `rootMargin`, and `threshold`).
80. (Coding Challenge): Implement a simple "Toast" notification system. You should have a `ToastProvider` that manages the state of all toasts and a `useToasts` hook that allows any component to add a new toast. The toasts should automatically disappear after a few seconds.

### Late-2026 Modern React, Enterprise SaaS & Banking (81-90)

81. (React 19.2 / Compiler): How does React Compiler 1.0 work, how does it change `useMemo`, `useCallback`, and `React.memo`, and what Rules of React violations cause it to bail out?
82. (External Libraries / Design System): Scenario: How would you architect a multi-tenant enterprise design system using Tailwind CSS v4 and shadcn/ui?
83. (External Libraries / Routing): Scenario: How does TanStack Router achieve 100% end-to-end type safety (routes, params, and Zod search params), and how do you integrate its loaders with TanStack Query v5 in an enterprise app?
84. (External Libraries / Axios Auth): Scenario: How do you implement an Axios response interceptor for JWT token refresh when 5 concurrent API requests fail with `401 Unauthorized` simultaneously?
85. (Security / Banking SaaS): Real-world Scenario: In a regulated banking/finance SaaS SPA, how do you design authentication and browser security (OAuth 2.0 + PKCE, BFF pattern, and CSP)?
86. (Hooks / Concurrency): Tricky Question: Explain `useSyncExternalStore` and `useDeferredValue` vs. `useTransition`. Why is `useSyncExternalStore` required for external stores in concurrent React?
87. (Modern SPA Patterns / Resilience): How do you design granular Error Boundaries and recovery flows in a React 19 + TanStack Query enterprise application?
88. (Real-world Scenario / Banking & Finance): What frontend engineering pitfalls must you handle when building money-transfer or financial ledger UIs?
89. (Coding Challenge): Implement a reusable, type-safe `createSingleFlightRefresh` utility that deduplicates concurrent async token refreshes and retries queued callers.
90. (Coding Challenge): Build an accessible Compound `Modal` component in React 19 using the native `<dialog>` element, Context, `useId`, and `ref` as a prop (no `forwardRef`).

### TanStack Query v5 Enterprise Deep-Dive (91-100)

91. (TanStack Query v5 / Architecture): Scenario: How do you design a scalable Query Key Factory and cache invalidation strategy in a large enterprise application?
92. (TanStack Query v5 / Mutations): Scenario: Compare cache-based optimistic updates (`onMutate` + rollback) vs. UI-based optimistic updates (`variables` / `useMutationState`) in TanStack Query v5. When would you choose each?
93. (TanStack Query v5 / Performance): Explain the exact TanStack Query v5 cache lifecycle (`staleTime` vs. `gcTime`), `isPending` vs. `isLoading` vs. `isFetching`, and how `select` + structural sharing prevent unnecessary re-renders.
94. (TanStack Query v5 / Real-Time): Scenario: How do you integrate real-time WebSocket or Server-Sent Events (SSE) updates with TanStack Query without causing duplicate HTTP refetches?
95. (TanStack Query v5 + TanStack Table): Scenario: How do you wire TanStack Query v5 with TanStack Table v8 for a server-side paginated, sorted, and searchable financial transactions grid—preventing search race conditions and page flicker?
96. (TanStack Query v5 / Resilience): Scenario: In TanStack Query v5, `onError` was removed from `useQuery`. How do you architect global error notifications, smart HTTP retry policies, and background error handling?
97. (TanStack Query v5 / Tricky): Tricky Question: How do you handle `initialData` vs. `placeholderData` in TanStack Query v5, and what subtle caching bug happens if you mix them up?
98. (TanStack Query v5 / Async Jobs): Scenario: How do you implement conditional smart polling (e.g., tracking an async bank wire settlement or report export job) using TanStack Query v5?
99. (Coding Challenge / TanStack Query): Implement a reusable `useOptimisticListMutation` custom hook in TypeScript using TanStack Query v5 that adds an item optimistically to a cached list, handles rollback on error, and reconciles on settle.
100. (Coding Challenge / Testing): Write an isolated Vitest + React Testing Library + MSW test harness for a TanStack Query v5 component that tests loading, success, and error-retry states without leaking cache between tests.
