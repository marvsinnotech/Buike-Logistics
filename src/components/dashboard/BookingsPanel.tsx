import { useMemo, useState } from 'react';
import { Eye, Loader2, Search, X } from 'lucide-react';
import { adminApi } from '../../lib/api';
import type { Appointment, AppointmentStatus, Service } from '../../types/database';
import {
  formatCurrency,
  formatDateLong,
  formatDateShort,
  formatTimeStringDisplay,
} from '../../utils/scheduling';
import { StatusTextLabel } from './OverviewPanel';

interface BookingsPanelProps {
  accessToken: string;
  appointments: Appointment[];
  services: Service[];
  loading: boolean;
  selectedBooking: Appointment | null;
  onSelectBooking: (booking: Appointment | null) => void;
  onRefresh: () => Promise<void>;
}

type FilterTab = 'all' | AppointmentStatus;

const STATUS_OPTIONS: AppointmentStatus[] = [
  'pending',
  'confirmed',
  'completed',
  'cancelled',
];

export function BookingsPanel({
  accessToken,
  appointments,
  services,
  loading,
  selectedBooking,
  onSelectBooking,
  onRefresh,
}: BookingsPanelProps) {
  const [statusFilter, setStatusFilter] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const serviceMap = useMemo(() => {
    const map = new Map<string, Service>();
    for (const s of services) {
      map.set(s.id, s);
    }
    return map;
  }, [services]);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return appointments
      .filter((appt) => {
        if (statusFilter !== 'all' && appt.status.toLowerCase() !== statusFilter) {
          return false;
        }
        if (!q) return true;
        const serviceName = serviceMap.get(appt.service_id)?.name.toLowerCase() || '';
        return (
          appt.full_name.toLowerCase().includes(q) ||
          appt.email.toLowerCase().includes(q) ||
          appt.phone.toLowerCase().includes(q) ||
          serviceName.includes(q) ||
          (appt.notes || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.appointment_date !== b.appointment_date) {
          return b.appointment_date.localeCompare(a.appointment_date);
        }
        return b.start_time.localeCompare(a.start_time);
      });
  }, [appointments, statusFilter, searchQuery, serviceMap]);

  const handleStatusChange = async (bookingId: string, nextStatus: AppointmentStatus) => {
    setActionError(null);
    setUpdatingId(bookingId);

    try {
      await adminApi.updateBookingStatus(accessToken, bookingId, nextStatus);

      if (selectedBooking && selectedBooking.id === bookingId) {
        onSelectBooking({ ...selectedBooking, status: nextStatus });
      }
      await onRefresh();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to update booking status.'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const filterTabs: { id: FilterTab; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'pending', label: 'Pending' },
    { id: 'confirmed', label: 'Confirmed' },
    { id: 'completed', label: 'Completed' },
    { id: 'cancelled', label: 'Cancelled' },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Controls Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F6F8FB] rounded-lg border border-slate-200">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-2.5 py-1 sm:px-3.5 sm:py-1.5 text-[11px] sm:text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-[#0B162C] text-white shadow-sm'
                  : 'text-slate-600 hover:text-[#0B162C]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search customer, phone, service..."
            className="w-full pl-9 pr-4 py-2 text-sm bg-[#F6F8FB] border border-slate-200 rounded-lg text-[#0B162C] placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#1D4ED8]"
          />
        </div>
      </div>

      {actionError && (
        <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          {actionError}
        </div>
      )}

      {/* Bookings Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" />
            <span>Loading delivery bookings...</span>
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <p className="font-display font-semibold text-[#0B162C]">
              No matching delivery bookings
            </p>
            <p className="text-sm text-slate-500">
              Try adjusting your status filter or search query.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#F6F8FB] text-xs font-semibold text-slate-500">
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Delivery Service</th>
                    <th className="py-3 px-4">Date & Collection Window</th>
                    <th className="py-3 px-4">Contact</th>
                    <th className="py-3 px-4">Instructions</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredBookings.map((booking) => {
                    const service = serviceMap.get(booking.service_id);
                    const isUpdating = updatingId === booking.id;

                    return (
                      <tr
                        key={booking.id}
                        className="hover:bg-[#F6F8FB]/70 transition-colors"
                      >
                        <td className="py-3.5 px-4 font-semibold text-[#0B162C]">
                          {booking.full_name}
                        </td>
                        <td className="py-3.5 px-4 text-slate-700">
                          {service?.name || 'Unknown Service'}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-slate-700">
                          <span className="block font-semibold text-[#0B162C]">
                            {formatDateShort(booking.appointment_date)}
                          </span>
                          <span className="text-slate-500">
                            {formatTimeStringDisplay(booking.start_time)} –{' '}
                            {formatTimeStringDisplay(booking.end_time)}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          <span className="block font-mono text-[#0B162C] tabular-nums">
                            {booking.phone}
                          </span>
                          <span className="block text-slate-500 truncate max-w-[170px]">
                            {booking.email}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 max-w-[180px] truncate">
                          {booking.notes || '—'}
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            aria-label={`Update status for ${booking.full_name}`}
                            disabled={isUpdating}
                            value={booking.status.toLowerCase()}
                            onChange={(e) =>
                              handleStatusChange(
                                booking.id,
                                e.target.value as AppointmentStatus
                              )
                            }
                            className="text-xs font-semibold px-2.5 py-1.5 rounded-md border border-slate-200 bg-white text-[#0B162C] focus:outline-none focus:border-[#1D4ED8] cursor-pointer disabled:opacity-60"
                          >
                            {STATUS_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt.charAt(0).toUpperCase() + opt.slice(1)}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => onSelectBooking(booking)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B162C] bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Details</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-slate-200">
              {filteredBookings.map((booking) => {
                const service = serviceMap.get(booking.service_id);
                return (
                  <div key={booking.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-[#0B162C]">
                          {booking.full_name}
                        </p>
                        <p className="text-xs text-slate-600">
                          {service?.name || 'Delivery Service'}
                        </p>
                      </div>
                      <StatusTextLabel status={booking.status} />
                    </div>

                    <div className="text-xs font-mono text-slate-600 tabular-nums space-y-1">
                      <p>
                        {formatDateShort(booking.appointment_date)} ·{' '}
                        {formatTimeStringDisplay(booking.start_time)} –{' '}
                        {formatTimeStringDisplay(booking.end_time)}
                      </p>
                      <p>{booking.phone}</p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <select
                        aria-label={`Status for ${booking.full_name}`}
                        value={booking.status.toLowerCase()}
                        disabled={updatingId === booking.id}
                        onChange={(e) =>
                          handleStatusChange(
                            booking.id,
                            e.target.value as AppointmentStatus
                          )
                        }
                        className="text-xs font-semibold px-2.5 py-1.5 rounded-md border border-slate-300 bg-white text-[#0B162C]"
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt.charAt(0).toUpperCase() + opt.slice(1)}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => onSelectBooking(booking)}
                        className="px-3 py-1.5 text-xs font-semibold text-[#0B162C] bg-slate-100 rounded-md"
                      >
                        View Details
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Booking Detail Drawer / Modal */}
      {selectedBooking && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-detail-title"
          className="fixed inset-0 z-50 bg-[#060D1A]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
        >
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full max-h-[90svh] overflow-y-auto">
            <div className="px-4 py-3 sm:px-6 sm:py-4 bg-[#0B162C] text-white flex items-center justify-between">
              <div>
                <p className="text-[11px] sm:text-xs text-[#93C5FD]">Delivery Booking Details</p>
                <h3 id="booking-detail-title" className="font-display text-base sm:text-lg font-bold">
                  {selectedBooking.full_name}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close booking details"
                onClick={() => onSelectBooking(null)}
                className="p-1.5 sm:p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-4 sm:space-y-5">
              <div className="grid grid-cols-2 gap-4 pb-4 border-b border-slate-200">
                <div>
                  <p className="text-xs text-slate-500 mb-1">Delivery Service</p>
                  <p className="text-sm font-semibold text-[#0B162C]">
                    {serviceMap.get(selectedBooking.service_id)?.name || 'Unknown Service'}
                  </p>
                  {serviceMap.get(selectedBooking.service_id) && (
                    <p className="text-xs font-mono text-slate-500 tabular-nums">
                      {serviceMap.get(selectedBooking.service_id)!.duration_minutes} min ·{' '}
                      {formatCurrency(
                        Number(serviceMap.get(selectedBooking.service_id)!.price)
                      )}
                    </p>
                  )}
                </div>

                <div>
                  <p className="text-xs text-slate-500 mb-1">Current Status</p>
                  <StatusTextLabel status={selectedBooking.status} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-slate-200">
                <div>
                  <p className="text-xs text-slate-500 mb-1">Collection Date</p>
                  <p className="text-sm font-semibold text-[#0B162C]">
                    {formatDateLong(selectedBooking.appointment_date)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-1">Requested Window</p>
                  <p className="font-mono text-sm font-semibold text-[#1D4ED8] tabular-nums">
                    {formatTimeStringDisplay(selectedBooking.start_time)} –{' '}
                    {formatTimeStringDisplay(selectedBooking.end_time)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-slate-200">
                <div>
                  <p className="text-xs text-slate-500 mb-1">Email Address</p>
                  <a
                    href={`mailto:${selectedBooking.email}`}
                    className="text-sm font-medium text-[#1D4ED8] hover:underline break-all"
                  >
                    {selectedBooking.email}
                  </a>
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-1">Phone Number</p>
                  <a
                    href={`tel:${selectedBooking.phone.replace(/[^\d+]/g, '')}`}
                    className="text-sm font-mono font-medium text-[#0B162C] hover:text-[#1D4ED8] tabular-nums"
                  >
                    {selectedBooking.phone}
                  </a>
                </div>
              </div>

              <div>
                <p className="text-xs text-slate-500 mb-1.5">
                  Additional Delivery Instructions
                </p>
                <div className="p-3.5 rounded-lg bg-[#F6F8FB] border border-slate-200 text-sm text-slate-700 whitespace-pre-wrap">
                  {selectedBooking.notes || 'No special delivery instructions provided.'}
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="drawer-status-select"
                    className="text-xs font-semibold text-slate-600"
                  >
                    Update Status:
                  </label>
                  <select
                    id="drawer-status-select"
                    disabled={updatingId === selectedBooking.id}
                    value={selectedBooking.status.toLowerCase()}
                    onChange={(e) =>
                      handleStatusChange(
                        selectedBooking.id,
                        e.target.value as AppointmentStatus
                      )
                    }
                    className="text-sm font-semibold px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-[#0B162C]"
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt.charAt(0).toUpperCase() + opt.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectBooking(null)}
                  className="px-4 py-2 text-sm font-semibold text-white bg-[#0B162C] hover:bg-[#132242] rounded-lg cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
