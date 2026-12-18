---
title: Parent-to-Child Data Flow (Props, Lists & Composition)
subtitle: Passing read-only data down via props, rendering lists with stable keys, and composing UI with children
track: fundamentals
area: React Fundamentals
readMinutes: 5
relatedQuestions: 5, 19, 68
---

## 1. The Problem From Lesson 03

A single component doing everything cannot be reused across pages. To compose real applications, a **Parent** component must render reusable **Child** components and configure each one with different data.

---

## 2. The Solution: One-Way Data Flow (`props`)

In React, data flows strictly **one way—downward from Parent to Child** via `props` (plain read-only objects passed to the child function).

```tsx
import { type ReactNode } from 'react';

interface Account {
  id: string;
  name: string;
  balance: number;
}

// Reusable layout wrapper using `children` composition
function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border p-4">
      <h2>{title}</h2>
      <div>{children}</div>
    </section>
  );
}

// Child component receives read-only props from Parent
function AccountRow({ account }: { account: Account }) {
  return (
    <li>
      <strong>{account.name}</strong> — ${account.balance.toFixed(2)}
    </li>
  );
}

// Parent owns the data and passes it down
export function AccountsOverview() {
  const accounts: Account[] = [
    { id: 'acc-101', name: 'Operating Checking', balance: 42500 },
    { id: 'acc-102', name: 'Treasury Reserve', balance: 185000 },
  ];

  return (
    <Card title="Company Accounts">
      <ul>
        {accounts.map((acc) => (
          // Always use a stable unique ID as `key`, never array index!
          <AccountRow key={acc.id} account={acc} />
        ))}
      </ul>
    </Card>
  );
}
```

---

## 3. Why `key` Matters & Why Props Are Read-Only

* **Props Are Immutable:** A child must *never* mutate `props.account.balance = 0`. One-way data flow guarantees you always know which component owns and updates a piece of state.
* **Why Array Index Keys Break UI (Q19):** React uses `key` to match DOM nodes and internal component state across renders. If you sort, filter, or insert items into a list keyed by `index`, React pairs old component state (like typed text inside an input) with the *wrong* data item. Always use a stable domain ID (`acc.id`).
* **Composition (`children`) Beats Prop Explosion:** Passing JSX inside `<Card>...</Card>` avoids passing deeply nested config props down through intermediate wrappers.

---

## 4. What Breaks Next (The Problem)

Now the Parent can pass data *down* to a Child (`<AccountRow account={acc} />`). But what happens when the user clicks a **"Freeze Account"** button *inside* `AccountRow`, or types in a `<SearchInput />` child, and the **Parent** needs to update its state?

Because props are read-only, the Child cannot directly modify Parent state.

**Next Lesson →** **Child-to-Parent communication** ("Data Down, Events Up") and **Lifting State Up**.
