---
title: Escape Hatch 2: useEffect, useLayoutEffect & useEffectEvent
subtitle: Why side effects cannot run during render, cleanup functions, dependency rules, and solving dependency hell in React 19.2
track: fundamentals
area: React Fundamentals
readMinutes: 7
relatedQuestions: 3, 20, 31, 33, 39, 58, 79
---

## 1. The Problem From Lesson 07

React rendering must stay **pure**—calling your component function should only compute JSX, never open WebSockets, attach `window` event listeners, start timers, or mutate `document.title` directly in the render body (React may render components multiple times in Strict Mode or pause/discard renders in Concurrent Mode!).

So how do we **synchronize** our component with external browser or network systems *after* React commits the DOM—and clean them up automatically when the component unmounts or props change?

---

## 2. The Solution: `useEffect` (And Its Exact Mental Model)

`useEffect(setup, dependencies)` runs **after React paints the screen**.

1. **Dependencies (`[roomId]`):** React compares every dependency with `Object.is`. When `roomId` changes, React runs the **previous cleanup function first**, then runs the new `setup`.
2. **Cleanup (`return () => ...`):** Mandatory for every subscription, timer, DOM listener, or `AbortController` to prevent memory leaks and race conditions.
3. **When NOT to use `useEffect`:** Never use `useEffect` to compute derived data (`fullName = first + last`) or respond to a button click (put click logic in `onClick`!).

---

## 3. Solving the Classic `useEffect` Bug in React 19.2: `useEffectEvent`

Suppose a `useEffect` connects to a chat room using `roomId`, and whenever a message arrives it logs a toast using the current `theme` (`'light' | 'dark'`).
* If you add `theme` to `[roomId, theme]`, toggling Dark Mode **disconnects and reconnects the WebSocket**!
* If you omit `theme`, you create a **stale closure** bug.

**React 19.2 `useEffectEvent`** solves this cleanly: wrap the non-reactive callback in `useEffectEvent` so it always reads the *latest* `theme` without being a dependency of `useEffect`!

```tsx
import { useEffect, useEffectEvent, useState } from 'react';

export function LivePriceTicker({
  symbol,
  currency,
}: {
  symbol: string;
  currency: 'USD' | 'EUR';
}) {
  const [lastPrice, setLastPrice] = useState<string>('—');

  // Non-reactive Effect Event: always reads latest `currency` without reconnecting WS
  const handleTick = useEffectEvent((rawPrice: number) => {
    setLastPrice(`${currency} ${rawPrice.toFixed(2)}`);
  });

  useEffect(() => {
    const ws = new WebSocket(`wss://quotes.example/stream/${symbol}`);
    ws.onmessage = (event) => handleTick(Number(event.data));

    // Always clean up when `symbol` changes or component unmounts!
    return () => ws.close();
  }, [symbol]); // Only reconnects when `symbol` changes

  return <p>{symbol}: {lastPrice}</p>;
}
```

---

## 4. `useEffect` vs. `useLayoutEffect`
* **`useEffect` (99% of cases):** Runs **asynchronously after browser paint**—never blocks visual rendering.
* **`useLayoutEffect` (rare DOM measurement cases):** Runs **synchronously after DOM mutation, before browser paint**. Use only when measuring DOM geometry (`getBoundingClientRect`) to reposition a tooltip/popover before the user sees a flicker.

---

## 5. What Breaks Next (The Problem)

As an app grows from 3 components to 300:
1. Passing `user` or `theme` down through 6 nested components ("prop drilling") becomes painful.
2. Complex state with 6 interdependent `useState` hooks becomes error-prone.
3. Hiding complex tabs loses local form state, and heavy renders make typing feel sluggish.

**Next Lesson →** Scaling built-in React with **`useReducer`**, **Context API**, and the **modern React 19.2 concurrency & state primitives** (`<Activity />`, `useTransition`, `useActionState`, `useOptimistic`, `useSyncExternalStore`).
