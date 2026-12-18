---
title: Components & Internal State (useState)
subtitle: Why plain local variables fail to update UI, how useState works, immutability, and automatic batching
track: fundamentals
area: React Fundamentals
readMinutes: 6
relatedQuestions: 6, 48
---

## 1. The Problem From Lesson 02

In a functional component, every render is just a fresh call to your function. If you write:

```tsx
function BrokenCounter() {
  let count = 0; // Resets to 0 on every render!
  return <button onClick={() => { count += 1; }}>Count: {count}</button>;
}
```

Two things go wrong:
1. Changing `count` never tells React to re-render the UI.
2. Even if React *did* re-render, `let count = 0` would reset right back to `0`!

---

## 2. The Solution: `useState`

`useState(initialValue)` asks React to:
1. **Remember** a value in the component's Fiber node across renders.
2. Provide a **setter function** (`setCount`) that schedules a re-render whenever the value changes.

```tsx
import { useState } from 'react';

export function CounterCard() {
  const [count, setCount] = useState<number>(0);

  // Functional update: always reads the latest queued state!
  const handleAddThree = () => {
    setCount((prev) => prev + 1);
    setCount((prev) => prev + 1);
    setCount((prev) => prev + 1);
  };

  return (
    <section>
      <p>Current Count: {count}</p>
      <button type="button" onClick={() => setCount((c) => c + 1)}>
        +1
      </button>
      <button type="button" onClick={handleAddThree}>
        +3 (Batched into 1 render)
      </button>
    </section>
  );
}
```

---

## 3. Three Core State Rules Every Senior Knows

1. **State Is a Snapshot + Automatic Batching:** Calling `setCount` does *not* mutate `count` on the next line—it schedules the next render. Since React 18/19, multiple `setState` calls inside event handlers, `setTimeout`, or `async/await` are **automatically batched** into a single re-render.
2. **Always Update Objects & Arrays Immutably:** React compares the old and new state reference with `Object.is`. Mutating `user.name = 'Alex'` and calling `setUser(user)` keeps the exact same object reference, so React **skips re-rendering**. Always create a new copy (`setUser({ ...user, name: 'Alex' })`).
3. **Lazy Initialization for Expensive Defaults:** Pass a function `useState(() => JSON.parse(localStorage.getItem('prefs') ?? '{}'))` so the expensive work runs **only on the initial mount**, not on every re-render.

---

## 4. What Breaks Next (The Problem)

Putting an entire page's state and markup inside a single component quickly becomes an unmaintainable monolith. We need to break the UI into smaller, reusable **Parent and Child components** and pass data into them.

**Next Lesson →** Passing data from Parent to Child with **`props`**, **`children`**, and stable list **`key`s**.
