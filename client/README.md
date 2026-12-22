# CaterPro Client

Next.js 14 App Router + React 18 + Tailwind CSS 3 + Framer Motion + Recharts + Sonner.

## Setup
```bash
cp .env.example .env.local
npm install
npm run dev
```

Set `NEXT_PUBLIC_API_URL` to the Express API base ending in `/api`. Set `NEXT_PUBLIC_AUTH_URL` to the Express API origin without `/api`, because Better Auth mounts at `/api/auth`.

The frontend uses Better Auth's React client and JWT plugin. Private dashboard routes wait for session hydration and render a skeleton before making any role redirect.

Do not put private database, OAuth, Gemini or Stripe credentials in `NEXT_PUBLIC_*` variables.
