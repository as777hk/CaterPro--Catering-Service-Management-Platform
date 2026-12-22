"use client";
import Link from "next/link";
import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowUpRight, Menu, X, LogOut, LayoutDashboard } from "lucide-react";
import { authClient } from "@/lib/auth-client";
export function SiteShell({children}:{children:React.ReactNode}) {
  const [open,setOpen]=useState(false);
  const path=usePathname(); const router=useRouter();
  const {data:session}=authClient.useSession();
  const links=[["Home","/"],["Catering Services","/packages"],["About Us","/about"],["Contact","/contact"]];
  async function logout(){await authClient.signOut();router.push("/");router.refresh();}
  return <>
    <header className="site-header"><div className="container site-header-inner">
      <Link href="/" className="brand"><span className="brand-mark">C</span>CaterPro<span style={{color:"var(--orange)"}}>.</span></Link>
      <nav className="navlinks">{links.map(([label,url])=><Link key={url} href={url} style={{color:path===url?"var(--green)":undefined}}>{label}</Link>)}</nav>
      <div className="flex items-center gap-2">
        {session?.user ? <><Link className="btn btn-light" href="/dashboard"><LayoutDashboard size={15}/> Dashboard</Link><button className="btn btn-ghost" onClick={logout} aria-label="Log out"><LogOut size={15}/></button></> :
        <><Link href="/login" className="text-sm font-semibold px-3 py-2">Log in</Link><Link href="/register" className="btn btn-primary">Get started <ArrowUpRight size={15}/></Link></>}
        <button className="btn btn-ghost !p-3 md:hidden" onClick={()=>setOpen(!open)} aria-label="Toggle menu">{open?<X size={18}/>:<Menu size={18}/>}</button>
      </div>
    </div>
    {open&&<div className="container pb-4 grid gap-3 md:hidden">{links.map(([label,url])=><Link onClick={()=>setOpen(false)} key={url} href={url} className="py-2 text-sm">{label}</Link>)}</div>}
    </header>
    <main>{children}</main>
    <footer className="bg-[#183f30] text-white mt-20"><div className="container py-14 grid md:grid-cols-[1.4fr_1fr_1fr] gap-10">
      <div><div className="brand text-white"><span className="brand-mark !bg-[#c6d7a2] !text-[#183f30]">C</span>CaterPro.</div><p className="text-sm text-white/65 max-w-sm mt-4 leading-7">Beautifully coordinated catering for the moments worth gathering around. Discover trusted partners and book with confidence.</p></div>
      <div><p className="eyebrow !text-[#c6d7a2] mb-4">Explore</p><div className="grid gap-3 text-sm text-white/75">{links.slice(1).map(([n,u])=><Link key={u} href={u}>{n}</Link>)}</div></div>
      <div><p className="eyebrow !text-[#c6d7a2] mb-4">Stay connected</p><p className="text-sm text-white/65 leading-6">Questions about your next event? Our team is here to help.</p><p className="text-sm mt-4">hello@caterpro.example</p><div className="mt-6 border-t border-white/15 pt-5 text-xs text-white/45">© {new Date().getFullYear()} CaterPro. All rights reserved. <span className="ml-2">X · Instagram · Facebook</span></div></div>
    </div></footer>
  </>;
}
