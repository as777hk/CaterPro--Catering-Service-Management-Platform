# CaterPro — Catering Service Management Platform

CaterPro is a full-stack catering marketplace and event operations platform connecting customers with professional catering businesses. Customers discover menus, request event bookings and pay after service completion. Catering managers operate their packages and events from a dedicated dashboard, while administrators manage the platform.

## Live URLs
- **Frontend:** https://caterpro-web-hk777.vercel.app
- **Backend API:** https://caterpro-api-hk777.vercel.app
- **API health:** https://caterpro-api-hk777.vercel.app/health

## Technology stack
- **Client:** Next.js App Router, React, TypeScript, Tailwind CSS, Motion.
- **Server:** Express 5, Node.js, TypeScript and MongoDB.
- **Authentication:** Better Auth, MongoDB adapter, JWT plugin and JWKS verification.
- **Payments:** SSLCommerz integration (sandbox/live selected through environment configuration).
- **AI:** Gemini API integration with a database-grounded catalogue fallback.

## Key features
- Public catering marketplace with featured packages, categories and package details.
- Backend-driven package search, category/price filters, sorting and pagination.
- Three role-based dashboards: Customer, Catering Manager and Admin.
- Customer booking requests, booking history, cancellation while Pending and event progress tracking.
- Manager package CRUD with multiple embedded menu items, booking decisions and event management.
- Admin user/manager authorization, category/package management, booking and transaction monitoring.
- Pay-after-completion full payment; the backend calculates the amount and verifies gateway transactions before marking a booking Paid.
- MongoDB aggregation analytics for booking status, monthly revenue and popular packages.
- CaterPro Assistant recommends packages from actual active database records.
- Responsive public pages and dashboards, loading states, custom error/404 and unauthorized pages.

## Repository structure
- `client/` — Next.js frontend.
- `server/` — Express REST API, authentication, business logic and payment callbacks.
- `.github/workflows/ci.yml` — GitHub Actions type-check and production build checks for both apps.

## Local setup

### 1. Backend
```bash
cd server
cp .env.example .env
npm install
npm run seed
npm run dev
```

Configure `MONGODB_URI`, `MONGODB_DB`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` and `CLIENT_URL` in `server/.env`. Google OAuth, Gemini and SSLCommerz features require their respective provider credentials.

### 2. Frontend
In a second terminal:
```bash
cd client
cp .env.example .env.local
npm install
npm run dev
```

Set `NEXT_PUBLIC_API_URL=http://localhost:5000/api` and `NEXT_PUBLIC_AUTH_URL=http://localhost:5000`.

### 3. Initial administrator
1. Register the intended administrator account through the CaterPro registration page.
2. Set `INITIAL_ADMIN_EMAIL` to that exact registered email in the server environment.
3. Run `npm run promote-admin` from the `server/` directory once.
4. Remove `INITIAL_ADMIN_EMAIL` after promotion. Additional roles are assigned from the Admin dashboard.

## Environment variables and secrets
See `client/.env.example` and `server/.env.example`. Never commit `.env` files or expose Better Auth, MongoDB, OAuth, Gemini or payment credentials in browser-visible variables.

## Security and business rules
- Public registration always creates a Customer account; only an Admin can authorize a Manager or Admin role.
- Express verifies Better Auth JWTs against the Better Auth JWKS endpoint and checks current account role/status.
- Protected APIs enforce resource ownership for customers and managers.
- Booking totals are calculated from the package price stored in MongoDB; client-submitted totals are ignored.
- Customers can cancel only Pending booking requests.
- Event progress follows Confirmed → Preparation → In Progress → Completed.
- Full payment is enabled only after completion and is marked Paid only after server-side gateway verification.
- Historical bookings preserve a snapshot of package pricing and menu contents.

## NPM packages used

**Client:** `next`, `react`, `react-dom`, `better-auth`, `motion`, `lucide-react`, `clsx`, `tailwind-merge`, `zod`, `tailwindcss`, `@tailwindcss/postcss`, `typescript`, `eslint`, `eslint-config-next`.

**Server:** `express`, `mongodb`, `better-auth`, `@better-auth/mongo-adapter`, `jose`, `cors`, `dotenv`, `zod`, `typescript`, `tsx`.

## Assignment delivery checklist
- [x] 20+ meaningful client-side commits and 12+ meaningful server-side commits.
- [x] README with purpose, live URL, features and npm packages.
- [x] Backend search, filtering, sorting and pagination.
- [x] Customer, Manager and Admin workflows.
- [x] Booking lifecycle and pay-after-completion server-side payment verification logic.
- [x] MongoDB aggregation analytics.
- [x] CI checks for client/server type-checking and production builds.
- [ ] Configure Google OAuth, Gemini and SSLCommerz credentials for the final account.
- [ ] Promote the intended initial Admin account.
- [ ] Redeploy the newest source revision after the Vercel daily deployment quota resets.
