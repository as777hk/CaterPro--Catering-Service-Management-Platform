# CaterPro API

Express 5 + TypeScript + MongoDB native driver + Better Auth + Stripe.

## Local setup
```bash
cp .env.example .env
npm install
npm run seed
npm run dev
```

Configure a MongoDB connection string and a 32+ character `BETTER_AUTH_SECRET`. `BETTER_AUTH_URL` and `CLIENT_URL` must match the API and frontend origins. Google OAuth, Gemini and Stripe require provider credentials.

## Local demo accounts
Only in development/test, run `ENABLE_DEMO_SEED=true npm run seed`. This creates the requested demo Admin, Managers, Customers, five categories and six embedded-menu packages. The local demo password is `Password@1234` (override with `DEMO_SEED_PASSWORD`). The seed script will not create demo accounts if `NODE_ENV=production`.

## Initial production Admin
1. Sign up through the client using the intended admin email.
2. Set `INITIAL_ADMIN_EMAIL` to that exact address in the API environment.
3. Run `npm run promote-admin` once from this directory.
4. Remove `INITIAL_ADMIN_EMAIL` after promotion. Never expose a public admin-creation endpoint.

## Stripe
- `POST /api/payments/initiate` or `POST /api/payments/:bookingId/checkout` creates a full-amount Checkout Session for the owning customer only after `bookingStatus === "completed"`.
- `POST /api/payments/verify` retrieves the session from Stripe and checks owner, completed booking, amount, currency and payment status.
- `POST /api/payments/webhook` verifies the Stripe signature using the raw request body.
- The API only marks a transaction Paid after a verified completed Checkout Session. Manager endpoints cannot set payment status.
- Configure the Stripe webhook endpoint at `/api/payments/webhook` for `checkout.session.completed`, `checkout.session.async_payment_succeeded` and `checkout.session.expired`.

## API overview
- Health: `GET /health`
- Auth: `/api/auth`
- Categories: `GET /api/categories`
- Packages: `GET /api/packages`, `GET /api/packages/featured`
- Profile: `/api/profile`
- Bookings: `/api/bookings`
- Manager workspace: `/api/manager`
- Admin workspace: `/api/admin`
- Analytics: `/api/analytics/customer`, `/manager`, `/admin`
- Payments: `/api/payments`
- Reviews: `/api/reviews`
- AI assistant: `POST /api/ai/chat`
