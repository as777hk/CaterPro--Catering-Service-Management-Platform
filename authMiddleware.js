import { createLocalJWKSet, createRemoteJWKSet, jwtVerify } from "jose";
import { fromNodeHeaders } from "better-auth/node";
import { getDB } from "../config/db.js";
import { getAuth } from "../config/auth.js";
import { buildUserIdFilter, normalizeUser } from "../utils/helpers.js";

/**
 * Resolves Better Auth JWKS directly from MongoDB's `jwks` collection
 * (preventing serverless self-fetch timeouts), with remote JWKS fallback.
 */
async function getJWKSResolver() {
  try {
    const db = getDB();
    const keyDocs = await db.collection("jwks").find({}).toArray();
    if (keyDocs.length > 0) {
      const keys = keyDocs
        .map((doc) => {
          try {
            const parsed = typeof doc.publicKey === "string" ? JSON.parse(doc.publicKey) : doc.publicKey;
            return { ...parsed, kid: doc.id || String(doc._id) };
          } catch {
            return null;
          }
        })
        .filter(Boolean);

      if (keys.length > 0) {
        return createLocalJWKSet({ keys });
      }
    }
  } catch (err) {
    console.warn("Local JWKS lookup fallback triggered:", err.message);
  }

  const serverUrl = process.env.BETTER_AUTH_URL || "http://localhost:5000";
  return createRemoteJWKSet(new URL("/api/auth/jwks", serverUrl));
}

/**
 * Challenge 2: Verifies Better Auth JWT token via jose (primary)
 * and loads fresh role/isActive state from MongoDB for RBAC enforcement.
 */
export async function verifyJWT(req, res, next) {
  try {
    const db = getDB();
    const authHeader = req.headers.authorization || "";
    let userId = null;

    if (authHeader.startsWith("Bearer ")) {
      const token = authHeader.slice(7).trim();
      const jwks = await getJWKSResolver();
      const { payload } = await jwtVerify(token, jwks, {
        issuer: process.env.BETTER_AUTH_URL || "http://localhost:5000",
      });
      userId = payload.sub || payload.id;
    } else {
      // Fallback: Better Auth session cookie for seamless SSR/direct requests
      const auth = getAuth();
      const session = await auth.api.getSession({
        headers: fromNodeHeaders(req.headers),
      });
      if (session?.user?.id) {
        userId = session.user.id;
      }
    }

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Missing or invalid JWT token.",
      });
    }

    const userDoc = await db.collection("user").findOne(buildUserIdFilter(userId));
    if (!userDoc) {
      return res.status(401).json({
        success: false,
        message: "Authenticated user record not found.",
      });
    }

    const user = normalizeUser(userDoc);
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account has been deactivated by an administrator.",
      });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token.",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Unauthorized." });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden. Requires role: ${allowedRoles.join(" or ")}.`,
      });
    }
    next();
  };
}
