# CaterPro API

Express 5 + MongoDB + Better Auth API.

## Run locally
```bash
cp .env.example .env
npm install
npm run dev
```

Set a MongoDB Atlas connection string and a 32+ character Better Auth secret. Configure Google OAuth credentials to enable Google sign-in. Set SSLCommerz sandbox credentials before testing checkout. The Gemini key is required for live LLM responses; without it, the assistant can still return a database-grounded package shortlist.

## First administrator
1. Register normally through the client.
2. Set `INITIAL_ADMIN_EMAIL` to that exact registered email in the server environment.
3. Run `npm run promote-admin` once.
4. Remove/clear `INITIAL_ADMIN_EMAIL` after promotion. Never expose an admin-creation endpoint to public users.

## Payment
The integration uses SSLCommerz sandbox by default. Event completion is required before checkout. The server verifies the transaction using the SSLCommerz validation API and only then updates the booking as paid. Configure public HTTPS callback URLs in production and test with the gateway's sandbox credentials.

## API
Health: `GET /health`; public packages: `GET /api/packages`; public categories: `GET /api/categories`; Better Auth: `/api/auth`.
