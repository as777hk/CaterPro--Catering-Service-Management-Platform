"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Eye, XCircle, CreditCard, FileDown } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import StatusBadge from "@/components/StatusBadge";
import ConfirmModal from "@/components/ConfirmModal";
import { apiFetch } from "@/lib/api";
import { formatBDT, formatDate } from "@/lib/format";
import { downloadApprovedBookingPDF } from "@/lib/pdf";
import { toast } from "sonner";

export default function CustomerBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = () => {
    setLoading(true);
    apiFetch("/api/bookings/my", { auth: true })
      .then((res) => {
        setBookings(res.data || []);
        setTransactions(res.transactions || []);
      })
      .catch(() => toast.error("Failed to load your bookings."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setBusy(true);
    try {
      const res = await apiFetch(`/api/bookings/${cancelTarget._id}/cancel`, {
        method: "PATCH",
        auth: true,
      });
      toast.success(res.message);
      setCancelTarget(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handlePayNow = async (bookingId) => {
    try {
      toast.loading("Redirecting to secure Stripe Checkout...", { id: "pay" });
      const res = await apiFetch("/api/payments/initiate", {
        method: "POST",
        auth: true,
        body: { bookingId },
      });
      toast.dismiss("pay");
      window.location.href = res.url;
    } catch (err) {
      toast.dismiss("pay");
      toast.error(err.message || "Could not start payment.");
    }
  };

  return (
    <DashboardShell
      allowedRole="customer"
      title="My Bookings"
      subtitle="View booking statuses, track events, cancel pending requests, and manage payments."
    >
      <div className="space-y-8">
        <div className="card-surface overflow-hidden">
          <div className="border-b border-espresso-100 px-6 py-4">
            <h2 className="font-serif text-lg font-bold text-espresso-900">All Submitted Bookings</h2>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-espresso-500">Loading bookings...</div>
          ) : bookings.length === 0 ? (
            <div className="p-12 text-center">
              <p className="font-serif text-lg font-bold text-espresso-900">No Bookings Yet</p>
              <p className="mt-1 text-sm text-espresso-500">Browse catering packages to submit your first event request.</p>
              <Link href="/dashboard/customer/packages" className="btn-primary mt-4">Explore Packages</Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-espresso-50/70 text-xs uppercase text-espresso-500">
                  <tr>
                    <th className="px-6 py-3.5">Package & Event</th>
                    <th className="px-4 py-3.5">Event Date</th>
                    <th className="px-4 py-3.5">Guests</th>
                    <th className="px-4 py-3.5">Total Amount</th>
                    <th className="px-4 py-3.5">Booking Status</th>
                    <th className="px-4 py-3.5">Payment Status</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-espresso-100">
                  {bookings.map((b) => (
                    <tr key={b._id} className="hover:bg-espresso-50/40">
                      <td className="px-6 py-4">
                        <p className="font-semibold text-espresso-900">{b.packageSnapshot?.name}</p>
                        <p className="text-xs text-espresso-500">{b.eventType} • {b.location}</p>
                      </td>
                      <td className="px-4 py-4 text-espresso-700">{formatDate(b.eventDate)}</td>
                      <td className="px-4 py-4 text-espresso-700">{b.guestCount}</td>
                      <td className="px-4 py-4 font-bold text-espresso-900">{formatBDT(b.totalAmount)}</td>
                      <td className="px-4 py-4"><StatusBadge status={b.bookingStatus} /></td>
                      <td className="px-4 py-4"><StatusBadge status={b.paymentStatus} /></td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/dashboard/customer/bookings/${b._id}`}
                            className="btn-secondary px-3 py-1.5 text-xs"
                          >
                            <Eye className="h-3.5 w-3.5" /> Details
                          </Link>
                          {b.bookingStatus === "pending" && (
                            <button
                              onClick={() => setCancelTarget(b)}
                              className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                            >
                              <XCircle className="h-3.5 w-3.5" /> Cancel
                            </button>
                          )}
                          {["confirmed", "preparation", "in_progress", "completed"].includes(b.bookingStatus) && (
                            <button
                              onClick={() => {
                                downloadApprovedBookingPDF(b);
                                toast.success("Approved Catering PDF downloaded!");
                              }}
                              className="inline-flex items-center gap-1 rounded-xl border border-gold-400/60 bg-gold-50 px-3 py-1.5 text-xs font-semibold text-espresso-900 hover:bg-gold-100"
                              title="Download Approved Quotation / Booking PDF"
                            >
                              <FileDown className="h-3.5 w-3.5 text-gold-600" /> PDF
                            </button>
                          )}
                          {b.bookingStatus === "completed" && b.paymentStatus !== "paid" && (
                            <button
                              onClick={() => handlePayNow(b._id)}
                              className="btn-primary px-3 py-1.5 text-xs"
                            >
                              <CreditCard className="h-3.5 w-3.5" /> Pay Now
                            </button>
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

        {/* Payment History */}
        <div className="card-surface overflow-hidden">
          <div className="border-b border-espresso-100 px-6 py-4">
            <h2 className="font-serif text-lg font-bold text-espresso-900">Payment History</h2>
          </div>
          {transactions.length === 0 ? (
            <p className="p-6 text-sm text-espresso-500">No payment transactions recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-espresso-50/70 text-xs uppercase text-espresso-500">
                  <tr>
                    <th className="px-6 py-3">Transaction ID</th>
                    <th className="px-4 py-3">Package</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-6 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-espresso-100">
                  {transactions.map((tx) => (
                    <tr key={tx._id}>
                      <td className="px-6 py-3.5 font-mono text-xs font-bold text-espresso-800">{tx.transactionId}</td>
                      <td className="px-4 py-3.5 font-medium text-espresso-900">{tx.packageName}</td>
                      <td className="px-4 py-3.5 text-espresso-600">{tx.paymentMethod}</td>
                      <td className="px-4 py-3.5 font-bold">{formatBDT(tx.amount)}</td>
                      <td className="px-4 py-3.5"><StatusBadge status={tx.status} /></td>
                      <td className="px-6 py-3.5 text-espresso-600">{formatDate(tx.paidAt || tx.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel Booking Request?"
        message={`Are you sure you want to cancel your pending request for "${cancelTarget?.packageSnapshot?.name}"?`}
        confirmLabel="Yes, Cancel Request"
        loading={busy}
        onConfirm={handleCancel}
        onClose={() => setCancelTarget(null)}
      />
    </DashboardShell>
  );
}
