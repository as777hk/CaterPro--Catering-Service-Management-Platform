"use client";

const STYLES = {
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  confirmed: "bg-blue-50 text-blue-800 border-blue-200",
  preparation: "bg-indigo-50 text-indigo-800 border-indigo-200",
  in_progress: "bg-purple-50 text-purple-800 border-purple-200",
  completed: "bg-emerald-50 text-emerald-800 border-emerald-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
  cancelled: "bg-stone-100 text-stone-600 border-stone-200",
  paid: "bg-emerald-50 text-emerald-800 border-emerald-200",
  awaiting_payment: "bg-orange-50 text-orange-800 border-orange-200",
  unpaid: "bg-stone-100 text-stone-600 border-stone-200",
  failed: "bg-red-50 text-red-700 border-red-200",
  refunded: "bg-sky-50 text-sky-700 border-sky-200",
};

const LABELS = {
  pending: "Pending",
  confirmed: "Confirmed",
  preparation: "Preparation",
  in_progress: "In Progress",
  completed: "Completed",
  rejected: "Rejected",
  cancelled: "Cancelled",
  paid: "Paid",
  awaiting_payment: "Awaiting Payment",
  unpaid: "Unpaid",
  failed: "Failed",
  refunded: "Refunded",
};

export default function StatusBadge({ status }) {
  const key = String(status || "pending").toLowerCase();
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        STYLES[key] || "bg-stone-100 text-stone-700 border-stone-200"
      }`}
    >
      {LABELS[key] || status}
    </span>
  );
}
