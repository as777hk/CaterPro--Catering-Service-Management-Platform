"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, UtensilsCrossed, X } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import ConfirmModal from "@/components/ConfirmModal";
import { apiFetch } from "@/lib/api";
import { formatBDT } from "@/lib/format";
import { toast } from "sonner";

const EMPTY_ITEM = { name: "", image: "", shortDescription: "", foodCategory: "Main Course" };
const EMPTY_FORM = {
  name: "",
  description: "",
  categoryId: "",
  image: "",
  pricePerPerson: "",
  minGuests: "30",
  additionalInfo: "",
  isAvailable: true,
  menuItems: [{ ...EMPTY_ITEM }],
};

export default function ManagerPackagesPage() {
  const [packages, setPackages] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [menuPreview, setMenuPreview] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([
      apiFetch("/api/manager/packages", { auth: true }),
      apiFetch("/api/categories"),
    ])
      .then(([pkgRes, catRes]) => {
        setPackages(pkgRes.data || []);
        setCategories(catRes.data || []);
      })
      .catch(() => toast.error("Failed to load packages."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      categoryId: categories[0]?._id || "",
      menuItems: [{ ...EMPTY_ITEM }],
    });
    setModalOpen(true);
  };

  const openEdit = (pkg) => {
    setEditingId(pkg._id);
    setForm({
      name: pkg.name || "",
      description: pkg.description || "",
      categoryId: pkg.categoryId || pkg.category?._id || "",
      image: pkg.images?.[0] || "",
      pricePerPerson: String(pkg.pricePerPerson || ""),
      minGuests: String(pkg.minGuests || 20),
      additionalInfo: pkg.additionalInfo || "",
      isAvailable: pkg.isAvailable !== false,
      menuItems: pkg.menuItems?.length
        ? pkg.menuItems.map((m) => ({
            _id: m._id,
            name: m.name || "",
            image: m.image || "",
            shortDescription: m.shortDescription || "",
            foodCategory: m.foodCategory || "Main Course",
          }))
        : [{ ...EMPTY_ITEM }],
    });
    setModalOpen(true);
  };

  const updateMenuItem = (idx, field, val) => {
    setForm((prev) => {
      const next = [...prev.menuItems];
      next[idx] = { ...next[idx], [field]: val };
      return { ...prev, menuItems: next };
    });
  };

  const addMenuItem = () => {
    setForm((prev) => ({ ...prev, menuItems: [...prev.menuItems, { ...EMPTY_ITEM }] }));
  };

  const removeMenuItem = (idx) => {
    setForm((prev) => ({
      ...prev,
      menuItems: prev.menuItems.length > 1 ? prev.menuItems.filter((_, i) => i !== idx) : prev.menuItems,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const validItems = form.menuItems.filter((m) => m.name.trim());
    if (validItems.length === 0) {
      toast.error("Add at least one menu item to this package.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        pricePerPerson: Number(form.pricePerPerson),
        minGuests: Number(form.minGuests),
        images: form.image.trim() ? [form.image.trim()] : [],
        menuItems: validItems,
      };

      if (editingId) {
        await apiFetch(`/api/manager/packages/${editingId}`, { method: "PATCH", auth: true, body: payload });
        toast.success("Catering package updated!");
      } else {
        await apiFetch("/api/manager/packages", { method: "POST", auth: true, body: payload });
        toast.success("Catering package created!");
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.message || "Failed to save package.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await apiFetch(`/api/manager/packages/${deleteTarget._id}`, { method: "DELETE", auth: true });
      toast.success(res.message);
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardShell
      allowedRole="manager"
      title="Manage Catering Packages"
      subtitle="Create packages with embedded multi-course menus and fixed per-person pricing."
    >
      <div className="mb-6 flex justify-end">
        <button onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" /> Create New Package
        </button>
      </div>

      {loading ? (
        <div className="card-surface p-10 text-center text-sm text-espresso-500">Loading your packages...</div>
      ) : packages.length === 0 ? (
        <div className="card-surface p-12 text-center">
          <p className="font-serif text-xl font-bold text-espresso-900">No Packages Created Yet</p>
          <p className="mt-1 text-sm text-espresso-500">Publish your first catering package with embedded menu items.</p>
          <button onClick={openCreate} className="btn-primary mt-5">Create Package</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {packages.map((pkg) => (
            <div key={pkg._id} className="card-surface flex flex-col overflow-hidden">
              <div className="relative h-44 bg-espresso-100">
                <img
                  src={pkg.images?.[0] || "/images/hero-banquet.jpg"}
                  alt={pkg.name}
                  className="h-full w-full object-cover"
                />
                <span
                  className={`absolute right-3 top-3 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    pkg.isAvailable ? "bg-emerald-600 text-white" : "bg-stone-700 text-white"
                  }`}
                >
                  {pkg.isAvailable ? "Available" : "Unavailable"}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <span className="text-xs font-bold text-brand-600">{pkg.category?.name || "Catering"}</span>
                <h3 className="mt-1 font-serif text-lg font-bold text-espresso-900">{pkg.name}</h3>
                <p className="mt-1 line-clamp-2 text-xs text-espresso-600">{pkg.description}</p>

                <div className="mt-4 flex items-center justify-between text-xs font-semibold text-espresso-700">
                  <span>{formatBDT(pkg.pricePerPerson)} / person</span>
                  <span>Min {pkg.minGuests} guests</span>
                </div>

                <div className="mt-auto flex items-center gap-2 border-t border-espresso-100 pt-4 mt-4">
                  <button
                    onClick={() => setMenuPreview(pkg)}
                    className="btn-secondary flex-1 py-2 text-xs"
                  >
                    <UtensilsCrossed className="h-3.5 w-3.5" /> Menu ({pkg.menuItems?.length || 0})
                  </button>
                  <button onClick={() => openEdit(pkg)} className="btn-secondary px-3 py-2 text-xs">
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => setDeleteTarget(pkg)}
                    className="rounded-xl border border-red-200 bg-red-50 p-2 text-red-600 hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal with Embedded Menu Builder */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-900/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-espresso-100 pb-4">
              <h2 className="font-serif text-2xl font-bold text-espresso-900">
                {editingId ? "Update Catering Package" : "Create Catering Package"}
              </h2>
              <button onClick={() => setModalOpen(false)} className="rounded-lg p-1 text-espresso-400 hover:bg-espresso-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-espresso-700">Package Name *</label>
                  <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-espresso-700">Catering Category *</label>
                  <select required value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="input-field">
                    <option value="">Select Category</option>
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-espresso-700">Package Description *</label>
                <textarea rows={2} required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field" />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-espresso-700">Price Per Person (BDT) *</label>
                  <input type="number" min="1" required value={form.pricePerPerson} onChange={(e) => setForm({ ...form, pricePerPerson: e.target.value })} className="input-field" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-espresso-700">Minimum Guests *</label>
                  <input type="number" min="1" required value={form.minGuests} onChange={(e) => setForm({ ...form, minGuests: e.target.value })} className="input-field" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-espresso-700">Availability</label>
                  <select value={form.isAvailable ? "true" : "false"} onChange={(e) => setForm({ ...form, isAvailable: e.target.value === "true" })} className="input-field">
                    <option value="true">Available</option>
                    <option value="false">Unavailable</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-espresso-700">Package Cover Image URL *</label>
                  <input type="text" required value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} className="input-field" placeholder="/images/pkg-wedding-kacchi.jpg" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-espresso-700">Additional Information</label>
                  <input value={form.additionalInfo} onChange={(e) => setForm({ ...form, additionalInfo: e.target.value })} className="input-field" placeholder="Serving staff, crockery, duration..." />
                </div>
              </div>

              {/* Embedded Menu Items Builder */}
              <div className="rounded-2xl border border-espresso-200 bg-[#FDFBF7] p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-serif text-base font-bold text-espresso-900">Included Menu Items</h3>
                    <p className="text-xs text-espresso-500">Saved directly inside this catering package.</p>
                  </div>
                  <button type="button" onClick={addMenuItem} className="btn-secondary px-3 py-1.5 text-xs">
                    <Plus className="h-3.5 w-3.5" /> Add Dish
                  </button>
                </div>

                <div className="mt-4 space-y-3">
                  {form.menuItems.map((item, idx) => (
                    <div key={idx} className="rounded-xl border border-espresso-200 bg-white p-3.5">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <input
                          required
                          placeholder="Item Name (e.g., Basmati Mutton Kacchi)"
                          value={item.name}
                          onChange={(e) => updateMenuItem(idx, "name", e.target.value)}
                          className="input-field"
                        />
                        <select
                          value={item.foodCategory}
                          onChange={(e) => updateMenuItem(idx, "foodCategory", e.target.value)}
                          className="input-field"
                        >
                          <option value="Main Course">Main Course</option>
                          <option value="Appetizer">Appetizer</option>
                          <option value="Dessert">Dessert</option>
                          <option value="Beverage">Beverage</option>
                        </select>
                        <input
                          placeholder="Short Description"
                          value={item.shortDescription}
                          onChange={(e) => updateMenuItem(idx, "shortDescription", e.target.value)}
                          className="input-field"
                        />
                        <div className="flex gap-2">
                          <input
                            placeholder="Item Image URL (optional)"
                            value={item.image}
                            onChange={(e) => updateMenuItem(idx, "image", e.target.value)}
                            className="input-field"
                          />
                          {form.menuItems.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeMenuItem(idx)}
                              className="shrink-0 rounded-xl border border-red-200 bg-red-50 px-3 text-red-600 hover:bg-red-100"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-espresso-100 pt-4">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? "Saving..." : editingId ? "Save Changes" : "Publish Package"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Menu Preview Modal */}
      {menuPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-900/50 p-4 backdrop-blur-sm">
          <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-espresso-100 pb-3">
              <h3 className="font-serif text-xl font-bold text-espresso-900">{menuPreview.name} — Menu</h3>
              <button onClick={() => setMenuPreview(null)} className="rounded-lg p-1 text-espresso-400 hover:bg-espresso-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              {(menuPreview.menuItems || []).map((item, i) => (
                <div key={i} className="rounded-xl border border-espresso-100 bg-[#FDFBF7] p-3.5">
                  <span className="text-[11px] font-bold uppercase text-brand-600">{item.foodCategory}</span>
                  <p className="font-semibold text-espresso-900">{item.name}</p>
                  <p className="text-xs text-espresso-600">{item.shortDescription}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Catering Package?"
        message={`Delete "${deleteTarget?.name}"? If historical bookings reference this package, it will be safely archived instead of removing records.`}
        confirmLabel="Delete Package"
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </DashboardShell>
  );
}
