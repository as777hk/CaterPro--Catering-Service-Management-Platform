import {randomUUID} from "node:crypto";
export const newId=()=>randomUUID();
export const escapeRegex=(s:string)=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
export const asNumber=(v:any, fallback=0)=>Number.isFinite(Number(v))?Number(v):fallback;
