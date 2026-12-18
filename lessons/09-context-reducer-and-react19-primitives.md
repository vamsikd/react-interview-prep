---
title: Scaling Built-In React: useReducer, Context & React 19.2 Primitives
subtitle: Completing React fundamentals with structured state, Context optimization, Activity, Transitions, Actions, and useSyncExternalStore
track: fundamentals
area: React Fundamentals
readMinutes: 8
relatedQuestions: 1, 5, 33, 36, 62, 63, 71, 73, 80, 86, 90
---

## 1. The Problems That Close Out Core React

Once you master `useState`, `props`, events-up, `useRef`, `useEffect`, and memoization, real apps introduce four scaling challenges that React solves **out of the box** before you reach for third-party libraries:

### Problem A: Too Many Interdependent `useState` Calls → `useReducer`
When one user action must update 3–4 related state fields atomically (e.g., a multi-step checkout or state machine), `useReducer` centralizes all transitions into a pure, testable `(state, action) => nextState` function.

### Problem B: Prop Drilling Through Deep Trees → Context API (Split State & Dispatch)
Passing `theme`, `locale`, or `authUser` through 5 intermediate components pollutes every component signature. React Context teleports values to any descendant—and in **React 19**, you render `<ThemeContext value={...}>` directly without `.Provider`.
* **Performance Rule:** Always **split State Context and Dispatch Context** so buttons that only dispatch actions never re-render when state changes!

### Problem C: Slow Inputs, Async Forms & Hidden Tabs → Modern React 19 / 19.2 Primitives

| Challenge | Modern Built-In Primitive | How It Helps |
| :--- | :--- | :--- |
| Heavy list/tab render lags user typing | `useTransition` / `useDeferredValue` | Marks heavy updates low-priority so urgent keystrokes stay instant |
| Form submit pending/error/optimistic UI | `useActionState` + `useOptimistic` + `useFormStatus` | Replaces manual `isLoading`/`error` boilerplate cleanly |
| Hiding a tab destroys draft state (or leaks effects with `display: none`) | **`<Activity mode="visible" \| "hidden">`** *(React 19.2)* | Preserves DOM & state while automatically unmounting/pausing effects |
| Subscribing to browser/external store safely in Concurrent Mode | `useSyncExternalStore` | Prevents UI "tearing" and SSR hydration mismatches |
| Accessible SSR-safe IDs (`htmlFor` / `aria-labelledby`) | `useId` | Generates identical IDs on server and client |

```tsx
import { Activity, createContext, useContext, useReducer, useState, type Dispatch, type ReactNode } from 'react';

type FilterAction = { type: 'SET_QUERY'; value: string } | { type: 'RESET' };
interface FilterState { query: string }

function filterReducer(state: FilterState, action: FilterAction): FilterState {
  switch (action.type) {
    case 'SET_QUERY':
      return { query: action.value };
    case 'RESET':
      return { query: '' };
  }
}

// Split State & Dispatch contexts to prevent unnecessary re-renders!
const FilterStateCtx = createContext<FilterState>({ query: '' });
const FilterDispatchCtx = createContext<Dispatch<FilterAction>>(() => {});

export function FilterProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(filterReducer, { query: '' });
  return (
    <FilterStateCtx value={state}>
      <FilterDispatchCtx value={dispatch}>{children}</FilterDispatchCtx>
    </FilterStateCtx>
  );
}

// Action-only component: NEVER re-renders when `state.query` changes!
function ResetButton() {
  const dispatch = useContext(FilterDispatchCtx);
  return <button type="button" onClick={() => dispatch({ type: 'RESET' })}>Reset</button>;
}

export function TabbedWorkspace() {
  const [tab, setTab] = useState<'filters' | 'summary'>('filters');
  return (
    <FilterProvider>
      <button type="button" onClick={() => setTab('filters')}>Filters</button>
      <button type="button" onClick={() => setTab('summary')}>Summary</button>

      {/* React 19.2 Activity preserves filter state when switching tabs */}
      <Activity mode={tab === 'filters' ? 'visible' : 'hidden'}>
        <ResetButton />
      </Activity>
    </FilterProvider>
  );
}
```

---

## 2. You've Completed Part 1 (React 19.2 Fundamentals)!

You now have the entire mental model of React—from `document.getElementById('root')` all the way to React 19.2 concurrency and `<Activity />`.

**Why Part 2 (Ecosystem Libraries) Exists:** React is intentionally a **UI library**, not a full enterprise framework. Real-world SaaS & banking apps still need **type safety**, **multi-page URL routing**, **server-state caching**, **complex global state**, **high-speed schema-validated forms**, **resilient HTTP auth**, **headless tables**, **design systems**, and **automated testing**.

**Next Lesson (Part 2 Begins) →** **TypeScript with React** — locking down props, events, generics, and discriminated unions.
