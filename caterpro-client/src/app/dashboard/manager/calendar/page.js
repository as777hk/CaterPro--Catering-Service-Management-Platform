"use client";

import { useEffect, useState, useMemo } from "react";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, MapPin, Users, ArrowRight } from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import StatusBadge from "@/components/StatusBadge";
import { apiFetch } from "@/lib/api";
import { formatBDT, formatDate } from "@/lib/format";
import { toast } from "sonner";

const NEXT_STEP = {
  confirmed: { status: "preparation", label: "Start Preparation" },
  preparation: { status: "in_progress", label: "Mark In Progress" },
  in_progress: { status: "completed", label: "Mark Completed" },
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toYMD(dateVal) {
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function ManagerEventCalendarPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedYMD, setSelectedYMD] = useState(() => toYMD(new Date()));
  const [updatingId, setUpdatingId] = useState(null);

  const load = () => {
    setLoading(true);
    apiFetch("/api/manager/events", { auth: true })
      .then((res) => {
        const list = res.data || [];
        setEvents(list);
        // Auto-focus the earliest upcoming event if available
        const todayStr = toYMD(new Date());
        const nextUpcoming = list.find((e) => toYMD(e.eventDate) >= todayStr) || list[0];
        if (nextUpcoming) {
          const d = new Date(nextUpcoming.eventDate);
          setCurrentMonth(new Date(d.getFullYear(), d.getMonth(), 1));
          setSelectedYMD(toYMD(d));
        }
      })
      .catch(() => toast.error("Failed to load event calendar."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const eventsByDay = useMemo(() => {
    const map = {};
    events.forEach((ev) => {
      const key = toYMD(ev.eventDate);
      if (!key) return;
      map[key] = map[key] || [];
      map[key].push(ev);
    });
    return map;
  }, [events]);

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthLabel = currentMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const calendarCells = [];
  for (let i = 0; i < firstDayOfWeek; i++) calendarCells.push(null);
  for (let day = 1; day <= daysInMonth; day++) {
    const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    calendarCells.push({ day, key, dayEvents: eventsByDay[key] || [] });
  }

  const selectedEvents = eventsByDay[selectedYMD] || [];

  const jumpToEvent = (ev) => {
    const d = new Date(ev.eventDate);
    setCurrentMonth(new Date(d.getFullYear(), d.getMonth(), 1));
    setSelectedYMD(toYMD(d));
  };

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

  return (
    <DashboardShell
      allowedRole="manager"
      title="Event Schedule Calendar"
      subtitle="Visualize upcoming confirmed catering events by date and manage kitchen schedules."
    >
      {loading ? (
        <div className="card-surface p-10 text-center text-sm text-espresso-500">Loading event calendar...</div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Calendar Grid */}
          <div className="card-surface p-5 sm:p-6 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-espresso-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-espresso-900 text-gold-400">
                  <CalendarIcon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-serif text-xl font-bold text-espresso-900">{monthLabel}</h2>
                  <p className="text-xs text-espresso-500">{events.length} total confirmed & active events</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentMonth(new Date(year, month - 1, 1))}
                  className="btn-secondary px-2.5 py-2"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={() => {
                    const now = new Date();
                    setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                    setSelectedYMD(toYMD(now));
                  }}
                  className="btn-secondary px-3 py-2 text-xs"
                >
                  Today
                </button>
                <button
                  onClick={() => setCurrentMonth(new Date(year, month + 1, 1))}
                  className="btn-secondary px-2.5 py-2"
                  aria-label="Next month"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Quick Jump Chips */}
            {events.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-espresso-500">Quick Jump:</span>
                {events.slice(0, 6).map((ev) => (
                  <button
                    key={ev._id}
                    onClick={() => jumpToEvent(ev)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                      selectedYMD === toYMD(ev.eventDate)
                        ? "border-brand-600 bg-brand-600 text-white"
                        : "border-espresso-200 bg-[#FAF7F2] text-espresso-700 hover:border-gold-400"
                    }`}
                  >
                    {formatDate(ev.eventDate)} • {ev.eventType}
                  </button>
                ))}
              </div>
            )}

            {/* Day Headers */}
            <div className="mt-5 grid grid-cols-7 gap-1.5 text-center text-xs font-bold uppercase text-espresso-500">
              {WEEKDAYS.map((w) => (
                <div key={w} className="py-2">{w}</div>
              ))}
            </div>

            {/* Month Days */}
            <div className="grid grid-cols-7 gap-1.5">
              {calendarCells.map((cell, idx) =>
                !cell ? (
                  <div key={`empty-${idx}`} className="h-24 rounded-xl bg-espresso-50/40" />
                ) : (
                  <button
                    key={cell.key}
                    type="button"
                    onClick={() => setSelectedYMD(cell.key)}
                    className={`flex h-24 flex-col items-start justify-start overflow-hidden rounded-xl border p-2 text-left transition ${
                      selectedYMD === cell.key
                        ? "border-brand-600 bg-brand-50/60 ring-2 ring-brand-600/20"
                        : cell.dayEvents.length > 0
                        ? "border-gold-400/70 bg-gold-50/40 hover:border-brand-500"
                        : "border-espresso-100 bg-white hover:border-espresso-300"
                    }`}
                  >
                    <span
                      className={`text-xs font-bold ${
                        cell.key === toYMD(new Date())
                          ? "rounded-full bg-espresso-900 px-1.5 py-0.5 text-gold-400"
                          : "text-espresso-800"
                      }`}
                    >
                      {cell.day}
                    </span>
                    <div className="mt-1 w-full space-y-1">
                      {cell.dayEvents.slice(0, 2).map((ev) => (
                        <div
                          key={ev._id}
                          className={`truncate rounded px-1.5 py-0.5 text-[10px] font-bold text-white ${
                            ev.bookingStatus === "completed"
                              ? "bg-emerald-600"
                              : ev.bookingStatus === "in_progress"
                              ? "bg-purple-600"
                              : ev.bookingStatus === "preparation"
                              ? "bg-indigo-600"
                              : "bg-brand-600"
                          }`}
                        >
                          {ev.eventType}
                        </div>
                      ))}
                      {cell.dayEvents.length > 2 && (
                        <span className="block text-[10px] font-semibold text-espresso-500">
                          +{cell.dayEvents.length - 2} more
                        </span>
                      )}
                    </div>
                  </button>
                )
              )}
            </div>
          </div>

          {/* Right Day Schedule Panel */}
          <div className="card-surface p-5 sm:p-6 lg:col-span-4 h-fit">
            <h3 className="font-serif text-lg font-bold text-espresso-900">
              Schedule for {formatDate(selectedYMD)}
            </h3>
            <p className="mt-0.5 text-xs text-espresso-500">
              {selectedEvents.length} confirmed event(s) scheduled on this date.
            </p>

            <div className="mt-4 space-y-4">
              {selectedEvents.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-espresso-200 bg-[#FAF7F2] p-6 text-center text-xs text-espresso-500">
                  No confirmed catering events on this date. Click any highlighted calendar date to inspect its schedule.
                </div>
              ) : (
                selectedEvents.map((ev) => {
                  const next = NEXT_STEP[ev.bookingStatus];
                  return (
                    <div key={ev._id} className="rounded-2xl border border-espresso-200 bg-[#FAF7F2] p-4 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <StatusBadge status={ev.bookingStatus} />
                        <span className="text-xs font-bold text-brand-600">{formatBDT(ev.totalAmount)}</span>
                      </div>
                      <h4 className="font-serif text-base font-bold text-espresso-900">{ev.packageSnapshot?.name}</h4>
                      <p className="text-xs font-semibold text-espresso-700">
                        Host: {ev.customerName} • {ev.eventType}
                      </p>
                      <div className="space-y-1 text-xs text-espresso-600">
                        <p className="flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5 text-brand-600" /> {ev.guestCount} Guests
                        </p>
                        <p className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-brand-600" /> {ev.location}
                        </p>
                      </div>
                      {next && (
                        <button
                          disabled={updatingId === ev._id}
                          onClick={() => advanceStatus(ev._id, next.status)}
                          className="btn-primary mt-2 w-full py-2 text-xs"
                        >
                          {updatingId === ev._id ? "Updating..." : next.label}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
