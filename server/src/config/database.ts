import { MongoClient } from "mongodb";
import type { Collection, Db, Document } from "mongodb";
import { randomUUID } from "node:crypto";
import { env } from "./env.js";

export const mongoClient = new MongoClient(env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
await mongoClient.connect();
export const db = mongoClient.db(env.MONGODB_DB);
type AppDocument = Document & { _id: string; statusHistory?: any[] };
type ApplicationDatabase = Omit<Db, "collection"> & { collection(name: string): Collection<AppDocument> };
// Application records use UUID string identifiers; Better Auth keeps the native Db handle above.
export const appDb = db as unknown as ApplicationDatabase;

export async function ensureIndexes() {
  await Promise.all([
    db.collection("packages").createIndex({ status: 1, categoryId: 1, pricePerPerson: 1 }),
    db.collection("packages").createIndex({ managerId: 1, createdAt: -1 }),
    db.collection("bookings").createIndex({ customerId: 1, createdAt: -1 }),
    db.collection("bookings").createIndex({ managerId: 1, eventDate: 1 }),
    db.collection("bookings").createIndex({ bookingStatus: 1, paymentStatus: 1 }),
    db.collection("transactions").createIndex({ transactionId: 1 }, { unique: true }),
    db.collection("transactions").createIndex({ bookingId: 1, status: 1 }),
    db.collection("transactions").createIndex(
      { bookingId: 1 },
      { unique: true, partialFilterExpression: { status: "paid" }, name: "one_paid_transaction_per_booking" }
    ),
    db.collection("categories").createIndex({ name: 1 }, { unique: true }),
    db.collection("categories").createIndex({ slug: 1 }, { unique: true }),
    db.collection("reviews").createIndex({ bookingId: 1 }, { unique: true }),
    db.collection("reviews").createIndex({ isApproved: 1, createdAt: -1 }),
    db.collection("packages").createIndex({ name: "text", description: "text" }, { name: "package_name_description_text" }),
    db.collection("packages").createIndex({ categoryId: 1, pricePerPerson: 1 }),
    db.collection("packages").createIndex({ managerId: 1, isDeleted: 1 })
  ]);
}

export async function seedDefaultCategories() {
  const defaults = [
    ["Wedding Catering", "Curated menus for wedding celebrations and receptions."],
    ["Corporate Catering", "Professional catering for meetings, launches and company events."],
    ["Birthday Catering", "Celebration menus for birthdays and milestone moments."],
    ["Outdoor Catering", "Flexible menus for garden parties and outdoor gatherings."],
    ["Family Gathering", "Comforting menus for reunions and family occasions."]
  ] as const;
  for (const [name, description] of defaults) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    await db.collection("categories").updateOne(
      { slug },
      { $setOnInsert: { _id: randomUUID(), name, slug, description, image: "", isActive: true, createdAt: new Date() } },
      { upsert: true }
    );
  }
}

// Vercel imports the Express app without executing src/index.ts; initialize
// collections and indexes here so both serverless and local entry points are ready.
await ensureIndexes();
await seedDefaultCategories();
