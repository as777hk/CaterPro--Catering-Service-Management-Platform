import { MongoClient } from "mongodb";
import { env } from "./env.js";
export const mongoClient=new MongoClient(env.MONGODB_URI,{serverSelectionTimeoutMS:10000});
await mongoClient.connect();
export const db=mongoClient.db(env.MONGODB_DB);
export async function ensureIndexes(){
 await Promise.all([
  db.collection("packages").createIndex({status:1,categoryId:1,pricePerPerson:1}),
  db.collection("packages").createIndex({managerId:1,createdAt:-1}),
  db.collection("bookings").createIndex({customerId:1,createdAt:-1}),
  db.collection("bookings").createIndex({managerId:1,eventDate:1}),
  db.collection("bookings").createIndex({bookingStatus:1,paymentStatus:1}),
  db.collection("transactions").createIndex({transactionId:1},{unique:true}),
  db.collection("transactions").createIndex({bookingId:1,status:1})
 ]);
}
