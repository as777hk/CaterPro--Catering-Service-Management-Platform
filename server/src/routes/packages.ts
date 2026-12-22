import {Router} from "express";
import {appDb} from "../config/database.js";
import {escapeRegex} from "../lib/ids.js";
import {authenticate} from "../middleware/authenticate.js";
import {allowRoles} from "../middleware/authenticate.js";
export const packagesRouter=Router();
packagesRouter.get("/",async(req,res)=>{
 const page=Math.max(1,Number(req.query.page)||1),limit=Math.min(30,Math.max(1,Number(req.query.limit)||12));
 const min=req.query.minPrice!==undefined?Number(req.query.minPrice):undefined,max=req.query.maxPrice!==undefined?Number(req.query.maxPrice):undefined;
 if((min!==undefined&&(!Number.isFinite(min)||min<0))||(max!==undefined&&(!Number.isFinite(max)||max<0)))return res.status(400).json({message:"Price filters must be non-negative numbers."});
 if(min!==undefined&&max!==undefined&&min>max)return res.status(400).json({message:"Minimum price cannot exceed maximum price."});
 const filter:any={status:"published",isAvailable:true,isDeleted:{$ne:true},isVisible:{$ne:false}};
 if(req.query.search)filter.name={$regex:escapeRegex(String(req.query.search).slice(0,80)),$options:"i"};
 if(req.query.category||req.query.categoryId)filter.categoryId=String(req.query.category||req.query.categoryId);
 if(min!==undefined||max!==undefined)filter.pricePerPerson={$gte:min??0,...(max!==undefined?{$lte:max}:{})};
 const sortKey=String(req.query.sort||"created_desc");
 const sort:any=sortKey==="price_asc"?{pricePerPerson:1}:sortKey==="price_desc"?{pricePerPerson:-1}:{createdAt:-1};
 const [total,items]=await Promise.all([appDb.collection("packages").countDocuments(filter),appDb.collection("packages").find(filter).sort(sort).skip((page-1)*limit).limit(limit).toArray()]);
 const categoryIds=[...new Set(items.map(x=>x.categoryId).filter(Boolean))],managerIds=[...new Set(items.map(x=>x.managerId).filter(Boolean))];
 const [categories,managers]=await Promise.all([appDb.collection("categories").find({_id:{$in:categoryIds}}).toArray(),appDb.collection("user").find({$or:[{id:{$in:managerIds}},{_id:{$in:managerIds}}]}).toArray()]);
 const catMap=new Map(categories.map(x=>[x._id,x.name])),managerMap=new Map(managers.map(x=>[String(x.id||x._id),x]));
 const visible=items.filter(x=>managerMap.get(x.managerId)?.isActive!==false).map(x=>({...x,categoryName:catMap.get(x.categoryId)||"Catering",managerName:managerMap.get(x.managerId)?.businessProfile?.businessName||managerMap.get(x.managerId)?.businessName||managerMap.get(x.managerId)?.name||"Catering partner",managerImage:managerMap.get(x.managerId)?.businessProfile?.businessImage||managerMap.get(x.managerId)?.image||""}));
 res.json({items:visible,pagination:{page,limit,total,pages:Math.max(1,Math.ceil(total/limit))}});
});
packagesRouter.get("/featured",async(_req,res)=>{
 const items=await appDb.collection("packages").find({status:"published",isAvailable:true,isDeleted:{$ne:true},isVisible:{$ne:false},isFeatured:true}).sort({createdAt:-1}).limit(6).toArray();
 const categoryIds=[...new Set(items.map(x=>x.categoryId).filter(Boolean))],managerIds=[...new Set(items.map(x=>x.managerId).filter(Boolean))];
 const [categories,managers]=await Promise.all([
  appDb.collection("categories").find({_id:{$in:categoryIds}}).toArray(),
  appDb.collection("user").find({$or:[{id:{$in:managerIds}},{_id:{$in:managerIds}}],role:"manager",isActive:{$ne:false}}).toArray()
 ]);
 const categoriesById=new Map(categories.map(x=>[x._id,x]));
 const managersById=new Map(managers.map(x=>[String(x.id||x._id),x]));
 const visible=items.filter(x=>managersById.has(String(x.managerId))).map(x=>{
  const manager=managersById.get(String(x.managerId))!;
  return {...x,categoryName:categoriesById.get(x.categoryId)?.name||x.categoryName||"Catering",managerName:manager.businessProfile?.businessName||manager.businessName||manager.name||"Catering partner",managerImage:manager.businessProfile?.businessImage||manager.image||""};
 });
 res.json({items:visible});
});
packagesRouter.get("/:id",async(req,res)=>{const item=await appDb.collection("packages").findOne({_id:req.params.id,status:"published",isAvailable:true,isDeleted:{$ne:true},isVisible:{$ne:false}});if(!item)return res.status(404).json({message:"Package not found or no longer available."});const [category,manager]=await Promise.all([appDb.collection("categories").findOne({_id:item.categoryId}),appDb.collection("user").findOne({$or:[{id:item.managerId},{_id:item.managerId}]})]);if(manager?.isActive===false)return res.status(404).json({message:"This catering partner is currently unavailable."});res.json({item:{...item,categoryName:category?.name||"Catering",managerName:manager?.businessProfile?.businessName||manager?.businessName||manager?.name||"Catering partner",managerImage:manager?.businessProfile?.businessImage||manager?.image||"",managerProfile:manager?.businessProfile||null}});});
packagesRouter.get("/manager/mine",authenticate,allowRoles("manager"),async(req,res)=>{const items=await appDb.collection("packages").find({managerId:req.user!.id}).sort({createdAt:-1}).toArray();res.json({items});});
