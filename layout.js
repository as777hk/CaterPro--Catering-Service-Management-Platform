import { Plus_Jakarta_Sans, Playfair_Display } from "next/font/google";
import { Toaster } from "sonner";
import { AuthProvider } from "@/context/AuthContext";
import { WishlistProvider } from "@/context/WishlistContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CaterProAssistant from "@/components/CaterProAssistant";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  weight: ["600", "700", "800"],
});

export const metadata = {
  title: "CaterPro – Catering Service Management Platform",
  description:
    "Discover curated catering packages, transparent per-person menus, live event tracking, and secure pay-after-completion online payments.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${jakarta.variable} ${playfair.variable}`}>
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <AuthProvider>
          <WishlistProvider>
          <Navbar />
          <div className="flex-1">{children}</div>
          <Footer />
          <CaterProAssistant />
          <Toaster richColors position="top-right" />
                  </WishlistProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
