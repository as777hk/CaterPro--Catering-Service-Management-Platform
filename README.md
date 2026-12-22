# CaterPro — Catering Service Management Platform

CaterPro is a full-stack catering marketplace and event operations platform for customers, catering managers and administrators.

## Monorepo
- `client/`: Next.js App Router, React, TypeScript, Tailwind CSS and Motion.
- `server/`: Express 5, MongoDB, Better Auth, JWT/JWKS verification and REST APIs.

## Core workflow
Customers browse active catering packages and submit event booking requests. Managers accept or reject requests, then progress accepted events through Confirmed → Preparation → In Progress → Completed. Only after completion can the customer pay the full server-calculated amount. The backend verifies the gateway result before recording payment as Paid.

## Local setup
1. Install Node.js 20+.
2. Configure `server/.env` from `server/.env.example`.
3. Configure `client/.env.local` from `client/.env.example`.
4. In `server/`, run `npm install` and `npm run dev`.
5. In `server/`, run `npm run seed` once to create the default catering categories.\n6. In `client/`, run `npm install` and `npm run dev`.
6. Sign up normally. Promote the first admin from the server using `INITIAL_ADMIN_EMAIL` and `npm run promote-admin`.

## Security rules
- Public registrations always receive the Customer role.
- Better Auth issues tokens; Express verifies them through Better Auth JWKS with `jose`.
- Every protected request checks the current user role, active status and resource ownership.
- Booking totals are calculated from the package price stored in MongoDB.
- Payment is enabled only after event completion and is marked Paid only after server-side gateway verification.
- Historical bookings preserve a snapshot of their package and menu data.

## Integrations
MongoDB Atlas, Better Auth (email/password and optional Google OAuth), SSLCommerz sandbox/live, Gemini API and optional Cloudinary image hosting. All secret values belong in environment variables and must never be committed.

## Assignment checklist
- [ ] 20+ meaningful client commits and 12+ meaningful server commits
- [ ] Dynamic homepage and package catalogue
- [ ] Backend package search, filters, sorting and pagination
- [ ] Customer, Manager and Admin dashboards
- [ ] Booking lifecycle, ownership protection and event tracking
- [ ] Pay-after-completion gateway flow and verified transactions
- [ ] MongoDB aggregation analytics
- [ ] Package-grounded AI assistant
- [ ] Production deployment, README, live URL and submission credentials
