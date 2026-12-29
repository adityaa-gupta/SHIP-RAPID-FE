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
│   │   ├── OrderWizard.tsx           # Multi-step order creation wizard
│   │   ├── OrderFormFields.tsx       # All order form fields (pickup, recipient, package, etc.)
│   │   ├── PincodeTypeahead.tsx      # Debounced pincode search with FM/LM + payment mode filtering. Now used for BOTH pickup and delivery. Failure callouts include mailto link to SUPPORT_EMAIL.
│   │   ├── BulkUploadModal.tsx       # Bulk upload modal: sample download, upload, results, invoice
│   │   ├── OrderStatusTimeline.tsx   # Vertical timeline used on detail pages and /client/track
│   │   └── StatusUpdateModal.tsx     # Admin-only: status dropdown + required note → PATCH /admin/orders/:id/status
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
│   ├── apiEndpoints.ts          # All API path strings — never hardcode in components. Order extras: ORDERS.DETAIL(id), ORDERS.TRACK(orderNumber), ADMIN_ORDERS.DETAIL(id), ADMIN_ORDERS.UPDATE_STATUS(id)
│   ├── routes.ts                # All FE route constants. Includes ADMIN_ORDER_DETAIL(id), CLIENT_ORDER_DETAIL(id)
│   ├── support.ts               # SUPPORT_EMAIL — shown in pincode failure callouts and any other "contact us" surfaces
│   ├── orderStatus.ts           # ORDER_STATUSES (16), STATUS_COLORS (+ ring/dot), formatStatus — single source for status badges/dropdown
│   └── countries.ts             # ISO country list + dial codes (intl consignee + rate comparison)
├── hooks/
│   └── usePincodeAutofill.ts    # Auto-fills city/state when pincode changes (for pickup)
├── lib/
│   └── api-client.ts            # Axios instance: Bearer token injection + 401 auto-refresh
├── services/
│   ├── authService.ts           # login, register, logout, getMe, inviteClient, resetPassword
│   ├── clientService.ts         # listClients, getClient, updateClientDeliveryType
│   ├── deliveryTypeService.ts   # listDeliveryTypes, listPincodes, updatePincode
│   ├── kycService.ts            # getKyc, saveDraft, submitKyc, adminReviewKyc
│   ├── orderService.ts          # createOrder, listOrders, bulkUpload, estimateRate, serviceablePincodes, getOrderById, adminGetOrderById, trackOrderByNumber, adminUpdateOrderStatus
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
│   ├── order.ts                 # Order, CreateOrderFormValues, AdminCreateOrderFormValues, OrderStatus, TrackingSource, OrderTrackingEvent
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
| `/admin/orders` | All orders | List with filters, place order modal (admin creates for client). Rows are clickable → detail page. |
| `/admin/orders/[id]` | Order detail | Pickup/delivery cards, package, OrderStatusTimeline (admin variant), Update Status button. |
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
| `/client/orders` | Orders | List + single order wizard + bulk upload. Rows are clickable → detail page. |
| `/client/orders/[id]` | Order detail | Pickup/delivery cards, package, OrderStatusTimeline (read-only). |
| `/client/kyc` | KYC | Draft save + submit, document upload |
| `/client/track` | Track Shipment | Search input for `SHL-NNNNN` → calls `GET /orders/track/:orderNumber` (client-scoped) → renders status badge, summary cards, and OrderStatusTimeline. "View full detail" link jumps to `/client/orders/[id]`. |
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
  paymentMode={paymentMode}         // 'prepaid' | 'cod' — gates delivery pincode (delivery only)
  value={pincode}
  onPincodeChange={(pin) => ...}
  onCityState={(city, state) => ...}
  onServiceabilityChange={(ok) => ...}
  error={...}
/>
```
- Used for BOTH pickup AND delivery pincode fields. The pickup field used to be a plain `Input` with `usePincodeAutofill`; that hook is gone for orders (typeahead handles city/state via the `onCityState` callback).
- Debounced search (300ms), min 3 chars
- On 6-digit exact match with paymentMode filter failing: does a second search WITHOUT paymentMode to distinguish "not serviceable" vs "payment mode not available at this pincode"
- Failure callouts are red boxes that include `Need help? Contact us at <SUPPORT_EMAIL>` with a `mailto:` link. Messages: "Pickup/Delivery not available at this pincode" | "Prepaid/COD not available at this pincode"

### OrderFormFields (freight estimate)
- Watches pickup pincode, delivery pincode, weight, dimensions, orderAmount, codAmount, shipmentType, qcRequired
- Debounced 600ms; gated on BOTH `pickupServiceable && deliveryServiceable` (parent's `onServiceabilityChange` receives the AND)
- L/W/H are required fields (asterisk on label, errors inline) — so volumetric weight is always computed
- Shipment Type radio is hidden when `orderType === 'b2b'`; B2B is forward-only. QC toggle only renders for non-B2B reverse shipments.
- When `paymentMode` changes to `'cod'` (or `orderAmount` changes while `paymentMode === 'cod'` and `codAmount === 0`), auto-fills `codAmount` from `orderAmount`. Manual entries are not overwritten.
- Calls `estimateRate()` and shows breakdown: Route OR Dest zone, Dead weight, Vol weight, Chargeable, Rate card name, FSC, Docket, FOV, Green Tax, COD, RVP, QC, Subtotal, GST, **Total**.
- B2C chargeable display: `4.8 Kg → 5 Kg slab` (uses `estimate.billedWeightKg`).

### OrderStatusTimeline
```tsx
<OrderStatusTimeline events={tracking} isAdmin={false} />
```
- Vertical timeline, newest first. One node per `OrderTrackingEvent`.
- Node = status badge, relative timestamp (`2 hours ago`), absolute on hover, source chip with icon (`Server` / `Truck` / `User` / `Globe`).
- `isAdmin`: when true, renders `by <changedBy.name>` for admin events and `Partner: <partnerStatus>` for partner_sync events. Both are hidden for the client view.
- Empty state: "No tracking events yet."
- Status colors mirror the list page's `STATUS_COLORS`. Each status also has a coloured dot via `STATUS_DOT`.

### StatusUpdateModal (admin only)
```tsx
<StatusUpdateModal orderId={id} currentStatus={order.status} onClose={...} />
```
- Status dropdown with all `ORDER_STATUS` values; current status shows `(current)` suffix.
- Required note textarea (1–500 chars, char counter at bottom-right).
- Submit disabled when status unchanged OR note empty/over-limit OR mutation pending.
- On success: invalidates `['admin-order', orderId]` query → detail page re-fetches and the new event appears at the top of the timeline.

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
  rateCardName,
  originZone, destZone,
  deadWeightKg, volWeightKg, chargeableWeightKg, billedWeightKg,
  baseRate, baseFreight, fuelSurcharge, hpJkNeSurcharge, minFreightApplied,
  docketCharges, fov, greenTax, codCharge, rvpCharge, qcCharge,
  subtotalBeforeGst, gst, total
}

// Order history types — 16-value operational workflow (see src/constants/orderStatus.ts)
export type OrderStatus    = 'NEW_ORDER' | 'PENDING_COD_CONFIRMATION' | 'COD_ORDER_CONFIRMED'
                            | 'VERIFICATION_PENDING' | 'QC_ACCEPTED' | 'ORDER_PACKED'
                            | 'INVOICES_PRINTED' | 'MANIFEST_GENERATED' | 'ORDER_SHIPPED'
                            | 'AWB_ACTIVATED' | 'DELIVERY_ATTEMPTED' | 'DELIVERED'
                            | 'FAILED_DELIVERY_ATTEMPTED' | 'RTO_IN_TRANSIT'
                            | 'RETURNED_TO_ORIGIN' | 'CANCELLED';
export type TrackingSource = 'system' | 'partner_sync' | 'admin' | 'webhook';

export interface OrderTrackingEvent {
  id, orderId, status, partnerStatus, source,
  changedBy: { id, name, email } | null,
  note, createdAt
}

export interface OrderWithTracking { order: Order, tracking: OrderTrackingEvent[] }

// Service exports
getOrderById(id):          Promise<OrderWithTracking>       // GET /orders/:id
adminGetOrderById(id):     Promise<OrderWithTracking>       // GET /admin/orders/:id
trackOrderByNumber(num):   Promise<OrderWithTracking>       // GET /orders/track/:orderNumber
adminUpdateOrderStatus(id, { status, note }): Promise<OrderWithTracking>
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
- **Order status badge colors:** defined once in `constants/orderStatus.ts` — `NEW_ORDER`=slate, COD/verification=amber, packing/QC=sky, manifest=indigo, shipped/AWB=blue, `DELIVERY_ATTEMPTED`=teal, `DELIVERED`=green, failed/`CANCELLED`=red, RTO=orange. Never redefine locally — import `STATUS_COLORS`/`formatStatus`.
- **Client status badge colors:** approved=green, pending/on_hold=amber, rejected=red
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

---

## Roles and Permissions

- `src/lib/permissions.ts` mirrors the backend permission list and maps each admin page to the permission it needs (`PAGE_ACCESS`). Add new admin pages there, or only super admins can open them.
- Hide or disable actions with `const can = useCan(); can('orders.create')`. Skip queries the user can't make (`enabled: can(...)`). The server is what enforces access.
- Use `<ReadOnly when={!canUpdate}>` around edit forms for view-only access. Never compare `user.role === 'admin'` to decide who may use the admin panel: use `isAdminPanelUser`.
- The admin layout refetches `/auth/me` every minute, so role changes show without signing in again.
- Super admins manage roles and members at `/admin/team`.
