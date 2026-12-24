"use client";

import { useEffect, useState } from "react";
import { Search, Flag, Eye, X } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import StatusBadge from "@/components/StatusBadge";
import { apiFetch } from "@/lib/api";
import { formatBDT, formatDate } from "@/lib/format";
import { toast } from "sonner";

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [managers, setManagers] = useState([]);
  const [filters, setFilters] = useState({ search: "", managerId: "all", bookingStatus: "all", paymentStatus: "all", eventDate: "" });
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    apiFetch("/api/admin/managers", { auth: true })
      .then((res) => setManagers(res.data || []))
      .catch(() => {});
  }, []);

  const load = () => {
    setLoading(true);
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v && v !== "all") params.set(k, v);
    });
    apiFetch(`/api/admin/bookings?${params.toString()}`, { auth: true })
      .then((res) => setBookings(res.data || []))
      .catch(() => toast.error("Failed to fetch bookings."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [filters]);

  const toggleFlag = async (b) => {
    try {
      await apiFetch(`/api/admin/bookings/${b._id}/flag`, {
        method: "PATCH",
        auth: true,
        body: { isReported: !b.isReported },
      });
      toast.success(b.isReported ? "Issue flag cleared." : "Booking flagged for review.");
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardShell
      allowedRole="admin"
      title="Manage All Bookings"
      subtitle="Filter bookings across all catering partners, inspect complete details, and moderate flagged issues."
    >
      <div className="card-surface mb-5 grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-espresso-400" />
          <input
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            placeholder="Search customer name..."
            className="input-field pl-9"
          />
        </div>
        <select value={filters.managerId} onChange={(e) => setFilters({ ...filters, managerId: e.target.value })} className="input-field">
          <option value="all">All Managers</option>
          {managers.map((m) => (
            <option key={m.id} value={m.id}>{m.businessProfile?.businessName || m.name}</option>
          ))}
        </select>
        <select value={filters.bookingStatus} onChange={(e) => setFilters({ ...filters, bookingStatus: e.target.value })} className="input-field">
          <option value="all">All Booking Statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="preparation">Preparation</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
          <option value="rejected">Rejected</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select value={filters.paymentStatus} onChange={(e) => setFilters({ ...filters, paymentStatus: e.target.value })} className="input-field">
          <option value="all">All Payment Statuses</option>
          <option value="unpaid">Unpaid</option>
          <option value="awaiting_payment">Awaiting Payment</option>
          <option value="paid">Paid</option>
        </select>
        <input
          type="date"
          value={filters.eventDate}
          onChange={(e) => setFilters({ ...filters, eventDate: e.target.value })}
          className="input-field"
        />
      </div>

      <div className="card-surface overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-espresso-500">Loading bookings...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-espresso-50/70 text-xs uppercase text-espresso-500">
                <tr>
                  <th className="px-6 py-3.5">Customer</th>
                  <th className="px-4 py-3.5">Manager / Package</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Amount</th>
                  <th className="px-4 py-3.5">Booking</th>
                  <th className="px-4 py-3.5">Payment</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-espresso-100">
                {bookings.map((b) => (
                  <tr key={b._id} className={b.isReported ? "bg-red-50/40" : ""}>
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-espresso-900">{b.customerName}</p>
                      <p className="text-xs text-espresso-500">{b.eventType}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-espresso-900">{b.packageSnapshot?.name}</p>
                      <p className="text-xs text-espresso-500">{b.managerName}</p>
                    </td>
                    <td className="px-4 py-3.5 text-espresso-600">{formatDate(b.eventDate)}</td>
                    <td className="px-4 py-3.5 font-bold">{formatBDT(b.totalAmount)}</td>
                    <td className="px-4 py-3.5"><StatusBadge status={b.bookingStatus} /></td>
                    <td className="px-4 py-3.5"><StatusBadge status={b.paymentStatus} /></td>
                    <td className="px-6 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => setSelected(b)} className="btn-secondary px-2.5 py-1.5 text-xs" title="View Booking Details">
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => toggleFlag(b)}
                          className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold ${
                            b.isReported ? "bg-red-600 text-white" : "border border-espresso-200 bg-white text-espresso-600 hover:bg-red-50"
                          }`}
                        >
                          <Flag className="h-3.5 w-3.5" /> {b.isReported ? "Flagged" : "Flag"}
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

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-900/50 p-4 backdrop-blur-sm">
          <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-espresso-100 pb-3">
              <h3 className="font-serif text-xl font-bold text-espresso-900">Complete Booking Details</h3>
              <button onClick={() => setSelected(null)}><X className="h-5 w-5 text-espresso-400" /></button>
            </div>
            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex gap-2">
                <StatusBadge status={selected.bookingStatus} />
                <StatusBadge status={selected.paymentStatus} />
              </div>
              <p><strong>Customer:</strong> {selected.customerName} ({selected.customerEmail})</p>
              <p><strong>Catering Partner:</strong> {selected.managerName}</p>
              <p><strong>Package:</strong> {selected.packageSnapshot?.name}</p>
              <p><strong>Event:</strong> {selected.eventType} on {formatDate(selected.eventDate)}</p>
              <p><strong>Venue:</strong> {selected.location}</p>
              <p><strong>Guests & Total:</strong> {selected.guestCount} × {formatBDT(selected.packageSnapshot?.pricePerPerson)} = <strong className="text-brand-600">{formatBDT(selected.totalAmount)}</strong></p>
              {selected.specialInstructions && <p><strong>Special Instructions:</strong> {selected.specialInstructions}</p>}
              {selected.transactionId && <p><strong>Transaction ID:</strong> <span className="font-mono text-xs font-bold">{selected.transactionId}</span></p>}
              <div className="pt-2">
                <p className="text-xs font-bold uppercase text-espresso-500">Included Menu Items</p>
                <ul className="mt-1.5 space-y-1">
                  {(selected.packageSnapshot?.menuItems || []).map((m, i) => (
                    <li key={i} className="rounded-lg bg-espresso-50 px-3 py-1.5 text-xs">
                      <strong>{m.name}</strong> ({m.foodCategory})
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
