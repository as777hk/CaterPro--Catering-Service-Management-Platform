# CaterPro — Catering Service Management Platform

CaterPro is a full-stack catering marketplace and event operations platform connecting customers with professional catering businesses. Customers browse menus, request bookings and pay the full server-calculated amount only after the catering service is completed.

## Live project
- Frontend: https://caterpro-web-hk777.vercel.app
- API: https://caterpro-api-hk777.vercel.app
- API health: https://caterpro-api-hk777.vercel.app/health

The checked-in source is maintained in this repository as a monorepo with separate `client/` and `server/` applications so each can be deployed independently.

## Technology stack
- **Client:** Next.js 14 App Router, React 18, TypeScript, Tailwind CSS 3, Framer Motion, Recharts, Lucide React and Sonner.
- **Server:** Express 5, Node.js, TypeScript and MongoDB native driver.
- **Authentication:** Better Auth, MongoDB adapter, JWT plugin, jose local JWKS lookup with remote JWKS fallback, and RBAC.
- **Payments:** Stripe Checkout and signed Stripe webhook verification.
- **AI:** Gemini API used for event preference extraction; recommendations and price details are formed only from active MongoDB packages.

## Key features
- Public homepage, featured catering packages, categories and package galleries using the supplied Unsplash image set.
- Catalogue search by package name, category and minimum/maximum price, with price sorting, newest sorting and pagination.
- Embedded `menuItems[]` inside each catering package; there is no separate Menu Management route.
- Customer, Catering Manager and Admin dashboards with MongoDB aggregation analytics and Recharts visualizations.
- Customer event requests, booking history, Pending-only cancellation, status tracking and post-payment review form.
- Manager package CRUD, embedded menu-item builder, booking accept/reject, sequential event progression and revenue views.
- Admin user/manager authorization, customer and package search, package visibility/featured controls, categories, bookings and transaction records.
- Strict Pay-After-Service-Completion: checkout is blocked until `bookingStatus === "completed"`; no quote, negotiation, advance or partial payment flow exists.
- Full payment only; the backend calculates `pricePerPerson * guestCount` from MongoDB and marks Paid only after Stripe session/webhook verification.
- Unique partial MongoDB index prevents more than one paid transaction per booking.
- Floating CaterPro Assistant grounded in live published, available MongoDB packages.
- Responsive warm-cream/espresso/terracotta/teal brand, Playfair Display and Plus Jakarta Sans fonts, custom CaterPro SVG and current X brand mark.
- Session-hydration dashboard skeleton, loading/error states, custom 404 and unauthorized pages.

## Repository structure
- `client/` — Next.js frontend.
- `server/` — Express API, Better Auth integration, RBAC, business workflows, Stripe and Gemini handlers.
- `.github/workflows/ci.yml` — GitHub Actions install, type-check and production build for both apps.

## Local setup

### 1. Backend
```bash
cd server
cp .env.example .env
npm install
npm run seed
npm run dev
```

Configure `MONGODB_URI`, `MONGODB_DB`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` and `CLIENT_URL` in `server/.env`. The seed command always ensures the five categories. It adds the six sample packages when the two specified manager accounts already exist.

### 2. Local demo accounts (development/test only)
To create the supplied demo Admin, two Managers and three Customer accounts together with the six sample packages:
```bash
cd server
ENABLE_DEMO_SEED=true npm run seed
```

The local-only default password for these demo accounts is `Password@1234`. You can override it with `DEMO_SEED_PASSWORD`. The script explicitly refuses to create demo accounts when `NODE_ENV=production`; do not reuse the demo password for a live account.

### 3. Frontend
In a second terminal:
```bash
cd client
cp .env.example .env.local
npm install
npm run dev
```

Set `NEXT_PUBLIC_API_URL=http://localhost:5000/api` and `NEXT_PUBLIC_AUTH_URL=http://localhost:5000`.

## Production first-run
1. Register the intended first administrator using the normal signup page.
2. Set `INITIAL_ADMIN_EMAIL` to that exact address in the server environment.
3. Run `npm run promote-admin` once from `server/`; the script refuses to replace an existing Admin.
4. Remove `INITIAL_ADMIN_EMAIL` after promotion.
5. Sign up Manager accounts with their real email addresses and authorize them from the Admin dashboard.
6. Run `npm run seed` after the two sample manager accounts exist if the supplied six sample packages are required in that production database.

No shared demo password is installed in production.

## Environment variables
See `server/.env.example` and `client/.env.example`. Google OAuth, Gemini and Stripe require provider credentials. Set Stripe webhook URL to `https://<API_HOST>/api/payments/webhook` and subscribe to `checkout.session.completed`, `checkout.session.async_payment_succeeded` and `checkout.session.expired`.

**Stripe onboarding note:** BDT is the configured presentment currency, but Stripe merchant onboarding is limited to supported account countries. A Stripe account must be owned by a supported business/entity; confirm that the account can accept BDT before enabling live payments.

Never commit `.env` files or expose Better Auth, MongoDB, Google OAuth, Gemini or Stripe private keys through `NEXT_PUBLIC_*` variables.

## Security and business invariants
- Public signup always creates a Customer; `role` and `isActive` are Better Auth fields with `input: false`.
- Express verifies JWTs with jose using the local MongoDB JWKS collection and remote Better Auth JWKS fallback.
- Every protected API checks current user role, active status and resource ownership.
- The booking total is calculated from stored package price and guest count; client totals are ignored.
- Customers can cancel only while `bookingStatus === "pending"`.
- Manager progression is sequential: `confirmed → preparation → in_progress → completed`.
- Managers have no payment mutation endpoint and cannot mark a booking Paid.
- Stripe Checkout is available only when `bookingStatus === "completed"` and payment is not already Paid.
- Successful payment requires a verified Stripe Checkout Session or signed webhook event with matching customer, currency and server-calculated amount.
- A MongoDB unique partial index on `transactions.bookingId` where `status: "paid"` prevents duplicate paid transactions.
- Historical bookings preserve a complete package/menu snapshot.

## NPM packages

**Client:** `next`, `react`, `react-dom`, `better-auth`, `framer-motion`, `recharts`, `sonner`, `lucide-react`, `clsx`, `tailwind-merge`, `zod`, `tailwindcss`, `postcss`, `autoprefixer`, `typescript`, `eslint`, `eslint-config-next`.

**Server:** `express`, `mongodb`, `better-auth`, `@better-auth/mongo-adapter`, `jose`, `stripe`, `cors`, `dotenv`, `zod`, `typescript`, `tsx`.

## Delivery checklist
- [x] More than 20 meaningful client and 12 meaningful server commits in the existing monorepo history.
- [x] README, live URLs, setup instructions and dependency list.
- [x] Backend catalogue search, filtering, sorting and pagination.
- [x] Customer, Manager and Admin roles and dashboards.
- [x] Booking lifecycle, status history and strict Pay-After-Service-Completion checks.
- [x] Stripe Checkout/session verification/webhook handler and duplicate-paid guard.
- [x] MongoDB `$facet`, `$group` and `$lookup` analytics.
- [x] Database-grounded CaterPro Assistant and seeded categories/packages.
- [x] Local-only demo seed and one-time initial Admin promotion.
- [ ] Configure Google OAuth, Gemini and Stripe provider credentials in the intended production account.
- [ ] Promote the real first Admin and authorize the real Manager accounts.
- [ ] Re-deploy latest source revision after the Vercel daily deployment quota allows deployments.
