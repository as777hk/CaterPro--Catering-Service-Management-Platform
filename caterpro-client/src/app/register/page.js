"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { clearCachedToken, apiFetch } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

export default function RegisterPage() {
  const router = useRouter();
  const { refreshProfile } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "", image: "" });
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();
    if (form.password.length < 6) {
      toast.error("Password must be at least 6 characters long.");
      return;
    }

    setLoading(true);
    try {
      clearCachedToken();
      const { error } = await authClient.signUp.email({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        image: form.image.trim() || undefined,
      });

      if (error) {
        toast.error(error.message || "Registration failed. Email may already be in use.");
        return;
      }

      if (form.phone.trim()) {
        await apiFetch("/api/profile", {
          method: "PATCH",
          auth: true,
          body: { phone: form.phone.trim() },
        }).catch(() => {});
      }

      await refreshProfile();
      toast.success("Account created with Customer role! Welcome to CaterPro.");
      router.push("/dashboard");
    } catch (err) {
      toast.error(err.message || "Could not create account.");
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
      toast.error("Google sign-up failed.");
    }
  };

  return (
    <main className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-14">
      <div className="card-surface w-full p-7 sm:p-8">
        <div className="text-center">
          <h1 className="font-serif text-3xl font-bold text-espresso-900">Create Your Account</h1>
          <p className="mt-1.5 text-sm text-espresso-500">
            All new accounts start as Customer. Catering Partners are authorized by Admins.
          </p>
        </div>

        <form onSubmit={handleRegister} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-espresso-700">Full Name *</label>
            <input
              type="text"
              required
              minLength={2}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="input-field"
              placeholder="Your full name"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-espresso-700">Email Address *</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="input-field"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-espresso-700">Password * (Min 6 characters)</label>
            <input
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="input-field"
              placeholder="Create a strong password"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-espresso-700">Phone Number</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="input-field"
              placeholder="+880 17XX-XXXXXX"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-espresso-700">Profile Image URL (Optional)</label>
            <input
              type="text"
              value={form.image}
              onChange={(e) => setForm({ ...form, image: e.target.value })}
              className="input-field"
              placeholder="https://..."
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            <UserPlus className="h-4 w-4" />
            {loading ? "Creating Account..." : "Register"}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-espresso-400">
          <div className="h-px flex-1 bg-espresso-200" />
          <span>OR</span>
          <div className="h-px flex-1 bg-espresso-200" />
        </div>

        <button onClick={handleGoogle} type="button" className="btn-secondary w-full py-2.5">
          Sign Up with Google
        </button>

        <p className="mt-6 text-center text-sm text-espresso-600">
          Already have an account?{" "}
          <Link href="/login" className="font-bold text-brand-600 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
