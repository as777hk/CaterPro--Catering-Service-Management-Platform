import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { jwt } from "better-auth/plugins";

let authInstance = null;

export function initAuth(db, client) {
  if (authInstance) return authInstance;

  const clientUrl = process.env.CLIENT_URL || "http://localhost:3000";
  const serverUrl = process.env.BETTER_AUTH_URL || "http://localhost:5000";
  const isProd = process.env.NODE_ENV === "production";

  authInstance = betterAuth({
    database: mongodbAdapter(db, { client }),
    secret: process.env.BETTER_AUTH_SECRET || "dev-secret-change-in-production-32chars",
    baseURL: serverUrl,
    trustedOrigins: [clientUrl, serverUrl],
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 6,
    },
    socialProviders:
      process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
        ? {
            google: {
              clientId: process.env.GOOGLE_CLIENT_ID,
              clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            },
          }
        : {},
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "customer",
          input: false, // Prevents clients from self-assigning admin or manager roles
        },
        phone: {
          type: "string",
          required: false,
          defaultValue: "",
        },
        address: {
          type: "string",
          required: false,
          defaultValue: "",
        },
        isActive: {
          type: "boolean",
          required: false,
          defaultValue: true,
          input: false,
        },
      },
    },
    advanced: {
      defaultCookieAttributes: {
        sameSite: isProd ? "none" : "lax",
        secure: isProd,
      },
    },
    plugins: [
      jwt({
        jwt: {
          issuer: serverUrl,
          audience: clientUrl,
          expirationTime: "7d",
          definePayload: ({ user }) => ({
            sub: user.id,
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role || "customer",
          }),
        },
      }),
    ],
  });

  return authInstance;
}

export function getAuth() {
  if (!authInstance) {
    throw new Error("Better Auth is not initialized yet.");
  }
  return authInstance;
}
