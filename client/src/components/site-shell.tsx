"use client";
import Link from "next/link";
import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowUpRight, Menu, X, LogOut, LayoutDashboard } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { ChatAssistant } from "@/components/chat-assistant";

function BrandMark({inverse=false}:{inverse?:boolean}) {
  return <span className={`brand-mark ${inverse?"brand-mark-inverse":""}`}>
    <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="16" cy="7" r="2" fill="currentColor" />
      <path d="M5 21a11 11 0 0 1 22 0" />
      <path d="M3 24h26" />
      <path d="M11 15c1.5-2 3.5-3 5-3" strokeOpacity="0.6" />
    </svg>
  </span>;
}

function XBrandIcon() {
  return <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>;
}

export function SiteShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterMessage, setNewsletterMessage] = useState("");
  const path = usePathname();
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const links = [["Home", "/"], ["Catering Services", "/packages"], ["About Us", "/about"], ["Contact", "/contact"]];

  async function logout() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  return <>
    <header className="site-header">
      <div className="container site-header-inner">
        <Link href="/" className="brand">
          <BrandMark />CaterPro<span className="brand-dot">.</span>
        </Link>
        <nav className="navlinks">
          {links.map(([label, url]) => <Link key={url} href={url} className={path === url ? "active" : ""}>{label}</Link>)}
        </nav>
        <div className="flex items-center gap-2">
          {session?.user ? <div className="relative">
            <button onClick={() => setProfileOpen(!profileOpen)} className="profile-trigger" aria-label="Open profile menu">
              <img src={session.user.image || "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80"} alt="" className="h-8 w-8 rounded-full object-cover" />
              <span className="profile-name">{session.user.name}</span>
            </button>
            {profileOpen && <div className="profile-dropdown">
              <p className="px-3 py-2 text-xs muted truncate">{session.user.email}</p>
              <Link onClick={() => setProfileOpen(false)} className="profile-option" href="/dashboard"><LayoutDashboard size={14} className="inline mr-2" />Dashboard</Link>
              <button className="profile-option logout-option" onClick={logout}><LogOut size={14} className="inline mr-2" />Logout</button>
            </div>}
          </div> : <>
            <Link href="/login" className="text-sm font-semibold px-3 py-2">Log in</Link>
            <Link href="/register" className="btn btn-primary">Get started <ArrowUpRight size={15} /></Link>
          </>}
          <button className="btn btn-ghost !p-3 md:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu">
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>
      {open && <div className="container mobile-nav">
        {links.map(([label, url]) => <Link onClick={() => setOpen(false)} key={url} href={url}>{label}</Link>)}
      </div>}
    </header>

    <main>{children}</main>
    <ChatAssistant />

    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <Link href="/" className="brand footer-brand"><BrandMark inverse />CaterPro<span className="brand-dot">.</span></Link>
          <p className="footer-copy">Beautifully coordinated catering for the moments worth gathering around. Discover trusted partners and book with confidence.</p>
        </div>
        <div>
          <p className="footer-label">Explore</p>
          <div className="grid gap-3 text-sm text-white/75">
            {links.slice(1).map(([label, url]) => <Link key={url} href={url}>{label}</Link>)}
          </div>
        </div>
        <div>
          <p className="footer-label">Stay connected</p>
          <p className="text-sm text-white/70 leading-6">Get seasonal menu inspiration and thoughtful hosting ideas in your inbox.</p>
          <form className="mt-4 flex gap-2" onSubmit={event => {
            event.preventDefault();
            setNewsletterMessage("Thanks — newsletter signup is ready for email-service integration.");
            setNewsletterEmail("");
          }}>
            <input className="field newsletter-field min-w-0" type="email" placeholder="Your email address" value={newsletterEmail} onChange={event => setNewsletterEmail(event.target.value)} required />
            <button className="btn newsletter-button">Join</button>
          </form>
          {newsletterMessage && <p className="text-xs text-[#0F766E] mt-2">{newsletterMessage}</p>}
          <p className="text-xs text-white/55 mt-5">hello@caterpro.example</p>
          <div className="footer-socials">
            <a href="https://x.com" target="_blank" rel="noreferrer" aria-label="X"><XBrandIcon /></a>
            <a href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram">Instagram</a>
            <a href="https://facebook.com" target="_blank" rel="noreferrer" aria-label="Facebook">Facebook</a>
          </div>
          <div className="footer-legal">© {new Date().getFullYear()} CaterPro. All rights reserved.</div>
        </div>
      </div>
    </footer>
  </>;
}
