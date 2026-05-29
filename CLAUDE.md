@AGENTS.md

# Frontend: ship-rapid-fe

Next.js 16 (App Router) + TypeScript. Read the root `../CLAUDE.md` first for project-wide context, rate card system details, and pincode serviceability rules.

---

## Stack & Key Libraries

| Purpose | Library | Notes |
|---------|---------|-------|
| Framework | Next.js 16 (App Router) | |
| Language | TypeScript (strict) | |
| Styling | Tailwind CSS v4 | |
| Forms | React Hook Form + Zod | `@hookform/resolvers/zod` |
| HTTP client | axios | Auto-refresh interceptor on 401 |
| Auth state | Zustand with persist | localStorage key: `auth-store` |
| Server state | TanStack Query (React Query) | Installed and in use |
| Toasts | sonner | `<Toaster />` in root layout |
| Icons | lucide-react | |
| Excel/CSV | xlsx (SheetJS) | Bulk sample download + invoice download |
| Charts | Recharts | Reports page |

---

## Folder Structure

```
src/
├── app/
│   ├── layout.tsx               # Root layout: Geist font, Toaster, QueryClientProvider
│   ├── page.tsx                 # Root redirect (role-based: admin → /admin, client → /client)
│   ├── providers.tsx            # QueryClientProvider wrapper
│   ├── globals.css
│   ├── api/send-email/          # Next.js API route (email fallback if needed)
│   ├── (auth)/                  # Public group — login, register, accept-invite, forgot/reset-password
│   ├── (admin)/                 # Admin panel — sidebar + topbar layout, role guard
│   └── (client)/                # End-Client panel — topbar-only layout, role + status guard
├── components/
│   ├── auth/
│   │   ├── AuthCard.tsx         # Centered auth form wrapper
│   │   └── AuthSplitLayout.tsx  # Split-screen auth layout
│   ├── orders/
│   │   ├── OrderWizard.tsx      # Multi-step order creation wizard
│   │   ├── OrderFormFields.tsx  # All order form fields (pickup, recipient, package, etc.)
│   │   ├── PincodeTypeahead.tsx # Debounced pincode search with FM/LM + payment mode filtering
│   │   └── BulkUploadModal.tsx  # Bulk upload modal: sample download, upload, results, invoice
│   ├── rateCards/
│   │   ├── RateCardForm.tsx     # Rate card create/edit form (all charge fields)
│   │   └── ZoneManagementSection.tsx  # Zone matrix editor (B2B grid + B2C slabs)
│   ├── reports/
│   │   ├── KpiCards.tsx
│   │   ├── OrdersOverTimeChart.tsx
│   │   ├── StatusFunnelChart.tsx
│   │   ├── DeliveryRateTrendChart.tsx
│   │   ├── ClientGrowthChart.tsx
│   │   ├── AdminVsClientChart.tsx
│   │   ├── WeeklyPatternChart.tsx
│   │   ├── ClientActivityChart.tsx
│   │   ├── ClientStatusBreakdownChart.tsx
│   │   ├── StatePerformanceTable.tsx
│   │   ├── ReportFilters.tsx
│   │   └── ChartCard.tsx
│   ├── shared/
│   │   ├── Logo.tsx
│   │   └── StatusBadge.tsx
│   └── ui/
│       ├── Button.tsx           # variant: primary|outline|ghost, loading prop
│       ├── Input.tsx            # label, error, endIcon slot
│       └── MultiSelectDropdown.tsx
├── constants/
│   ├── apiEndpoints.ts          # All API path strings — never hardcode in components
│   └── routes.ts                # All FE route constants
├── hooks/
│   └── usePincodeAutofill.ts    # Auto-fills city/state when pincode changes (for pickup)
├── lib/
│   └── api-client.ts            # Axios instance: Bearer token injection + 401 auto-refresh
├── services/
│   ├── authService.ts           # login, register, logout, getMe, inviteClient, resetPassword
│   ├── clientService.ts         # listClients, getClient, updateClientDeliveryType
│   ├── deliveryTypeService.ts   # listDeliveryTypes, listPincodes, updatePincode
│   ├── kycService.ts            # getKyc, saveDraft, submitKyc, adminReviewKyc
│   ├── orderService.ts          # createOrder, listOrders, bulkUpload, estimateRate, serviceablePincodes
│   ├── rateCardService.ts       # listRateCards, getRateCard, createRateCard, updateRateCard
│   ├── reportService.ts         # getReportData (KPIs + all chart datasets)
│   └── auditLogService.ts       # listAuditLogs
├── store/
│   └── authStore.ts             # Zustand: { user, accessToken, setAuth, clearAuth }
├── types/
│   ├── auth.ts                  # User, LoginPayload, RegisterPayload + Zod schemas
│   ├── client.ts                # Client type
│   ├── deliveryType.ts          # DeliveryType, ServiceablePincode, ServiceabilityType
│   ├── kyc.ts                   # KycData, KycStatus
│   ├── order.ts                 # Order, CreateOrderFormValues, AdminCreateOrderFormValues
│   ├── pagination.ts            # PaginatedResult<T>
│   ├── rateCard.ts              # RateCard, IZone types
│   └── reports.ts               # ReportData, KpiData, chart dataset types
└── utils/
    ├── apiError.ts              # extractApiError(error) — unwraps Axios error for toasts
    └── downloadCsv.ts           # CSV download helper
```

---

## Pages Built

### Admin Panel (`/admin/...`)
| Route | Page | Features |
|-------|------|---------|
| `/admin` | Dashboard | Placeholder |
| `/admin/end-clients` | Client list | Table, invite modal, filters |
| `/admin/end-clients/[id]` | Client detail | KYC review, delivery type, order history |
| `/admin/orders` | All orders | List with filters, place order modal (admin creates for client) |
| `/admin/rate-cards` | Rate card list | List, active toggle |
| `/admin/rate-cards/new` | Create rate card | Full form with zone matrix editor |
| `/admin/rate-cards/[id]` | Edit rate card | Edit all fields + zone matrix |
| `/admin/delivery-types` | Delivery types | List of types with pincode counts |
| `/admin/delivery-types/[key]` | Delivery type detail | Pincode table, click-to-edit panel (serviceability/prepaid/cod/FM center/LM center) |
| `/admin/audit-log` | Audit log | Paginated action log |
| `/admin/reports` | Reports | KPI cards + 8 Recharts charts with filters |
| `/admin/email-templates` | Email templates | Placeholder |
| `/admin/delivery-partners` | Delivery partners | Placeholder |

### Client Panel (`/client/...`)
| Route | Page | Features |
|-------|------|---------|
| `/client` | Dashboard | Placeholder |
| `/client/orders` | Orders | List + single order wizard + bulk upload |
| `/client/kyc` | KYC | Draft save + submit, document upload |
| `/client/track` | Track | Tracking placeholder |
| `/client/profile` | Profile | Account info |
| `/client/settings` | Settings | Placeholder |

### Auth (`/login`, `/register`, etc.)
- `/login` — email + password, redirect by role
- `/register` — self-register (not primary flow, invite is)
- `/accept-invite?token=...` — set password from invite link
- `/forgot-password` — sends reset link
- `/reset-password?token=...` — set new password

---

## Key Component Patterns

### PincodeTypeahead
```tsx
<PincodeTypeahead
  deliveryTypeKey={orderType}       // 'b2b' | 'b2c' | ...
  isAdmin={false}
  context="pickup"                  // 'pickup' = FM filter | 'delivery' = LM filter
  paymentMode={paymentMode}         // 'prepaid' | 'cod' — gates delivery pincode
  value={pincode}
  onPincodeChange={(pin) => ...}
  onCityState={(city, state) => ...}
  onServiceabilityChange={(ok) => ...}
  error={...}
/>
```
- Debounced search (300ms), min 3 chars
- On 6-digit exact match with paymentMode filter failing: does a second search WITHOUT paymentMode to distinguish "not serviceable" vs "payment mode not available at this pincode"
- Error messages: "Pickup/Delivery not available at this pincode" | "Prepaid/COD not available at this pincode"

### OrderFormFields (freight estimate)
- Watches pickup pincode, delivery pincode, weight, dimensions, orderAmount, codAmount
- Debounced 600ms after all 5 values are present + delivery is serviceable
- Calls `estimateRate()` and shows breakdown: Route, Dead weight, Chargeable weight @ rate, FSC, Docket, FOV, Green Tax, COD charge, Subtotal, GST, **Total**

### BulkUploadModal
- Mode: `'client'` or `'admin'` (admin mode shows client selector)
- Downloads sample XLSX on "Sample" button click (33 columns, 2 sample rows)
- After upload success: shows inline preview table (order#, recipient, route, freight) + "Freight Invoice" XLSX download
- `BulkCreatedEntry` type from `orderService.ts` drives both the table and the download

---

## API Client

`src/lib/api-client.ts` — only place that calls `axios.create()`.
- Base URL: `process.env.NEXT_PUBLIC_API_URL` (defaults to `http://localhost:4000`)
- `withCredentials: true` — needed for httpOnly refresh token cookie
- Request interceptor: reads `accessToken` from `localStorage`, attaches as `Authorization: Bearer`
- Response interceptor: on 401, queues concurrent requests, calls `/api/v1/auth/refresh`, retries. On refresh failure, clears `localStorage` and rejects.

Never call `axios` directly from a component. Always use a service function.

---

## Service Layer Pattern

```ts
export async function createOrder(data: CreateOrderFormValues): Promise<Order> {
  const res = await apiClient.post(API_ENDPOINTS.ORDERS.CREATE, data);
  return res.data.data.order;
}
```

- Accept typed args
- Call `apiClient` using `API_ENDPOINTS` constants
- Return typed data (unwrap `.data.data`)
- Do NOT catch errors — let them propagate to TanStack Query or the component

---

## Key Types

### orderService.ts
```ts
export interface BulkCreatedEntry {
  row, orderNumber, recipientName, deliveryPincode, deliveryCity, deliveryState,
  deliveryType, paymentMode, codAmount, weightGrams, originZone, destZone, estimatedFreight
}

export interface FreightBreakdown {
  originZone, destZone, deadWeightKg, volWeightKg, chargeableWeightKg,
  baseRate, baseFreight, fuelSurcharge, hpJkNeSurcharge, minFreightApplied,
  docketCharges, fov, greenTax, codCharge, subtotalBeforeGst, gst, total
}
```

### deliveryType.ts
```ts
export type ServiceabilityType = 'FM + LM' | 'FM Only' | 'LM Only';

export interface ServiceablePincode {
  pincode, city, state, serviceability, prepaid, cod, fmCenter, lmCenter
}
```

---

## State Management

- **Auth state:** Zustand store (`authStore.ts`) — `{ user, accessToken, setAuth, clearAuth }`
- **accessToken** also written to `localStorage` directly for the axios interceptor
- **Server state:** TanStack Query for all list/detail fetches
- **UI state** (modals, panels): local `useState` — do not mix into auth store

---

## Routing & Route Guards

- `(auth)` — public; redirect to dashboard if already logged in
- `(admin)` — requires `role === 'admin'`; layout handles redirect
- `(client)` — requires `role === 'end_client'` AND `status === 'approved'`; layout redirects to `/client/kyc` if status ≠ approved

---

## Design Conventions

- **Primary color:** Orange `~#E8920A` — buttons, active chips, logo (`text-brand`)
- **Page background:** Light gray `~#F5F5F5`; cards: white with border, rounded
- **Status badge colors:** delivered=green, out_for_delivery=purple, in_transit/picked_up=blue, manifested/created=gray, rto=orange, cancelled/exception=red, approved=green, pending/on_hold=amber, rejected=red
- **Loading:** skeleton loaders (not spinners alone) on list/detail pages
- **Error:** error state with retry button on every fetch
- **Empty:** explicit zero-results state on every list
- **Toasts:** sonner, success/error/info only
- **Tables:** server-driven pagination (`page` + `limit` query params)
- **Admin panel:** desktop only, no responsive needed
- **End-Client panel:** best-effort responsive with Tailwind `sm:` / `md:` breakpoints
- **All UI:** mobile responsive (sidebars use hamburger overlay, grids start 1-col, tables get overflow-x-auto)

---

## Adding a New Feature Page

1. Create page under correct route group `(auth)`, `(admin)`, or `(client)`
2. Add route constant to `constants/routes.ts`
3. Add API endpoints to `constants/apiEndpoints.ts`
4. Add types/Zod schemas to `types/<module>.ts`
5. Add service functions to `services/<module>Service.ts`
6. Wire form with React Hook Form + Zod
7. Add to sidebar nav in `(admin)/layout.tsx` if applicable
