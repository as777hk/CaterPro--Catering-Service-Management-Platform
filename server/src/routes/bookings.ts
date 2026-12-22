import {Router} from "express";
import {appDb} from "../config/database.js";
import {authenticate,allowRoles} from "../middleware/authenticate.js";
import {newId} from "../lib/ids.js";
export const bookingsRouter=Router();
bookingsRouter.post("/",authenticate,allowRoles("customer"),async(req,res)=>{
 const {packageId,eventDate,location,eventType,specialInstructions}=req.body;const guestCount=Number(req.body.guestCount);
 if(!packageId||!eventDate||!location||!eventType||!Number.isInteger(guestCount)||guestCount<=0)return res.status(400).json({message:"Complete all required event details with a valid guest count."});
 const date=new Date(eventDate);const startToday=new Date();startToday.setHours(0,0,0,0);if(!Number.isFinite(date.getTime())||date<startToday)return res.status(400).json({message:"Event date cannot be in the past."});
 const pkg=await appDb.collection("packages").findOne({_id:String(packageId),status:"published",isAvailable:true});if(!pkg)return res.status(404).json({message:"This package is not available."});
 if(guestCount<Number(pkg.minGuests))return res.status(400).json({message:`This package requires at least ${pkg.minGuests} guests.`});
 const manager=await appDb.collection("user").findOne({$or:[{id:pkg.managerId},{_id:pkg.managerId}]});if(!manager||manager.isActive===false||manager.role!=="manager")return res.status(409).json({message:"This catering partner is unavailable."});
 const totalAmount=Number(pkg.pricePerPerson)*guestCount;if(!Number.isSafeInteger(totalAmount)||totalAmount<=0)return res.status(400).json({message:"Invalid booking total."});
 const booking={_id:newId(),customerId:req.user!.id,customerName:req.user!.name,customerEmail:req.user!.email,managerId:pkg.managerId,managerName:manager.businessName||manager.name,packageId:pkg._id,packageName:pkg.name,packageSnapshot:{name:pkg.name,categoryId:pkg.categoryId,categoryName:pkg.categoryName||"",description:pkg.description,image:pkg.image,images:pkg.images||[],pricePerPerson:pkg.pricePerPerson,minGuests:pkg.minGuests,menuItems:pkg.menuItems||[]},pricePerPerson:Number(pkg.pricePerPerson),guestCount,totalAmount,eventType:String(eventType),eventDate:date,location:String(location).slice(0,300),specialInstructions:String(specialInstructions||"").slice(0,2000),bookingStatus:"pending",eventStatus:null,paymentStatus:"unpaid",statusHistory:[{status:"pending",changedBy:req.user!.id,changedAt:new Date()}],createdAt:new Date(),updatedAt:new Date()};
 await appDb.collection("bookings").insertOne(booking);res.status(201).json({booking:{...booking,_id:booking._id}});
});
bookingsRouter.get("/mine",authenticate,allowRoles("customer"),async(req,res)=>{const items=await appDb.collection("bookings").find({customerId:req.user!.id}).sort({createdAt:-1}).toArray();res.json({items});});
bookingsRouter.get("/:id",authenticate,async(req,res)=>{const b=await appDb.collection("bookings").findOne({_id:req.params.id});if(!b)return res.status(404).json({message:"Booking not found."});if(req.user!.role!=="admin"&&b.customerId!==req.user!.id&&b.managerId!==req.user!.id)return res.status(403).json({message:"You cannot access this booking."});res.json({booking:b});});
bookingsRouter.patch("/:id/cancel",authenticate,allowRoles("customer"),async(req,res)=>{const b=await appDb.collection("bookings").findOne({_id:req.params.id,customerId:req.user!.id});if(!b)return res.status(404).json({message:"Booking not found."});if(b.bookingStatus!=="pending")return res.status(409).json({message:"Only pending booking requests can be cancelled."});await appDb.collection("bookings").updateOne({_id:b._id,bookingStatus:"pending"},{$set:{bookingStatus:"cancelled",updatedAt:new Date()},$push:{statusHistory:{status:"cancelled",changedBy:req.user!.id,changedAt:new Date()}}});res.json({success:true});});
