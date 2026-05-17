@AGENTS.md

# Frontend: ship-rapid-fe

Next.js 16 (App Router) + TypeScript. Read the root `../CLAUDE.md` first for project-wide context.

---

## Stack & Key Libraries

| Purpose                      | Library                      | Version                                     |
| ---------------------------- | ---------------------------- | ------------------------------------------- |
| Framework                    | Next.js (App Router)         | 16.2.6                                      |
| Language                     | TypeScript (strict)          | ^5                                          |
| Styling                      | Tailwind CSS                 | ^4                                          |
| Forms                        | React Hook Form + Zod        | ^7 + ^4                                     |
| Validation resolver          | @hookform/resolvers          | ^5                                          |
| HTTP client                  | axios                        | ^1                                          |
| State (auth + global UI)     | Zustand (with persist)       | ^5                                          |
| Server state / data fetching | TanStack Query (React Query) | _not yet installed — add when first needed_ |
| Toasts                       | sonner                       | ^2                                          |
| Icons                        | lucide-react                 | ^1                                          |
| Dates                        | date-fns                     | _not yet installed — add when first needed_ |
| UI components                | shadcn/ui                    | _not yet installed — add when first needed_ |

---

## Folder Structure

```
src/
├── app/
│   ├── layout.tsx              # Root layout
│   ├── page.tsx                # Root page (redirect to login or dashboard)
│   ├── globals.css
│   ├── (auth)/                 # login, register, forgot-password — no sidebar/topbar
│   ├── (admin)/                # Admin panel — sidebar + topbar layout
│   └── (client)/               # End-Client panel — topbar-only layout
├── components/
│   ├── forms/                  # Reusable form field components
│   ├── ui/                     # shadcn/ui or custom primitives
│   └── shared/                 # DataState (loading/error/empty), Layout pieces, etc.
├── constants/
│   ├── apiEndpoints.ts         # All API path strings — never hardcode in components
│   └── routes.ts               # All FE route strings — never hardcode in components
├── hooks/                      # Custom hooks (useProtectedRoute, etc.)
├── lib/
│   └── api-client.ts           # Axios instance with Bearer token + auto-refresh interceptor
├── services/
│   └── authService.ts          # Typed wrappers around api-client for auth endpoints
├── store/
│   └── authStore.ts            # Zustand auth store (to be created)
├── types/
│   └── auth.ts                 # User types, AuthResponse, Zod schemas for auth forms
└── utils/                      # Pure utility functions
```

**Adding a new feature page:**

1. Create the page under the correct route group `(auth)`, `(admin)`, or `(client)`.
2. Add the route constant to `constants/routes.ts`.
3. Add any new API endpoints to `constants/apiEndpoints.ts`.
4. Add types/Zod schemas to `types/<module>.ts`.
5. Add service functions to `services/<module>Service.ts`.
6. Wire form with React Hook Form + Zod via `@hookform/resolvers/zod`.
7. Add the page to the sidebar nav (admin) if applicable.

---

## API Client

`src/lib/api-client.ts` — the only place that calls `axios.create()`.

- Base URL: `process.env.NEXT_PUBLIC_API_URL` (defaults to `http://localhost:4000`)
- `withCredentials: true` — required for the httpOnly refresh token cookie
- **Request interceptor:** reads `accessToken` from `localStorage`, attaches as `Authorization: Bearer <token>`
- **Response interceptor:** on 401, queues concurrent requests, calls `/api/v1/auth/refresh`, saves the new `accessToken` to `localStorage`, retries. On refresh failure, clears `localStorage` and rejects.

**Rule:** Never call `axios` directly from a component or page. Always go through a service function that uses `apiClient`.

---

## Service Layer

Every API resource gets a service file in `src/services/`. Service functions:

- Accept typed arguments
- Call `apiClient` using constants from `apiEndpoints.ts`
- Return typed data (unwrap `.data.data` from the response envelope)
- Do not catch errors — let them propagate to the caller (React Query or the component)

```ts
// Example pattern
import { apiClient } from "@/lib/api-client";
import { API_ENDPOINTS } from "@/constants/apiEndpoints";
import type { User } from "@/types/auth";

export async function getMe(): Promise<User> {
  const res = await apiClient.get(API_ENDPOINTS.AUTH.ME);
  return res.data.data.user;
}
```

---

## State Management

**Auth state:** Zustand store at `src/store/authStore.ts` with `persist` middleware (localStorage key: `auth-store`).

Store shape (to be implemented):

```ts
interface AuthState {
  user: User | null;
  accessToken: string | null;
  login: (user: User, accessToken: string) => void;
  logout: () => void;
}
```

`accessToken` is also written to `localStorage` directly so the axios interceptor can read it without importing the store.

**Server state:** TanStack Query (React Query) for all list/detail fetches. Install when first needed. Never use `useState` + `useEffect` for data fetching.

**UI state (modals, toasts, etc.):** local `useState` or Zustand — do not mix into the auth store.

---

## Forms

Every form uses React Hook Form + Zod:

```tsx
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, type LoginFormValues } from "@/types/auth";

const form = useForm<LoginFormValues>({
  resolver: zodResolver(loginSchema),
  defaultValues: { email: "", password: "" },
});
```

Zod schemas live in `src/types/`. The schema in `types/auth.ts` must match the backend validator shape exactly (same field names, same rules). When a schema is shared between FE and BE, any change to one must be reflected in both.

---

## Routing & Route Guards

Route groups:

- `(auth)` — public, redirect to dashboard if already logged in
- `(admin)` — requires `role === 'admin'`
- `(client)` — requires `role === 'end_client'` AND `status === 'approved'`

Route guard logic belongs in the layout file of each route group (or a `useProtectedRoute` hook called from the layout), not scattered across pages.

Route constants live in `src/constants/routes.ts` — always use these, never hardcode strings in `router.push()` or `<Link href>`.

---

## Layout

**Admin panel:** Sidebar + topbar. Sidebar holds all nav links (Dashboard, Orders, End-Clients, Delivery Partners, Rate Cards, Reports, Audit Log). Topbar shows logo + current page breadcrumb (`ADMIN · PAGE NAME`). Desktop only — no responsive needed.

**End-Client panel:** Topbar-only (no sidebar). Topbar shows logo + breadcrumb (`END-CLIENT · PAGE NAME`). Best-effort responsive using Tailwind breakpoints.

Every page then has: `<PageHeader>` (title + subtitle + action buttons), followed by content.

---

## Design System (from design.pdf)

**Primary brand color:** Orange `~#E8920A` — used for primary buttons, active filter chips, logo.

**Status badge colors:**
| Status | Color |
|--------|-------|
| Delivered | Green |
| Out for Delivery | Purple |
| In Transit / Picked Up | Blue |
| Manifested / Created | Gray |
| RTO | Red-orange |
| Approved | Green |
| Pending | Amber |
| On-Hold | Amber |
| Rejected | Red |

**Partner avatar:** Colored square with initial letter — D=red, E=blue, B=dark navy, S=green, X=purple.

**Page background:** Light gray `~#F5F5F5`. Cards: white with subtle border, rounded corners.

**Order number format:** `SHL-NNNNN` (e.g. `SHL-24891`) — not `ORD-2026-000123` from context.md.

---

## Shared Components to Build Once

| Component                                        | Used in                               |
| ------------------------------------------------ | ------------------------------------- |
| `<StatusBadge status />`                         | Every table, tracking, dashboard      |
| `<PartnerAvatar slug />`                         | Orders, tracking, partners, routing   |
| `<KpiCard label value delta />`                  | Admin dashboard, End-Client dashboard |
| `<FilterTabs options />`                         | Orders, End-Clients, Audit Log        |
| `<DataTable />` with skeleton/empty/error states | Every list page                       |
| `<PageHeader title subtitle actions />`          | Every page                            |

---

## Resolved BRD Open Items (from design.pdf)

| Question            | Answer                                                                                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| KYC document list   | GST certificate, PAN card, Aadhaar (front & back), Cancelled cheque, Address proof                                                                            |
| KYC fields          | Business name, address, contact person, contact phone, GSTIN, PAN, Aadhaar last 4, Bank account                                                               |
| Bulk upload row cap | 1,000 rows max, 10 MB, CSV or XLSX                                                                                                                            |
| Rate card structure | Weight slabs × 4 zones (A Local / B Regional / C National / D Special) + COD charge (2.5% or ₹35 flat), RTO (75% of forward), Fuel surcharge (12%), GST (18%) |

---

## UI Conventions

- **Loading states:** every list/detail view must have a skeleton loader — not a spinner alone.
- **Error states:** every fetch must show an error state with a retry option.
- **Empty states:** every list must handle the zero-results case explicitly.
- Use a shared `<DataState />` component (to be created) so these three states are consistent.
- **Toasts:** use `sonner`. Success / error / info only — no warning toasts for now.
- **Tables:** paginated, server-driven (page + limit as query params). Never load all records.
- **Admin panel:** desktop only — no need to add responsive breakpoints.
- **End-Client panel:** best-effort responsive using Tailwind's responsive utilities (`sm:`, `md:`).
- **Dates:** format with `date-fns` in the user's local timezone — never raw ISO strings.

---

## TypeScript Rules

- `strict: true` is on — no `any` unless genuinely unavoidable (document why with a comment).
- All API response shapes must have explicit types in `src/types/`.
- Use `import type` for type-only imports.
- Path alias `@/` maps to `src/` — always use it, never relative `../../`.

---

## What's Built

### Infrastructure

| File                            | Purpose                                                                   |
| ------------------------------- | ------------------------------------------------------------------------- |
| `src/lib/api-client.ts`         | Axios instance: Bearer token injection + 401 auto-refresh                 |
| `src/types/auth.ts`             | User, ApiEnvelope, LoginPayload, RegisterPayload, MePayload + Zod schemas |
| `src/constants/apiEndpoints.ts` | AUTH: LOGIN, REGISTER, LOGOUT, REFRESH, ME                                |
| `src/constants/routes.ts`       | All FE route path constants                                               |
| `src/utils/apiError.ts`         | `extractApiError(error)` — unwraps Axios error message for toasts         |
| `src/store/authStore.ts`        | Zustand auth store with persist — `setAuth`, `clearAuth`                  |
| `src/services/authService.ts`   | login, register, logout, getMe — return unwrapped typed payloads          |
| `src/app/layout.tsx`            | Root layout: Geist font, Toaster (sonner), metadata                       |
| `src/app/page.tsx`              | Root redirect: → /admin or /client or /login based on role                |

### UI Components

| File                               | Purpose                                                         |
| ---------------------------------- | --------------------------------------------------------------- |
| `src/components/shared/Logo.tsx`   | Shiplane logo with "" tagline, `size` prop                      |
| `src/components/ui/Button.tsx`     | `variant: primary\|outline\|ghost`, `loading` prop with spinner |
| `src/components/ui/Input.tsx`      | Labeled input with `error` message and `endIcon` slot           |
| `src/components/auth/AuthCard.tsx` | Centered auth form wrapper with Logo, title, subtitle           |

### Auth Pages & Layouts

| File                               | Purpose                                                     |
| ---------------------------------- | ----------------------------------------------------------- |
| `src/app/(auth)/layout.tsx`        | Redirects logged-in users away; gray-50 centered background |
| `src/app/(auth)/login/page.tsx`    | Login form: email + password (show/hide) + forgot link      |
| `src/app/(auth)/register/page.tsx` | Register form: email + password with requirements hint      |
| `src/app/(admin)/layout.tsx`       | Admin route guard + sidebar shell + topbar; logout handler  |
| `src/app/(admin)/admin/page.tsx`   | Admin dashboard placeholder                                 |
| `src/app/(client)/layout.tsx`      | Client route guard + topbar + KYC status redirect; logout   |
| `src/app/(client)/client/page.tsx` | Client dashboard placeholder                                |

### Route structure

```
/              → root redirect (role-based)
/login         → (auth) group
/register      → (auth) group
/admin         → (admin) group, requires role=admin
/client        → (client) group, requires role=end_client + status=approved
/kyc           → (client) group (page to be built in KYC feature)
```

---

## Keeping This File Current

When you add a new module or establish a new pattern, update:

- The "What's Built" table above
- The folder structure diagram if new directories are added
- Root `../CLAUDE.md` build status checklist
