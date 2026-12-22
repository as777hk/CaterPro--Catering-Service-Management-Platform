import { betterAuth } from "better-auth";
import { jwt } from "better-auth/plugins";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { db,mongoClient } from "../config/database.js";
import { env } from "../config/env.js";
const googleConfigured=Boolean(env.GOOGLE_CLIENT_ID&&env.GOOGLE_CLIENT_SECRET);
export const auth=betterAuth({
 baseURL:env.BETTER_AUTH_URL,
 secret:env.BETTER_AUTH_SECRET,
 trustedOrigins:[env.CLIENT_URL],
 database:mongodbAdapter(db,{client:mongoClient}),
 emailAndPassword:{enabled:true,requireEmailVerification:false,minPasswordLength:8},
 socialProviders:googleConfigured?{google:{clientId:env.GOOGLE_CLIENT_ID!,clientSecret:env.GOOGLE_CLIENT_SECRET!}}:{},
 user:{additionalFields:{
  role:{type:"string",required:false,defaultValue:"customer",input:false},
  isActive:{type:"boolean",required:false,defaultValue:true,input:false},
  phone:{type:"string",required:false,input:true},
  address:{type:"string",required:false,input:true},
  businessName:{type:"string",required:false,input:false},
  businessProfile:{type:"json",required:false,input:false}
 }},
 plugins:[jwt()],
 advanced:{database:{joins:true},defaultCookieAttributes:{sameSite:env.NODE_ENV==="production"?"none":"lax",secure:env.NODE_ENV==="production"}},
 rateLimit:{enabled:true,window:60,max:100}
});
