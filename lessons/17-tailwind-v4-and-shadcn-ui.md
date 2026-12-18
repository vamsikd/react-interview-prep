---
title: Tailwind CSS v4 & shadcn/ui Component Systems
subtitle: CSS-first design tokens with @theme, Radix accessibility primitives, CVA variants, and multi-tenant theming
track: ecosystem
area: Styling & Design Systems
readMinutes: 8
relatedQuestions: 11, 12, 24, 78, 82, 90
---

## The Problem: Why Traditional Component Libraries & Global CSS Stall Large Teams

As your React application grows to dozens of views, two styling failures appear:

1. **Global CSS / CSS-in-JS bloat:** Traditional CSS files accumulate dead rules nobody dares delete (specificity wars). Runtime CSS-in-JS libraries (like legacy Styled Components / Emotion) inject `<style>` tags on every render, adding runtime overhead and friction with React 19 concurrent features.
2. **Black-box UI component libraries:** Installing a monolithic UI kit gives you fast buttons on day 1, but on day 90 when a designer asks for a custom financial badge layout or strict keyboard behavior, you end up fighting `!important` overrides and waiting on upstream library maintainers.

**Tailwind CSS v4** paired with **shadcn/ui** solves both problems: zero-runtime static CSS utilities with design tokens, plus accessible UI primitives **whose source code lives directly in your repository**.

---

## Step 1: Tailwind CSS v4 — CSS-First Configuration (`@theme`)

In Tailwind v3, design tokens lived in `tailwind.config.js`. In **Tailwind CSS v4 (2025–2026)**, configuration moved natively into CSS via `@import "tailwindcss";` and `@theme`:

```css
/* src/index.css */
@import "tailwindcss";

/* Enable class-based dark mode switching */
@custom-variant dark (&:where(.dark, .dark *));

/* Semantic design tokens — overridable per theme or enterprise tenant */
:root {
  --surface: #ffffff;
  --surface-subtle: #f8fafc;
  --ink: #0f172a;
  --brand: #0f766e;
  --brand-foreground: #ffffff;
  --danger: #dc2626;
}

.dark {
  --surface: #0b1120;
  --surface-subtle: #111827;
  --ink: #f8fafc;
  --brand: #14b8a6;
  --brand-foreground: #042f2e;
}

/* Map CSS variables into first-class Tailwind utilities: bg-surface, text-ink, bg-brand */
@theme inline {
  --color-surface: var(--surface);
  --color-surface-subtle: var(--surface-subtle);
  --color-ink: var(--ink);
  --color-brand: var(--brand);
  --color-brand-foreground: var(--brand-foreground);
  --color-danger: var(--danger);

  --font-sans: "DM Sans", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, monospace;
}
```

### Multi-Tenant White-Labeling Without Rebuilding CSS

Because `@theme inline` points Tailwind utilities (`bg-brand`, `text-ink`) at runtime CSS custom properties, white-labeling a banking SaaS portal for Acme Bank vs Horizon Credit Union requires zero CSS rebuilds — simply swap a `data-tenant="acme"` attribute on `<html>` or inject the tenant's CSS variables at login.

---

## Step 2: CSS Units & Accessibility Fundamentals (`rem` vs `em` vs `px`)

Senior frontend interviews regularly probe responsive unit discipline:

- **`rem` (Root `em`):** Relative to `<html>` font size (default `16px`). Use for typography, spacing, and layout widths so users who bump browser default font size to `20px` for low-vision accessibility get a cleanly scaled UI.
- **`em`:** Relative to the element's own font size. Useful when an icon or padding should scale proportionally with a button's local text size, but dangerous for nested font sizes (compounding).
- **`px`:** Fixed physical/CSS pixels. Reserve for hairline `1px` borders, shadows, and exact dividers that shouldn't bloat when text scales.

---

## Step 3: The shadcn/ui Architecture — `cn()`, `cva`, Radix, & React 19 `ref`

shadcn/ui is **not** an npm UI library — it is a curated set of accessible, unstyled-primitive-backed components (built on Radix UI / Base UI) copied directly into `src/components/ui/`. You own the code completely.

Three building blocks power every shadcn/ui component:

1. **`cn()` helper (`clsx` + `tailwind-merge`):** Safely merges conditional classes and resolves Tailwind conflicts (e.g., passing `className="px-6"` cleanly overrides a default `px-4` instead of leaving both in the DOM).
2. **`class-variance-authority` (`cva`):** Declares strictly typed visual variants (`variant`, `size`) without messy string ternary soup.
3. **React 19 `ref` as a regular prop + `data-slot`:** Modern shadcn/ui components no longer wrap everything in `React.forwardRef` and attach semantic `data-slot="button"` attributes for clean parent-child styling.

```tsx
// src/lib/utils.ts
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

```tsx
// src/components/ui/button.tsx (React 19 + Tailwind v4 + shadcn/ui pattern)
import type { ComponentProps } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'bg-brand text-brand-foreground hover:opacity-90',
        outline: 'border border-slate-300 bg-surface text-ink hover:bg-surface-subtle',
        destructive: 'bg-danger text-white hover:bg-danger/90',
      },
      size: {
        sm: 'h-8 px-3 text-xs',
        md: 'h-10 px-4',
        lg: 'h-11 px-6 text-base',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

type ButtonProps = ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean; // Radix Slot: render as <Link> while keeping Button styling
  };

export function Button({
  className,
  variant,
  size,
  asChild = false,
  ref, // React 19: ref is just a standard prop inside ComponentProps<'button'>
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : 'button';

  return (
    <Comp
      ref={ref}
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
```

### Why `asChild` (Radix `<Slot>`) Is So Powerful

Instead of nesting `<button><Link to="/wires">Wires</Link></button>` (which is invalid HTML and breaks screen readers), `asChild` merges the button's classes and props directly onto `<Link>`:

```tsx
<Button asChild variant="outline">
  <Link to="/wires">Open Wire Transfers</Link>
</Button>
```

---

## Senior Takeaways & Common Pitfalls

- **Never construct dynamic Tailwind class names with string interpolation:** Writing `` `bg-${color}-500` `` breaks Tailwind's static content scanner — the utility will be missing in production. Always map states to complete literal class strings (or use `cva`).
- **Accessibility comes from primitives, not `<div>` clicks:** Interactive modals, dropdowns, comboboxes, and popovers require focus trapping, Escape dismissal, `aria-expanded`, and portal layering. Always build them on Radix UI / Base UI / React Aria rather than hand-rolling `<div onClick>`.
- **Keep design-system tokens semantic:** Prefer `bg-surface` and `text-ink` over raw `bg-white` and `text-slate-900` inside shared components so dark mode and tenant themes stay effortless.
