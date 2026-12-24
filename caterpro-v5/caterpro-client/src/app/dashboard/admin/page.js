"use client";

import { useEffect, useState } from "react";
import { Users, ShieldCheck, UtensilsCrossed, CalendarCheck, CheckCircle2, CreditCard } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import DashboardShell from "@/components/DashboardShell";
import StatusBadge from "@/components/StatusBadge";
import { DashboardSkeleton } from "@/components/Skeletons";
import { apiFetch } from "@/lib/api";
import { formatBDT, formatDate } from "@/lib/format";

const COLORS = ["#D9661C", "#0F766E", "#3B82F6", "#8B5CF6", "#EAB308", "#EF4444", "#78716C"];

export default function AdminOverviewPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch("/api/analytics/admin", { auth: true })
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  const s = data?.summary || {};
  const cards = [
    { label: "Registered Customers", value: s.totalCustomers || 0, icon: Users, tone: "bg-blue-50 text-blue-700" },
    { label: "Catering Managers", value: s.totalManagers || 0, icon: ShieldCheck, tone: "bg-brand-50 text-brand-700" },
    { label: "Catering Packages", value: s.totalPackages || 0, icon: UtensilsCrossed, tone: "bg-amber-50 text-amber-700" },
    { label: "Total Bookings", value: s.totalBookings || 0, icon: CalendarCheck, tone: "bg-purple-50 text-purple-700" },
    { label: "Completed Events", value: s.totalCompletedEvents || 0, icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-700" },
    { label: "Platform Revenue", value: formatBDT(s.totalRevenueReceived || 0), icon: CreditCard, tone: "bg-sage-50 text-sage-700" },
  ];

  return (
    <DashboardShell
      allowedRole="admin"
      title="Admin Platform Overview"
      subtitle="Platform-wide analytics powered by MongoDB aggregation pipelines."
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
              <h2 className="font-serif text-lg font-bold text-espresso-900">Monthly Platform Revenue</h2>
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
                <div className="flex h-64 items-center justify-center text-sm text-espresso-400">No revenue data yet.</div>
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

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Bookings per Manager */}
            <div className="card-surface p-6">
              <h2 className="font-serif text-lg font-bold text-espresso-900">Bookings & Revenue by Catering Manager</h2>
              {data?.bookingsPerManager?.length ? (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-espresso-100 text-xs uppercase text-espresso-500">
                      <tr>
                        <th className="py-2">Catering Manager</th>
                        <th className="py-2">Bookings</th>
                        <th className="py-2 text-right">Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-espresso-100">
                      {data.bookingsPerManager.map((m) => (
                        <tr key={m.managerId}>
                          <td className="py-2.5 font-semibold text-espresso-900">{m.managerName}</td>
                          <td className="py-2.5">{m.totalBookings}</td>
                          <td className="py-2.5 text-right font-bold text-emerald-700">{formatBDT(m.revenue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="mt-3 text-sm text-espresso-500">No manager bookings yet.</p>
              )}
            </div>

            {/* Most Popular Packages */}
            <div className="card-surface p-6">
              <h2 className="font-serif text-lg font-bold text-espresso-900">Most Popular Catering Packages</h2>
              {data?.popularPackages?.length ? (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-espresso-100 text-xs uppercase text-espresso-500">
                      <tr>
                        <th className="py-2">Package</th>
                        <th className="py-2">Bookings</th>
                        <th className="py-2 text-right">Total Guests</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-espresso-100">
                      {data.popularPackages.map((p) => (
                        <tr key={p.packageName}>
                          <td className="py-2.5 font-semibold text-espresso-900">{p.packageName}</td>
                          <td className="py-2.5">{p.bookings}</td>
                          <td className="py-2.5 text-right">{p.totalGuests}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="mt-3 text-sm text-espresso-500">No popular packages data yet.</p>
              )}
            </div>
          </div>

          {/* Completed Bookings Awaiting Payment */}
          <div className="card-surface p-6">
            <h2 className="font-serif text-lg font-bold text-espresso-900">
              Completed Bookings Awaiting Payment ({s.awaitingPaymentCount || 0})
            </h2>
            {data?.completedAwaitingPayment?.length ? (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-espresso-100 text-xs uppercase text-espresso-500">
                    <tr>
                      <th className="py-2">Customer</th>
                      <th className="py-2">Manager</th>
                      <th className="py-2">Event Date</th>
                      <th className="py-2">Amount Due</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-espresso-100">
                    {data.completedAwaitingPayment.map((b) => (
                      <tr key={b._id}>
                        <td className="py-2.5 font-semibold">{b.customerName}</td>
                        <td className="py-2.5">{b.managerName}</td>
                        <td className="py-2.5">{formatDate(b.eventDate)}</td>
                        <td className="py-2.5 font-bold text-orange-700">{formatBDT(b.totalAmount)}</td>
                        <td className="py-2.5"><StatusBadge status="awaiting_payment" /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="mt-3 text-sm text-espresso-500">No unpaid completed bookings right now.</p>
            )}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
