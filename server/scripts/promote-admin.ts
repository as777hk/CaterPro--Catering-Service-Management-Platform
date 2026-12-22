import "dotenv/config";
import {MongoClient} from "mongodb";
const uri=process.env.MONGODB_URI,dbName=process.env.MONGODB_DB||"caterpro",email=process.env.INITIAL_ADMIN_EMAIL?.toLowerCase().trim();
if(!uri||!email){console.error("Set MONGODB_URI and INITIAL_ADMIN_EMAIL before running this command.");process.exit(1);}
const client=new MongoClient(uri);await client.connect();
try{
 const db=client.db(dbName);const existing=await db.collection("user").findOne({email});
 if(!existing){throw new Error("Register this account through CaterPro first, then run the promotion command.");}
 const admins=await db.collection("user").countDocuments({role:"admin"});
 if(admins>0){throw new Error("An administrator already exists. Use the existing Admin dashboard to authorize additional users.");}
 await db.collection("user").updateOne({_id:existing._id},{$set:{role:"admin",isActive:true,updatedAt:new Date()}});
 console.log(`Promoted ${email} to the initial CaterPro administrator. Remove INITIAL_ADMIN_EMAIL from the environment now.`);
}finally{await client.close();}
