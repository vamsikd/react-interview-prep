---
title: Child-to-Parent Events & Lifting State Up
subtitle: Passing callback handlers down so child components send events up and sibling components stay in sync
track: fundamentals
area: React Fundamentals
readMinutes: 6
relatedQuestions: 5, 6, 40
---

## 1. The Problem From Lesson 04

Suppose you have two sibling components inside a dashboard:
* `<SearchBar />` — where the user types a search query.
* `<TransactionList />` — which needs to filter rows using that exact search query.

If `SearchBar` keeps `query` inside its own local `useState`, `TransactionList` cannot see it. And if `TransactionList` has a "Delete" button on a child row, that child cannot mutate the parent's `transactions` array directly.

---

## 2. The Solution: "Data Down, Events Up" (Lifting State Up)

1. **Lift the shared state** to the nearest common Parent (`TransactionsPage`).
2. Pass the **state value down** as a prop (`value={query}`).
3. Pass a **callback function down** as a prop (`onQueryChange={setQuery}` or `onDelete={handleDelete}`). When the user interacts with the Child, the Child invokes that callback with the new payload—flowing an **event back up** to the Parent!

```tsx
import { useState } from 'react';

// Child 1: Controlled Input — receives value down, sends changes UP
function SearchBar({
  query,
  onQueryChange,
}: {
  query: string;
  onQueryChange: (nextQuery: string) => void;
}) {
  return (
    <input
      type="search"
      value={query}
      onChange={(e) => onQueryChange(e.target.value)}
      placeholder="Filter merchants..."
    />
  );
}

// Child 2: List Row — sends `id` UP when clicked
function TransactionRow({
  id,
  merchant,
  onSelect,
}: {
  id: string;
  merchant: string;
  onSelect: (id: string) => void;
}) {
  return (
    <li>
      <span>{merchant}</span>
      <button type="button" onClick={() => onSelect(id)}>
        Inspect
      </button>
    </li>
  );
}

// Parent owns the shared state and coordinates both children
export function TransactionsPage() {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const items = [
    { id: 'tx-1', merchant: 'Stripe Payout' },
    { id: 'tx-2', merchant: 'AWS Cloud' },
  ];

  const filtered = items.filter((item) =>
    item.merchant.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div>
      <SearchBar query={query} onQueryChange={setQuery} />
      <ul>
        {filtered.map((item) => (
          <TransactionRow
            key={item.id}
            id={item.id}
            merchant={item.merchant}
            onSelect={(id) => setSelectedId(id)}
          />
        ))}
      </ul>
      {selectedId && <p>Inspecting transaction: {selectedId}</p>}
    </div>
  );
}
```

---

## 3. Controlled vs. Uncontrolled Components (Mental Model)
* **Controlled (`<SearchBar>` above):** React state is the single source of truth (`value` + `onChange`). Instant filtering, live validation, and formatting become trivial.
* **Uncontrolled:** The DOM `<input>` holds its own value; you read it only on submit (via `FormData` or a `ref`). Libraries like `react-hook-form` leverage uncontrolled inputs to avoid re-rendering huge forms on every keystroke.

---

## 4. What Breaks Next (The Problem)

Look closely at `TransactionsPage` above: every time the user types a single letter in `<SearchBar />`, `setQuery` runs in the Parent—and **React re-renders `TransactionsPage` AND every single child inside it**, even if a heavy sibling chart (`<AnalyticsChart />`) didn't depend on `query` at all!

**Next Lesson →** Understanding **Re-Rendering**, why **`React.memo`**, **`useMemo`**, and **`useCallback`** were invented, and how **React Compiler 1.0** solves this in 2026.
