import "dotenv/config";
import express from "express";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";
import { connectDB } from "./config/db.js";
import { initAuth } from "./config/auth.js";

import publicRoutes from "./routes/publicRoutes.js";
import profileRoutes from "./routes/profileRoutes.js";
import customerRoutes from "./routes/customerRoutes.js";
import managerRoutes from "./routes/managerRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import wishlistRoutes from "./routes/wishlistRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = [
  process.env.CLIENT_URL || "http://localhost:3000",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || origin.endsWith(".vercel.app")) {
        callback(null, true);
      } else {
        callback(new Error(`CORS blocked origin: ${origin}`));
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Ensure DB & Better Auth are initialized for both local server and Vercel serverless cold starts
let initPromise = null;
async function ensureReady() {
  if (!initPromise) {
    initPromise = (async () => {
      const { client, db } = await connectDB();
      const auth = initAuth(db, client);
      return { db, auth };
    })();
  }
  return initPromise;
}

app.use(async (req, res, next) => {
  try {
    const { auth } = await ensureReady();
    req.auth = auth;
    next();
  } catch (err) {
    res.status(500).json({ success: false, message: "Server initialization failed.", error: err.message });
  }
});

// Mount Better Auth handler BEFORE express.json()
app.all("/api/auth/*", (req, res) => {
  return toNodeHandler(req.auth)(req, res);
});

app.use(express.json({ limit: "2mb" }));

// Health check
app.get("/", (req, res) => {
  res.json({
    success: true,
    name: "CaterPro API Server",
    status: "operational",
    timestamp: new Date().toISOString(),
  });
});

app.get("/api/health", (req, res) => {
  res.json({ success: true, status: "ok" });
});

// API Routes
app.use("/api", publicRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api", customerRoutes);
app.use("/api/manager", managerRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/emails", notificationRoutes);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found.` });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error("Unhandled Error:", err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
});

if (process.env.NODE_ENV !== "production" || !process.env.VERCEL) {
  ensureReady()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`CaterPro Server running on http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error("Failed to start server:", err);
      process.exit(1);
    });
}

export default app;
