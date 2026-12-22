import type { Role } from "../types.js";
declare global {
 namespace Express {
  interface Request { user?: {id:string;email:string;name:string;role:Role;isActive:boolean;image?:string;phone?:string}; }
 }
}
export {};
