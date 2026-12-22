import Link from "next/link";
import { ArrowRight, CheckCircle2, ChefHat, ClipboardCheck, Clock3, ShieldCheck, Sparkles, Utensils } from "lucide-react";
import { PackageCard, type CateringPackage } from "@/components/package-card";
type Category={_id:string;name:string;description?:string;image?:string};
import { ChatAssistant } from "@/components/chat-assistant";
import { Reveal } from "@/components/reveal";
async function categories():Promise<Category[]>{
  const base=process.env.NEXT_PUBLIC_API_URL||"http://localhost:5000/api";
  try{const r=await fetch(`${base}/categories`,{cache:"no-store"});if(!r.ok)return[];const d=await r.json();return d.items||[];}catch{return[];}
}
async function featured():Promise<CateringPackage[]>{
  const base=process.env.NEXT_PUBLIC_API_URL||"http://localhost:5000/api";
  try{const r=await fetch(`${base}/packages?limit=3&sort=created_desc`,{cache:"no-store"});if(!r.ok)return[];const d=await r.json();return d.items||[];}catch{return[];}
}
const benefits=[["Verified partners","Work with catering professionals reviewed by the CaterPro team.",ShieldCheck],["Clear per-person pricing","Know what your event costs before you request a booking.",CheckCircle2],["One simple booking space","Keep event details, updates and payment history together.",ClipboardCheck]];
export default async function Home(){
 const [items,cats]=await Promise.all([featured(),categories()]);
 return <>
  <section className="hero"><div className="container hero-grid">
   <div><span className="stat-pill"><Sparkles size={13} className="text-[#c96b42]"/> Thoughtful food. Seamless gatherings.</span>
    <p className="eyebrow mt-8">Catering, considered</p>
    <h1 className="display text-5xl md:text-7xl max-w-xl mt-4">Make room for <em className="text-[#1f5b43]">good</em> company.</h1>
    <p className="muted text-base leading-8 max-w-lg mt-6">Discover trusted catering partners, explore menus made for sharing, and organize your next gathering without the back-and-forth.</p>
    <div className="flex flex-wrap gap-3 mt-8"><Link href="/packages" className="btn btn-primary">Explore catering <ArrowRight size={16}/></Link><Link href="/register" className="btn btn-light">Become a partner</Link></div>
    <div className="flex gap-5 mt-10 text-xs muted"><span className="flex gap-2 items-center"><CheckCircle2 size={15} className="text-[#1f5b43]"/> Transparent package pricing</span><span className="flex gap-2 items-center"><CheckCircle2 size={15} className="text-[#1f5b43]"/> Pay after your event</span></div>
   </div>
   <div className="hero-photo"><div className="hero-stamp">Gather<br/>beautifully</div><div className="absolute right-5 top-6 bg-white rounded-2xl p-4 shadow-xl max-w-[190px]"><span className="eyebrow">Made for moments</span><p className="font-semibold mt-2 text-sm">From intimate dinners to celebrations that bring everyone together.</p></div></div>
  </div></section>
  <section className="section"><div className="container">
   <div className="flex flex-wrap justify-between items-end gap-5 mb-8"><div><p className="eyebrow">A good place to start</p><h2 className="display text-4xl md:text-5xl mt-3">Featured menus</h2><p className="muted mt-3">A few crowd-pleasing ways to bring people together.</p></div><Link href="/packages" className="btn btn-light">View all packages <ArrowRight size={15}/></Link></div>
   {items.length?<Reveal><div className="grid-cards">{items.map(x=><PackageCard key={x._id||x.id} item={x}/>)}</div></Reveal>:<div className="card p-10 text-center"><Utensils size={30} className="mx-auto text-[#1f5b43]"/><h3 className="font-semibold text-xl mt-4">New menus are on the way</h3><p className="muted text-sm mt-2">Catering partners will publish their packages here. Check back soon.</p><Link href="/packages" className="btn btn-light mt-5">Browse catering services</Link></div>}
  </div></section>
  <section className="section !pt-8"><div className="container"><div className="flex flex-wrap justify-between items-end gap-5 mb-8"><div><p className="eyebrow">Made for every occasion</p><h2 className="display text-4xl md:text-5xl mt-3">Popular catering categories</h2><p className="muted mt-3">Start with the kind of gathering you have in mind.</p></div><Link href="/packages" className="text-sm font-bold text-[#1f5b43]">Explore all menus <ArrowRight size={14} className="inline"/></Link></div>{cats.length?<Reveal><div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">{cats.map((cat,i)=><Link href="/packages" key={cat._id} className="card p-5 hover:-translate-y-1 transition"><span className="w-10 h-10 rounded-xl bg-[#e8eddf] text-[#1f5b43] grid place-items-center font-serif text-lg">{String(i+1).padStart(2,"0")}</span><h3 className="font-semibold mt-5">{cat.name}</h3><p className="muted text-xs leading-5 mt-2 line-clamp-3">{cat.description||"Explore menus for this occasion."}</p><span className="text-xs font-bold text-[#1f5b43] mt-4 inline-flex items-center gap-1">Explore <ArrowRight size={13}/></span></Link>)}</div></Reveal>:<div className="card p-7 text-sm muted">Catering categories will appear here as they are published.</div>}</div></section>
  <section className="bg-[#edf0e7] py-20"><div className="container"><div className="max-w-2xl"><p className="eyebrow">How it works</p><h2 className="display text-4xl md:text-5xl mt-3">Less planning around. More being there.</h2></div><div className="grid md:grid-cols-4 gap-5 mt-12">{[[Utensils,"01","Explore menus","Find a package that fits your gathering."],[ClipboardCheck,"02","Share your plans","Tell the caterer your date, location and guest count."],[ChefHat,"03","Get it confirmed","Your catering partner checks availability and confirms."],[Sparkles,"04","Enjoy the moment","Your event is completed first; payment follows securely."]].map(([Icon,n,t,d]:any)=><div key={n} className="bg-white rounded-2xl p-6"><div className="flex justify-between items-center"><Icon size={22} className="text-[#1f5b43]"/><span className="text-xs muted">{n}</span></div><h3 className="font-semibold text-lg mt-8">{t}</h3><p className="muted text-sm leading-6 mt-2">{d}</p></div>)}</div></div></section>
  <section className="section"><div className="container grid md:grid-cols-2 gap-14 items-center"><div><p className="eyebrow">Why CaterPro</p><h2 className="display text-4xl md:text-5xl mt-3">A calmer way to bring everyone to the table.</h2><div className="grid gap-6 mt-10">{benefits.map(([t,d,Icon]:any)=><div className="flex gap-4" key={t}><span className="w-11 h-11 rounded-xl bg-[#e8eddf] grid place-items-center shrink-0"><Icon size={20} className="text-[#1f5b43]"/></span><div><h3 className="font-semibold">{t}</h3><p className="muted text-sm leading-6 mt-1">{d}</p></div></div>)}</div></div><div className="rounded-[28px] overflow-hidden min-h-[410px] bg-cover bg-center" style={{backgroundImage:"url(https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=1200&q=85)"}} /></div></section>
  <section className="container"><div className="rounded-[28px] bg-[#1f5b43] text-white p-9 md:p-14 flex flex-wrap items-center justify-between gap-8"><div className="max-w-xl"><p className="eyebrow !text-[#c6d7a2]">For catering businesses</p><h2 className="display text-4xl md:text-5xl mt-3">Your craft deserves a better stage.</h2><p className="text-white/70 text-sm leading-7 mt-4">Bring your packages, menus and bookings into one dedicated workspace. Grow your business while keeping every event organized.</p></div><Link href="/register" className="btn bg-[#c6d7a2] !text-[#183f30]">Become a catering partner <ArrowRight size={16}/></Link></div></section>
  <ChatAssistant/>
 </>;
}
