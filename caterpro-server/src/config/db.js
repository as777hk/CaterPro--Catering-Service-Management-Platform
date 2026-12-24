import { MongoClient } from "mongodb";

let client;
let db;

export async function connectDB() {
  if (db) return { client, db };

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is not defined in environment variables.");
  }

  client = new MongoClient(uri, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10000,
  });

  await client.connect();
  db = client.db(process.env.DB_NAME || "caterpro");

  await ensureIndexes(db);
  return { client, db };
}

export function getDB() {
  if (!db) {
    throw new Error("Database not initialized. Call connectDB() first.");
  }
  return db;
}

async function ensureIndexes(database) {
  try {
    await database.collection("categories").createIndex({ name: 1 }, { unique: true });
    await database.collection("packages").createIndex({ name: "text", description: "text" });
    await database.collection("packages").createIndex({ categoryId: 1, pricePerPerson: 1 });
    await database.collection("packages").createIndex({ managerId: 1, isDeleted: 1 });
    await database.collection("bookings").createIndex({ customerId: 1, createdAt: -1 });
    await database.collection("bookings").createIndex({ managerId: 1, bookingStatus: 1, eventDate: 1 });
    await database.collection("transactions").createIndex({ transactionId: 1 }, { unique: true });
    await database.collection("transactions").createIndex(
      { bookingId: 1 },
      { unique: true, partialFilterExpression: { status: "paid" } }
    );
    await database.collection("reviews").createIndex({ bookingId: 1 }, { unique: true });
    await database.collection("wishlists").createIndex({ customerId: 1, packageId: 1 }, { unique: true });
    await database.collection("email_logs").createIndex({ recipientEmail: 1, createdAt: -1 });
  } catch (err) {
    console.warn("Index setup warning:", err.message);
  }
}
