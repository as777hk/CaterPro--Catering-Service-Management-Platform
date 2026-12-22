import {Router} from "express";
import {db} from "../config/database.js";
import {authenticate,allowRoles} from "../middleware/authenticate.js";
export const analyticsRouter=Router();
analyticsRouter.use(authenticate);
analyticsRouter.get("/customer",allowRoles("customer"),async(req,res)=>{
 const id=req.user!.id;const [totalBookings,pendingRequests,confirmedBookings,completedEvents,paid]=await Promise.all([
  db.collection("bookings").countDocuments({customerId:id}),
  db.collection("bookings").countDocuments({customerId:id,bookingStatus:"pending"}),
  db.collection("bookings").countDocuments({customerId:id,bookingStatus:"confirmed"}),
  db.collection("bookings").countDocuments({customerId:id,eventStatus:"completed"}),
  db.collection("transactions").aggregate([{$match:{customerId:id,status:"paid"}},{$group:{_id:null,total:{$sum:"$amount"}}}]).toArray()
 ]);
 res.json({stats:{totalBookings,pendingRequests,confirmedBookings,completedEvents,totalPaid:paid[0]?.total||0}});
});
analyticsRouter.get("/manager",allowRoles("manager"),async(req,res)=>{
 const id=req.user!.id;const [totalPackages,totalRequests,confirmedBookings,completedEvents,bookingValue,revenue,pending]=await Promise.all([
  db.collection("packages").countDocuments({managerId:id}),
  db.collection("bookings").countDocuments({managerId:id,bookingStatus:"pending"}),
  db.collection("bookings").countDocuments({managerId:id,bookingStatus:"confirmed"}),
  db.collection("bookings").countDocuments({managerId:id,eventStatus:"completed"}),
  db.collection("bookings").aggregate([{$match:{managerId:id,bookingStatus:{$in:["pending","confirmed"]}}},{$group:{_id:null,total:{$sum:"$totalAmount"}}}]).toArray(),
  db.collection("transactions").aggregate([{$match:{managerId:id,status:"paid"}},{$group:{_id:null,total:{$sum:"$amount"},count:{$sum:1}}}]).toArray(),
  db.collection("bookings").aggregate([{$match:{managerId:id,eventStatus:"completed",paymentStatus:{$ne:"paid"}}},{$group:{_id:null,total:{$sum:"$totalAmount"}}}]).toArray()
 ]);
 const monthly=await db.collection("transactions").aggregate([{$match:{managerId:id,status:"paid"}},{$group:{_id:{$dateToString:{format:"%Y-%m",date:"$paidAt"}},revenue:{$sum:"$amount"}}},{$sort:{_id:1}}]).toArray();
 res.json({stats:{totalPackages,totalRequests,confirmedBookings,completedEvents,totalBookingValue:bookingValue[0]?.total||0,totalRevenue:revenue[0]?.total||0,successfulTransactions:revenue[0]?.count||0,pendingPaymentAmount:pending[0]?.total||0},monthlyRevenue:monthly});
});
analyticsRouter.get("/admin",allowRoles("admin"),async(_req,res)=>{
 const [totalCustomers,totalManagers,totalPackages,totalBookings,totalCompleted,paid]=await Promise.all([
  db.collection("user").countDocuments({role:"customer"}),
  db.collection("user").countDocuments({role:"manager"}),
  db.collection("packages").countDocuments({}),
  db.collection("bookings").countDocuments({}),
  db.collection("bookings").countDocuments({eventStatus:"completed"}),
  db.collection("transactions").aggregate([{$match:{status:"paid"}},{$group:{_id:null,total:{$sum:"$amount"}}}]).toArray()
 ]);
 const [statuses,monthlyRevenue,popularPackages]=await Promise.all([
  db.collection("bookings").aggregate([{$group:{_id:"$bookingStatus",count:{$sum:1}}}]).toArray(),
  db.collection("transactions").aggregate([{$match:{status:"paid"}},{$group:{_id:{$dateToString:{format:"%Y-%m",date:"$paidAt"}},revenue:{$sum:"$amount"}}},{$sort:{_id:1}}]).toArray(),
  db.collection("bookings").aggregate([{$group:{_id:"$packageId",packageName:{$first:"$packageName"},bookings:{$sum:1}}},{$sort:{bookings:-1}},{$limit:5}]).toArray()
 ]);
 res.json({stats:{totalCustomers,totalManagers,totalPackages,totalBookings,totalCompletedEvents:totalCompleted,totalRevenue:paid[0]?.total||0},bookingStatuses:statuses,monthlyRevenue,popularPackages});
});
