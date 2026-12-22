import type {Request,Response,NextFunction} from "express";
import {createRemoteJWKSet,jwtVerify} from "jose";
import {env} from "../config/env.js";
import {appDb} from "../config/database.js";
import type {Role} from "../types.js";
const jwks=createRemoteJWKSet(new URL(`${env.BETTER_AUTH_URL}/api/auth/jwks`));
export async function authenticate(req:Request,res:Response,next:NextFunction){
 try{
  const header=req.headers.authorization;
  if(!header?.startsWith("Bearer "))return res.status(401).json({message:"Authentication required."});
  const token=header.slice(7);
  const {payload}=await jwtVerify(token,jwks,{issuer:env.BETTER_AUTH_URL,audience:env.BETTER_AUTH_URL});
  if(typeof payload.sub!=="string")return res.status(401).json({message:"Invalid authentication token."});
  const user=await appDb.collection("user").findOne({$or:[{id:payload.sub},{_id:payload.sub}]});
  if(!user)return res.status(401).json({message:"User account was not found."});
  if(user.isActive===false)return res.status(403).json({message:"This account is currently suspended."});
  const role=(["customer","manager","admin"].includes(user.role)?user.role:"customer") as Role;
  req.user={id:String(user.id||user._id),email:user.email,name:user.name,role,isActive:user.isActive!==false,image:user.image,phone:user.phone};
  next();
 }catch(error){return res.status(401).json({message:"Your session is invalid or expired. Please sign in again."});}
}
export function allowRoles(...roles:Role[]){return (req:Request,res:Response,next:NextFunction)=>{if(!req.user)return res.status(401).json({message:"Authentication required."});if(!roles.includes(req.user.role))return res.status(403).json({message:"You do not have permission to perform this action."});next();};}
