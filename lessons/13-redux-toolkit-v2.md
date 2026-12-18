---
title: Redux Toolkit v2
subtitle: When Context isn't enough, slices with Immer, typed hooks, memoized createSelector, and async thunks
track: ecosystem
area: Enterprise Libraries
readMinutes: 6
relatedQuestions: 13, 22, 34, 37, 67
---

## 1. Why This Library Exists (The Problem)

React Context (Lesson 09) works nicely for low-frequency globals like `theme` or `locale`. However, when **global client state updates frequently** and is read by dozens of independent components (e.g., multi-step enterprise wizards, custom dashboard widget layouts, cross-module workspace filters), Context re-renders **every single consumer** on every change.

**Redux Toolkit (RTK) v2** solves this with **selector-based subscriptions**—components only re-render when the exact value returned by their selector changes—plus DevTools time-travel debugging and predictable immutable updates powered by Immer.

---

## 2. Clear Boundary in 2026: Redux vs. TanStack Query
* Put **server/API data** in **TanStack Query v5** (or RTK Query if your team standardizes on 100% RTK).
* Put **complex shared client state** (wizard state, dashboard layout, undo/redo, UI workspace state) in **Redux Toolkit slices**.

---

## 3. Modern RTK v2 Pattern: Typed Hooks + Memoized Selectors

```tsx
import { configureStore, createSelector, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';

interface Widget { id: string; pinned: boolean; title: string }

const workspaceSlice = createSlice({
  name: 'workspace',
  initialState: { widgets: [] as Widget[], sidebarOpen: true },
  reducers: {
    toggleSidebar: (state) => {
      // Immer lets you write "mutating" syntax that produces immutable state safely
      state.sidebarOpen = !state.sidebarOpen;
    },
    addWidget: (state, action: PayloadAction<Widget>) => {
      state.widgets.push(action.payload);
    },
  },
});

export const store = configureStore({ reducer: { workspace: workspaceSlice.reducer } });
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

// React-Redux v9+ pre-typed hooks
export const useAppSelector = useSelector.withTypes<RootState>();
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();

// Memoized derived selector (re-exported from @reduxjs/toolkit!)
const selectWidgets = (state: RootState) => state.workspace.widgets;
export const selectPinnedWidgets = createSelector([selectWidgets], (widgets) =>
  widgets.filter((w) => w.pinned)
);
```

---

## 4. Senior Pitfalls to Avoid
* **Returning new arrays/objects directly inside `useSelector`:** `useAppSelector(s => s.widgets.filter(...))` creates a new array reference on *every* dispatched action, causing unnecessary re-renders. Always wrap derived arrays in `createSelector`.
* **Importing `createSelector` from a separate `reselect` package:** Always import directly from `@reduxjs/toolkit`.
