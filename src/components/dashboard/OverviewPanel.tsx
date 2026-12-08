import { useMemo } from 'react';
import { ArrowRight, CalendarClock, CheckCircle2, Clock, Package, XCircle } from 'lucide-react';
import type { Appointment, Service } from '../../types/database';
import {
  formatDateShort,
  formatDbDate,
  formatTimeStringDisplay,
} from '../../utils/scheduling';

interface OverviewPanelProps {
  appointments: Appointment[];
  services: Service[];
  loading: boolean;
  onNavigateTab: (tab: 'bookings' | 'services') => void;
  onInspectBooking: (booking: Appointment) => void;
}

export function OverviewPanel({
  appointments,
  services,
  loading,
  onNavigateTab,
  onInspectBooking,
}: OverviewPanelProps) {
  const todayStr = useMemo(() => formatDbDate(new Date()), []);

  const serviceNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of services) {
      map.set(s.id, s.name);
    }
    return map;
  }, [services]);

  const stats = useMemo(() => {
    const total = appointments.length;
    let pending = 0;
    let confirmed = 0;
    let completed = 0;
    let cancelled = 0;
    let upcoming = 0;

    for (const appt of appointments) {
      const st = appt.status.toLowerCase();
      if (st === 'pending') pending++;
      else if (st === 'confirmed') confirmed++;
      else if (st === 'completed') completed++;
      else if (st === 'cancelled') cancelled++;

      if (appt.appointment_date >= todayStr && st !== 'cancelled' && st !== 'completed') {
        upcoming++;
      }
    }

    const activeServices = services.filter((s) => s.is_active).length;

    return {
      total,
      upcoming,
      pending,
      confirmed,
      completed,
      cancelled,
      activeServices,
      totalServices: services.length,
    };
  }, [appointments, services, todayStr]);

  const upcomingBookings = useMemo(() => {
    return appointments
      .filter(
        (a) =>
          a.appointment_date >= todayStr &&
          a.status.toLowerCase() !== 'cancelled' &&
          a.status.toLowerCase() !== 'completed'
      )
      .sort((a, b) => {
        if (a.appointment_date !== b.appointment_date) {
          return a.appointment_date.localeCompare(b.appointment_date);
        }
        return a.start_time.localeCompare(b.start_time);
      })
      .slice(0, 6);
  }, [appointments, todayStr]);

  const recentBookings = useMemo(() => {
    return [...appointments]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 5);
  }, [appointments]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 bg-white rounded-xl border border-slate-200 animate-pulse"
            />
          ))}
        </div>
        <div className="h-64 bg-white rounded-xl border border-slate-200 animate-pulse" />
      </div>
    );
  }

  const distributionItems = [
    { label: 'Pending', count: stats.pending, barClass: 'bg-amber-500' },
    { label: 'Confirmed', count: stats.confirmed, barClass: 'bg-[#1D4ED8]' },
    { label: 'Completed', count: stats.completed, barClass: 'bg-emerald-600' },
    { label: 'Cancelled', count: stats.cancelled, barClass: 'bg-slate-400' },
  ];

  return (
    <div className="space-y-5 sm:space-y-8">
      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-5 space-y-1.5 sm:space-y-2">
          <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs font-medium text-slate-500">
            <span className="truncate">Total Bookings</span>
            <CalendarClock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#1D4ED8] shrink-0" />
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-bold text-[#0B162C] tabular-nums">
            {stats.total}
          </p>
          <p className="text-[11px] sm:text-xs text-slate-500 tabular-nums">
            {stats.upcoming} upcoming
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-5 space-y-1.5 sm:space-y-2">
          <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs font-medium text-slate-500">
            <span className="truncate">Pending Review</span>
            <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-600 shrink-0" />
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-bold text-[#0B162C] tabular-nums">
            {stats.pending}
          </p>
          <p className="text-[11px] sm:text-xs text-slate-500 tabular-nums">
            {stats.confirmed} confirmed
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-5 space-y-1.5 sm:space-y-2">
          <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs font-medium text-slate-500">
            <span className="truncate">Completed</span>
            <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 shrink-0" />
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-bold text-[#0B162C] tabular-nums">
            {stats.completed}
          </p>
          <p className="text-[11px] sm:text-xs text-slate-500 tabular-nums">
            {stats.cancelled} cancelled
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-5 space-y-1.5 sm:space-y-2">
          <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs font-medium text-slate-500">
            <span className="truncate">Active Services</span>
            <Package className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#1D4ED8] shrink-0" />
          </div>
          <p className="font-mono text-2xl sm:text-3xl font-bold text-[#0B162C] tabular-nums">
            {stats.activeServices}
          </p>
          <p className="text-[11px] sm:text-xs text-slate-500 tabular-nums">
            of {stats.totalServices} services
          </p>
        </div>
      </div>

      {/* Status Distribution Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B162C]">
              Booking Status Distribution
            </h2>
            <p className="text-xs text-slate-500">
              Live breakdown across all recorded delivery requests
            </p>
          </div>
          <span className="font-mono text-xs font-medium text-slate-600 tabular-nums">
            {stats.total} total records
          </span>
        </div>

        <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden flex mb-5">
          {stats.total > 0 ? (
            distributionItems.map((item) => {
              const pct = (item.count / stats.total) * 100;
              if (pct <= 0) return null;
              return (
                <div
                  key={item.label}
                  style={{ width: `${pct}%` }}
                  className={`${item.barClass} h-full transition-all duration-300`}
                  title={`${item.label}: ${item.count}`}
                />
              );
            })
          ) : (
            <div className="w-full h-full bg-slate-200" />
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {distributionItems.map((item) => {
            const pct =
              stats.total > 0 ? Math.round((item.count / stats.total) * 100) : 0;
            return (
              <div
                key={item.label}
                className="p-3.5 rounded-lg bg-[#F6F8FB] border border-slate-200/80"
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className={`w-2.5 h-2.5 rounded-sm ${item.barClass}`} />
                  <span className="text-xs font-medium text-slate-600">
                    {item.label}
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="font-mono text-lg font-bold text-[#0B162C] tabular-nums">
                    {item.count}
                  </span>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {pct}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Upcoming & Recent Bookings Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-[#0B162C]">
                Upcoming Delivery Bookings
              </h2>
              <p className="text-xs text-slate-500">
                Scheduled pending and confirmed collections from today forward
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('bookings')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:text-[#1E40AF] cursor-pointer whitespace-nowrap"
            >
              <span>Manage All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {upcomingBookings.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No upcoming pending or confirmed delivery bookings scheduled.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {upcomingBookings.map((booking) => (
                <button
                  key={booking.id}
                  type="button"
                  onClick={() => onInspectBooking(booking)}
                  className="w-full px-6 py-3.5 text-left hover:bg-[#F6F8FB] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0B162C] truncate">
                      {booking.full_name}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {serviceNameMap.get(booking.service_id) || 'Delivery Service'}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right">
                      <p className="font-mono text-xs font-semibold text-[#0B162C] tabular-nums">
                        {formatDateShort(booking.appointment_date)}
                      </p>
                      <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                        {formatTimeStringDisplay(booking.start_time)}
                      </p>
                    </div>
                    <StatusTextLabel status={booking.status} />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="xl:col-span-5 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-[#0B162C]">
                Recent Booking Activity
              </h2>
              <p className="text-xs text-slate-500">
                Latest submitted delivery requests
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('services')}
              className="text-xs font-semibold text-[#1D4ED8] hover:text-[#1E40AF] cursor-pointer whitespace-nowrap"
            >
              Services ({stats.activeServices})
            </button>
          </div>

          {recentBookings.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No delivery bookings recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentBookings.map((booking) => (
                <button
                  key={booking.id}
                  type="button"
                  onClick={() => onInspectBooking(booking)}
                  className="w-full px-6 py-3.5 text-left hover:bg-[#F6F8FB] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0B162C] truncate">
                      {booking.full_name}
                    </p>
                    <p className="text-xs font-mono text-slate-500 tabular-nums">
                      {formatDateShort(booking.appointment_date)} ·{' '}
                      {formatTimeStringDisplay(booking.start_time)}
                    </p>
                  </div>
                  <StatusTextLabel status={booking.status} />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function StatusTextLabel({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  if (normalized === 'confirmed') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-blue-50 text-[#1D4ED8] border border-blue-200">
        Confirmed
      </span>
    );
  }
  if (normalized === 'completed') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
        Completed
      </span>
    );
  }
  if (normalized === 'cancelled') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
        <XCircle className="w-3 h-3" />
        Cancelled
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
      Pending
    </span>
  );
}
