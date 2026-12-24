"use client";

import { useEffect, useState } from "react";
import { Eye, X } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import StatusBadge from "@/components/StatusBadge";
import { apiFetch } from "@/lib/api";
import { formatBDT, formatDate } from "@/lib/format";

export default function AdminTransactionsPage() {
  const [data, setData] = useState(null);
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [selectedTx, setSelectedTx] = useState(null);

  useEffect(() => {
    setLoading(true);
    apiFetch(`/api/admin/transactions?status=${status}`, { auth: true })
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [status]);

  return (
    <DashboardShell
      allowedRole="admin"
      title="Payment Transactions"
      subtitle="Monitor platform-wide Stripe transactions, inspect details, and track completed bookings awaiting customer payment."
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="card-surface px-6 py-4">
          <p className="text-xs font-semibold uppercase text-espresso-500">Total Verified Platform Revenue</p>
          <p className="font-serif text-3xl font-extrabold text-emerald-700">
            {formatBDT(data?.totalPlatformRevenue || 0)}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {["all", "paid", "pending", "failed", "refunded"].map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={`rounded-xl px-4 py-2 text-xs font-bold capitalize ${
                status === s ? "bg-brand-600 text-white" : "border border-espresso-200 bg-white text-espresso-700"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-6">
        <div className="card-surface overflow-hidden">
          <div className="border-b border-espresso-100 px-6 py-4">
            <h2 className="font-serif text-lg font-bold text-espresso-900">All Transactions</h2>
          </div>
          {loading ? (
            <div className="p-10 text-center text-sm text-espresso-500">Loading transactions...</div>
          ) : !data?.transactions?.length ? (
            <p className="p-6 text-sm text-espresso-500">No transactions match this filter.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-espresso-50/70 text-xs uppercase text-espresso-500">
                  <tr>
                    <th className="px-6 py-3.5">Transaction ID</th>
                    <th className="px-4 py-3.5">Customer</th>
                    <th className="px-4 py-3.5">Catering Manager</th>
                    <th className="px-4 py-3.5">Amount</th>
                    <th className="px-4 py-3.5">Method</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Date</th>
                    <th className="px-6 py-3.5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-espresso-100">
                  {data.transactions.map((tx) => (
                    <tr key={tx._id}>
                      <td className="px-6 py-3.5 font-mono text-xs font-bold">{tx.transactionId}</td>
                      <td className="px-4 py-3.5 font-semibold text-espresso-900">{tx.customerName}</td>
                      <td className="px-4 py-3.5 text-espresso-700">{tx.managerName}</td>
                      <td className="px-4 py-3.5 font-bold">{formatBDT(tx.amount)}</td>
                      <td className="px-4 py-3.5">{tx.paymentMethod}</td>
                      <td className="px-4 py-3.5"><StatusBadge status={tx.status} /></td>
                      <td className="px-4 py-3.5 text-espresso-600">{formatDate(tx.paidAt || tx.createdAt)}</td>
                      <td className="px-6 py-3.5 text-right">
                        <button onClick={() => setSelectedTx(tx)} className="btn-secondary px-2.5 py-1.5 text-xs">
                          <Eye className="h-3.5 w-3.5" /> View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card-surface overflow-hidden">
          <div className="border-b border-espresso-100 px-6 py-4">
            <h2 className="font-serif text-lg font-bold text-espresso-900">
              Completed Bookings With Pending Customer Payments
            </h2>
          </div>
          {data?.awaitingPayment?.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-espresso-50/70 text-xs uppercase text-espresso-500">
                  <tr>
                    <th className="px-6 py-3">Customer</th>
                    <th className="px-4 py-3">Manager</th>
                    <th className="px-4 py-3">Package</th>
                    <th className="px-4 py-3">Amount Due</th>
                    <th className="px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-espresso-100">
                  {data.awaitingPayment.map((b) => (
                    <tr key={b._id}>
                      <td className="px-6 py-3.5 font-semibold">{b.customerName}</td>
                      <td className="px-4 py-3.5">{b.managerName}</td>
                      <td className="px-4 py-3.5">{b.packageSnapshot?.name}</td>
                      <td className="px-4 py-3.5 font-bold text-orange-700">{formatBDT(b.totalAmount)}</td>
                      <td className="px-6 py-3.5"><StatusBadge status="awaiting_payment" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="p-6 text-sm text-espresso-500">No pending payments on completed events.</p>
          )}
        </div>
      </div>

      {selectedTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-espresso-100 pb-3">
              <h3 className="font-serif text-xl font-bold text-espresso-900">Transaction Details</h3>
              <button onClick={() => setSelectedTx(null)}><X className="h-5 w-5 text-espresso-400" /></button>
            </div>
            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between"><span className="text-espresso-500">Transaction ID</span><span className="font-mono text-xs font-bold">{selectedTx.transactionId}</span></div>
              <div className="flex justify-between"><span className="text-espresso-500">Status</span><StatusBadge status={selectedTx.status} /></div>
              <div className="flex justify-between"><span className="text-espresso-500">Customer</span><span className="font-semibold">{selectedTx.customerName}</span></div>
              <div className="flex justify-between"><span className="text-espresso-500">Catering Partner</span><span className="font-semibold">{selectedTx.managerName}</span></div>
              <div className="flex justify-between"><span className="text-espresso-500">Package</span><span>{selectedTx.packageName}</span></div>
              <div className="flex justify-between"><span className="text-espresso-500">Amount</span><span className="font-bold text-emerald-700">{formatBDT(selectedTx.amount)}</span></div>
              <div className="flex justify-between"><span className="text-espresso-500">Method</span><span>{selectedTx.paymentMethod}</span></div>
              <div className="flex justify-between"><span className="text-espresso-500">Date</span><span>{formatDate(selectedTx.paidAt || selectedTx.createdAt)}</span></div>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
