import type {Request,Response,NextFunction} from "express";
export function notFound(_req:Request,res:Response){res.status(404).json({message:"The requested API route was not found."});}
export function errorHandler(error:any,_req:Request,res:Response,_next:NextFunction){
 const status=Number(error?.status||error?.statusCode||500);
 if(process.env.NODE_ENV!=="production")console.error(error);
 res.status(status>=400&&status<600?status:500).json({message:status>=500?"An unexpected server error occurred.":error?.message||"Request failed."});
}
