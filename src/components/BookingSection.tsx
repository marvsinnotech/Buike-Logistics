import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  Package,
  RotateCcw,
} from 'lucide-react';
import { LOGISTICS_IMAGES } from '../config/images';
import { publicApi } from '../lib/api';
import { subscribePublicRealtime } from '../lib/realtime';
import type {
  Appointment,
  BlockedDate,
  BusinessHour,
  BusinessSettings,
  Service,
} from '../types/database';
import {
  computeAvailableSlots,
  formatCurrency,
  formatDateLong,
  formatDateShort,
  formatDbDate,
  getUpcomingDates,
  type TimeSlot,
} from '../utils/scheduling';
import { ResilientImage } from './ResilientImage';

interface BookingSectionProps {
  services: Service[];
  businessHours: BusinessHour[];
  blockedDates: BlockedDate[];
  settings: BusinessSettings | null;
  selectedServiceId: string | null;
  onSelectServiceId: (id: string) => void;
  isBackendConfigured: boolean;
  onTrackOrder?: () => void;
}

interface ConfirmedBookingSummary {
  fullName: string;
  email: string;
  phone: string;
  service: Service;
  appointmentDate: string;
  slotLabel: string;
  notes: string;
}

interface FormErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  slot?: string;
  service?: string;
  date?: string;
}

export function BookingSection({
  services,
  businessHours,
  blockedDates,
  settings,
  selectedServiceId,
  onSelectServiceId,
  isBackendConfigured,
  onTrackOrder,
}: BookingSectionProps) {
  const upcomingDates = useMemo(() => getUpcomingDates(14), []);
  const todayStr = useMemo(() => formatDbDate(new Date()), []);

  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [dayAppointments, setDayAppointments] = useState<
    Pick<Appointment, 'appointment_date' | 'start_time' | 'end_time' | 'status'>[]
  >([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');

  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] =
    useState<ConfirmedBookingSummary | null>(null);

  const selectedService = useMemo(
    () => services.find((s) => s.id === selectedServiceId) ?? null,
    [services, selectedServiceId]
  );

  // Auto-select the first active service if none is selected yet
  useEffect(() => {
    if (!selectedServiceId && services.length > 0) {
      onSelectServiceId(services[0].id);
    }
  }, [services, selectedServiceId, onSelectServiceId]);

  // Reset selected slot whenever service or date changes
  useEffect(() => {
    setSelectedSlot(null);
  }, [selectedServiceId, selectedDate]);

  // Fetch non-cancelled bookings for the selected date via backend API + Realtime sync
  useEffect(() => {
    let active = true;

    async function loadDayBookings(silent = false) {
      if (!isBackendConfigured || !selectedDate) {
        setDayAppointments([]);
        return;
      }

      if (!silent) {
        setLoadingSlots(true);
      }
      try {
        const res = await publicApi.getAvailability(selectedDate);
        if (!active) return;
        setDayAppointments(res.bookings ?? []);
      } catch {
        if (active && !silent) setDayAppointments([]);
      } finally {
        if (active && !silent) setLoadingSlots(false);
      }
    }

    loadDayBookings(false);

    if (!isBackendConfigured || !selectedDate) {
      return () => {
        active = false;
      };
    }

    const unsubscribe = subscribePublicRealtime((event) => {
      if (
        (event.table === 'availability' || event.table === 'reconnect') &&
        (!event.appointmentDate || event.appointmentDate === selectedDate)
      ) {
        loadDayBookings(true);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [selectedDate, isBackendConfigured]);

  const { slots, dayClosedReason } = useMemo(
    () =>
      computeAvailableSlots({
        selectedDate,
        service: selectedService,
        businessHours,
        blockedDates,
        settings,
        existingAppointments: dayAppointments,
      }),
    [
      selectedDate,
      selectedService,
      businessHours,
      blockedDates,
      settings,
      dayAppointments,
    ]
  );

  const availableSlotCount = useMemo(
    () => slots.filter((s) => s.isAvailable).length,
    [slots]
  );

  const validate = (): boolean => {
    const errors: FormErrors = {};
    if (!selectedService) {
      errors.service = 'Please select a delivery service.';
    }
    if (!selectedDate) {
      errors.date = 'Please select a collection date.';
    }
    if (!selectedSlot || !selectedSlot.isAvailable) {
      errors.slot = 'Please select an available collection time slot.';
    }
    if (!fullName.trim() || fullName.trim().length < 2) {
      errors.fullName = 'Please enter your full name.';
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim() || !emailPattern.test(email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }
    const digitsOnly = phone.replace(/\D/g, '');
    if (!phone.trim() || digitsOnly.length < 7) {
      errors.phone = 'Please enter a valid contact phone number.';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!validate() || !selectedService || !selectedSlot) {
      return;
    }

    if (!isBackendConfigured) {
      setSubmitError(
        'The booking backend is not configured yet. Please try again once server credentials are active.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await publicApi.createBooking({
        full_name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        service_id: selectedService.id,
        appointment_date: selectedDate,
        start_time: selectedSlot.startTimeDb,
        end_time: selectedSlot.endTimeDb,
        notes: notes.trim() || null,
      });

      setConfirmedBooking({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        service: selectedService,
        appointmentDate: selectedDate,
        slotLabel: selectedSlot.label,
        notes: notes.trim(),
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to submit your delivery request. Please try again.';
      setSubmitError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetBooking = () => {
    setConfirmedBooking(null);
    setSelectedSlot(null);
    setFullName('');
    setEmail('');
    setPhone('');
    setNotes('');
    setFormErrors({});
    setSubmitError(null);
  };

  const companyName = settings?.business_name || 'Buike Logistics';

  if (confirmedBooking) {
    return (
      <section id="book" className="py-10 sm:py-16 lg:py-20 bg-[#F6F8FB] border-b border-slate-200/80">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="bg-[#0B162C] text-white px-5 sm:px-8 py-6 sm:py-8">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center mb-3">
                <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-400" />
              </div>
              <h2 className="font-display text-xl sm:text-3xl font-bold tracking-tight mb-1.5">
                Your Delivery Request Has Been Received.
              </h2>
              <p className="text-xs sm:text-base text-slate-300 leading-relaxed">
                Thank you for choosing {companyName}. Your booking request has been
                submitted successfully.
              </p>
            </div>

            <div className="p-5 sm:p-8 space-y-5 sm:space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pb-6 border-b border-slate-200">
                <div>
                  <p className="text-xs font-medium text-slate-500 mb-1">
                    Delivery Service
                  </p>
                  <p className="font-display text-base font-bold text-[#0B162C]">
                    {confirmedBooking.service.name}
                  </p>
                  <p className="text-xs font-mono text-slate-600 mt-1 tabular-nums">
                    {confirmedBooking.service.duration_minutes} min window ·{' '}
                    {formatCurrency(Number(confirmedBooking.service.price))}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-500 mb-1">
                    Requested Collection Date & Window
                  </p>
                  <p className="font-display text-base font-bold text-[#0B162C]">
                    {formatDateLong(confirmedBooking.appointmentDate)}
                  </p>
                  <p className="text-sm font-mono text-[#1D4ED8] font-medium mt-1 tabular-nums">
                    {confirmedBooking.slotLabel}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pb-6 border-b border-slate-200">
                <div>
                  <p className="text-xs font-medium text-slate-500 mb-1">
                    Customer Name
                  </p>
                  <p className="text-sm font-semibold text-[#0B162C]">
                    {confirmedBooking.fullName}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500 mb-1">
                    Email Address
                  </p>
                  <p className="text-sm text-slate-800 break-all">
                    {confirmedBooking.email}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500 mb-1">
                    Phone Number
                  </p>
                  <p className="text-sm font-mono text-slate-800 tabular-nums">
                    {confirmedBooking.phone}
                  </p>
                </div>
              </div>

              {confirmedBooking.notes && (
                <div className="pb-6 border-b border-slate-200">
                  <p className="text-xs font-medium text-slate-500 mb-1.5">
                    Additional Delivery Instructions
                  </p>
                  <p className="text-sm text-slate-700 bg-[#F6F8FB] p-4 rounded-lg border border-slate-200 whitespace-pre-wrap">
                    {confirmedBooking.notes}
                  </p>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-xs text-slate-500 leading-relaxed max-w-md">
                  Booking status: <span className="font-semibold text-amber-700">Pending Review</span>.
                  Sign in to the Customer Portal with <span className="font-mono">{confirmedBooking.email}</span> to track updates.
                </p>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {onTrackOrder && (
                    <button
                      type="button"
                      onClick={onTrackOrder}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#0B162C] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Track Order</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleResetBooking}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Book Another</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="book" className="py-10 sm:py-16 lg:py-20 bg-[#F1F5F9] border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-6 sm:mb-10">
          <p className="text-xs sm:text-sm font-semibold text-[#1D4ED8] mb-1.5">
            Schedule a Collection
          </p>
          <h2 className="font-display text-xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#0B162C] [text-wrap:balance] mb-2">
            Book your delivery in three guided steps
          </h2>
          <p className="text-xs sm:text-base text-slate-600 leading-relaxed">
            Select your courier service, pick an open collection window, and submit
            your contact information.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-start">
          <form onSubmit={handleSubmit} noValidate className="lg:col-span-8 space-y-5 sm:space-y-8">
            {/* Step 1: Select Delivery Service */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-7">
              <div className="flex items-center justify-between gap-3 mb-4 sm:mb-5">
                <div>
                  <span className="font-mono text-[11px] sm:text-xs font-bold text-[#EA580C] tabular-nums">
                    Step 01
                  </span>
                  <h3 className="font-display text-lg sm:text-xl font-bold text-[#0B162C]">
                    Select Delivery Service
                  </h3>
                </div>
                {selectedService && (
                  <span className="text-xs font-medium text-slate-600 truncate max-w-[140px] sm:max-w-none">
                    {selectedService.name}
                  </span>
                )}
              </div>

              {services.length === 0 ? (
                <div className="p-5 rounded-lg bg-[#F6F8FB] border border-slate-200 text-center">
                  <Package className="w-6 h-6 text-slate-400 mx-auto mb-2" />
                  <p className="text-xs sm:text-sm font-medium text-slate-700">
                    {isBackendConfigured
                      ? 'No active delivery services are currently available for booking.'
                      : 'Backend booking data is awaiting server configuration.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {services.map((service) => {
                    const isSelected = service.id === selectedServiceId;
                    return (
                      <button
                        key={service.id}
                        type="button"
                        onClick={() => {
                          onSelectServiceId(service.id);
                          setFormErrors((prev) => ({ ...prev, service: undefined }));
                        }}
                        aria-pressed={isSelected}
                        className={`text-left p-4 rounded-xl border transition-all duration-150 cursor-pointer flex flex-col justify-between gap-3 ${
                          isSelected
                            ? 'bg-[#0B162C] text-white border-[#0B162C] shadow-sm'
                            : 'bg-[#F6F8FB] hover:bg-white text-[#0B162C] border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3 mb-1.5">
                            <span className="font-display text-base font-bold leading-snug">
                              {service.name}
                            </span>
                            <span
                              className={`font-mono text-sm font-semibold tabular-nums shrink-0 ${
                                isSelected ? 'text-[#93C5FD]' : 'text-[#1D4ED8]'
                              }`}
                            >
                              {formatCurrency(Number(service.price))}
                            </span>
                          </div>
                          {service.description && (
                            <p
                              className={`text-xs leading-relaxed line-clamp-2 ${
                                isSelected ? 'text-slate-300' : 'text-slate-600'
                              }`}
                            >
                              {service.description}
                            </p>
                          )}
                        </div>

                        <div
                          className={`text-xs font-mono tabular-nums pt-2 border-t flex items-center justify-between ${
                            isSelected
                              ? 'border-white/15 text-slate-200'
                              : 'border-slate-200/80 text-slate-500'
                          }`}
                        >
                          <span>{service.duration_minutes} min window</span>
                          <span>{isSelected ? 'Selected' : 'Choose'}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {formErrors.service && (
                <p className="mt-3 text-xs font-medium text-red-600 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>{formErrors.service}</span>
                </p>
              )}
            </div>

            {/* Step 2: Select Date & Available Time */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-7 space-y-5">
              <div>
                <span className="font-mono text-[11px] sm:text-xs font-bold text-[#EA580C] tabular-nums">
                  Step 02
                </span>
                <h3 className="font-display text-lg sm:text-xl font-bold text-[#0B162C]">
                  Select Preferred Date & Time
                </h3>
              </div>

              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <label
                    htmlFor="booking-date-input"
                    className="text-xs sm:text-sm font-semibold text-[#0B162C]"
                  >
                    Collection Date
                  </label>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#EA580C]" />
                    <input
                      id="booking-date-input"
                      type="date"
                      min={todayStr}
                      value={selectedDate}
                      onChange={(e) => {
                        setSelectedDate(e.target.value);
                        setFormErrors((prev) => ({
                          ...prev,
                          date: undefined,
                          slot: undefined,
                        }));
                      }}
                      className="px-3 py-1.5 text-xs sm:text-sm font-mono bg-[#F6F8FB] border border-slate-300 rounded-lg text-[#0B162C] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 sm:gap-2">
                  {upcomingDates.slice(0, 7).map((dateStr) => {
                    const isSelectedDate = dateStr === selectedDate;
                    const isBlocked = blockedDates.some(
                      (b) => b.blocked_date === dateStr
                    );
                    const labelParts = formatDateShort(dateStr).split(',');
                    const dayName = labelParts[0] || '';
                    const monthDay = labelParts[1]?.trim() || '';

                    return (
                      <button
                        key={dateStr}
                        type="button"
                        onClick={() => {
                          setSelectedDate(dateStr);
                          setFormErrors((prev) => ({
                            ...prev,
                            date: undefined,
                            slot: undefined,
                          }));
                        }}
                        className={`p-2 rounded-lg border text-center transition-all duration-150 cursor-pointer ${
                          isSelectedDate
                            ? 'bg-[#1D4ED8] text-white border-[#1D4ED8] shadow-sm'
                            : isBlocked
                              ? 'bg-slate-100 text-slate-400 border-slate-200'
                              : 'bg-[#F6F8FB] hover:bg-white text-[#0B162C] border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <span className="block text-[10px] sm:text-[11px] font-medium opacity-80">
                          {dayName}
                        </span>
                        <span className="block text-[11px] sm:text-xs font-semibold font-mono mt-0.5 tabular-nums">
                          {monthDay}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <span className="text-xs sm:text-sm font-semibold text-[#0B162C]">
                    Collection Windows ({formatDateLong(selectedDate)})
                  </span>
                  <div className="flex items-center gap-3 text-[11px] sm:text-xs text-slate-500">
                    <span>Available: {availableSlotCount}</span>
                    <span>·</span>
                    <span>Selected: {selectedSlot ? selectedSlot.label : 'None'}</span>
                  </div>
                </div>

                {loadingSlots ? (
                  <div className="py-6 flex items-center justify-center gap-2 text-xs sm:text-sm text-slate-500">
                    <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" />
                    <span>Checking collection availability...</span>
                  </div>
                ) : dayClosedReason ? (
                  <div className="p-4 rounded-lg bg-[#F1F5F9] border border-slate-200 text-xs sm:text-sm text-slate-600 flex items-start gap-2.5">
                    <Clock className="w-4 h-4 text-[#EA580C] mt-0.5 shrink-0" />
                    <span>{dayClosedReason}</span>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {slots.map((slot) => {
                        const isSelected =
                          selectedSlot?.startTimeDb === slot.startTimeDb &&
                          slot.isAvailable;

                        return (
                          <button
                            key={slot.startTimeDb}
                            type="button"
                            disabled={!slot.isAvailable}
                            onClick={() => {
                              setSelectedSlot(slot);
                              setFormErrors((prev) => ({ ...prev, slot: undefined }));
                            }}
                            aria-pressed={isSelected}
                            className={`px-3.5 py-3 rounded-lg border text-left transition-all duration-150 ${
                              !slot.isAvailable
                                ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                                : isSelected
                                  ? 'bg-[#0B162C] border-[#0B162C] text-white shadow-sm cursor-pointer'
                                  : 'bg-white border-slate-200 text-[#0B162C] hover:border-[#1D4ED8] hover:bg-blue-50/40 cursor-pointer'
                            }`}
                          >
                            <span
                              className={`block font-mono text-xs font-semibold tabular-nums ${
                                !slot.isAvailable ? 'line-through' : ''
                              }`}
                            >
                              {slot.label}
                            </span>
                            <span
                              className={`block text-[11px] mt-0.5 ${
                                !slot.isAvailable
                                  ? 'text-slate-400'
                                  : isSelected
                                    ? 'text-[#93C5FD]'
                                    : 'text-slate-500'
                              }`}
                            >
                              {!slot.isAvailable
                                ? slot.unavailableReason || 'Unavailable'
                                : isSelected
                                  ? 'Selected Window'
                                  : 'Available'}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded border border-slate-300 bg-white inline-block" />
                        Available
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded bg-[#0B162C] inline-block" />
                        Selected
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded border border-slate-200 bg-slate-100 inline-block" />
                        Unavailable
                      </span>
                    </div>
                  </>
                )}

                {formErrors.slot && (
                  <p className="mt-3 text-xs font-medium text-red-600 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>{formErrors.slot}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Step 3: Enter Customer Details */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-7 space-y-4 sm:space-y-5">
              <div>
                <span className="font-mono text-[11px] sm:text-xs font-bold text-[#EA580C] tabular-nums">
                  Step 03
                </span>
                <h3 className="font-display text-lg sm:text-xl font-bold text-[#0B162C]">
                  Enter Customer Details
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="booking-full-name"
                    className="block text-xs sm:text-sm font-medium text-[#0B162C] mb-1"
                  >
                    Full Name <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="booking-full-name"
                    type="text"
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      setFormErrors((prev) => ({ ...prev, fullName: undefined }));
                    }}
                    placeholder="e.g., Jordan Vance"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#0B162C] placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                  />
                  {formErrors.fullName && (
                    <p className="mt-1 text-xs text-red-600">{formErrors.fullName}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="booking-email"
                    className="block text-xs sm:text-sm font-medium text-[#0B162C] mb-1"
                  >
                    Email Address <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="booking-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setFormErrors((prev) => ({ ...prev, email: undefined }));
                    }}
                    placeholder="jordan@company.com"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#0B162C] placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                  />
                  {formErrors.email && (
                    <p className="mt-1 text-xs text-red-600">{formErrors.email}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="booking-phone"
                    className="block text-xs sm:text-sm font-medium text-[#0B162C] mb-1"
                  >
                    Phone Number <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="booking-phone"
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      setFormErrors((prev) => ({ ...prev, phone: undefined }));
                    }}
                    placeholder="08137793889"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#0B162C] placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                  />
                  {formErrors.phone && (
                    <p className="mt-1 text-xs text-red-600">{formErrors.phone}</p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="booking-notes"
                    className="block text-xs sm:text-sm font-medium text-[#0B162C] mb-1"
                  >
                    Additional Delivery Instructions
                  </label>
                  <textarea
                    id="booking-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Optional parcel handling details, reception contact, gate access, or dispatch notes..."
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#0B162C] placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 resize-y"
                  />
                </div>
              </div>

              {submitError && (
                <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-slate-500">
                  By submitting, you request collection during the selected window.
                </p>
                <button
                  type="submit"
                  disabled={submitting || !isBackendConfigured || services.length === 0}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 text-xs sm:text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{submitting ? 'Submitting Request...' : 'Submit Delivery Booking'}</span>
                </button>
              </div>
            </div>
          </form>

          {/* Sticky Summary Sidebar */}
          <aside className="lg:col-span-4 lg:sticky lg:top-28 space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="aspect-[16/9] bg-slate-100 relative">
                <ResilientImage
                  src={LOGISTICS_IMAGES.dispatchPrep.src}
                  alt={LOGISTICS_IMAGES.dispatchPrep.alt}
                  fallbackLabel={LOGISTICS_IMAGES.dispatchPrep.caption}
                  className="w-full h-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0B162C]/75 via-transparent to-transparent"
                />
                <div className="absolute bottom-3 left-4 right-4 text-white">
                  <p className="text-xs font-medium text-[#93C5FD]">
                    Booking Summary
                  </p>
                  <p className="font-display text-base font-bold">
                    {companyName}
                  </p>
                </div>
              </div>

              <div className="p-6 space-y-4">
                <div className="pb-4 border-b border-slate-100">
                  <p className="text-xs text-slate-500 mb-1">Selected Service</p>
                  {selectedService ? (
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-display font-bold text-[#0B162C]">
                        {selectedService.name}
                      </span>
                      <span className="font-mono text-sm font-semibold text-[#1D4ED8] tabular-nums">
                        {formatCurrency(Number(selectedService.price))}
                      </span>
                    </div>
                  ) : (
                    <span className="text-sm text-slate-400">
                      No service selected yet
                    </span>
                  )}
                  {selectedService && (
                    <p className="text-xs font-mono text-slate-500 mt-1 tabular-nums">
                      Collection window: {selectedService.duration_minutes} minutes
                    </p>
                  )}
                </div>

                <div className="pb-4 border-b border-slate-100">
                  <p className="text-xs text-slate-500 mb-1">Collection Date</p>
                  <p className="text-sm font-semibold text-[#0B162C]">
                    {selectedDate ? formatDateLong(selectedDate) : 'Not selected'}
                  </p>
                </div>

                <div className="pb-4 border-b border-slate-100">
                  <p className="text-xs text-slate-500 mb-1">Requested Window</p>
                  <p className="font-mono text-sm font-semibold text-[#0B162C] tabular-nums">
                    {selectedSlot ? selectedSlot.label : 'Select an available slot'}
                  </p>
                </div>

                {settings?.booking_notice_hours ? (
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Minimum advance booking notice: {settings.booking_notice_hours}{' '}
                    {settings.booking_notice_hours === 1 ? 'hour' : 'hours'}.
                  </p>
                ) : null}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
