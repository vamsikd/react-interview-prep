---
title: Re-Rendering, useMemo, useCallback & React Compiler 1.0
subtitle: Why React re-renders subtrees, how referential equality breaks memoization, and how React Compiler 1.0 automates it
track: fundamentals
area: React Fundamentals
readMinutes: 7
relatedQuestions: 2, 10, 66, 81
---

## 1. The Problem From Lesson 05: What Actually Causes Re-Rendering?

Every React screen update follows three phases:
1. **Trigger:** `setState` is called (or the parent re-renders).
2. **Render:** React re-invokes your component function to build a new tree of React Elements, and **recursively re-renders all child components** by default—even if a child's props look identical!
3. **Commit:** React diffs the new element tree against the previous one and applies *only* the minimal real DOM changes.

Re-rendering is usually very fast, **until** you hit two classic enterprise bottlenecks:
1. **Expensive Calculations on Every Keystroke:** Re-sorting/aggregating 20,000 ledger rows whenever an unrelated theme toggle or modal opens.
2. **Referential Equality Churn:** In JavaScript, `{ color: 'blue' } !== { color: 'blue' }` and `() => {} !== () => {}`. Every time a Parent re-renders, inline objects and callback functions get **brand-new memory references**—forcing heavy memoized children to re-render unnecessarily.

---

## 2. Why `React.memo`, `useMemo`, and `useCallback` Were Invented

| Tool | What Problem It Solves | What It Caches |
| :--- | :--- | :--- |
| **`React.memo(Child)`** | Stops a child from re-rendering when parent re-renders if its props are shallow-equal (`Object.is`) | The child's last rendered output |
| **`useMemo(() => compute(), [deps])`** | Avoids re-running expensive work AND preserves the same object/array reference across renders | The **return value** of a function |
| **`useCallback((x) => ..., [deps])`** | Preserves the exact same function reference so `React.memo` children or `useEffect` deps don't trigger | The **function reference** itself |

```tsx
import React, { useCallback, useMemo, useState } from 'react';

interface Row {
  id: string;
  amount: number;
}

// 1. Only re-renders when `rows` or `onSelect` reference changes
const HeavyLedger = React.memo(function HeavyLedger({
  rows,
  onSelect,
}: {
  rows: Row[];
  onSelect: (id: string) => void;
}) {
  return (
    <ul>
      {rows.map((r) => (
        <li key={r.id}>
          <button type="button" onClick={() => onSelect(r.id)}>
            ${r.amount}
          </button>
        </li>
      ))}
    </ul>
  );
});

export function LedgerDashboard({ rawRows }: { rawRows: Row[] }) {
  const [darkHeader, setDarkHeader] = useState(false);

  // 2. `useMemo` keeps both the sorted computation AND array identity stable
  const sortedRows = useMemo(
    () => rawRows.toSorted((a, b) => b.amount - a.amount),
    [rawRows]
  );

  // 3. `useCallback` keeps function identity stable across `darkHeader` toggles
  const handleSelect = useCallback((id: string) => {
    console.log('Selected row:', id);
  }, []);

  return (
    <div>
      <button type="button" onClick={() => setDarkHeader((d) => !d)}>
        Toggle Header ({darkHeader ? 'Dark' : 'Light'})
      </button>
      <HeavyLedger rows={sortedRows} onSelect={handleSelect} />
    </div>
  );
}
```

---

## 3. The 2026 Shift: React Compiler 1.0

Manual `React.memo` + `useMemo` + `useCallback` is fragile—one forgotten inline `{}` breaks the whole chain. **React Compiler 1.0** solves this at build time by automatically memoizing derived values, callbacks, and JSX blocks automatically.

**One Catch:** React Compiler only optimizes components that follow the **Rules of React**—never mutate props (`rawRows.sort()` instead of `rawRows.toSorted()`) and never read/write `ref.current` during render!

---

## 4. What Breaks Next (The Problem)

Sometimes you *want* to store a value across renders—like a `setInterval` timer ID or the previous prop value—**without** triggering a re-render when it changes. Or you need direct access to a real DOM `<input>` to call `.focus()`. `useState` cannot do either!

**Next Lesson →** Escape Hatch #1: **`useRef`** and React 19's **`ref` as a regular prop**.
