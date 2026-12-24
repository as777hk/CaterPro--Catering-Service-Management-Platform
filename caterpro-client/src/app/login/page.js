"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { LogIn, Mail, Lock } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { clearCachedToken, apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { getDashboardPath } from "@/lib/format";
import { toast } from "sonner";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshProfile } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      clearCachedToken();
      const { error } = await authClient.signIn.email({ email, password });
      if (error) {
        toast.error(error.message || "Invalid email or password.");
        return;
      }
      await refreshProfile();
      const profileRes = await apiFetch("/api/profile", { auth: true }).catch(() => null);
      const role = profileRes?.data?.role || "customer";
      toast.success("Welcome back to CaterPro!");
      const redirect = searchParams.get("redirect");
      router.push(redirect || getDashboardPath(role));
    } catch (err) {
      toast.error(err.message || "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    try {
      await authClient.signIn.social({
        provider: "google",
        callbackURL: window.location.origin + "/dashboard",
      });
    } catch {
      toast.error("Google sign-in is not configured or failed.");
    }
  };

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword("Password@123");
  };

  return (
    <main className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-14">
      <div className="card-surface w-full p-7 sm:p-8">
        <div className="text-center">
          <h1 className="font-serif text-3xl font-bold text-espresso-900">Sign In to CaterPro</h1>
          <p className="mt-1.5 text-sm text-espresso-500">Manage bookings, menus, and live catering events.</p>
        </div>

        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-espresso-700">Email Address</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-espresso-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field pl-10"
                placeholder="you@example.com"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-espresso-700">Password</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-espresso-400" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field pl-10"
                placeholder="••••••••"
              />
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            <LogIn className="h-4 w-4" />
            {loading ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-espresso-400">
          <div className="h-px flex-1 bg-espresso-200" />
          <span>OR</span>
          <div className="h-px flex-1 bg-espresso-200" />
        </div>

        <button onClick={handleGoogle} type="button" className="btn-secondary w-full py-2.5">
          Continue with Google
        </button>

        {/* Quick Demo Fillers */}
        <div className="mt-6 rounded-xl border border-espresso-200 bg-espresso-50/70 p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-espresso-500">Quick Demo Accounts</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            <button type="button" onClick={() => fillDemo("customer@caterpro.com")} className="rounded-lg bg-white px-2 py-1.5 text-xs font-semibold text-espresso-700 shadow-sm hover:bg-brand-50 hover:text-brand-700">
              Customer
            </button>
            <button type="button" onClick={() => fillDemo("manager1@caterpro.com")} className="rounded-lg bg-white px-2 py-1.5 text-xs font-semibold text-espresso-700 shadow-sm hover:bg-brand-50 hover:text-brand-700">
              Manager
            </button>
            <button type="button" onClick={() => fillDemo("admin@caterpro.com")} className="rounded-lg bg-white px-2 py-1.5 text-xs font-semibold text-espresso-700 shadow-sm hover:bg-brand-50 hover:text-brand-700">
              Admin
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-espresso-600">
          New to CaterPro?{" "}
          <Link href="/register" className="font-bold text-brand-600 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-espresso-500">Loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}
