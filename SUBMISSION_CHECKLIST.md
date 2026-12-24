# Assignment-10 (CAT_0015) — CaterPro Submission Kit

## 1. Fill & Submit These 5 Items
- **Admin Email:** `admin@caterpro.com`
- **Admin Password:** `Password@123`
- **Live Site Link:** `https://your-caterpro-client.vercel.app`
- **Github Repository (Server):** `https://github.com/<your-username>/caterpro-server`
- **Github Repository (Client):** `https://github.com/<your-username>/caterpro-client`

*(Demo accounts automatically created by `npm run seed` in `caterpro-server`:)*
| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@caterpro.com` | `Password@123` |
| **Catering Manager 1** | `manager1@caterpro.com` | `Password@123` |
| **Catering Manager 2** | `manager2@caterpro.com` | `Password@123` |
| **Customer** | `customer@caterpro.com` | `Password@123` |

---

## 2. Pre-Submission 100% Marks Verification Checklist
- [ ] **Git Commits:** Server repo has **14 meaningful commits** (requirement: 12+), Client repo has **22 meaningful commits** (requirement: 20+). *(Use the included `scripts/auto-commit-*.ps1` or `.sh` scripts!)*
- [ ] **README.md Updated:** Replaced `https://your-caterpro-...vercel.app` placeholders in BOTH `caterpro-server/README.md` and `caterpro-client/README.md` with your real Vercel URLs.
- [ ] **Environment Security:** `.env` and `.env.local` are NOT committed to GitHub (`.gitignore` excludes them).
- [ ] **Production Smoke Tests:**
  - [ ] Home page loads Featured Packages & Testimonials from MongoDB (no CORS / 404 / 504 errors).
  - [ ] Refreshing `/dashboard/customer`, `/dashboard/manager`, `/dashboard/admin` while logged in keeps you logged in (does NOT kick back to `/login`).
  - [ ] All Catering Packages page (`/packages`) searches, filters by category & price range, sorts Low-to-High & High-to-Low, and paginates via backend API.
  - [ ] Customer submits booking -> Manager accepts -> Manager advances `Confirmed -> Preparation -> In Progress -> Completed` -> Customer clicks **Pay Now** -> Stripe Test Card (`4242 4242 4242 4242`) -> Redirects to `/payment/success` -> Status becomes `Paid`.
  - [ ] Floating **CaterPro AI** assistant responds with live database packages & exact budget math.
  - [ ] Footer displays the **new X logo** (not the old Twitter bird).

---

## 3. Optional Bonus Features Included (All 4 Built!)
- [x] **1. PDF Quotation / Approved Summary Generation:** Branded Olive + Brass Gold PDF downloadable via `jsPDF` for any approved booking (`Confirmed`, `Preparation`, `In Progress`, `Completed`).
- [x] **2. Automated Email Notifications:** Powered by `nodemailer` (when SMTP env vars are set) + persisted in MongoDB `email_logs` and viewable via the **Emails** button in every dashboard header.
- [x] **3. Customer Wishlist:** Heart toggle on every package card and details page + dedicated `/dashboard/customer/wishlist` page.
- [x] **4. Manager Event Calendar:** Interactive monthly calendar at `/dashboard/manager/calendar` with color-coded event pills, quick jump, and daily schedule + status update panel.
