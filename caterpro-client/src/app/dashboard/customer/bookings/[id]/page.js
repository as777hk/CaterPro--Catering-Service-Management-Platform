"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CreditCard, CheckCircle2, XCircle, Star, MapPin, Calendar, Users, FileDown } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import StatusBadge from "@/components/StatusBadge";
import ConfirmModal from "@/components/ConfirmModal";
import { apiFetch } from "@/lib/api";
import { formatBDT, formatDate, EVENT_STAGES } from "@/lib/format";
import { downloadApprovedBookingPDF } from "@/lib/pdf";
import { toast } from "sonner";

export default function CustomerBookingDetailsPage() {
  const { id } = useParams();
  const router = useRouter();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const load = () => {
    setLoading(true);
    apiFetch(`/api/bookings/${id}`, { auth: true })
      .then((res) => setBooking(res.data))
      .catch(() => setBooking(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleCancel = async () => {
    setBusy(true);
    try {
      const res = await apiFetch(`/api/bookings/${id}/cancel`, { method: "PATCH", auth: true });
      toast.success(res.message);
      setCancelOpen(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handlePayNow = async () => {
    setBusy(true);
    try {
      const res = await apiFetch("/api/payments/initiate", {
        method: "POST",
        auth: true,
        body: { bookingId: booking._id },
      });
      window.location.href = res.url;
    } catch (err) {
      toast.error(err.message || "Failed to initiate payment.");
      setBusy(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      toast.error("Please write a short review comment.");
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await apiFetch("/api/reviews", {
        method: "POST",
        auth: true,
        body: { bookingId: booking._id, rating, comment },
      });
      toast.success(res.message);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  const stageIdx = EVENT_STAGES.findIndex((s) => s.key === booking?.bookingStatus);

  return (
    <DashboardShell
      allowedRole="customer"
      title="Booking Details"
      subtitle="Full package menu, live event progress, and secure post-event payment."
    >
      <Link
        href="/dashboard/customer/bookings"
        className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-espresso-600 hover:text-brand-600"
      >
        <ArrowLeft className="h-4 w-4" /> Back to My Bookings
      </Link>

      {loading ? (
        <div className="card-surface p-10 text-center text-sm text-espresso-500">Loading booking details...</div>
      ) : !booking ? (
        <div className="card-surface p-10 text-center">
          <p className="font-serif text-xl font-bold text-espresso-900">Booking Not Found</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Header Summary Card */}
          <div className="card-surface p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={booking.bookingStatus} />
                  <StatusBadge status={booking.paymentStatus} />
                </div>
                <h2 className="mt-3 font-serif text-2xl font-bold text-espresso-900">
                  {booking.packageSnapshot?.name}
                </h2>
                <p className="mt-1 text-sm text-espresso-600">
                  Caterer: <strong>{booking.managerName}</strong> • {booking.eventType}
                </p>
              </div>

              <div className="text-left sm:text-right">
                <p className="text-xs font-semibold uppercase text-espresso-500">Total Amount</p>
                <p className="font-serif text-3xl font-extrabold text-brand-600">{formatBDT(booking.totalAmount)}</p>
                <p className="text-xs text-espresso-500">
                  {formatBDT(booking.packageSnapshot?.pricePerPerson)} × {booking.guestCount} guests
                </p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 border-t border-espresso-100 pt-5 sm:grid-cols-3 text-sm">
              <div className="flex items-center gap-2.5 text-espresso-700">
                <Calendar className="h-4 w-4 text-brand-600" />
                <span>Event Date: <strong>{formatDate(booking.eventDate)}</strong></span>
              </div>
              <div className="flex items-center gap-2.5 text-espresso-700">
                <Users className="h-4 w-4 text-brand-600" />
                <span>Guests: <strong>{booking.guestCount}</strong></span>
              </div>
              <div className="flex items-center gap-2.5 text-espresso-700">
                <MapPin className="h-4 w-4 text-brand-600" />
                <span>Venue: <strong>{booking.location}</strong></span>
              </div>
            </div>

            {booking.specialInstructions && (
              <div className="mt-4 rounded-xl bg-espresso-50 p-3.5 text-sm text-espresso-700">
                <strong className="text-espresso-900">Special Instructions: </strong>
                {booking.specialInstructions}
              </div>
            )}

            {/* Action Buttons */}
            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-espresso-100 pt-5">
              {booking.bookingStatus === "pending" && (
                <button onClick={() => setCancelOpen(true)} className="btn-danger">
                  <XCircle className="h-4 w-4" /> Cancel Pending Request
                </button>
              )}

              {["confirmed", "preparation", "in_progress", "completed"].includes(booking.bookingStatus) && (
                <button
                  onClick={() => {
                    downloadApprovedBookingPDF(booking);
                    toast.success("Approved Quotation & Summary PDF downloaded!");
                  }}
                  className="btn-gold py-2.5 px-5"
                >
                  <FileDown className="h-4 w-4" /> Download Approved PDF
                </button>
              )}

              {booking.bookingStatus === "completed" && booking.paymentStatus !== "paid" && (
                <button onClick={handlePayNow} disabled={busy} className="btn-primary py-3 px-6">
                  <CreditCard className="h-4 w-4" />
                  {busy ? "Redirecting to Stripe..." : `Pay Full Amount (${formatBDT(booking.totalAmount)})`}
                </button>
              )}

              {booking.bookingStatus !== "completed" &&
                booking.bookingStatus !== "cancelled" &&
                booking.bookingStatus !== "rejected" && (
                  <p className="text-xs font-medium text-espresso-500">
                    Online payment will unlock automatically once the catering manager marks this event as{" "}
                    <strong className="text-espresso-800">Completed</strong>.
                  </p>
                )}
            </div>
          </div>

          {/* Event Progress Tracker */}
          {!["rejected", "cancelled"].includes(booking.bookingStatus) && (
            <div className="card-surface p-6">
              <h3 className="font-serif text-lg font-bold text-espresso-900">Live Event Progress</h3>
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-4">
                {EVENT_STAGES.map((stage, idx) => {
                  const done = stageIdx >= idx;
                  return (
                    <div
                      key={stage.key}
                      className={`rounded-2xl border p-4 ${
                        done ? "border-emerald-300 bg-emerald-50/70" : "border-espresso-200 bg-espresso-50/40"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <CheckCircle2
                          className={`h-5 w-5 ${done ? "text-emerald-600" : "text-espresso-300"}`}
                        />
                        <span className={`text-sm font-bold ${done ? "text-emerald-900" : "text-espresso-500"}`}>
                          {stage.label}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-espresso-600">{stage.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Included Menu Items Snapshot */}
          <div className="card-surface p-6">
            <h3 className="font-serif text-lg font-bold text-espresso-900">Included Menu Items</h3>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {(booking.packageSnapshot?.menuItems || []).map((item, idx) => (
                <div key={idx} className="rounded-xl border border-espresso-200 bg-[#FDFBF7] p-3.5">
                  <span className="text-[11px] font-bold uppercase text-brand-600">{item.foodCategory}</span>
                  <p className="mt-0.5 font-semibold text-espresso-900">{item.name}</p>
                  <p className="mt-1 text-xs text-espresso-600">{item.shortDescription}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Payment Receipt */}
          {booking.transaction && booking.paymentStatus === "paid" && (
            <div className="card-surface border-emerald-200 bg-emerald-50/40 p-6">
              <h3 className="font-serif text-lg font-bold text-emerald-900">Verified Payment Receipt</h3>
              <div className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
                <div>
                  <span className="text-xs text-espresso-500">Transaction ID</span>
                  <p className="font-mono font-bold text-espresso-900">{booking.transaction.transactionId}</p>
                </div>
                <div>
                  <span className="text-xs text-espresso-500">Amount Paid</span>
                  <p className="font-bold text-emerald-700">{formatBDT(booking.transaction.amount)}</p>
                </div>
                <div>
                  <span className="text-xs text-espresso-500">Paid On</span>
                  <p className="font-semibold text-espresso-900">{formatDate(booking.transaction.paidAt)}</p>
                </div>
              </div>
            </div>
          )}

          {/* Review Section (Unlocked after Completed) */}
          {booking.bookingStatus === "completed" && (
            <div className="card-surface p-6">
              <h3 className="font-serif text-lg font-bold text-espresso-900">Your Event Review</h3>
              {booking.review ? (
                <div className="mt-3 rounded-xl bg-espresso-50 p-4">
                  <div className="flex gap-1 text-amber-500">
                    {Array.from({ length: booking.review.rating }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  <p className="mt-2 text-sm text-espresso-700">{booking.review.comment}</p>
                </div>
              ) : (
                <form onSubmit={handleReviewSubmit} className="mt-4 space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-espresso-700">Rating:</span>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setRating(n)}
                        className={`p-1 ${n <= rating ? "text-amber-500" : "text-espresso-300"}`}
                      >
                        <Star className="h-5 w-5 fill-current" />
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share how the food quality, presentation, and service went..."
                    className="input-field"
                  />
                  <button type="submit" disabled={submittingReview} className="btn-primary">
                    {submittingReview ? "Submitting..." : "Submit Review"}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      )}

      <ConfirmModal
        open={cancelOpen}
        title="Cancel Pending Booking?"
        message="This will cancel your pending catering request. Once approved by a manager, bookings cannot be cancelled."
        confirmLabel="Cancel Booking"
        loading={busy}
        onConfirm={handleCancel}
        onClose={() => setCancelOpen(false)}
      />
    </DashboardShell>
  );
}
