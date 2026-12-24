# CaterPro — Step-by-Step Local Run & Vercel Deployment Guide

## Part A: Gather Your 5 Free Credentials
1. **MongoDB Atlas (`MONGODB_URI`):** Create a free M0 cluster, add a database user, and under **Network Access** click **Add IP Address -> Allow Access From Anywhere (`0.0.0.0/0`)**.
2. **Better Auth Secret (`BETTER_AUTH_SECRET`):** Any 32+ character random string (e.g., run `openssl rand -hex 32`).
3. **Stripe Test Secret Key (`STRIPE_SECRET_KEY`):** Stripe Dashboard -> toggle **Test mode** ON -> Developers -> API keys -> copy `sk_test_...`.
4. **Gemini API Key (`GEMINI_API_KEY`):** Google AI Studio -> Get API Key -> Create API key.
5. **Google OAuth (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`):** Google Cloud Console -> APIs & Services -> Credentials -> Create OAuth 2.0 Client ID (Web Application).
   - Local Authorized Redirect URI: `http://localhost:5000/api/auth/callback/google`
   - Production Authorized Redirect URI: `https://<YOUR-SERVER>.vercel.app/api/auth/callback/google`

---

## Part B: Run Locally (3 Minutes)

### 1. Server
```bash
cd caterpro-server
npm install
cp .env.example .env
# Edit .env with your keys above
npm run seed
npm run dev
```
Verify: Open `http://localhost:5000/api/health` -> should show `{"success":true,"status":"ok"}`.

### 2. Client
```bash
cd caterpro-client
npm install
cp .env.example .env.local
# Confirm NEXT_PUBLIC_API_URL=http://localhost:5000
npm run dev
```
Open `http://localhost:3000` in your browser!

---

## Part C: Push With 14 Server & 22 Client Meaningful Commits
Run the included scripts from the root of each repository (see `scripts/` folder):
- **Windows PowerShell:**
  ```powershell
  cd caterpro-server
  ..\scripts\auto-commit-server.ps1
  git branch -M main
  git remote add origin https://github.com/<YOU>/caterpro-server.git
  git push -u origin main
  ```
  ```powershell
  cd ..\caterpro-client
  ..\scripts\auto-commit-client.ps1
  git branch -M main
  git remote add origin https://github.com/<YOU>/caterpro-client.git
  git push -u origin main
  ```
- **Mac / Linux / Git Bash:** Use `bash ../scripts/auto-commit-server.sh` and `bash ../scripts/auto-commit-client.sh`.

---

## Part D: Deploy to Vercel
1. **Deploy `caterpro-server` first:**
   - Import `caterpro-server` repo into Vercel.
   - Add Environment Variables:
     - `NODE_ENV=production`
     - `MONGODB_URI=...`
     - `DB_NAME=caterpro`
     - `BETTER_AUTH_SECRET=...`
     - `BETTER_AUTH_URL=https://<YOUR-SERVER>.vercel.app`
     - `CLIENT_URL=https://<YOUR-CLIENT>.vercel.app` (update right after step 2)
     - `GOOGLE_CLIENT_ID=...`
     - `GOOGLE_CLIENT_SECRET=...`
     - `STRIPE_SECRET_KEY=sk_test_...`
     - `STRIPE_CURRENCY=bdt`
     - `GEMINI_API_KEY=...`
     - `GEMINI_MODEL=gemini-2.5-flash`
2. **Deploy `caterpro-client` second:**
   - Import `caterpro-client` repo into Vercel (Framework Preset: Next.js).
   - Add Environment Variable:
     - `NEXT_PUBLIC_API_URL=https://<YOUR-SERVER>.vercel.app` (no trailing slash!)
3. **Final Sync:**
   - Paste your real client Vercel URL into `CLIENT_URL` on the server Vercel project and click **Redeploy**.
   - Add `https://<YOUR-SERVER>.vercel.app/api/auth/callback/google` to Google Cloud Console OAuth Redirect URIs.
   - Run `npm run seed` locally once pointing at your production `MONGODB_URI` so your live site has instant categories, packages, reviews, and demo accounts!
