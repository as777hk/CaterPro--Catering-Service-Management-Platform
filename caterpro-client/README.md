# CaterPro – Catering Service Management Platform (Client)

Frontend web application for **CaterPro**, built with **Next.js (App Router)**, **Tailwind CSS**, **Framer Motion**, **Recharts**, and **Better Auth (JWT)**.

## Live URL
- **Client Live URL:** `https://your-caterpro-client.vercel.app`
- **Server API URL:** `https://your-caterpro-server.vercel.app`

## Key Features
- **Unique Brand & Responsive UI:** Warm culinary identity with custom SVG logo, Framer Motion scroll animations, equal-height package cards, skeleton loaders, confirmation modals, toast notifications, and the new X social icon.
- **Role-Based Dashboards (Admin, Catering Manager, Customer):** Persistent reload-safe authentication via Better Auth + JWT Bearer verification across all protected routes.
- **Advanced Package Explorer (Challenge 1):** Live backend-powered search, category filter, min/max price range filter, price sorting (Low-to-High & High-to-Low), and pagination.
- **Embedded Menu Builder:** Managers build multi-course menus (`Main Course`, `Appetizer`, `Dessert`, `Beverage`) directly inside each package.
- **Pay-After-Service-Completion Stripe Checkout:** Customers book with zero advance payment, track 4-stage event progress (`Confirmed -> Preparation -> In Progress -> Completed`), and unlock Stripe checkout only once completed.
- **CaterPro AI Assistant:** Floating Gemini-powered chat widget grounded exclusively in live MongoDB package data.
- **Interactive Analytics Dashboards (Challenge 3):** Recharts bar and pie visualizations backed by MongoDB aggregation pipelines.

## NPM Packages Used
- `next`, `react`, `react-dom` – Next.js App Router framework
- `tailwindcss` – Utility-first responsive styling
- `better-auth` – Authentication client with `jwtClient()` plugin
- `framer-motion` – Smooth UI & scroll animations
- `recharts` – Responsive analytics charts
- `lucide-react` – Clean UI iconography
- `jspdf` – Approved catering quotation & booking summary PDF generation
- `sonner` – Toast notifications

## Quick Setup
```bash
npm install
cp .env.example .env.local
# Set NEXT_PUBLIC_API_URL=http://localhost:5000 (or your deployed server URL)
npm run dev
```
