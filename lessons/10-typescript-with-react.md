---
title: TypeScript with React
subtitle: Discriminated unions, type narrowing, satisfies, utility types, and generic React components
track: ecosystem
area: React 18+ & TypeScript
readMinutes: 6
relatedQuestions: 15, 30, 61, 69, 72
---

## 1. Why This Library Exists (The Problem)

In plain JavaScript, renaming a prop (`userId` → `accountId`) or forgetting a required property silently breaks components in production. In a 100,000-line enterprise React app, **TypeScript** turns runtime prop/state bugs into instant editor & CI errors while documenting every component contract automatically.

---

## 2. Five Essential TypeScript Patterns in Modern React

1. **Discriminated Unions + Exhaustiveness (`never`):** Replace messy optional boolean props (`isLoading?`, `error?`, `data?`) with mutually exclusive states so impossible UI states cannot even compile.
2. **Deriving Types Without Duplication:** `Pick`, `Omit`, `Partial`, `Record`, `ReturnType`, `Awaited`, and `ComponentProps<'button'>` derive types from a single domain model.
3. **`satisfies` Operator:** Validates an object against a contract while keeping its exact narrow literal keys (great for themes, route maps, and role permissions).
4. **Type Narrowing:** `typeof`, `instanceof`, `in`, and custom type predicates (`err is ApiError`).
5. **Generic Components:** Let `<DataList<T>>` preserve full autocomplete on `item` and `onSelect(item: T)` for any domain entity.

```tsx
import { type ReactNode } from 'react';

// 1. Discriminated Union (impossible states become unrepresentable)
type AsyncStatus<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; data: T };

// 2. `satisfies` validates shape while keeping literal keys `'admin' | 'analyst'`
const ROLE_LABELS = {
  admin: 'Administrator',
  analyst: 'Risk Analyst',
} satisfies Record<string, string>;

// 3. Generic functional component preserving item types end-to-end
export function GenericList<T extends { id: string }>({
  state,
  renderItem,
}: {
  state: AsyncStatus<T[]>;
  renderItem: (item: T) => ReactNode;
}) {
  switch (state.status) {
    case 'loading':
      return <p>Loading...</p>;
    case 'error':
      return <p role="alert">{state.message}</p>;
    case 'success':
      return <ul>{state.data.map((item) => <li key={item.id}>{renderItem(item)}</li>)}</ul>;
    default: {
      const _exhaustive: never = state;
      return _exhaustive;
    }
  }
}

export type RoleKey = keyof typeof ROLE_LABELS; // 'admin' | 'analyst'
```

---

## 3. Remember the Golden Boundary Rule
TypeScript disappears at runtime. Always pair compile-time TypeScript with **runtime validation (Zod v4)** at untrusted boundaries (API responses, forms, URL params).
