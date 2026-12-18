---
title: Axios, Enterprise API Architecture & Banking Security
subtitle: From raw fetch calls to a 3-layer HTTP client with single-flight token refresh, BFF security, and idempotent financial mutations
track: ecosystem
area: API, Security & FinTech
readMinutes: 10
relatedQuestions: 14, 17, 21, 27, 65, 84, 85, 88, 89
---

## The Problem: Why Calling `fetch()` Directly Inside Components Breaks at Scale

In Lesson 12 we moved server state into TanStack Query, and in Lesson 14 we validated form inputs with Zod v4. Now imagine a senior banking dashboard that makes 40 different API calls across 12 micro-features.

If each feature calls raw `fetch('/api/transfers')` directly:

1. **Silent 4xx/5xx failures:** `fetch()` only rejects on network errors — a `500 Internal Server Error` still resolves unless every caller checks `if (!res.ok) throw ...`.
2. **Auth refresh thundering herd:** When a short-lived access token expires while 6 dashboard widgets fetch simultaneously, all 6 fail with `401 Unauthorized` and fire 6 concurrent `/auth/refresh` requests — triggering refresh-token reuse detection and logging the user out.
3. **Unvalidated backend drift:** A backend engineer renames `available_balance` to `availableBalanceMinor` and your UI silently displays `NaN` or `$undefined`.
4. **Duplicate money transfers:** A user double-clicks "Send Wire" on a flaky network, causing two identical POST requests to debit the account twice.

This is where **Axios** (or a thin configured HTTP client) combined with a **3-Layer API Architecture** solves the problem cleanly.

---

## Step 1: The 3-Layer Enterprise API Architecture

Never let React components know about HTTP headers, Axios instances, or backend DTO field names. Separate responsibilities into three clean layers:

| Layer | Responsibility | Example |
| :--- | :--- | :--- |
| **1. Transport Client** (`apiClient.ts`) | Base URL, timeouts, `withCredentials`, auth interceptors, single-flight refresh, request tracing IDs | Axios instance |
| **2. Repository / Adapter** (`transfersApi.ts`) | Typed endpoint functions, **Zod v4 response parsing**, DTO-to-domain mapping, idempotency keys | `createWireTransfer(input)` |
| **3. React Query Hooks** (`useTransfers.ts`) | Caching, retries, invalidation, optimistic updates, React lifecycle binding | `useCreateWireTransfer()` |

```ts
// 1. Transport layer: src/api/apiClient.ts
import axios from 'axios';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 15_000,
  withCredentials: true, // Send HttpOnly session cookies to the BFF
  headers: {
    'Content-Type': 'application/json',
  },
});
```

---

## Step 2: Single-Flight Token Refresh Queue in an Axios Interceptor

When multiple parallel requests receive `401 Unauthorized`, only **one** refresh request should execute. Every other failing request waits on the same in-flight promise, then retries automatically once the new token/session is ready.

```ts
import axios, { type InternalAxiosRequestConfig } from 'axios';
import { apiClient } from './apiClient';

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retried?: boolean;
}

let refreshPromise: Promise<void> | null = null;

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as RetryableConfig | undefined;

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retried ||
      originalRequest.url?.includes('/auth/refresh')
    ) {
      return Promise.reject(error);
    }

    originalRequest._retried = true;

    // Single-flight lock: coalesce all concurrent 401s onto one refresh call
    if (!refreshPromise) {
      refreshPromise = apiClient
        .post('/auth/refresh')
        .then(() => undefined)
        .finally(() => {
          refreshPromise = null;
        });
    }

    try {
      await refreshPromise;
      return apiClient(originalRequest); // Replay original request cleanly
    } catch (refreshError) {
      // Refresh failed: force clean re-authentication
      window.location.assign('/login?reason=session_expired');
      return Promise.reject(refreshError);
    }
  },
);
```

Notice how using a shared `refreshPromise` is simpler and less error-prone than manually managing `failedQueue` callback arrays — every waiting request simply `await`s the same promise and either replays or rejects together.

---

## Step 3: Validating API Responses & Domain Money Types (Layer 2)

Never store or compute currency in JavaScript floating-point dollars (`0.1 + 0.2 === 0.30000000000000004`). Store and transmit amounts in **integer minor units (cents)** paired with an ISO 4217 currency code, and validate responses at the boundary with Zod v4.

```ts
// 2. Repository layer: src/api/transfersApi.ts
import { z } from 'zod';
import { apiClient } from './apiClient';

const MoneySchema = z.object({
  amountMinor: z.number().int(), // e.g., 125050 === $1,250.50
  currency: z.enum(['USD', 'EUR', 'GBP']),
});

const TransferReceiptSchema = z.object({
  id: z.uuid(),
  status: z.enum(['PENDING', 'SETTLED', 'REJECTED']),
  money: MoneySchema,
  createdAt: z.iso.datetime(),
});

export type TransferReceipt = z.infer<typeof TransferReceiptSchema>;

export interface CreateTransferPayload {
  fromAccountId: string;
  toAccountId: string;
  amountMinor: number;
  currency: 'USD' | 'EUR' | 'GBP';
  idempotencyKey: string; // Generated once when the user opens/submits the intent
}

export async function createTransfer(
  payload: CreateTransferPayload,
  signal?: AbortSignal,
): Promise<TransferReceipt> {
  const { idempotencyKey, ...body } = payload;

  const response = await apiClient.post('/transfers', body, {
    signal,
    headers: {
      'Idempotency-Key': idempotencyKey,
    },
  });

  // Fail fast if backend contract drifts instead of rendering corrupted financial data
  return TransferReceiptSchema.parse(response.data);
}
```

### Why `Idempotency-Key` Matters in Banking

If the user submits a wire transfer, the Wi-Fi drops right after the server commits the debit, and the user clicks "Retry", sending the **same `Idempotency-Key`** (`crypto.randomUUID()` generated per transfer intent, not per HTTP attempt) tells the backend: *"Return the original receipt for this key instead of debiting the customer a second time."*

---

## Step 4: Modern SPA Authentication — BFF Pattern & Defense-in-Depth

In modern enterprise and banking SPAs (2025–2026), **never store JWTs in `localStorage` or `sessionStorage`**. Any XSS vulnerability (even via a compromised third-party analytics script) can read `localStorage` and exfiltrate the token.

### The Production Standard: Backend-for-Frontend (BFF)

1. **OAuth 2.0 + PKCE** completes on a lightweight BFF server on the same site as your SPA.
2. The BFF stores the access & refresh tokens server-side (or inside an encrypted **`HttpOnly; Secure; SameSite=Lax`** cookie) that JavaScript **cannot read**.
3. The browser automatically attaches the cookie on same-origin `/api/*` requests.
4. Pair cookies with **CSRF protection** (custom header check like `X-Requested-With` or double-submit CSRF token) and a strict **Content Security Policy (CSP)** header (`script-src 'nonce-...' 'strict-dynamic'`).

```tsx
// Formatting minor units safely for UI display — zero floating-point math bugs
export function formatMinorMoney(
  amountMinor: number,
  currency: 'USD' | 'EUR' | 'GBP',
  locale = 'en-US',
): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
  }).format(amountMinor / 100);
}
```

---

## Senior Takeaways & Common Pitfalls

- **Never retry non-idempotent POST mutations blindly:** Configure TanStack Query `mutations: { retry: 0 }` globally unless the endpoint strictly enforces `Idempotency-Key`.
- **Always forward `AbortSignal`:** Pass React Query's `signal` into Axios (`apiClient.get(url, { signal })`) so stale requests cancel immediately on fast route/filter changes.
- **Mask PII in frontend logs:** Never log raw request/response bodies (account numbers, SSNs, auth headers) to Sentry, Datadog, or browser telemetry. Strip or redact sensitive keys in an error serializer before reporting.
- **Axios vs native `fetch`:** Native `fetch` is great for minimal bundles and Next.js Server Components; Axios still shines in large client SPAs that rely heavily on composable request/response interceptors, upload progress events, and automatic JSON/error normalization.
