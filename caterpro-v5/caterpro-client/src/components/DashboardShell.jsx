"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  UtensilsCrossed,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  Heart,
  Mail,
  CreditCard,
  User,
  Users,
  ShieldCheck,
  FolderKanban,
  LogOut,
  Menu,
  X,
  Home,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { BrandLogo } from "./Navbar";
import { DashboardSkeleton } from "./Skeletons";
import { toast } from "sonner";

const ROLE_MENUS = {
  customer: [
    { href: "/dashboard/customer", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/customer/packages", label: "Explore Packages", icon: UtensilsCrossed },
    { href: "/dashboard/customer/wishlist", label: "Saved Wishlist", icon: Heart },
    { href: "/dashboard/customer/bookings", label: "My Bookings", icon: CalendarCheck },
    { href: "/dashboard/customer/profile", label: "Profile", icon: User },
  ],
  manager: [
    { href: "/dashboard/manager", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/manager/packages", label: "Manage Packages", icon: UtensilsCrossed },
    { href: "/dashboard/manager/bookings", label: "Booking Requests", icon: CalendarCheck },
    { href: "/dashboard/manager/events", label: "Confirmed Events", icon: CalendarClock },
    { href: "/dashboard/manager/calendar", label: "Event Calendar", icon: CalendarDays },
    { href: "/dashboard/manager/payments", label: "Payments & Revenue", icon: CreditCard },
    { href: "/dashboard/manager/profile", label: "Profile & Business", icon: User },
  ],
  admin: [
    { href: "/dashboard/admin", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/admin/managers", label: "Catering Managers", icon: ShieldCheck },
    { href: "/dashboard/admin/customers", label: "Customers", icon: Users },
    { href: "/dashboard/admin/packages", label: "All Packages", icon: UtensilsCrossed },
    { href: "/dashboard/admin/categories", label: "Categories", icon: FolderKanban },
    { href: "/dashboard/admin/bookings", label: "All Bookings", icon: CalendarCheck },
    { href: "/dashboard/admin/transactions", label: "Transactions", icon: CreditCard },
    { href: "/dashboard/admin/profile", label: "Admin Profile", icon: User },
  ],
};

export default function DashboardShell({ allowedRole, title, subtitle, children }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Email Notifications Inbox Modal
  const [emailsOpen, setEmailsOpen] = useState(false);
  const [emails, setEmails] = useState([]);
  const [loadingEmails, setLoadingEmails] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace(`/login?redirect=${encodeURIComponent(pathname || "/")}`);
      return;
    }
    if (allowedRole && user.role !== allowedRole) {
      router.replace("/unauthorized");
    }
  }, [loading, user, allowedRole, router, pathname]);

  const openEmails = () => {
    setEmailsOpen(true);
    setLoadingEmails(true);
    apiFetch("/api/emails", { auth: true })
      .then((res) => setEmails(res.data || []))
      .catch(() => setEmails([]))
      .finally(() => setLoadingEmails(false));
  };

  if (loading || !user || (allowedRole && user.role !== allowedRole)) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] p-8">
        <div className="mx-auto max-w-6xl">
          <DashboardSkeleton />
        </div>
      </div>
    );
  }

  const menu = ROLE_MENUS[user.role] || ROLE_MENUS.customer;

  const handleLogout = async () => {
    await logout();
    toast.success("Logged out.");
    router.push("/");
  };

  return (
    <div className="flex min-h-screen bg-[#FAF7F2]">
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-espresso-900/50 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-espresso-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-espresso-100 px-5">
          <BrandLogo />
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-espresso-500 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-espresso-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <img
              src={user.image || "/images/avatars/default-user.svg"}
              alt={user.name}
              className="h-10 w-10 rounded-full object-cover ring-2 ring-gold-200"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-espresso-900">{user.name}</p>
              <span className="inline-block rounded-full bg-gold-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-700 border border-gold-200">
                {user.role}
              </span>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {menu.map((item) => {
            const Icon = item.icon;
            const exact = pathname === item.href;
            const nested = item.href !== `/dashboard/${user.role}` && pathname?.startsWith(item.href);
            const active = exact || nested;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-espresso-900 text-gold-100 shadow-sm"
                    : "text-espresso-700 hover:bg-gold-50 hover:text-espresso-900"
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? "text-gold-400" : ""}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="space-y-1 border-t border-espresso-100 p-3">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-espresso-700 hover:bg-espresso-100"
          >
            <Home className="h-4 w-4" />
            Back to Website
          </Link>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-espresso-200/80 bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-espresso-200 p-2 text-espresso-700 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="font-serif text-lg font-bold text-espresso-900 sm:text-xl">{title}</h1>
              {subtitle && <p className="hidden text-xs text-espresso-500 sm:block">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={openEmails}
              className="btn-secondary py-1.5 px-3 text-xs"
              title="View Automated Email Notifications"
            >
              <Mail className="h-3.5 w-3.5 text-brand-600" />
              <span className="hidden sm:inline">Emails</span>
            </button>
            <Link href="/packages" className="btn-secondary hidden py-1.5 px-3 text-xs sm:inline-flex">
              Browse Marketplace
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      {/* Email Notifications Inbox Modal */}
      {emailsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-900/55 p-4 backdrop-blur-sm">
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-espresso-900 px-6 py-4 text-white">
              <div className="flex items-center gap-2.5">
                <Mail className="h-5 w-5 text-gold-400" />
                <div>
                  <h3 className="font-serif text-lg font-bold">Email Notifications Log</h3>
                  <p className="text-xs text-espresso-300">Automated alerts for bookings, approvals, completions & payments</p>
                </div>
              </div>
              <button onClick={() => setEmailsOpen(false)} className="rounded-lg p-1 text-espresso-300 hover:bg-espresso-800">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-[#FAF7F2]">
              {loadingEmails ? (
                <p className="py-10 text-center text-sm text-espresso-500">Loading email notifications...</p>
              ) : emails.length === 0 ? (
                <p className="py-10 text-center text-sm text-espresso-500">No email notifications recorded yet.</p>
              ) : (
                emails.map((em) => (
                  <div key={em._id} className="rounded-xl border border-espresso-200 bg-white p-4 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-gold-50 border border-gold-200 px-2.5 py-0.5 text-[10px] font-bold uppercase text-brand-700">
                        {em.eventTag || "NOTIFICATION"}
                      </span>
                      <span className="text-xs text-espresso-500">{formatDate(em.createdAt)}</span>
                    </div>
                    <h4 className="mt-2 font-serif text-base font-bold text-espresso-900">{em.subject}</h4>
                    <p className="mt-0.5 text-[11px] text-espresso-500">To: {em.recipientEmail}</p>
                    <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-espresso-700">{em.bodyText}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
