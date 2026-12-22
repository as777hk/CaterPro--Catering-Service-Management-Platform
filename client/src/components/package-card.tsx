import Link from "next/link";
import { ArrowUpRight, Users } from "lucide-react";
import { money } from "@/lib/format";
export type CateringPackage = { _id:string; id?:string; name:string; description:string; image?:string; pricePerPerson:number; minGuests:number; categoryName?:string; category?:string; managerName?:string };
export function PackageCard({item}:{item:CateringPackage}) {
  const id=item._id||item.id||"";
  return <article className="card group">
    <div className="relative"><img className="package-image transition duration-500 group-hover:scale-[1.02]" src={item.image||"https://images.unsplash.com/photo-1555244162-803834f70033?w=900&q=80"} alt={item.name}/><span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-[10px] font-bold uppercase tracking-wider">{item.categoryName||item.category||"Curated menu"}</span></div>
    <div className="p-5"><div className="flex justify-between items-start gap-3"><h3 className="font-semibold text-lg leading-tight">{item.name}</h3><span className="font-semibold text-sm whitespace-nowrap">{money(item.pricePerPerson)}<small className="font-normal muted">/guest</small></span></div>
      <p className="muted text-sm mt-2 leading-6 line-clamp-2">{item.description}</p>
      <div className="flex items-center justify-between mt-5 pt-4 border-t border-[#E7E5E4]"><span className="text-xs muted flex gap-2 items-center"><Users size={14}/> Minimum {item.minGuests} guests</span><Link href={`/packages/${id}`} className="text-sm font-bold text-[#C85A17] inline-flex items-center gap-1">Details <ArrowUpRight size={15}/></Link></div>
    </div>
  </article>;
}
