"use client";

import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";

export default function CustomerProfilePage() {
  const { user, refreshProfile } = useAuth();
  const [form, setForm] = useState({ name: "", image: "", phone: "", address: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || "",
        image: user.image || "",
        phone: user.phone || "",
        address: user.address || "",
      });
    }
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch("/api/profile", { method: "PATCH", auth: true, body: form });
      await refreshProfile();
      toast.success("Profile updated successfully.");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell allowedRole="customer" title="Profile Management" subtitle="Keep your contact details up to date.">
      <form onSubmit={handleSave} className="card-surface max-w-2xl space-y-4 p-6">
        <div className="flex items-center gap-4 pb-2">
          <img
            src={form.image || "/images/avatars/default-user.svg"}
            alt={form.name}
            className="h-16 w-16 rounded-full object-cover ring-2 ring-brand-200"
          />
          <div>
            <p className="font-bold text-espresso-900">{user?.email}</p>
            <p className="text-xs uppercase font-semibold text-brand-600">Role: {user?.role}</p>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-espresso-700">Full Name *</label>
          <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-espresso-700">Profile Image URL</label>
          <input type="text" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} className="input-field" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-espresso-700">Phone Number</label>
            <input type="text" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-espresso-700">Address</label>
            <input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input-field" />
          </div>
        </div>
        <button type="submit" disabled={saving} className="btn-primary">
          <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save Changes"}
        </button>
      </form>
    </DashboardShell>
  );
}
