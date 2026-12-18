---
title: TanStack Table v8 & Large-Dataset Virtualization
subtitle: Building headless enterprise data grids with server-side pagination, column filtering, and 60fps virtualized scrolling
track: ecosystem
area: Data Grids & Performance
readMinutes: 9
relatedQuestions: 18, 50, 51, 74, 95
---

## The Problem: Why Naive `<table>` Renders Collapse on Enterprise Datasets

After mastering API data fetching (Lessons 12 & 15), one of the hardest UI requirements in SaaS and banking apps is the **ledger or transaction grid**: 50,000+ rows, 15 columns, multi-column sorting, server-side pagination, sticky headers, and inline row actions.

Two problems hit immediately:

1. **Pre-styled UI table libraries fight your design system:** Overriding internal DOM markup, custom Tailwind/shadcn styles, or server-side filter contracts inside an opinionated table library becomes a maintenance nightmare.
2. **DOM node explosion:** Rendering 10,000 `<tr>` rows puts 150,000+ DOM nodes in the browser. Layout, paint, and React reconciliation freeze the main thread for seconds on every keystroke.

The solution pairs two headless libraries: **TanStack Table v8** (state + sorting/filtering/pagination logic with zero forced markup) and **TanStack Virtual** (rendering only the ~25 rows visible inside the scroll viewport).

---

## Step 1: Headless Column Definitions with Type Safety

TanStack Table v8 gives you `createColumnHelper<T>()` so every column accessor and cell renderer is strictly typed to your row interface.

```tsx
import { createColumnHelper } from '@tanstack/react-table';

export interface LedgerEntry {
  id: string;
  postedAt: string;
  merchant: string;
  category: 'WIRE' | 'ACH' | 'CARD';
  amountMinor: number;
  status: 'SETTLED' | 'PENDING';
}

const columnHelper = createColumnHelper<LedgerEntry>();

export const ledgerColumns = [
  columnHelper.accessor('postedAt', {
    header: 'Posted',
    cell: (info) => new Date(info.getValue()).toLocaleDateString('en-US'),
  }),
  columnHelper.accessor('merchant', {
    header: 'Counterparty',
  }),
  columnHelper.accessor('category', {
    header: 'Rail',
  }),
  columnHelper.accessor('amountMinor', {
    header: 'Amount',
    cell: (info) => (
      <span className="font-mono tabular-nums">
        {(info.getValue() / 100).toLocaleString('en-US', {
          style: 'currency',
          currency: 'USD',
        })}
      </span>
    ),
  }),
  columnHelper.accessor('status', {
    header: 'Status',
  }),
];
```

Notice we define `ledgerColumns` **outside** the component (or memoize it if it closes over callbacks) so TanStack Table receives a stable reference across renders.

---

## Step 2: Server-Side Pagination & Sorting with TanStack Query

For enterprise datasets (100k+ transactions), never load all rows into the browser. Turn on `manualPagination: true` and `manualSorting: true` so TanStack Table delegates state changes to TanStack Query — paired with `placeholderData: keepPreviousData` so the table never flashes blank between pages.

```tsx
import { useState } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  type PaginationState,
  type SortingState,
} from '@tanstack/react-table';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { ledgerColumns, type LedgerEntry } from './ledgerColumns';

interface LedgerPageResponse {
  rows: LedgerEntry[];
  totalRows: number;
}

export function ServerLedgerTable() {
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 50,
  });
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'postedAt', desc: true },
  ]);

  const { data, isPlaceholderData } = useQuery<LedgerPageResponse>({
    queryKey: ['ledger', pagination, sorting],
    queryFn: ({ signal }) =>
      fetch(
        `/api/ledger?page=${pagination.pageIndex}&size=${pagination.pageSize}` +
          `&sort=${sorting[0]?.id ?? 'postedAt'}&dir=${sorting[0]?.desc ? 'desc' : 'asc'}`,
        { signal },
      ).then((r) => r.json()),
    placeholderData: keepPreviousData,
  });

  const table = useReactTable({
    data: data?.rows ?? [],
    columns: ledgerColumns,
    rowCount: data?.totalRows ?? 0,
    state: { pagination, sorting },
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    manualPagination: true,
    manualSorting: true,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className={isPlaceholderData ? 'opacity-60 transition-opacity' : ''}>
      <table className="w-full text-sm">
        <thead>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => (
                <th
                  key={header.id}
                  onClick={header.column.getToggleSortingHandler()}
                  className="cursor-pointer select-none px-3 py-2 text-left"
                >
                  {flexRender(header.column.columnDef.header, header.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id}>
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id} className="px-3 py-2">
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

---

## Step 3: Virtualizing 10,000+ Client Rows at 60fps

Sometimes analysts need an in-memory view (e.g., live market blotter or an uploaded 25,000-row reconciliation CSV) where every row is already in memory. Rendering all 25,000 rows will freeze the tab. **Windowing / Virtualization** only mounts the rows currently intersecting the scroll container.

```tsx
import { memo, useRef } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  type Row,
} from '@tanstack/react-table';
import { useVirtualizer } from '@tanstack/react-virtual';
import { ledgerColumns, type LedgerEntry } from './ledgerColumns';

// CRITICAL: Define memoized Row OUTSIDE the parent table component.
// Defining `memo(...)` inside render recreates a brand-new component type every render
// and forces React to unmount/remount every visible row!
const VirtualRow = memo(function VirtualRow({
  row,
  translateY,
}: {
  row: Row<LedgerEntry>;
  translateY: number;
}) {
  return (
    <div
      role="row"
      style={{ transform: `translateY(${translateY}px)` }}
      className="absolute left-0 top-0 grid w-full grid-cols-5 items-center border-b px-3 py-2 text-sm"
    >
      {row.getVisibleCells().map((cell) => (
        <div role="cell" key={cell.id}>
          {flexRender(cell.column.columnDef.cell, cell.getContext())}
        </div>
      ))}
    </div>
  );
});

export function VirtualizedLedger({ entries }: { entries: LedgerEntry[] }) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const table = useReactTable({
    data: entries,
    columns: ledgerColumns,
    getCoreRowModel: getCoreRowModel(),
  });

  const { rows } = table.getRowModel();

  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: () => 44, // Fixed row height in px for O(1) offset math
    overscan: 10,           // Pre-render 10 rows above/below viewport for smooth scrolling
  });

  return (
    <div
      ref={scrollContainerRef}
      role="table"
      className="h-[560px] overflow-auto border"
    >
      <div
        className="relative w-full"
        style={{ height: `${rowVirtualizer.getTotalSize()}px` }}
      >
        {rowVirtualizer.getVirtualItems().map((virtualRow) => {
          const row = rows[virtualRow.index];
          return (
            <VirtualRow
              key={row.id}
              row={row}
              translateY={virtualRow.start}
            />
          );
        })}
      </div>
    </div>
  );
}
```

---

## Senior Takeaways & Common Pitfalls

- **Never put `const Row = memo(...)` inside a parent component:** This is a classic senior-interview trap. Every parent render creates a new component identity, destroying memoization and causing severe scroll jank.
- **Stable fallback array:** Never write `data: query.data ?? []` inline if you have expensive derived row models — hoist `const EMPTY_ROWS: LedgerEntry[] = []` outside the component so `useReactTable` sees a referentially stable array while loading.
- **Reset `pageIndex` on filter change:** When a user types a search term while on page 8, reset `pageIndex` back to `0` so you don't fetch an empty page 8 of a 2-page filtered result.
- **URL-backed table state:** In production SaaS apps, sync `pagination`, `sorting`, and `columnFilters` to URL search params (Lesson 11) so analysts can bookmark and share filtered ledger views.
