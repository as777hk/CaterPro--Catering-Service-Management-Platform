# CaterPro Client

Next.js 16 App Router frontend.

```bash
cp .env.example .env.local
npm install
npm run dev
```

Set `NEXT_PUBLIC_API_URL` to the Express API base ending in `/api`. Set `NEXT_PUBLIC_AUTH_URL` to the Express origin (without `/api`) because Better Auth mounts at `/api/auth`.

Do not put private credentials or payment/AI secrets in NEXT_PUBLIC variables.
