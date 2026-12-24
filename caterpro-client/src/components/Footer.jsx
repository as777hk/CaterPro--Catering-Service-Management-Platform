"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mail, Phone, MapPin, ArrowRight } from "lucide-react";
import { toast } from "sonner";

export default function Footer() {
  const pathname = usePathname();
  const [email, setEmail] = useState("");

  if (pathname?.startsWith("/dashboard")) return null;

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      toast.error("Please enter a valid email address.");
      return;
    }
    toast.success("Subscribed to CaterPro updates & seasonal menus!");
    setEmail("");
  };

  return (
    <footer className="border-t border-espresso-200 bg-espresso-900 text-espresso-200">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-espresso-800 text-gold-400 ring-1 ring-gold-500/50">
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 17h18" strokeLinecap="round" />
                  <path d="M5 17a7 7 0 0 1 14 0" />
                  <path d="M12 7V5m-2 0h4" strokeLinecap="round" />
                </svg>
              </div>
              <span className="font-serif text-2xl font-bold text-white">
                Cater<span className="text-gold-400">Pro</span>
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-espresso-300">
              Connecting celebrations with trusted catering partners. Explore transparent per-person packages, track live
              event preparation, and pay securely only after your event is completed.
            </p>
            {/* Social Links — uses new X logo */}
            <div className="flex items-center gap-3 pt-1">
              <a
                href="https://x.com"
                target="_blank"
                rel="noreferrer"
                aria-label="X"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-espresso-800 text-espresso-200 transition hover:bg-brand-600 hover:text-white"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-espresso-800 text-espresso-200 transition hover:bg-brand-600 hover:text-white"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current">
                  <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4z" />
                </svg>
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-espresso-800 text-espresso-200 transition hover:bg-brand-600 hover:text-white"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="2" y="2" width="20" height="20" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                </svg>
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-espresso-800 text-espresso-200 transition hover:bg-brand-600 hover:text-white"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current">
                  <path d="M6.94 5a2 2 0 1 1-4-.002 2 2 0 0 1 4 .002zM7 8.48H3V21h4V8.48zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91l.04-1.68z" />
                </svg>
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-white">Explore</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link href="/" className="hover:text-gold-400 transition">Home</Link></li>
              <li><Link href="/packages" className="hover:text-gold-400 transition">All Catering Packages</Link></li>
              <li><Link href="/about" className="hover:text-gold-400 transition">About Us</Link></li>
              <li><Link href="/contact" className="hover:text-gold-400 transition">Contact Support</Link></li>
              <li><Link href="/register" className="hover:text-gold-400 transition">Become a Catering Partner</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-white">Contact Us</h4>
            <ul className="mt-4 space-y-3 text-sm text-espresso-300">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
                <span>House 24, Road 11, Banani, Dhaka 1213, Bangladesh</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-gold-400" />
                <span>+880 1711-009988</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-gold-400" />
                <span>hello@caterpro.com</span>
              </li>
            </ul>
          </div>

          {/* Newsletter */}
          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-white">Newsletter</h4>
            <p className="mt-4 text-sm text-espresso-300">
              Receive seasonal banquet menus, curated partner spotlights, and event planning checklists.
            </p>
            <form onSubmit={handleSubscribe} className="mt-4 flex gap-2">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-espresso-700 bg-espresso-800 px-3.5 py-2.5 text-sm text-white placeholder:text-espresso-400 focus:border-brand-500 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Subscribe"
                className="flex shrink-0 items-center justify-center rounded-xl bg-brand-600 px-3.5 text-white transition hover:bg-brand-500"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-espresso-800 pt-6 text-xs text-espresso-400 sm:flex-row">
          <p>© {new Date().getFullYear()} CaterPro Catering Service Management Platform. All rights reserved.</p>
          <p>Transparent Fixed Pricing • Pay After Service Completion</p>
        </div>
      </div>
    </footer>
  );
}
