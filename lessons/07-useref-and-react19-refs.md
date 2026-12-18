---
title: Escape Hatch 1: useRef & React 19 Ref as a Prop
subtitle: Storing mutable values without triggering re-renders and accessing real DOM elements cleanly without forwardRef
track: fundamentals
area: React Fundamentals
readMinutes: 5
relatedQuestions: 43, 47, 59
---

## 1. The Problem From Lesson 06

You now know that `useState` preserves values across renders *and* triggers a re-render every time you update it. That leaves two problems:
1. **Mutable Box Without Re-Rendering:** Where do you store a `setTimeout` ID, an `AbortController`, or an idempotency key that must persist across renders, yet mutating it should **never** repaint the UI?
2. **Touching the Real Browser DOM:** React owns the DOM declaratively—but how do you imperatively call `input.focus()`, `element.scrollIntoView()`, or measure `getBoundingClientRect()`?

---

## 2. The Solution: `useRef`

`useRef(initialValue)` returns a plain mutable object `{ current: initialValue }` that React keeps alive for the entire lifetime of the component. Mutating `ref.current = ...` is **synchronous** and triggers **zero re-renders**.

### Use Case A: Persisting Mutable Values (e.g., Timer ID)
### Use Case B: Holding a Real DOM Node + React 19 `ref` as a Prop

In React 18, passing a `ref` into a custom component required wrapping it in `React.forwardRef`. In **React 19+**, `ref` is simply a regular prop—zero wrapper boilerplate!

```tsx
import { useRef, useState, type ComponentProps } from 'react';

// React 19+: `ref` is just a normal prop (no forwardRef needed!)
function SearchInput({ ref, ...props }: ComponentProps<'input'>) {
  return <input ref={ref} className="rounded border px-3 py-1.5" {...props} />;
}

export function StopwatchWithSearch() {
  const [seconds, setSeconds] = useState(0);

  // Ref 1: Mutable value (timer ID) — changing it does NOT cause re-renders
  const timerIdRef = useRef<number | null>(null);

  // Ref 2: Real DOM node reference
  const inputRef = useRef<HTMLInputElement>(null);

  const start = () => {
    if (timerIdRef.current !== null) return;
    timerIdRef.current = window.setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);
  };

  const stop = () => {
    if (timerIdRef.current !== null) {
      window.clearInterval(timerIdRef.current);
      timerIdRef.current = null;
    }
  };

  return (
    <div className="space-y-3">
      <p>Elapsed: {seconds}s</p>
      <button type="button" onClick={start}>Start</button>
      <button type="button" onClick={stop}>Stop</button>

      <div>
        <SearchInput ref={inputRef} placeholder="Jump here on click..." />
        <button type="button" onClick={() => inputRef.current?.focus()}>
          Focus Input
        </button>
      </div>
    </div>
  );
}
```

**React 19 Bonus — Ref Cleanup Functions:** Callback refs (`ref={(node) => { ... return () => cleanup(); }}`) now support returning a cleanup function that automatically runs when the node unmounts.

---

## 3. `useState` vs. `useRef` Rule of Thumb
* Does changing this value need to **change what is shown on screen**? → Use **`useState`**.
* Is it a behind-the-scenes handle (timer, DOM element, previous value, WebSocket instance)? → Use **`useRef`**.
* **Never read or write `ref.current` during render** (only inside event handlers or effects), or you break React Concurrent Mode and React Compiler!

---

## 4. What Breaks Next (The Problem)

Look at `StopwatchWithSearch` above: what if the user leaves the page while the stopwatch is running? Nobody clicked `stop()`, so `setInterval` keeps running forever and leaks memory! And what if we need to connect to a WebSocket or listen to `window.resize` automatically when a component appears on screen—not only on a button click?

**Next Lesson →** Escape Hatch #2: **`useEffect`**, **`useLayoutEffect`**, and React 19.2's **`useEffectEvent`**.
