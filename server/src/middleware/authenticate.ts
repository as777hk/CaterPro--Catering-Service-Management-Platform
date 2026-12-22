import type { Request, Response, NextFunction } from "express";
import { createRemoteJWKSet, importJWK, importSPKI, jwtVerify, type FlattenedJWSInput, type JWTHeaderParameters } from "jose";
import { env } from "../config/env.js";
import { appDb, db } from "../config/database.js";
import type { Role } from "../types.js";

const remoteJwks = createRemoteJWKSet(new URL(`${env.BETTER_AUTH_URL}/api/auth/jwks`));

async function resolveVerificationKey(header: JWTHeaderParameters, token: FlattenedJWSInput) {
  if (header.kid && header.alg) {
    try {
      // Better Auth stores its signing keys in the MongoDB "jwks" collection.
      // Prefer the local active key; use the published JWKS endpoint if the
      // record is missing or has a format this verifier cannot import.
      const record = await db.collection("jwks").findOne({
        $or: [{ keyId: header.kid }, { kid: header.kid }, { id: header.kid }],
      });
      if (record?.publicKey) {
        const publicValue = record.publicKey;
        if (typeof publicValue === "object") {
          return await importJWK(publicValue, header.alg);
        }
        const textValue = String(publicValue);
        if (textValue.trim().startsWith("{")) {
          return await importJWK(JSON.parse(textValue), header.alg);
        }
        if (textValue.includes("BEGIN PUBLIC KEY")) {
          return await importSPKI(textValue, header.alg as "RS256");
        }
      }
    } catch {
      // A malformed/rotated local record must not prevent remote JWKS fallback.
    }
  }
  return remoteJwks(header, token);
}

export async function authenticate(req: Request, res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Authentication required." });
    }
    const token = header.slice(7);
    const { payload } = await jwtVerify(token, resolveVerificationKey, {
      issuer: env.BETTER_AUTH_URL,
      audience: env.BETTER_AUTH_URL,
    });
    if (typeof payload.sub !== "string") {
      return res.status(401).json({ message: "Invalid authentication token." });
    }

    const user = await appDb.collection("user").findOne({
      $or: [{ id: payload.sub }, { _id: payload.sub }],
    });
    if (!user) return res.status(401).json({ message: "User account was not found." });
    if (user.isActive === false) {
      return res.status(403).json({ message: "This account is currently suspended." });
    }

    const role = (["customer", "manager", "admin"].includes(user.role) ? user.role : "customer") as Role;
    req.user = {
      id: String(user.id || user._id),
      email: user.email,
      name: user.name,
      role,
      isActive: user.isActive !== false,
      image: user.image,
      phone: user.phone,
    };
    return next();
  } catch {
    return res.status(401).json({ message: "Your session is invalid or expired. Please sign in again." });
  }
}

export function allowRoles(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) return res.status(401).json({ message: "Authentication required." });
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: "You do not have permission to perform this action." });
    }
    return next();
  };
}

// Blueprint-compatible aliases.
export const verifyJWT = authenticate;
export const requireRole = allowRoles;
