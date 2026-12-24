"use client";

import { useEffect, useState } from "react";
import { CreditCard, CheckCircle2, Clock, Eye, X } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import StatusBadge from "@/components/StatusBadge";
import { apiFetch } from "@/lib/api";
import { formatBDT, formatDate } from "@/lib/format";

export default function ManagerPaymentsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedTx, setSelectedTx] = useState(null);

  useEffect(() => {
    apiFetch("/api/manager/payments", { auth: true })
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardShell
      allowedRole="manager"
      title="Payments & Revenue Overview"
      subtitle="Monitor verified payouts, inspect individual transactions, and track completed events awaiting customer payment."
    >
      {loading ? (
        <div className="card-surface p-10 text-center text-sm text-espresso-500">Loading payment records...</div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="card-surface p-5">
              <CreditCard className="h-6 w-6 text-emerald-600" />
              <p className="mt-3 text-xs font-semibold uppercase text-espresso-500">Total Revenue Received</p>
              <p className="mt-1 font-serif text-2xl font-bold text-espresso-900">
                {formatBDT(data?.totalRevenueReceived || 0)}
              </p>
            </div>
            <div className="card-surface p-5">
              <CheckCircle2 className="h-6 w-6 text-brand-600" />
              <p className="mt-3 text-xs font-semibold uppercase text-espresso-500">Successful Transactions</p>
              <p className="mt-1 font-serif text-2xl font-bold text-espresso-900">{data?.successfulTransactions || 0}</p>
            </div>
            <div className="card-surface p-5">
              <Clock className="h-6 w-6 text-orange-600" />
              <p className="mt-3 text-xs font-semibold uppercase text-espresso-500">Pending Customer Payments</p>
              <p className="mt-1 font-serif text-2xl font-bold text-orange-700">
                {formatBDT(data?.pendingPaymentAmount || 0)}
              </p>
            </div>
          </div>

          <div className="card-surface overflow-hidden">
            <div className="border-b border-espresso-100 px-6 py-4">
              <h2 className="font-serif text-lg font-bold text-espresso-900">Completed Bookings Awaiting Payment</h2>
            </div>
            {data?.awaitingPayment?.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-espresso-50/70 text-xs uppercase text-espresso-500">
                    <tr>
                      <th className="px-6 py-3">Customer</th>
                      <th className="px-4 py-3">Package</th>
                      <th className="px-4 py-3">Event Date</th>
                      <th className="px-4 py-3">Amount Due</th>
                      <th className="px-6 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-espresso-100">
                    {data.awaitingPayment.map((b) => (
                      <tr key={b._id}>
                        <td className="px-6 py-3.5 font-semibold text-espresso-900">{b.customerName}</td>
                        <td className="px-4 py-3.5">{b.packageSnapshot?.name}</td>
                        <td className="px-4 py-3.5 text-espresso-600">{formatDate(b.eventDate)}</td>
                        <td className="px-4 py-3.5 font-bold text-orange-700">{formatBDT(b.totalAmount)}</td>
                        <td className="px-6 py-3.5"><StatusBadge status="awaiting_payment" /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="p-6 text-sm text-espresso-500">All completed events have been settled.</p>
            )}
          </div>

          <div className="card-surface overflow-hidden">
            <div className="border-b border-espresso-100 px-6 py-4">
              <h2 className="font-serif text-lg font-bold text-espresso-900">Payment Transactions</h2>
            </div>
            {data?.transactions?.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-espresso-50/70 text-xs uppercase text-espresso-500">
                    <tr>
                      <th className="px-6 py-3">Transaction ID</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Method</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-6 py-3 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-espresso-100">
                    {data.transactions.map((tx) => (
                      <tr key={tx._id}>
                        <td className="px-6 py-3.5 font-mono text-xs font-bold">{tx.transactionId}</td>
                        <td className="px-4 py-3.5 font-semibold text-espresso-900">{tx.customerName}</td>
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
            ) : (
              <p className="p-6 text-sm text-espresso-500">No payment records found yet.</p>
            )}
          </div>
        </div>
      )}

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
              <div className="flex justify-between"><span className="text-espresso-500">Email</span><span>{selectedTx.customerEmail}</span></div>
              <div className="flex justify-between"><span className="text-espresso-500">Package</span><span className="font-medium">{selectedTx.packageName}</span></div>
              <div className="flex justify-between"><span className="text-espresso-500">Amount</span><span className="font-bold text-emerald-700">{formatBDT(selectedTx.amount)}</span></div>
              <div className="flex justify-between"><span className="text-espresso-500">Method</span><span>{selectedTx.paymentMethod}</span></div>
              <div className="flex justify-between"><span className="text-espresso-500">Timestamp</span><span>{formatDate(selectedTx.paidAt || selectedTx.createdAt)}</span></div>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
