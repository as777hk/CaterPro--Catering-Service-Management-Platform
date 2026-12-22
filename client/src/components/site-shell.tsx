"use client";
import Link from "next/link";
import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowUpRight, Menu, X, LogOut, LayoutDashboard } from "lucide-react";
import { authClient } from "@/lib/auth-client";
export function SiteShell({children}:{children:React.ReactNode}) {
  const [open,setOpen]=useState(false);\n  const [profileOpen,setProfileOpen]=useState(false);\n  const [newsletterEmail,setNewsletterEmail]=useState("");\n  const [newsletterMessage,setNewsletterMessage]=useState("");
  const path=usePathname(); const router=useRouter();
  const {data:session}=authClient.useSession();
  const links=[["Home","/"],["Catering Services","/packages"],["About Us","/about"],["Contact","/contact"]];
  async function logout(){await authClient.signOut();router.push("/");router.refresh();}
  return <>
    <header className="site-header"><div className="container site-header-inner">
      <Link href="/" className="brand"><span className="brand-mark">C</span>CaterPro<span style={{color:"var(--orange)"}}>.</span></Link>
      <nav className="navlinks">{links.map(([label,url])=><Link key={url} href={url} style={{color:path===url?"var(--green)":undefined}}>{label}</Link>)}</nav>
      <div className="flex items-center gap-2">
        {session?.user ? <div className="relative"><button onClick={()=>setProfileOpen(!profileOpen)} className="flex items-center gap-2 rounded-full border border-[#e5e6dc] p-1 pr-3 bg-white" aria-label="Open profile menu"><img src={session.user.image||"https://ui-avatars.com/api/?name=CaterPro&background=1f5b43&color=fff"} alt="" className="w-8 h-8 rounded-full object-cover"/><span className="text-xs font-semibold hidden sm:block max-w-24 truncate">{session.user.name}</span></button>{profileOpen&&<div className="absolute right-0 top-12 w-48 rounded-xl border border-[#e5e6dc] bg-white p-2 shadow-xl z-50"><p className="px-3 py-2 text-xs muted truncate">{session.user.email}</p><Link onClick={()=>setProfileOpen(false)} className="block rounded-lg px-3 py-2 text-sm hover:bg-[#f3f5ef]" href="/dashboard"><LayoutDashboard size={14} className="inline mr-2"/>Dashboard</Link><button className="block w-full text-left rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50" onClick={logout}><LogOut size={14} className="inline mr-2"/>Logout</button></div>}</div> :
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
      <div><p className="eyebrow !text-[#c6d7a2] mb-4">Stay connected</p><p className="text-sm text-white/65 leading-6">Get seasonal menu inspiration and thoughtful hosting ideas in your inbox.</p><form className="mt-4 flex gap-2" onSubmit={e=>{e.preventDefault();setNewsletterMessage("Thanks — newsletter signup is ready for email-service integration.");setNewsletterEmail("");}}><input className="field !bg-white/10 !border-white/20 !text-white placeholder:!text-white/45 min-w-0" type="email" placeholder="Your email address" value={newsletterEmail} onChange={e=>setNewsletterEmail(e.target.value)} required/><button className="btn !bg-[#c6d7a2] !text-[#183f30] !px-4">Join</button></form>{newsletterMessage&&<p className="text-xs text-[#c6d7a2] mt-2">{newsletterMessage}</p>}<p className="text-xs text-white/55 mt-5">hello@caterpro.example</p><div className="flex items-center gap-4 mt-5 text-xs text-white/70"><a href="https://x.com" target="_blank" rel="noreferrer" className="hover:text-[#c6d7a2]">X</a><a href="https://instagram.com" target="_blank" rel="noreferrer" className="hover:text-[#c6d7a2]">Instagram</a><a href="https://facebook.com" target="_blank" rel="noreferrer" className="hover:text-[#c6d7a2]">Facebook</a></div><div className="mt-6 border-t border-white/15 pt-5 text-xs text-white/45">© {new Date().getFullYear()} CaterPro. All rights reserved.</div></div>
    </div></footer>
  </>;
}
