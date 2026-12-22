import {Router} from "express";
import {appDb} from "../config/database.js";
import {env} from "../config/env.js";
export const aiRouter=Router();
aiRouter.post("/chat",async(req,res)=>{
 const message=String(req.body.message||"").trim();if(message.length<3||message.length>1500)return res.status(400).json({message:"Please enter an event description between 3 and 1,500 characters."});
 const packages=await appDb.collection("packages").find({status:"published",isAvailable:true}).sort({createdAt:-1}).limit(60).toArray();
 const managers=await appDb.collection("user").find({role:"manager",isActive:{$ne:false}}).toArray();const ids=new Set(managers.map(u=>String(u.id||u._id)));
 const available=packages.filter(p=>ids.has(p.managerId));
 const knowledge=available.map(p=>({id:p._id,name:p.name,description:p.description,pricePerPerson:p.pricePerPerson,minGuests:p.minGuests,menuItems:(p.menuItems||[]).map((m:any)=>({name:m.name,category:m.foodCategory}))}));
 if(env.GEMINI_API_KEY){
  try{
   const prompt=`You are CaterPro Assistant. Help customers choose catering packages and explain the platform booking/payment flow. Only recommend packages from the JSON data below. Never invent package names, prices, menu contents or availability. If nothing fits, say so and ask what they can adjust. Ask clarifying questions when guest count, event type, food preference or budget is missing. Explain that pricing is per person and the final total is pricePerPerson multiplied by guest count. Payment is due only after the event is completed. Keep recommendations concise and include exact package IDs when recommending.\n\nAVAILABLE ACTIVE PACKAGES (trusted database data):\n${JSON.stringify(knowledge)}\n\nCUSTOMER MESSAGE:\n${message}`;
   const response=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${env.GEMINI_MODEL}:generateContent?key=${env.GEMINI_API_KEY}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:0.25,maxOutputTokens:650}})});
   const data:any=await response.json();if(!response.ok)throw new Error(data.error?.message||"AI provider request failed.");
   const answer=data.candidates?.[0]?.content?.parts?.map((p:any)=>p.text||"").join("\n").trim();if(!answer)throw new Error("AI provider returned an empty response.");
   return res.json({answer,source:"gemini",packages:knowledge});
  }catch(error:any){return res.status(502).json({message:`The AI assistant is temporarily unavailable: ${error.message}`});}
 }
 const lower=message.toLowerCase();const guests=Number(lower.match(/(\d{1,5})\s*(guest|people|person|pax)/)?.[1]||0);const budget=Number(lower.match(/(?:budget|under|within|৳|tk|bdt)\s*[:=]?\s*(\d{3,9})/i)?.[1]||0);
 const matches=knowledge.filter(p=>(!guests||p.minGuests<=guests)&&(!budget||p.pricePerPerson*(guests||p.minGuests)<=budget)).slice(0,5);
 const answer=matches.length?[`I found ${matches.length} active package option(s) in the CaterPro catalogue that may fit your requirements:`,...matches.map(p=>`• ${p.name} — BDT ${p.pricePerPerson.toLocaleString("en-BD")} per person; minimum ${p.minGuests} guests. Package ID: ${p.id}`),"Tell me your event date and food preferences to narrow this down."]:available.length?"I couldn't find a package that matches the details provided. You can adjust your guest count or budget, or browse all packages to compare available menus.":"There are no published catering packages available at the moment. Please check back soon.";
 res.json({answer,source:"catalogue-fallback",packages:knowledge});
});
