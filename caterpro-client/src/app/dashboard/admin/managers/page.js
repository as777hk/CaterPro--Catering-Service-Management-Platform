"use client";

import { useEffect, useState } from "react";
import { UserPlus, Eye, Power, UserMinus, X } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import { apiFetch } from "@/lib/api";
import { formatBDT } from "@/lib/format";
import { toast } from "sonner";

export default function AdminManagersPage() {
  const [managers, setManagers] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [authorizeOpen, setAuthorizeOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [details, setDetails] = useState(null);

  const load = () => {
    setLoading(true);
    Promise.all([
      apiFetch("/api/admin/managers", { auth: true }),
      apiFetch("/api/admin/customers?role=customer", { auth: true }),
    ])
      .then(([mRes, cRes]) => {
        setManagers(mRes.data || []);
        setCustomers(cRes.data || []);
      })
      .catch(() => toast.error("Failed to load managers."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const toggleActive = async (m) => {
    try {
      const res = await apiFetch(`/api/admin/managers/${m.id}/status`, {
        method: "PATCH",
        auth: true,
        body: { isActive: !m.isActive },
      });
      toast.success(res.message);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const demoteToCustomer = async (m) => {
    try {
      const res = await apiFetch(`/api/admin/users/${m.id}/role`, {
        method: "PATCH",
        auth: true,
        body: { role: "customer" },
      });
      toast.success(res.message);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const authorizeManager = async (e) => {
    e.preventDefault();
    if (!selectedCustomerId) return;
    try {
      const res = await apiFetch(`/api/admin/users/${selectedCustomerId}/role`, {
        method: "PATCH",
        auth: true,
        body: { role: "manager" },
      });
      toast.success(res.message);
      setAuthorizeOpen(false);
      setSelectedCustomerId("");
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const inspectManager = async (id) => {
    try {
      const res = await apiFetch(`/api/admin/managers/${id}/details`, { auth: true });
      setDetails(res.data);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardShell
      allowedRole="admin"
      title="Manage Catering Managers"
      subtitle="Authorize partners, inspect their packages & bookings, suspend accounts, or demote roles."
    >
      <div className="mb-5 flex justify-end">
        <button onClick={() => setAuthorizeOpen(true)} className="btn-primary">
          <UserPlus className="h-4 w-4" /> Authorize New Manager
        </button>
      </div>

      <div className="card-surface overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-espresso-500">Loading catering managers...</div>
        ) : managers.length === 0 ? (
          <div className="p-10 text-center text-sm text-espresso-500">No catering managers registered yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-espresso-50/70 text-xs uppercase text-espresso-500">
                <tr>
                  <th className="px-6 py-3.5">Manager / Business</th>
                  <th className="px-4 py-3.5">Packages</th>
                  <th className="px-4 py-3.5">Bookings</th>
                  <th className="px-4 py-3.5">Revenue</th>
                  <th className="px-4 py-3.5">Account Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-espresso-100">
                {managers.map((m) => (
                  <tr key={m.id}>
                    <td className="px-6 py-4">
                      <p className="font-bold text-espresso-900">{m.businessProfile?.businessName || m.name}</p>
                      <p className="text-xs text-espresso-500">{m.name} • {m.email}</p>
                    </td>
                    <td className="px-4 py-4 font-semibold">{m.packageCount}</td>
                    <td className="px-4 py-4 font-semibold">{m.bookingCount}</td>
                    <td className="px-4 py-4 font-bold text-emerald-700">{formatBDT(m.totalRevenue)}</td>
                    <td className="px-4 py-4">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${m.isActive ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                        {m.isActive ? "Active" : "Suspended"}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => inspectManager(m.id)} className="btn-secondary px-2.5 py-1.5 text-xs" title="View Details">
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => toggleActive(m)}
                          className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                            m.isActive ? "bg-amber-50 text-amber-800 border border-amber-200" : "bg-emerald-600 text-white"
                          }`}
                        >
                          <Power className="h-3.5 w-3.5" /> {m.isActive ? "Deactivate" : "Activate"}
                        </button>
                        <button
                          onClick={() => demoteToCustomer(m)}
                          className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                        >
                          <UserMinus className="h-3.5 w-3.5" /> Demote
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

      {/* Authorize Manager Modal */}
      {authorizeOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-bold text-espresso-900">Authorize Catering Manager</h3>
              <button onClick={() => setAuthorizeOpen(false)}><X className="h-5 w-5 text-espresso-400" /></button>
            </div>
            <p className="mt-1 text-xs text-espresso-500">
              Select a registered customer account to promote to Catering Manager.
            </p>
            <form onSubmit={authorizeManager} className="mt-4 space-y-4">
              <select required value={selectedCustomerId} onChange={(e) => setSelectedCustomerId(e.target.value)} className="input-field">
                <option value="">Choose Customer...</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} ({c.email})</option>
                ))}
              </select>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setAuthorizeOpen(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Authorize Manager</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Inspect Manager Modal */}
      {details && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-900/50 p-4 backdrop-blur-sm">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-espresso-100 pb-3">
              <h3 className="font-serif text-xl font-bold text-espresso-900">
                {details.manager.businessProfile?.businessName || details.manager.name}
              </h3>
              <button onClick={() => setDetails(null)}><X className="h-5 w-5 text-espresso-400" /></button>
            </div>
            <div className="mt-4 space-y-4 text-sm">
              <p><strong>Owner:</strong> {details.manager.name} ({details.manager.email})</p>
              <p><strong>Packages ({details.packages.length}):</strong> {details.packages.map((p) => p.name).join(", ") || "None"}</p>
              <p><strong>Total Bookings:</strong> {details.bookings.length}</p>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
