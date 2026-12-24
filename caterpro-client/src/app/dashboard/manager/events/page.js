"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Calendar, MapPin, Users, Info } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import StatusBadge from "@/components/StatusBadge";
import { apiFetch } from "@/lib/api";
import { formatBDT, formatDate } from "@/lib/format";
import { toast } from "sonner";

const NEXT_STEP = {
  confirmed: { status: "preparation", label: "Start Preparation" },
  preparation: { status: "in_progress", label: "Mark In Progress" },
  in_progress: { status: "completed", label: "Mark Event Completed" },
};

export default function ManagerConfirmedEventsPage() {
  const [events, setEvents] = useState([]);
  const [tab, setTab] = useState("all");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const load = () => {
    setLoading(true);
    apiFetch("/api/manager/events", { auth: true })
      .then((res) => setEvents(res.data || []))
      .catch(() => toast.error("Failed to load confirmed events."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const advanceStatus = async (eventId, nextStatus) => {
    setUpdatingId(eventId);
    try {
      const res = await apiFetch(`/api/manager/events/${eventId}/status`, {
        method: "PATCH",
        auth: true,
        body: { nextStatus },
      });
      toast.success(res.message);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const filtered = events.filter((e) => {
    if (tab === "upcoming") return e.bookingStatus === "confirmed";
    if (tab === "ongoing") return ["preparation", "in_progress"].includes(e.bookingStatus);
    if (tab === "completed") return e.bookingStatus === "completed";
    return true;
  });

  return (
    <DashboardShell
      allowedRole="manager"
      title="Manage Confirmed Events"
      subtitle="Events sorted by closest upcoming date. Advance progress through Confirmed → Preparation → In Progress → Completed."
    >
      <div className="mb-5 flex items-start gap-3 rounded-2xl border border-brand-200 bg-brand-50/70 p-4 text-xs text-espresso-700">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
        <p>
          Marking an event as <strong>Completed</strong> unlocks the online payment option for the customer. Managers
          cannot manually mark bookings as Paid—payment status updates strictly after verified Stripe checkout.
        </p>
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        {[
          { key: "all", label: "All Events" },
          { key: "upcoming", label: "Upcoming (Confirmed)" },
          { key: "ongoing", label: "Ongoing (Prep / Live)" },
          { key: "completed", label: "Completed" },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === t.key ? "bg-brand-600 text-white" : "border border-espresso-200 bg-white text-espresso-700 hover:bg-brand-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="card-surface p-10 text-center text-sm text-espresso-500">Loading events...</div>
      ) : filtered.length === 0 ? (
        <div className="card-surface p-12 text-center text-sm text-espresso-500">No events in this stage.</div>
      ) : (
        <div className="space-y-4">
          {filtered.map((ev) => {
            const next = NEXT_STEP[ev.bookingStatus];
            return (
              <div key={ev._id} className="card-surface flex flex-col justify-between gap-5 p-5 lg:flex-row lg:items-center">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={ev.bookingStatus} />
                    <StatusBadge status={ev.paymentStatus} />
                    <span className="text-xs font-semibold text-espresso-500">{ev.eventType}</span>
                  </div>
                  <h3 className="font-serif text-xl font-bold text-espresso-900">{ev.packageSnapshot?.name}</h3>
                  <p className="text-sm text-espresso-700">
                    Customer: <strong>{ev.customerName}</strong> ({ev.customerPhone || ev.customerEmail})
                  </p>
                  <div className="flex flex-wrap gap-4 text-xs text-espresso-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-brand-600" /> {formatDate(ev.eventDate)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-brand-600" /> {ev.guestCount} Guests
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-brand-600" /> {ev.location}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-start gap-3 lg:items-end">
                  <p className="font-serif text-2xl font-extrabold text-espresso-900">{formatBDT(ev.totalAmount)}</p>
                  {next ? (
                    <button
                      disabled={updatingId === ev._id}
                      onClick={() => advanceStatus(ev._id, next.status)}
                      className="btn-primary text-xs"
                    >
                      {updatingId === ev._id ? "Updating..." : next.label}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-emerald-700">
                      {ev.paymentStatus === "paid"
                        ? "Event Completed & Payment Verified"
                        : "Completed — Awaiting Customer Payment"}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </DashboardShell>
  );
}
