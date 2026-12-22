import type { Metadata } from "next";
import "./globals.css";
import { SiteShell } from "@/components/site-shell";
import { Toaster } from "sonner";

export const metadata: Metadata = {
  title: "CaterPro — Thoughtful catering for every gathering",
  description: "Discover trusted catering partners, curated menus and effortless event bookings with CaterPro.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><SiteShell>{children}</SiteShell><Toaster position="top-right" richColors closeButton /></body></html>;
}
