"use client";

import { useEffect, useState } from "react";
import { Search, Eye, X } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { toast } from "sonner";

export default function AdminCustomersPage() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState(null);

  const load = () => {
    setLoading(true);
    const params = new URLSearchParams({ role: roleFilter });
    if (search.trim()) params.set("search", search.trim());
    apiFetch(`/api/admin/customers?${params.toString()}`, { auth: true })
      .then((res) => setUsers(res.data || []))
      .catch(() => toast.error("Failed to fetch users."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [search, roleFilter]);

  const changeRole = async (userId, newRole) => {
    try {
      const res = await apiFetch(`/api/admin/users/${userId}/role`, {
        method: "PATCH",
        auth: true,
        body: { role: newRole },
      });
      toast.success(res.message);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardShell
      allowedRole="admin"
      title="Manage Customers & Roles"
      subtitle="Search registered users by name or email, inspect details, and assign Customer, Manager, or Admin roles."
    >
      <div className="mb-5 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-espresso-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email..."
            className="input-field pl-10"
          />
        </div>
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="input-field w-44">
          <option value="all">All Roles</option>
          <option value="customer">Customers</option>
          <option value="manager">Managers</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      <div className="card-surface overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-espresso-500">Loading users...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-espresso-50/70 text-xs uppercase text-espresso-500">
                <tr>
                  <th className="px-6 py-3.5">User</th>
                  <th className="px-4 py-3.5">Email</th>
                  <th className="px-4 py-3.5">Phone</th>
                  <th className="px-4 py-3.5">Current Role</th>
                  <th className="px-6 py-3.5 text-right">Actions & Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-espresso-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-6 py-3.5 font-semibold text-espresso-900">{u.name}</td>
                    <td className="px-4 py-3.5 text-espresso-600">{u.email}</td>
                    <td className="px-4 py-3.5 text-espresso-600">{u.phone || "—"}</td>
                    <td className="px-4 py-3.5">
                      <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold uppercase text-brand-700">
                        {u.role}
                      </span>
                    </td>
                    <td className="px-6 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => setSelectedUser(u)} className="btn-secondary px-2.5 py-1.5 text-xs" title="View User Info">
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <select
                          value={u.role}
                          onChange={(e) => changeRole(u.id, e.target.value)}
                          className="rounded-xl border border-espresso-200 bg-white px-3 py-1.5 text-xs font-semibold"
                        >
                          <option value="customer">Customer</option>
                          <option value="manager">Manager</option>
                          <option value="admin">Admin</option>
                        </select>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-espresso-100 pb-3">
              <h3 className="font-serif text-xl font-bold text-espresso-900">User Information</h3>
              <button onClick={() => setSelectedUser(null)} className="rounded-lg p-1 text-espresso-400 hover:bg-espresso-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-center gap-3">
                <img
                  src={selectedUser.image || "/images/avatars/default-user.svg"}
                  alt={selectedUser.name}
                  className="h-12 w-12 rounded-full object-cover"
                />
                <div>
                  <p className="font-bold text-espresso-900">{selectedUser.name}</p>
                  <p className="text-xs text-espresso-500">{selectedUser.email}</p>
                </div>
              </div>
              <p><strong>Role:</strong> <span className="uppercase font-semibold text-brand-600">{selectedUser.role}</span></p>
              <p><strong>Phone:</strong> {selectedUser.phone || "Not provided"}</p>
              <p><strong>Address:</strong> {selectedUser.address || "Not provided"}</p>
              <p><strong>Account Status:</strong> {selectedUser.isActive ? "Active" : "Suspended"}</p>
              <p><strong>Joined:</strong> {formatDate(selectedUser.createdAt)}</p>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
