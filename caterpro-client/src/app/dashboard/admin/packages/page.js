"use client";

import { useEffect, useState } from "react";
import { Search, Eye, EyeOff, Trash2, Star, Pencil, UtensilsCrossed, X } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import ConfirmModal from "@/components/ConfirmModal";
import { apiFetch } from "@/lib/api";
import { formatBDT } from "@/lib/format";
import { toast } from "sonner";

export default function AdminPackagesPage() {
  const [packages, setPackages] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [viewTarget, setViewTarget] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({ name: "", description: "", pricePerPerson: "", minGuests: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiFetch("/api/categories")
      .then((res) => setCategories(res.data || []))
      .catch(() => {});
  }, []);

  const load = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (category && category !== "all") params.set("category", category);
    apiFetch(`/api/admin/packages?${params.toString()}`, { auth: true })
      .then((res) => setPackages(res.data || []))
      .catch(() => toast.error("Failed to load packages."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [search, category]);

  const toggleField = async (pkg, field) => {
    try {
      await apiFetch(`/api/admin/packages/${pkg._id}`, {
        method: "PATCH",
        auth: true,
        body: { [field]: !pkg[field] },
      });
      toast.success("Package updated.");
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const openEdit = (pkg) => {
    setEditTarget(pkg);
    setEditForm({
      name: pkg.name || "",
      description: pkg.description || "",
      pricePerPerson: String(pkg.pricePerPerson || ""),
      minGuests: String(pkg.minGuests || ""),
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch(`/api/admin/packages/${editTarget._id}`, {
        method: "PATCH",
        auth: true,
        body: {
          name: editForm.name,
          description: editForm.description,
          pricePerPerson: Number(editForm.pricePerPerson),
          minGuests: Number(editForm.minGuests),
        },
      });
      toast.success("Package details updated by admin.");
      setEditTarget(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await apiFetch(`/api/admin/packages/${deleteTarget._id}`, { method: "DELETE", auth: true });
      toast.success(res.message);
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardShell
      allowedRole="admin"
      title="Manage All Catering Packages"
      subtitle="Search, filter, inspect included menus, edit package details, toggle visibility, or remove listings."
    >
      <div className="mb-5 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-espresso-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search packages..." className="input-field pl-10" />
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field w-56">
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>{c.name}</option>
          ))}
        </select>
      </div>

      <div className="card-surface overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-espresso-500">Loading packages...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-espresso-50/70 text-xs uppercase text-espresso-500">
                <tr>
                  <th className="px-6 py-3.5">Package</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Price / Min Guests</th>
                  <th className="px-4 py-3.5">Visibility</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-espresso-100">
                {packages.map((p) => (
                  <tr key={p._id}>
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-espresso-900">{p.name}</p>
                      <p className="text-xs text-espresso-500">{p.menuItems?.length || 0} dishes</p>
                    </td>
                    <td className="px-4 py-3.5">{p.category?.name || "—"}</td>
                    <td className="px-4 py-3.5">
                      <span className="font-bold">{formatBDT(p.pricePerPerson)}</span> / min {p.minGuests}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${p.isVisible !== false ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-stone-600"}`}>
                        {p.isVisible !== false ? "Visible" : "Hidden"}
                      </span>
                    </td>
                    <td className="px-6 py-3.5">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => setViewTarget(p)} className="btn-secondary px-2.5 py-1.5 text-xs" title="Inspect Details & Menu">
                          <UtensilsCrossed className="h-3.5 w-3.5" />
                        </button>
                        <button onClick={() => openEdit(p)} className="btn-secondary px-2.5 py-1.5 text-xs" title="Edit Package">
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => toggleField(p, "isFeatured")}
                          className={`rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${p.isFeatured ? "border-amber-300 bg-amber-50 text-amber-700" : "border-espresso-200 text-espresso-500"}`}
                          title="Toggle Featured on Homepage"
                        >
                          <Star className="h-3.5 w-3.5" />
                        </button>
                        <button onClick={() => toggleField(p, "isVisible")} className="btn-secondary px-2.5 py-1.5 text-xs" title="Toggle Visibility">
                          {p.isVisible !== false ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        </button>
                        <button onClick={() => setDeleteTarget(p)} className="rounded-xl border border-red-200 bg-red-50 p-1.5 text-red-600 hover:bg-red-100" title="Remove Package">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {viewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-900/50 p-4 backdrop-blur-sm">
          <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-espresso-100 pb-3">
              <h3 className="font-serif text-xl font-bold text-espresso-900">{viewTarget.name}</h3>
              <button onClick={() => setViewTarget(null)}><X className="h-5 w-5 text-espresso-400" /></button>
            </div>
            <div className="mt-4 space-y-3 text-sm">
              <p className="text-espresso-700">{viewTarget.description}</p>
              <p><strong>Category:</strong> {viewTarget.category?.name || "—"} • <strong>Price:</strong> {formatBDT(viewTarget.pricePerPerson)}/person • <strong>Min Guests:</strong> {viewTarget.minGuests}</p>
              {viewTarget.additionalInfo && <p className="text-xs text-espresso-600"><strong>Additional Info:</strong> {viewTarget.additionalInfo}</p>}
              <div className="pt-2">
                <p className="text-xs font-bold uppercase text-espresso-500">Included Menu Items ({viewTarget.menuItems?.length || 0})</p>
                <div className="mt-2 space-y-2">
                  {(viewTarget.menuItems || []).map((item, idx) => (
                    <div key={idx} className="rounded-xl border border-espresso-100 bg-[#FDFBF7] p-3">
                      <span className="text-[11px] font-bold uppercase text-brand-600">{item.foodCategory}</span>
                      <p className="font-semibold text-espresso-900">{item.name}</p>
                      <p className="text-xs text-espresso-600">{item.shortDescription}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-espresso-100 pb-3">
              <h3 className="font-serif text-xl font-bold text-espresso-900">Edit Package Info</h3>
              <button onClick={() => setEditTarget(null)}><X className="h-5 w-5 text-espresso-400" /></button>
            </div>
            <form onSubmit={handleSaveEdit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-espresso-700">Package Name *</label>
                <input required value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-espresso-700">Description</label>
                <textarea rows={3} value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} className="input-field" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-espresso-700">Price / Person (BDT)</label>
                  <input type="number" min="1" required value={editForm.pricePerPerson} onChange={(e) => setEditForm({ ...editForm, pricePerPerson: e.target.value })} className="input-field" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-espresso-700">Min Guests</label>
                  <input type="number" min="1" required value={editForm.minGuests} onChange={(e) => setEditForm({ ...editForm, minGuests: e.target.value })} className="input-field" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditTarget(null)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary">{saving ? "Saving..." : "Save Changes"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Remove Catering Package?"
        message={`Remove "${deleteTarget?.name}" from the platform?`}
        confirmLabel="Remove"
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </DashboardShell>
  );
}
