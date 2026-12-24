"use client";

import { useEffect, useState } from "react";
import { Check, X, Eye } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import StatusBadge from "@/components/StatusBadge";
import { apiFetch } from "@/lib/api";
import { formatBDT, formatDate } from "@/lib/format";
import { toast } from "sonner";

export default function ManagerBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  const load = () => {
    setLoading(true);
    apiFetch(`/api/manager/bookings?status=${filter}`, { auth: true })
      .then((res) => setBookings(res.data || []))
      .catch(() => toast.error("Failed to load booking requests."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [filter]);

  const respond = async (id, action) => {
    try {
      const res = await apiFetch(`/api/manager/bookings/${id}/respond`, {
        method: "PATCH",
        auth: true,
        body: { action },
      });
      toast.success(res.message);
      setSelected(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardShell
      allowedRole="manager"
      title="Manage Booking Requests"
      subtitle="Review customer event requests and accept or reject based on kitchen availability."
    >
      <div className="mb-5 flex flex-wrap gap-2">
        {["all", "pending", "confirmed", "rejected", "cancelled"].map((st) => (
          <button
            key={st}
            onClick={() => setFilter(st)}
            className={`rounded-xl px-4 py-2 text-xs font-bold capitalize transition ${
              filter === st ? "bg-brand-600 text-white" : "border border-espresso-200 bg-white text-espresso-700 hover:bg-brand-50"
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <div className="card-surface overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-espresso-500">Loading booking requests...</div>
        ) : bookings.length === 0 ? (
          <div className="p-12 text-center text-sm text-espresso-500">No booking requests found for this filter.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-espresso-50/70 text-xs uppercase text-espresso-500">
                <tr>
                  <th className="px-6 py-3.5">Customer</th>
                  <th className="px-4 py-3.5">Event & Venue</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Package & Guests</th>
                  <th className="px-4 py-3.5">Fixed Total</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-espresso-100">
                {bookings.map((b) => (
                  <tr key={b._id} className="hover:bg-espresso-50/40">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-espresso-900">{b.customerName}</p>
                      <p className="text-xs text-espresso-500">{b.customerEmail}</p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-medium text-espresso-900">{b.eventType}</p>
                      <p className="text-xs text-espresso-500">{b.location}</p>
                    </td>
                    <td className="px-4 py-4 text-espresso-700">{formatDate(b.eventDate)}</td>
                    <td className="px-4 py-4">
                      <p className="font-medium text-espresso-900">{b.packageSnapshot?.name}</p>
                      <p className="text-xs text-espresso-500">{b.guestCount} guests</p>
                    </td>
                    <td className="px-4 py-4 font-bold text-espresso-900">{formatBDT(b.totalAmount)}</td>
                    <td className="px-4 py-4"><StatusBadge status={b.bookingStatus} /></td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => setSelected(b)} className="btn-secondary px-2.5 py-1.5 text-xs">
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        {b.bookingStatus === "pending" && (
                          <>
                            <button
                              onClick={() => respond(b._id, "accept")}
                              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                              <Check className="h-3.5 w-3.5" /> Accept
                            </button>
                            <button
                              onClick={() => respond(b._id, "reject")}
                              className="inline-flex items-center gap-1 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                            >
                              <X className="h-3.5 w-3.5" /> Reject
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Details Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-900/50 p-4 backdrop-blur-sm">
          <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-espresso-100 pb-3">
              <h3 className="font-serif text-xl font-bold text-espresso-900">Booking Request Details</h3>
              <button onClick={() => setSelected(null)} className="rounded-lg p-1 text-espresso-400 hover:bg-espresso-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm">
              <p><strong>Customer:</strong> {selected.customerName} ({selected.customerEmail})</p>
              <p><strong>Event:</strong> {selected.eventType} on {formatDate(selected.eventDate)}</p>
              <p><strong>Location:</strong> {selected.location}</p>
              <p><strong>Package:</strong> {selected.packageSnapshot?.name} ({formatBDT(selected.packageSnapshot?.pricePerPerson)} × {selected.guestCount} guests = <strong className="text-brand-600">{formatBDT(selected.totalAmount)}</strong>)</p>
              {selected.specialInstructions && <p><strong>Special Notes:</strong> {selected.specialInstructions}</p>}

              <div className="pt-2">
                <p className="text-xs font-bold uppercase text-espresso-500">Included Menu Items</p>
                <ul className="mt-2 space-y-1.5">
                  {(selected.packageSnapshot?.menuItems || []).map((m, i) => (
                    <li key={i} className="rounded-lg bg-espresso-50 px-3 py-2 text-xs">
                      <strong>{m.name}</strong> <span className="text-espresso-500">({m.foodCategory})</span>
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
