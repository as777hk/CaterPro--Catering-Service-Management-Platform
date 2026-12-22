import "dotenv/config";
import {MongoClient} from "mongodb";
import {randomUUID} from "node:crypto";
const uri=process.env.MONGODB_URI;if(!uri)throw new Error("MONGODB_URI is required.");
const client=new MongoClient(uri);await client.connect();
try{
 const db=client.db(process.env.MONGODB_DB||"caterpro");const defaults=[
  ["Wedding Catering","Curated menus for wedding celebrations and receptions."],
  ["Corporate Catering","Professional catering for meetings, launches and company events."],
  ["Birthday Catering","Celebration menus for birthdays and milestone moments."],
  ["Outdoor Catering","Flexible menus for garden parties and outdoor gatherings."],
  ["Family Gathering","Comforting menus for reunions and family occasions."]
 ];
 for(const [name,description] of defaults){const slug=name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");await db.collection("categories").updateOne({slug},{$setOnInsert:{_id:randomUUID(),name,slug,description,image:"",isActive:true,createdAt:new Date()}},{upsert:true});}
 await Promise.all([db.collection("packages").createIndex({status:1,categoryId:1,pricePerPerson:1}),db.collection("packages").createIndex({managerId:1,createdAt:-1}),db.collection("bookings").createIndex({customerId:1,createdAt:-1}),db.collection("bookings").createIndex({managerId:1,eventDate:1}),db.collection("bookings").createIndex({bookingStatus:1,paymentStatus:1}),db.collection("transactions").createIndex({transactionId:1},{unique:true})]);
 console.log("CaterPro seed complete. Default catering categories are ready.");
}finally{await client.close();}
