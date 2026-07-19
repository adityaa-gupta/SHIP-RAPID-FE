# Ship-Rapid — Frontend

Web UI for **Ship-Rapid**, a logistics handling platform. It has two panels: an **Admin panel** for the business that runs the platform, and an **End-Client panel** for their customers who submit KYC, place orders, and track shipments.

> Backend API lives in the companion repo **ship-rapid-be**.

---

## Tech Stack

| Purpose | Choice |
|---------|--------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS v4 |
| Forms | React Hook Form + Zod (`@hookform/resolvers/zod`) |
| Server state | TanStack Query (React Query) |
| Auth state | Zustand (persisted to localStorage) |
| HTTP | axios (Bearer token + 401 auto-refresh interceptor) |
| Toasts | sonner · **Icons** lucide-react |
| Excel/CSV | xlsx (SheetJS) · **Charts** Recharts |

> ⚠️ This is **Next.js 16** — APIs and conventions may differ from older versions. See [`AGENTS.md`](./AGENTS.md).

---

## Getting Started

```bash
npm install
cp .env.example .env.local     # set NEXT_PUBLIC_API_URL
npm run dev                    # http://localhost:3000
```

Build & run production:

```bash
npm run build
npm start
```

### Environment

| Var | Purpose |
|-----|---------|
| `NEXT_PUBLIC_API_URL` | Backend API base URL (e.g. `http://localhost:4000`). Must be `NEXT_PUBLIC_` to reach the browser bundle. |

---

## Two Panels

**Admin** (`/admin/*`, desktop-first, sidebar + topbar) — approve/reject End-Clients, manage delivery partners, rate cards (domestic **and** international), delivery types & pincode serviceability, view all orders, place orders on behalf of clients, dashboard, reports, audit log.

**End-Client** (`/client/*`, responsive, topbar-only) — register via invite, submit KYC, place single & bulk orders, compare international rates, track shipments, download labels/exports.

---

## Key Features

- **Auth** — login / invite-accept / forgot-reset flows, role + KYC-status route guards
- **KYC** — draft + submit with Supabase document uploads
- **Orders** — multi-step wizard, live freight estimate, bulk XLSX upload + freight-invoice download, pincode typeahead (FM/LM + payment-mode aware)
- **Order tracking** — vertical status timeline, track-by-number, admin status override
- **Rate cards** — B2B zone-matrix + B2C slab editors
- **International** — rate-card management, booking wizard, and a **compare-then-select** rate panel (pick the cheapest partner from live quotes)
- **Reports** — KPI cards + Recharts dashboards

---

## Project Structure

```
src/
├── app/
│   ├── (auth)/          # login, register, accept-invite, forgot/reset password
│   ├── (admin)/         # admin panel (sidebar layout, role guard)
│   └── (client)/        # end-client panel (topbar layout, role + status guard)
├── components/          # ui primitives, orders, rateCards, reports, shared
├── constants/           # apiEndpoints, routes, countries, support
├── services/            # typed API clients (one per module)
├── store/               # Zustand auth store
├── types/               # shared types + Zod schemas
├── hooks/ · lib/ · utils/
```

- `lib/api-client.ts` is the only place that creates the axios instance (token + refresh).
- Never call `axios` directly from a component — always go through a `services/*` function.

See [`CLAUDE.md`](./CLAUDE.md) for detailed frontend patterns and conventions.
