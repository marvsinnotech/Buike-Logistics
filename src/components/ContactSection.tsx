import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import type { BusinessHour, BusinessSettings } from '../types/database';
import { formatTimeStringDisplay, WEEKDAY_NAMES } from '../utils/scheduling';

interface ContactSectionProps {
  settings: BusinessSettings | null;
  businessHours: BusinessHour[];
}

export function ContactSection({ settings, businessHours }: ContactSectionProps) {
  const businessName = settings?.business_name || 'Buike Logistics';
  const email = settings?.business_email?.trim() || '';
  const rawPhone = settings?.business_phone?.trim() || '';
  const phone = !rawPhone || rawPhone.includes('555') ? '08137793889' : rawPhone;
  const address = settings?.business_address?.trim() || '';

  const sortedHours = [...businessHours].sort((a, b) => a.weekday - b.weekday);

  return (
    <section id="contact" className="py-10 sm:py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 lg:gap-12">
          <div className="lg:col-span-6 space-y-4 sm:space-y-6">
            <div>
              <p className="text-xs sm:text-sm font-semibold text-[#1D4ED8] mb-1.5 sm:mb-2">
                Contact Dispatch
              </p>
              <h2 className="font-display text-xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#0B162C] [text-wrap:balance]">
                Reach {businessName} directly
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed mt-2 sm:mt-3 max-w-lg">
                Have questions about a scheduled pickup, business dispatch
                arrangements, or operating hours? Connect with our operations desk.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 pt-1 sm:pt-2">
              <div className="p-3.5 sm:p-5 rounded-xl bg-[#F1F5F9] border border-slate-200 space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                  <Mail className="w-4 h-4 text-[#EA580C]" />
                  <span>Email Address</span>
                </div>
                {email ? (
                  <a
                    href={`mailto:${email}`}
                    className="block text-xs sm:text-sm font-semibold text-[#1D4ED8] hover:text-[#1E40AF] hover:underline transition-colors break-all"
                  >
                    {email}
                  </a>
                ) : (
                  <p className="text-xs sm:text-sm text-slate-400">
                    Not configured yet
                  </p>
                )}
              </div>

              <div className="p-3.5 sm:p-5 rounded-xl bg-[#F1F5F9] border border-slate-200 space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                  <Phone className="w-4 h-4 text-[#EA580C]" />
                  <span>Phone Number</span>
                </div>
                {phone ? (
                  <a
                    href={`tel:${phone.replace(/[^\d+]/g, '')}`}
                    className="block text-xs sm:text-sm font-mono font-semibold text-[#1D4ED8] hover:text-[#1E40AF] hover:underline transition-colors tabular-nums"
                  >
                    {phone}
                  </a>
                ) : (
                  <p className="text-xs sm:text-sm text-slate-400">
                    Not configured yet
                  </p>
                )}
              </div>

              <div className="sm:col-span-2 p-3.5 sm:p-5 rounded-xl bg-[#F1F5F9] border border-slate-200 space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                  <MapPin className="w-4 h-4 text-[#EA580C]" />
                  <span>Operations Office</span>
                </div>
                {address ? (
                  <p className="text-xs sm:text-sm font-medium text-[#0B162C] leading-relaxed">
                    {address}
                  </p>
                ) : (
                  <p className="text-xs sm:text-sm text-slate-400">
                    Operations address will appear once configured in Business Settings.
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-xl bg-[#0B162C] text-white p-4 sm:p-7 border border-slate-800">
              <div className="flex items-center gap-2.5 mb-4 sm:mb-6">
                <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-[#F97316]" />
                <h3 className="font-display text-base sm:text-xl font-bold text-white">
                  Collection & Dispatch Hours
                </h3>
              </div>

              {sortedHours.length === 0 ? (
                <p className="text-xs sm:text-sm text-slate-300">
                  Operating hours will be displayed here once configured by the
                  dispatch administrator.
                </p>
              ) : (
                <dl className="divide-y divide-white/10">
                  {sortedHours.map((day) => (
                    <div
                      key={day.id}
                      className="py-2 sm:py-3 flex items-center justify-between gap-3 text-xs sm:text-sm"
                    >
                      <dt className="font-medium text-slate-200">
                        {WEEKDAY_NAMES[day.weekday]}
                      </dt>
                      <dd className="font-mono text-[11px] sm:text-sm tabular-nums">
                        {day.is_open && day.start_time && day.end_time ? (
                          <span className="text-white">
                            {formatTimeStringDisplay(day.start_time)} –{' '}
                            {formatTimeStringDisplay(day.end_time)}
                          </span>
                        ) : (
                          <span className="text-slate-400">Closed</span>
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
