"use client";
import { useEffect,useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { api } from "@/lib/api";
import { PackageCard,type CateringPackage } from "@/components/package-card";
type Category={_id:string;name:string};
export default function PackagesPage(){
 const [items,setItems]=useState<CateringPackage[]>([]),[categories,setCategories]=useState<Category[]>([]);
 const [search,setSearch]=useState(""),[category,setCategory]=useState(""),[min,setMin]=useState(""),[max,setMax]=useState(""),[sort,setSort]=useState("created_desc"),[page,setPage]=useState(1),[pages,setPages]=useState(1),[total,setTotal]=useState(0),[loading,setLoading]=useState(true),[error,setError]=useState("");
 useEffect(()=>{api<{items:Category[]}>("/categories").then(d=>setCategories(d.items||[])).catch(()=>{});},[]);
 useEffect(()=>{let active=true;setLoading(true);const q=new URLSearchParams({page:String(page),limit:"9",sort});if(search)q.set("search",search);if(category)q.set("category",category);if(min)q.set("minPrice",min);if(max)q.set("maxPrice",max);api<any>(`/packages?${q}`).then(d=>{if(!active)return;setItems(d.items||[]);setPages(d.pagination?.pages||1);setTotal(d.pagination?.total||0);setError("");}).catch(e=>{if(active){setItems([]);setError(e.message);}}).finally(()=>active&&setLoading(false));return()=>{active=false};},[search,category,min,max,sort,page]);
 function clear(){setSearch("");setCategory("");setMin("");setMax("");setSort("created_desc");setPage(1);}
 return <div className="container py-14"><div className="max-w-3xl"><p className="eyebrow">Find your menu</p><h1 className="display text-5xl md:text-6xl mt-3">Catering for the way you gather.</h1><p className="muted mt-4 leading-7">Explore curated packages from catering partners. Compare menus, guest minimums and straightforward per-person pricing.</p></div>
 <div className="card p-4 mt-9 grid md:grid-cols-[1.6fr_1fr_1fr_1fr_1fr] gap-3 items-end">
  <label className="text-xs font-semibold">Search packages<div className="relative mt-2"><Search size={16} className="absolute left-3 top-3.5 muted"/><input className="field pl-9" placeholder="Try wedding feast..." value={search} onChange={e=>{setSearch(e.target.value);setPage(1)}}/></div></label>
  <label className="text-xs font-semibold">Category<select className="field mt-2" value={category} onChange={e=>{setCategory(e.target.value);setPage(1)}}><option value="">All categories</option>{categories.map(c=><option key={c._id} value={c._id}>{c.name}</option>)}</select></label>
  <label className="text-xs font-semibold">Min price<input className="field mt-2" type="number" min="0" placeholder="BDT" value={min} onChange={e=>{setMin(e.target.value);setPage(1)}}/></label>
  <label className="text-xs font-semibold">Max price<input className="field mt-2" type="number" min="0" placeholder="BDT" value={max} onChange={e=>{setMax(e.target.value);setPage(1)}}/></label>
  <label className="text-xs font-semibold">Sort by<select className="field mt-2" value={sort} onChange={e=>setSort(e.target.value)}><option value="created_desc">Latest</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option></select></label>
  <div className="md:col-span-5 flex flex-wrap justify-between items-center gap-2 pt-2"><span className="text-xs muted flex gap-2 items-center"><SlidersHorizontal size={14}/>{total} packages found</span><button onClick={clear} className="text-xs font-bold flex gap-1 items-center text-[#1f5b43]"><X size={14}/> Clear filters</button></div>
 </div>
 {loading?<div className="grid-cards mt-8">{[1,2,3].map(n=><div key={n} className="card animate-pulse h-[370px] bg-white"><div className="h-52 bg-[#eceee7]"/><div className="p-5 space-y-3"><div className="h-4 bg-[#eceee7] rounded w-3/4"/><div className="h-3 bg-[#eceee7] rounded"/></div></div>)}</div>
 :items.length?<><div className="grid-cards mt-8">{items.map(p=><PackageCard key={p._id} item={p}/>)}</div><div className="flex justify-center items-center gap-4 mt-10"><button disabled={page<=1} onClick={()=>setPage(p=>p-1)} className="btn btn-light disabled:opacity-40">Previous</button><span className="text-sm muted">Page {page} of {pages}</span><button disabled={page>=pages} onClick={()=>setPage(p=>p+1)} className="btn btn-light disabled:opacity-40">Next</button></div></>
 :<div className="card p-12 text-center mt-8"><h3 className="font-semibold text-xl">{error?"We couldn't load packages":"No packages match those filters"}</h3><p className="muted text-sm mt-2">{error||"Try adjusting your search, or clear the filters to see every available option."}</p><button onClick={clear} className="btn btn-primary mt-5">Clear filters</button></div>}
 </div>;
}
