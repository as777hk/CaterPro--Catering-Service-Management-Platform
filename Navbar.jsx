"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X, LayoutDashboard, LogOut, User, ChevronDown } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { getDashboardPath } from "@/lib/format";
import { toast } from "sonner";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/packages", label: "Catering Services" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
];

export function BrandLogo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 group">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-espresso-900 text-gold-400 ring-1 ring-gold-500/40 shadow-sm transition-transform group-hover:scale-105">
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M3 17h18" strokeLinecap="round" />
          <path d="M5 17a7 7 0 0 1 14 0" />
          <path d="M12 7V5m-2 0h4" strokeLinecap="round" />
        </svg>
      </div>
      <div>
        <span className="font-serif text-xl font-bold tracking-tight text-espresso-900">
          Cater<span className="text-brand-600">Pro</span>
        </span>
      </div>
    </Link>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Hide main navbar inside dashboard routes (dashboard uses its own header + sidebar)
  if (pathname?.startsWith("/dashboard")) return null;

  const handleLogout = async () => {
    await logout();
    setDropdownOpen(false);
    setMobileOpen(false);
    toast.success("Logged out successfully.");
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-espresso-200/80 bg-[#FAF7F2]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <BrandLogo />

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href || (item.href !== "/" && pathname?.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-brand-50 text-brand-700 font-semibold"
                    : "text-espresso-700 hover:bg-espresso-100/70 hover:text-espresso-900"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Auth Actions */}
        <div className="hidden items-center gap-3 md:flex">
          {loading ? (
            <div className="h-9 w-28 animate-pulse rounded-xl bg-espresso-100" />
          ) : user ? (
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setDropdownOpen((o) => !o)}
                className="flex items-center gap-2.5 rounded-full border border-espresso-200 bg-white py-1 pl-1.5 pr-3 shadow-sm transition hover:border-brand-300"
              >
                <img
                  src={user.image || "/images/avatars/default-user.svg"}
                  alt={user.name}
                  className="h-8 w-8 rounded-full object-cover"
                />
                <span className="max-w-[120px] truncate text-sm font-semibold text-espresso-900">{user.name}</span>
                <ChevronDown className="h-4 w-4 text-espresso-500" />
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-espresso-200 bg-white p-2 shadow-lg">
                  <div className="border-b border-espresso-100 px-3 py-2">
                    <p className="truncate text-sm font-bold text-espresso-900">{user.name}</p>
                    <p className="truncate text-xs text-espresso-500">{user.email}</p>
                    <span className="mt-1 inline-block rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold uppercase text-brand-700">
                      {user.role}
                    </span>
                  </div>
                  <Link
                    href={getDashboardPath(user.role)}
                    onClick={() => setDropdownOpen(false)}
                    className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-espresso-700 hover:bg-brand-50 hover:text-brand-700"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    Dashboard
                  </Link>
                  <Link
                    href={`${getDashboardPath(user.role)}/profile`}
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-espresso-700 hover:bg-brand-50 hover:text-brand-700"
                  >
                    <User className="h-4 w-4" />
                    My Profile
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link href="/login" className="btn-secondary">
                Login
              </Link>
              <Link href="/register" className="btn-primary">
                Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile Toggle */}
        <button
          onClick={() => setMobileOpen((o) => !o)}
          className="rounded-xl border border-espresso-200 p-2 text-espresso-700 md:hidden"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-espresso-200 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col space-y-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-semibold text-espresso-800 hover:bg-brand-50 hover:text-brand-700"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="mt-4 border-t border-espresso-100 pt-4">
            {user ? (
              <div className="space-y-2">
                <div className="flex items-center gap-3 px-2">
                  <img
                    src={user.image || "/images/avatars/default-user.svg"}
                    alt={user.name}
                    className="h-9 w-9 rounded-full object-cover"
                  />
                  <div>
                    <p className="text-sm font-bold text-espresso-900">{user.name}</p>
                    <p className="text-xs uppercase text-brand-600 font-semibold">{user.role}</p>
                  </div>
                </div>
                <Link
                  href={getDashboardPath(user.role)}
                  onClick={() => setMobileOpen(false)}
                  className="btn-primary w-full"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Go to Dashboard
                </Link>
                <button onClick={handleLogout} className="btn-secondary w-full text-red-600">
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Link href="/login" onClick={() => setMobileOpen(false)} className="btn-secondary w-full">
                  Login
                </Link>
                <Link href="/register" onClick={() => setMobileOpen(false)} className="btn-primary w-full">
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
