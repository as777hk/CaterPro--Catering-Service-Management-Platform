# CaterPro – Catering Service Management Platform (Server)

Backend REST API for **CaterPro**, an online catering service management platform connecting customers with verified catering businesses under a **Pay-After-Service-Completion** workflow.

## Live URL
- **API Live URL:** `https://your-caterpro-server.vercel.app`
- **Client Live URL:** `https://your-caterpro-client.vercel.app`

## Key Features
- **Better Auth + MongoDB Adapter + JWT Plugin:** Email/password & Google OAuth authentication with cryptographic JWT verification via `jose` (JWKS) and strict Role-Based Access Control (`admin`, `manager`, `customer`).
- **Backend Search, Filtering, Sorting & Pagination (Challenge 1):** `/api/packages` performs regex search, category filtering, price range filtering, price sorting, and pagination directly in MongoDB.
- **Pay-After-Service-Completion Stripe Gateway:** Server-authoritative total calculation (`pricePerPerson * guestCount`), strictly gated behind `completed` event status, server-side verification, unique transaction IDs, and duplicate-payment database protection.
- **MongoDB Aggregation Analytics (Challenge 3):** Dedicated `/api/analytics/*` endpoints powered by MongoDB `$facet`, `$group`, and `$lookup` pipelines for Customer, Manager, and Admin dashboards.
- **CaterPro AI Assistant (Gemini API):** Grounded conversational endpoint (`/api/ai/chat`) injecting live MongoDB packages so recommendations never hallucinate prices or availability.
- **4-Stage Event Lifecycle:** `Confirmed -> Preparation -> In Progress -> Completed` with audit status history and soft-delete package protection.

## NPM Packages Used
- `express` – HTTP server and routing
- `mongodb` – Official MongoDB driver & aggregation pipelines
- `better-auth` – Authentication, Google OAuth, MongoDB adapter, JWT plugin
- `jose` – Cryptographic JWT & JWKS verification
- `stripe` – Online checkout & server-side payment verification
- `@google/generative-ai` – Gemini API integration for CaterPro Assistant
- `cors` – Cross-origin resource sharing with credentials
- `nodemailer` – Automated email notifications (booking, confirmation, completion, payment)
- `dotenv` – Environment variable management

## Quick Setup
```bash
npm install
cp .env.example .env
# Fill in MONGODB_URI, BETTER_AUTH_SECRET, GOOGLE_CLIENT_ID/SECRET, STRIPE_SECRET_KEY, GEMINI_API_KEY
npm run seed
npm run dev
```

## Demo Seed Accounts (Password: `Password@123`)
- **Admin:** `admin@caterpro.com`
- **Manager 1:** `manager1@caterpro.com`
- **Manager 2:** `manager2@caterpro.com`
- **Customer:** `customer@caterpro.com`
