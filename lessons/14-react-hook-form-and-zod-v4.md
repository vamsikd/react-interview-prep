---
title: React Hook Form + Zod v4
subtitle: High-performance uncontrolled forms, schema-first runtime validation, Zod v4 speedups, and multi-step wizards
track: ecosystem
area: Enterprise Libraries
readMinutes: 6
relatedQuestions: 6, 9, 34, 55, 64
---

## 1. Why This Library Exists (The Problem)

With plain React `useState` (controlled inputs from Lesson 05), a 40-field enterprise KYC or onboarding form re-renders the entire form tree on **every single keystroke**, and hand-writing nested validation rules (`if (!email.includes('@')) ...`) duplicates logic across client forms and TypeScript types.

* **React Hook Form** isolates re-renders by using **uncontrolled DOM refs (`register`)** under the hood—typing in field #1 causes **zero re-renders** of fields #2–#40.
* **Zod v4** serves as the single source of truth for **both runtime validation AND TypeScript types** (`z.infer<typeof Schema>`), with up to 14x faster parsing, top-level formats (`z.email()`, `z.uuid()`), `zod/mini` (~2 KB), and native `z.toJSONSchema()`.

---

## 2. Production Pattern: Real-Time Validated Form with Cross-Field Rules

```tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const ProfileSchema = z
  .object({
    fullName: z.string().trim().min(2, { error: 'Name is required' }),
    email: z.email({ error: 'Enter a valid corporate email' }),
    password: z.string().min(12, { error: 'Minimum 12 characters' }),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    error: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type ProfileFormValues = z.infer<typeof ProfileSchema>;

export function ProfileSettingsForm({ onSave }: { onSave: (v: ProfileFormValues) => Promise<void> }) {
  const {
    register,
    handleSubmit,
    formState: { errors, isValid, isDirty, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(ProfileSchema),
    mode: 'onChange', // Validates as the user types so Save button enables accurately
  });

  return (
    <form onSubmit={handleSubmit(onSave)}>
      <input {...register('fullName')} placeholder="Full Name" />
      {errors.fullName && <p role="alert">{errors.fullName.message}</p>}

      <input {...register('email')} type="email" placeholder="Email" />
      {errors.email && <p role="alert">{errors.email.message}</p>}

      <button type="submit" disabled={!isValid || !isDirty || isSubmitting}>
        {isSubmitting ? 'Saving...' : 'Save Changes'}
      </button>
    </form>
  );
}
```

---

## 3. Scaling to Multi-Step Wizards (Q34)
* Keep one **separate Zod schema per step** and mount each step with its own `useForm` initialized from a shared Redux/parent draft object—validating step 1 before advancing to step 2 without losing previously entered data when clicking "Back".
* Use **`z.discriminatedUnion`** for polymorphic steps (e.g., `'ach'` vs `'wire'` payment forms).
