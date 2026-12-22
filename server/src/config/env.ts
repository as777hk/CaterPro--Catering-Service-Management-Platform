import "dotenv/config";
import { z } from "zod";
const schema=z.object({
 NODE_ENV:z.enum(["development","test","production"]).default("development"),
 PORT:z.coerce.number().int().positive().default(5000),
 CLIENT_URL:z.string().url().default("http://localhost:3000"),
 API_URL:z.string().url().default("http://localhost:5000"),
 BETTER_AUTH_URL:z.string().url().default("http://localhost:5000"),
 BETTER_AUTH_SECRET:z.string().min(32,"BETTER_AUTH_SECRET must be at least 32 characters").default("development-only-change-this-secret-32-chars"),
 MONGODB_URI:z.string().min(1).default("mongodb://127.0.0.1:27017/caterpro"),
 MONGODB_DB:z.string().default("caterpro"),
 GOOGLE_CLIENT_ID:z.string().optional(),GOOGLE_CLIENT_SECRET:z.string().optional(),
 GEMINI_API_KEY:z.string().optional(),GEMINI_MODEL:z.string().default("gemini-2.5-flash"),
 PAYMENT_PROVIDER:z.enum(["sslcommerz"]).default("sslcommerz"),
 SSLCOMMERZ_STORE_ID:z.string().optional(),SSLCOMMERZ_STORE_PASSWORD:z.string().optional(),
 SSLCOMMERZ_IS_LIVE:z.string().default("false"),
 INITIAL_ADMIN_EMAIL:z.string().email().optional(),BOOTSTRAP_ADMIN_KEY:z.string().optional(),
 CLOUDINARY_CLOUD_NAME:z.string().optional(),CLOUDINARY_API_KEY:z.string().optional(),CLOUDINARY_API_SECRET:z.string().optional()
});
export const env=schema.parse(process.env);
export const isProduction=env.NODE_ENV==="production";
