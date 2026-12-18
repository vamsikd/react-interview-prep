---
title: From React.createElement to Vite & JSX
subtitle: How Vite compiles JSX into React Elements and bootstraps a modern functional App component
track: fundamentals
area: React Fundamentals
readMinutes: 5
relatedQuestions: 8, 28, 30
---

## 1. The Problem From Lesson 01

Writing deeply nested `React.createElement(...)` calls by hand is slow, noisy, and hard to maintain. Developers wanted to write markup that *looks* like HTML while still producing the exact same lightweight JavaScript React Elements.

---

## 2. The Solution: JSX + Vite Compilation

**JSX** is syntactic sugar—not HTML and not a template string. Because browsers cannot execute JSX directly, a build tool like **Vite** (using esbuild/Rollup) compiles JSX into plain JavaScript function calls (`jsx(...)` from `react/jsx-runtime`, the modern equivalent of `React.createElement`).

**What you write (`src/App.tsx`):**

```tsx
export function App() {
  const userName = 'Vamsi';

  return (
    <main className="p-6">
      <h1>Hello, {userName}</h1>
      <p>2 + 2 = {2 + 2}</p>
    </main>
  );
}
```

**What Vite compiles it into for the browser:**

```javascript
import { jsx as _jsx, jsxs as _jsxs } from 'react/jsx-runtime';

export function App() {
  const userName = 'Vamsi';

  return _jsxs('main', {
    className: 'p-6',
    children: [
      _jsxs('h1', { children: ['Hello, ', userName] }),
      _jsxs('p', { children: ['2 + 2 = ', 2 + 2] }),
    ],
  });
}
```

And your entry file (`src/main.tsx`) still does the **exact same DOM boot** from Lesson 01:

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';

const rootEl = document.getElementById('root')!;
createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

---

## 3. Essential JSX Mental Model Rules

| Concept | Rule | Why |
| :--- | :--- | :--- |
| **Single root** | Return one root element or a Fragment `<>...</>` | A JS function can only return one value (`_jsx(...)`). |
| **`className` / `htmlFor`** | Use camelCase DOM property names | `class` and `for` are reserved JavaScript keywords. |
| **Curly braces `{...}`** | Accepts any JavaScript **expression** (ternary, `.map()`, variables) | Statements like `if`/`for` don't produce values inline. |
| **React Component vs Element** | `App` is the function; `<App />` is the Element object `{ type: App, props: {} }` | React calls `App()` during rendering, not you. |

---

## 4. What Breaks Next (The Problem)

Right now, `<App />` renders once and displays static values. If you declare `let count = 0` inside `App()` and increment `count++` inside an `onClick` handler, **nothing updates on the screen** because React has no idea a local variable changed.

**Next Lesson →** Giving functional components memory and reactivity with **`useState`**.
