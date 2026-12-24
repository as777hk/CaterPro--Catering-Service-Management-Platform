"use client";

import { useEffect, useState } from "react";
import { UtensilsCrossed, CalendarCheck, CheckCircle2, CreditCard, Clock, Wallet } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import DashboardShell from "@/components/DashboardShell";
import { DashboardSkeleton } from "@/components/Skeletons";
import { apiFetch } from "@/lib/api";
import { formatBDT } from "@/lib/format";

const COLORS = ["#D9661C", "#0F766E", "#3B82F6", "#8B5CF6", "#EAB308", "#EF4444"];

export default function ManagerOverviewPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch("/api/analytics/manager", { auth: true })
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  const s = data?.summary || {};
  const cards = [
    { label: "Total Packages", value: s.totalPackages || 0, icon: UtensilsCrossed, tone: "bg-brand-50 text-brand-700" },
    { label: "Booking Requests", value: s.totalBookingRequests || 0, icon: CalendarCheck, tone: "bg-amber-50 text-amber-700" },
    { label: "Confirmed Bookings", value: s.confirmedBookings || 0, icon: Clock, tone: "bg-blue-50 text-blue-700" },
    { label: "Completed Events", value: s.completedEvents || 0, icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-700" },
    { label: "Total Revenue", value: formatBDT(s.totalRevenue || 0), icon: CreditCard, tone: "bg-sage-50 text-sage-700" },
    {
      label: "Awaiting Payment",
      value: `${s.awaitingPaymentCount || 0} (${formatBDT(s.awaitingPaymentAmount || 0)})`,
      icon: Wallet,
      tone: "bg-orange-50 text-orange-700",
    },
  ];

  return (
    <DashboardShell
      allowedRole="manager"
      title="Catering Manager Overview"
      subtitle="Live performance metrics powered by MongoDB Aggregation pipelines."
    >
      {loading ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {cards.map((c) => {
              const Icon = c.icon;
              return (
                <div key={c.label} className="card-surface p-5">
                  <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${c.tone}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <p className="mt-3 text-xs font-semibold uppercase text-espresso-500">{c.label}</p>
                  <p className="mt-1 font-serif text-2xl font-bold text-espresso-900">{c.value}</p>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="card-surface p-6">
              <h2 className="font-serif text-lg font-bold text-espresso-900">Monthly Revenue (BDT)</h2>
              {data?.monthlyRevenue?.length ? (
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.monthlyRevenue}>
                      <XAxis dataKey="month" fontSize={12} />
                      <YAxis fontSize={12} />
                      <Tooltip />
                      <Bar dataKey="revenue" fill="#C85A17" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="flex h-64 items-center justify-center text-sm text-espresso-400">
                  No paid transactions recorded yet.
                </div>
              )}
            </div>

            <div className="card-surface p-6">
              <h2 className="font-serif text-lg font-bold text-espresso-900">Booking Status Distribution</h2>
              {data?.statusDistribution?.length ? (
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={data.statusDistribution} dataKey="count" nameKey="status" cx="50%" cy="50%" innerRadius={50} outerRadius={80}>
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
                <div className="flex h-64 items-center justify-center text-sm text-espresso-400">No bookings yet.</div>
              )}
            </div>
          </div>

          {/* Popular Packages */}
          <div className="card-surface p-6">
            <h2 className="font-serif text-lg font-bold text-espresso-900">Most Popular Packages</h2>
            {data?.popularPackages?.length ? (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-espresso-100 text-xs uppercase text-espresso-500">
                    <tr>
                      <th className="py-2.5">Package Name</th>
                      <th className="py-2.5">Total Bookings</th>
                      <th className="py-2.5 text-right">Paid Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-espresso-100">
                    {data.popularPackages.map((p) => (
                      <tr key={p.packageName}>
                        <td className="py-3 font-semibold text-espresso-900">{p.packageName}</td>
                        <td className="py-3">{p.bookings}</td>
                        <td className="py-3 text-right font-bold text-emerald-700">{formatBDT(p.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="mt-3 text-sm text-espresso-500">Bookings will appear here as customers select your packages.</p>
            )}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
