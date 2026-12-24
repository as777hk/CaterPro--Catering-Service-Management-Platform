"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarCheck, Clock, CheckCircle2, CreditCard, ArrowRight } from "lucide-react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";
import DashboardShell from "@/components/DashboardShell";
import StatusBadge from "@/components/StatusBadge";
import { DashboardSkeleton } from "@/components/Skeletons";
import { apiFetch } from "@/lib/api";
import { formatBDT, formatDate } from "@/lib/format";

const COLORS = ["#D9661C", "#0F766E", "#3B82F6", "#8B5CF6", "#EAB308", "#EF4444", "#78716C"];

export default function CustomerOverviewPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch("/api/analytics/customer", { auth: true })
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  const summary = data?.summary || {};
  const stats = [
    { label: "Total Bookings", value: summary.totalBookings || 0, icon: CalendarCheck, tone: "bg-brand-50 text-brand-700" },
    { label: "Pending Requests", value: summary.pendingRequests || 0, icon: Clock, tone: "bg-amber-50 text-amber-700" },
    { label: "Confirmed Bookings", value: summary.confirmedBookings || 0, icon: CheckCircle2, tone: "bg-blue-50 text-blue-700" },
    { label: "Completed Events", value: summary.completedEvents || 0, icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-700" },
    { label: "Total Amount Paid", value: formatBDT(summary.totalAmountPaid || 0), icon: CreditCard, tone: "bg-sage-50 text-sage-700" },
  ];

  return (
    <DashboardShell
      allowedRole="customer"
      title="Customer Overview"
      subtitle="Track your catering requests, active events, and payments."
    >
      {loading ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {stats.map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.label} className="card-surface p-5">
                  <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${s.tone}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-espresso-500">{s.label}</p>
                  <p className="mt-1 font-serif text-2xl font-bold text-espresso-900">{s.value}</p>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Recent Bookings */}
            <div className="card-surface p-6 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl font-bold text-espresso-900">Recent Bookings</h2>
                <Link href="/dashboard/customer/bookings" className="text-xs font-bold text-brand-600 hover:underline inline-flex items-center gap-1">
                  View All <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              {data?.recentBookings?.length ? (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-espresso-100 text-xs uppercase text-espresso-500">
                      <tr>
                        <th className="py-2.5 pr-3">Package</th>
                        <th className="py-2.5 px-3">Date</th>
                        <th className="py-2.5 px-3">Total</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 pl-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-espresso-100">
                      {data.recentBookings.map((b) => (
                        <tr key={b._id}>
                          <td className="py-3 pr-3 font-semibold text-espresso-900">{b.packageSnapshot?.name}</td>
                          <td className="py-3 px-3 text-espresso-600">{formatDate(b.eventDate)}</td>
                          <td className="py-3 px-3 font-semibold">{formatBDT(b.totalAmount)}</td>
                          <td className="py-3 px-3"><StatusBadge status={b.bookingStatus} /></td>
                          <td className="py-3 pl-3 text-right">
                            <Link href={`/dashboard/customer/bookings/${b._id}`} className="text-xs font-bold text-brand-600 hover:underline">
                              Details
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="py-12 text-center text-sm text-espresso-500">
                  No bookings yet.{" "}
                  <Link href="/dashboard/customer/packages" className="font-bold text-brand-600 underline">
                    Explore packages
                  </Link>
                </div>
              )}
            </div>

            {/* Status Distribution Chart */}
            <div className="card-surface p-6 lg:col-span-5">
              <h2 className="font-serif text-xl font-bold text-espresso-900">Booking Status Breakdown</h2>
              {data?.statusDistribution?.length ? (
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.statusDistribution}
                        dataKey="count"
                        nameKey="status"
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={3}
                      >
                        {data.statusDistribution.map((entry, idx) => (
                          <Cell key={entry.status} fill={COLORS[idx % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="flex h-64 items-center justify-center text-sm text-espresso-400">
                  No booking statistics yet.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
