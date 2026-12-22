import {Router} from "express";
import {appDb} from "../config/database.js";
import {authenticate,allowRoles} from "../middleware/authenticate.js";
export const meRouter=Router();
meRouter.get("/",authenticate,async(req,res)=>{const user=await appDb.collection("user").findOne({$or:[{id:req.user!.id},{_id:req.user!.id}]},{projection:{password:0}});if(!user)return res.status(404).json({message:"User not found."});res.json({...user,id:String(user.id||user._id)});});
meRouter.patch("/",authenticate,allowRoles("customer"),async(req,res)=>{const update:any={updatedAt:new Date()};for(const k of ["name","phone","address","image"])if(req.body[k]!==undefined)update[k]=String(req.body[k]).slice(0,300);if(update.name!==undefined&&update.name.trim().length<2)return res.status(400).json({message:"Name must contain at least 2 characters."});await appDb.collection("user").updateOne({$or:[{id:req.user!.id},{_id:req.user!.id}]},{$set:update});res.json({success:true});});
