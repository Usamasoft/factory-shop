# A Factory Shop POS

A modern, full-featured EPOS (Electronic Point of Sale) web application for **A Factory Shop** — Garments & School Uniforms, located in Shujabad.

Built with **Next.js 15 (App Router)**, **Prisma**, **NextAuth.js v5**, **Tailwind CSS**, **shadcn/ui**, **Zustand**, and **Recharts**.

---

## Features

### POS / Billing
- Fast product grid with category filter & search
- Multi-item cart with per-item & bill-level discounts
- Variant picker (size / color)
- Cash / Card / Online payment with change calculation
- Printable receipt
- Hold / Resume orders (persisted in browser)
- Keyboard shortcuts: **F1** new · **F2** hold · **F3** resume · **F5** discount · **F8** pay · **/** search

### Inventory
- Product CRUD with variants (size, color, SKU, stock, low-stock threshold)
- Real-time stock deduction on sale
- Stock In / Out / Adjustment entries with logs
- Inventory valuation & low-stock alerts

### Orders
- Full order history with filters (status, date, customer, cashier)
- Order detail view with item breakdown and profit (admin only)
- Receipt reprint

### Refunds
- Full or partial refunds
- Cashier/Staff initiate → Admin approves
- Method selection (cash / card / online)
- Auto status update (REFUNDED / PARTIAL_REFUND)

### Offers & Discounts
- Percent or fixed-amount offers
- Time-bound (start / end date)
- Apply to all products or selected products
- Badge shown on POS product cards

### Reports & Analytics
- Revenue, COGS, gross profit, net profit, profit %
- Day / Month / Year grouping with line chart
- Top-selling products bar chart
- Payment method pie chart
- **PDF export** (summary + daily breakdown)
- **Excel export** (multiple sheets)
- Quick ranges: Today · 7d · 30d · This Month · This Year

### Labour & Expenses
- Employee management (cashier, manager, helper, tailor)
- Monthly salary tracking
- Expense log (salary, purchase, rent, utility, other)
- Labour costs flow into P&L

### Multi-user & Audit
- Role-based access (ADMIN · STAFF · CASHIER)
- Session-based auth via NextAuth
- Activity log (every create / update / delete / sale / login)

### UI/UX
- Clean, modern UI (Shopify-inspired)
- Dark & Light mode with system detection
- Responsive (POS shines at 1280+, works on tablets)
- Keyboard-first POS workflow
- PWA-ready (add-to-home, offline app shell)

---

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
Copy `.env.example` to `.env` and adjust:
```bash
cp .env.example .env
```
The default config uses **SQLite** (zero setup — creates `prisma/dev.db`).

### 3. Initialize database & seed
```bash
npm run db:push
npm run db:seed
```
Seed creates:
- **Admin:** `admin@factoryshop.pk` / `admin123`
- **Cashier:** `cashier@factoryshop.pk` / `cashier123`
- Sample categories (Pants, Shirts, School Uniforms, etc.)
- Sample products with variants

### 4. Run dev server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) → you'll be redirected to `/login`.

---

## Switching to PostgreSQL

1. Edit `prisma/schema.prisma`:
   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```
2. Update `DATABASE_URL` in `.env`:
   ```
   DATABASE_URL="postgresql://user:password@localhost:5432/pos?schema=public"
   ```
3. Run migrations:
   ```bash
   npm run db:migrate
   npm run db:seed
   ```

---

## Project Structure

```
├── app/
│   ├── (auth)/login/            Login page
│   ├── (dashboard)/
│   │   ├── dashboard/           Home dashboard
│   │   ├── pos/                 POS billing screen
│   │   ├── products/            Product management
│   │   ├── inventory/           Stock levels & logs
│   │   ├── orders/              Order history + detail
│   │   ├── refunds/             Refund management
│   │   ├── offers/              Discounts & offers
│   │   ├── labour/              Employee management
│   │   ├── expenses/            Expense log
│   │   ├── reports/             Sales & profit analytics
│   │   ├── activity/            Audit log
│   │   └── settings/            Users & categories
│   └── api/                     REST API routes
├── components/
│   ├── ui/                      shadcn-style primitives
│   ├── dashboard/               Sidebar, header
│   ├── theme-provider.tsx
│   └── theme-toggle.tsx
├── lib/
│   ├── auth.ts                  NextAuth config
│   ├── prisma.ts                Prisma client singleton
│   ├── activity.ts              Audit log helper
│   └── utils.ts                 Formatters & utilities
├── prisma/
│   ├── schema.prisma            Full DB schema
│   └── seed.ts                  Seed script
├── store/
│   └── pos-store.ts             Zustand cart + held orders
├── public/
│   ├── manifest.json            PWA manifest
│   ├── sw.js                    Service worker (app shell cache)
│   └── icons/
└── middleware.ts                Auth route protection
```

---

## Keyboard Shortcuts (POS)

| Key | Action |
|-----|--------|
| **F1** | New / clear bill |
| **F2** | Hold current order |
| **F3** | Resume a held order |
| **F5** | Apply bill discount (prompt) |
| **F8** | Open payment |
| **/**  | Focus search |

---

## Roles & Permissions

| Route / Action | Admin | Staff | Cashier |
|----------------|:-----:|:-----:|:-------:|
| POS / Billing | ✓ | ✓ | ✓ |
| View own orders | ✓ | ✓ | ✓ |
| View all orders | ✓ | ✓ | ✗ |
| Manage products | ✓ | ✓ | ✗ |
| Manage inventory | ✓ | ✓ | ✗ |
| Create refund | ✓ | ✓ | ✗ |
| Approve refund | ✓ | ✗ | ✗ |
| Offers | ✓ | ✓ | ✗ |
| Labour / Expenses | ✓ | ✗ | ✗ |
| Reports | ✓ | ✗ | ✗ |
| Users & Categories | ✓ | ✗ | ✗ |

---

## Production Deployment

### Vercel (recommended)
1. Push repo to GitHub.
2. Import into Vercel.
3. Set env vars (`DATABASE_URL`, `AUTH_SECRET`).
4. Use PostgreSQL (Supabase, Neon, Railway).

### Self-hosted
```bash
npm run build
npm run start
```

---

## Scripts

| Script | Purpose |
|--------|---------|
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm run start` | Production server |
| `npm run db:push` | Apply schema (no migration files — SQLite) |
| `npm run db:migrate` | Create migration (PostgreSQL workflow) |
| `npm run db:seed` | Seed demo data |
| `npm run db:studio` | Open Prisma Studio DB browser |

---

## License

Private — A Factory Shop, Shujabad.
