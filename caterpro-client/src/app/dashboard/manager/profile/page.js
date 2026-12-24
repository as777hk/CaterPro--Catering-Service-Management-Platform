"use client";

import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";

export default function ManagerProfilePage() {
  const { user, refreshProfile } = useAuth();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    image: "",
    phone: "",
    address: "",
    businessProfile: {
      businessName: "",
      description: "",
      contactNumber: "",
      address: "",
      businessImage: "",
    },
  });

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || "",
        image: user.image || "",
        phone: user.phone || "",
        address: user.address || "",
        businessProfile: {
          businessName: user.businessProfile?.businessName || "",
          description: user.businessProfile?.description || "",
          contactNumber: user.businessProfile?.contactNumber || "",
          address: user.businessProfile?.address || "",
          businessImage: user.businessProfile?.businessImage || "",
        },
      });
    }
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch("/api/profile", { method: "PATCH", auth: true, body: form });
      await refreshProfile();
      toast.success("Manager & business profile updated!");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell
      allowedRole="manager"
      title="Manager & Business Profile"
      subtitle="Manage your personal details and public catering kitchen identity."
    >
      <form onSubmit={handleSave} className="max-w-3xl space-y-6">
        <div className="card-surface space-y-4 p-6">
          <h2 className="font-serif text-lg font-bold text-espresso-900">Personal Information</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-espresso-700">Manager Name *</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-espresso-700">Phone</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-espresso-700">Profile Avatar URL</label>
              <input value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-espresso-700">Personal Address</label>
              <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input-field" />
            </div>
          </div>
        </div>

        <div className="card-surface space-y-4 p-6">
          <h2 className="font-serif text-lg font-bold text-espresso-900">Catering Business Details</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-espresso-700">Business Name</label>
              <input
                value={form.businessProfile.businessName}
                onChange={(e) => setForm({ ...form, businessProfile: { ...form.businessProfile, businessName: e.target.value } })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-espresso-700">Business Contact Number</label>
              <input
                value={form.businessProfile.contactNumber}
                onChange={(e) => setForm({ ...form, businessProfile: { ...form.businessProfile, contactNumber: e.target.value } })}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-espresso-700">Business Description</label>
            <textarea
              rows={3}
              value={form.businessProfile.description}
              onChange={(e) => setForm({ ...form, businessProfile: { ...form.businessProfile, description: e.target.value } })}
              className="input-field"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-espresso-700">Kitchen / Office Address</label>
              <input
                value={form.businessProfile.address}
                onChange={(e) => setForm({ ...form, businessProfile: { ...form.businessProfile, address: e.target.value } })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-espresso-700">Business Cover Image URL</label>
              <input
                value={form.businessProfile.businessImage}
                onChange={(e) => setForm({ ...form, businessProfile: { ...form.businessProfile, businessImage: e.target.value } })}
                className="input-field"
              />
            </div>
          </div>
        </div>

        <button type="submit" disabled={saving} className="btn-primary">
          <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save All Changes"}
        </button>
      </form>
    </DashboardShell>
  );
}
