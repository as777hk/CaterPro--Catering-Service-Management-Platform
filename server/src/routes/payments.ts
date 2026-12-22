import {Router} from "express";
import {randomUUID} from "node:crypto";
import {appDb} from "../config/database.js";
import {env} from "../config/env.js";
import {authenticate,allowRoles} from "../middleware/authenticate.js";
export const paymentsRouter=Router();
const live=env.SSLCOMMERZ_IS_LIVE==="true";
const gateway=live?"https://securepay.sslcommerz.com":"https://sandbox.sslcommerz.com";
async function verifyAndFinalize(payload:any){
 const tranId=String(payload.tran_id||"");const valId=String(payload.val_id||"");
 if(!tranId||!valId)throw new Error("Gateway response is missing transaction references.");
 const tx=await appDb.collection("transactions").findOne({transactionId:tranId});
 if(!tx)throw new Error("Unknown transaction.");
 if(tx.status==="paid")return tx;
 if(!env.SSLCOMMERZ_STORE_ID||!env.SSLCOMMERZ_STORE_PASSWORD)throw new Error("Payment gateway is not configured.");
 const url=new URL(`${gateway}/validator/api/validationserverAPI.php`);
 url.searchParams.set("val_id",valId);url.searchParams.set("store_id",env.SSLCOMMERZ_STORE_ID);url.searchParams.set("store_passwd",env.SSLCOMMERZ_STORE_PASSWORD);url.searchParams.set("format","json");
 const response=await fetch(url);if(!response.ok)throw new Error("Payment validation service is unavailable.");
 const result:any=await response.json();
 const valid=["VALID","VALIDATED"].includes(String(result.status||"").toUpperCase());
 const amount=Number(result.amount);const sameAmount=Math.abs(amount-Number(tx.amount))<0.01;
 const sameCurrency=String(result.currency||"").toUpperCase()===String(tx.currency||"BDT").toUpperCase();
 const sameTransaction=String(result.tran_id||"")===tranId;
 if(!valid||!sameAmount||!sameCurrency||!sameTransaction)throw new Error("Payment could not be verified against the booking.");
 await appDb.collection("transactions").updateOne({transactionId:tranId,status:{$ne:"paid"}},{$set:{status:"paid",gatewayStatus:result.status,valId,bankTranId:result.bank_tran_id||"",paidAt:new Date(),verifiedAt:new Date(),updatedAt:new Date()}});
 await appDb.collection("bookings").updateOne({_id:tx.bookingId,customerId:tx.customerId,eventStatus:"completed"},{$set:{paymentStatus:"paid",paidAt:new Date(),transactionId:tranId,updatedAt:new Date()}});
 return {...tx,status:"paid"};
}
function returnToClient(res:any,state:string){return res.redirect(`${env.CLIENT_URL}/dashboard/customer/bookings?payment=${encodeURIComponent(state)}`);}
paymentsRouter.post("/:bookingId/checkout",authenticate,allowRoles("customer"),async(req,res)=>{
 const booking=await appDb.collection("bookings").findOne({_id:req.params.bookingId,customerId:req.user!.id});
 if(!booking)return res.status(404).json({message:"Booking not found."});
 if(booking.eventStatus!=="completed")return res.status(409).json({message:"Payment is available only after the catering event is completed."});
 if(booking.paymentStatus==="paid")return res.status(409).json({message:"This booking has already been paid."});
 if(!env.SSLCOMMERZ_STORE_ID||!env.SSLCOMMERZ_STORE_PASSWORD)return res.status(503).json({message:"Payment gateway credentials are not configured yet."});
 const existing=await appDb.collection("transactions").findOne({bookingId:booking._id,status:"initiated"});
 if(existing?.gatewayUrl)return res.json({gatewayUrl:existing.gatewayUrl,transactionId:existing.transactionId});
 const lock=await appDb.collection("bookings").updateOne({_id:booking._id,customerId:req.user!.id,eventStatus:"completed",paymentStatus:"unpaid"},{$set:{paymentStatus:"pending",updatedAt:new Date()}});
 if(!lock.modifiedCount)return res.status(409).json({message:"A payment attempt is already active or this booking is not payable."});
 const transactionId=`CP-${Date.now()}-${randomUUID().slice(0,8).toUpperCase()}`;
 const tx={_id:randomUUID(),transactionId,bookingId:booking._id,customerId:booking.customerId,managerId:booking.managerId,customerName:booking.customerName,managerName:booking.managerName,amount:booking.totalAmount,currency:"BDT",method:"SSLCommerz",status:"initiated",createdAt:new Date(),updatedAt:new Date()};
 await appDb.collection("transactions").insertOne(tx);
 const form=new URLSearchParams({
  store_id:env.SSLCOMMERZ_STORE_ID,store_passwd:env.SSLCOMMERZ_STORE_PASSWORD,total_amount:String(booking.totalAmount),currency:"BDT",tran_id:transactionId,
  success_url:`${env.API_URL}/api/payments/gateway/success`,fail_url:`${env.API_URL}/api/payments/gateway/fail`,cancel_url:`${env.API_URL}/api/payments/gateway/cancel`,ipn_url:`${env.API_URL}/api/payments/gateway/ipn`,
  cus_name:booking.customerName,cus_email:booking.customerEmail,cus_add1:booking.location,cus_city:"",cus_country:"Bangladesh",cus_phone:req.user!.phone||"01700000000",
  shipping_method:"NO",product_name:booking.packageName,product_category:"Catering Service",product_profile:"general"
 });
 try{
  const response=await fetch(`${gateway}/gwprocess/v4/api.php`,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:form});
  const result:any=await response.json();if(!response.ok||!result.GatewayPageURL)throw new Error(result.failedreason||"Unable to start payment.");
  await appDb.collection("transactions").updateOne({transactionId},{$set:{gatewayUrl:result.GatewayPageURL,sessionKey:result.sessionkey,updatedAt:new Date()}});
  res.json({gatewayUrl:result.GatewayPageURL,transactionId});
 }catch(error:any){
  await appDb.collection("transactions").updateOne({transactionId},{$set:{status:"failed",failureReason:error.message,updatedAt:new Date()}});
  await appDb.collection("bookings").updateOne({_id:booking._id,paymentStatus:"pending"},{$set:{paymentStatus:"unpaid",updatedAt:new Date()}});
  res.status(502).json({message:error.message||"Payment gateway could not be reached."});
 }
});
paymentsRouter.post("/gateway/success",async(req,res)=>{
 const transactionId=String(req.body.tran_id||"");
 try{
  await verifyAndFinalize(req.body);
  return returnToClient(res,"success");
 }catch{
  if(transactionId){
   const tx=await appDb.collection("transactions").findOne({transactionId});
   if(tx&&tx.status!=="paid"){
    await appDb.collection("transactions").updateOne({transactionId,status:{$ne:"paid"}},{$set:{status:"failed",failureReason:"Gateway verification failed",updatedAt:new Date()}});
    await appDb.collection("bookings").updateOne({_id:tx.bookingId,customerId:tx.customerId,paymentStatus:"pending"},{$set:{paymentStatus:"unpaid",updatedAt:new Date()}});
   }
  }
  return returnToClient(res,"verification-failed");
 }
});
paymentsRouter.post("/gateway/ipn",async(req,res)=>{try{await verifyAndFinalize(req.body);res.status(200).send("OK");}catch{res.status(400).send("INVALID");}});
paymentsRouter.post("/gateway/fail",async(req,res)=>{const id=String(req.body.tran_id||"");if(id){const tx=await appDb.collection("transactions").findOne({transactionId:id});if(tx&&tx.status!=="paid"){await appDb.collection("transactions").updateOne({transactionId:id},{$set:{status:"failed",updatedAt:new Date()}});await appDb.collection("bookings").updateOne({_id:tx.bookingId,paymentStatus:"pending"},{$set:{paymentStatus:"unpaid",updatedAt:new Date()}});}}return returnToClient(res,"failed");});
paymentsRouter.post("/gateway/cancel",async(req,res)=>{const id=String(req.body.tran_id||"");if(id){const tx=await appDb.collection("transactions").findOne({transactionId:id});if(tx&&tx.status!=="paid"){await appDb.collection("transactions").updateOne({transactionId:id},{$set:{status:"cancelled",updatedAt:new Date()}});await appDb.collection("bookings").updateOne({_id:tx.bookingId,paymentStatus:"pending"},{$set:{paymentStatus:"unpaid",updatedAt:new Date()}});}}return returnToClient(res,"cancelled");});

paymentsRouter.get("/mine",authenticate,allowRoles("customer"),async(req,res)=>{
 const items=await appDb.collection("transactions").find({customerId:req.user!.id}).sort({createdAt:-1}).limit(100).toArray();
 res.json({items});
});
