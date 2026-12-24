"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import ConfirmModal from "@/components/ConfirmModal";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", description: "", iconOrImage: "" });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = () => {
    apiFetch("/api/categories")
      .then((res) => setCategories(res.data || []))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await apiFetch(`/api/admin/categories/${editing._id}`, { method: "PATCH", auth: true, body: form });
        toast.success("Category updated.");
      } else {
        await apiFetch("/api/admin/categories", { method: "POST", auth: true, body: form });
        toast.success("Category created.");
      }
      setEditing(null);
      setForm({ name: "", description: "", iconOrImage: "" });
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
      const res = await apiFetch(`/api/admin/categories/${deleteTarget._id}`, { method: "DELETE", auth: true });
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
      title="Manage Catering Categories"
      subtitle="Create, edit, or delete event catering categories."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form onSubmit={handleSubmit} className="card-surface space-y-4 p-6 lg:col-span-4 h-fit">
          <h2 className="font-serif text-lg font-bold text-espresso-900">
            {editing ? "Edit Category" : "Add New Category"}
          </h2>
          <div>
            <label className="mb-1 block text-xs font-bold text-espresso-700">Category Name *</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" placeholder="e.g., Wedding Catering" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-espresso-700">Description</label>
            <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-espresso-700">Image URL</label>
            <input type="text" value={form.iconOrImage} onChange={(e) => setForm({ ...form, iconOrImage: e.target.value })} className="input-field" placeholder="https://..." />
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              <Plus className="h-4 w-4" /> {editing ? "Update" : "Create"}
            </button>
            {editing && (
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setForm({ name: "", description: "", iconOrImage: "" });
                }}
                className="btn-secondary"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-8">
          {categories.map((cat) => (
            <div key={cat._id} className="card-surface flex flex-col justify-between p-5">
              <div>
                <h3 className="font-serif text-lg font-bold text-espresso-900">{cat.name}</h3>
                <p className="mt-1 text-xs text-espresso-600">{cat.description}</p>
              </div>
              <div className="mt-4 flex justify-end gap-2 border-t border-espresso-100 pt-3">
                <button
                  onClick={() => {
                    setEditing(cat);
                    setForm({ name: cat.name, description: cat.description || "", iconOrImage: cat.iconOrImage || "" });
                  }}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  onClick={() => setDeleteTarget(cat)}
                  className="rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Category?"
        message={`Delete "${deleteTarget?.name}"? Categories with active packages cannot be deleted.`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </DashboardShell>
  );
}
