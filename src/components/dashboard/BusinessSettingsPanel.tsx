import { useEffect, useState, type FormEvent } from 'react';
import { Check, Loader2, Save } from 'lucide-react';
import { adminApi } from '../../lib/api';
import type { BusinessSettings } from '../../types/database';

interface BusinessSettingsPanelProps {
  accessToken: string;
  settings: BusinessSettings | null;
  loading: boolean;
  onRefresh: () => Promise<void>;
}

export function BusinessSettingsPanel({
  accessToken,
  settings,
  loading,
  onRefresh,
}: BusinessSettingsPanelProps) {
  const [businessName, setBusinessName] = useState('');
  const [businessEmail, setBusinessEmail] = useState('');
  const [businessPhone, setBusinessPhone] = useState('');
  const [businessAddress, setBusinessAddress] = useState('');
  const [slotIntervalMinutes, setSlotIntervalMinutes] = useState('30');
  const [bookingNoticeHours, setBookingNoticeHours] = useState('2');

  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (settings) {
      setBusinessName(settings.business_name || '');
      setBusinessEmail(settings.business_email || '');
      setBusinessPhone(settings.business_phone || '');
      setBusinessAddress(settings.business_address || '');
      setSlotIntervalMinutes(String(settings.slot_interval_minutes ?? 30));
      setBookingNoticeHours(String(settings.booking_notice_hours ?? 2));
    }
  }, [settings]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const interval = Number.parseInt(slotIntervalMinutes, 10);
    const notice = Number.parseInt(bookingNoticeHours, 10);

    if (!businessName.trim()) {
      setErrorMsg('Company Name is required.');
      return;
    }
    if (!Number.isFinite(interval) || interval < 15) {
      setErrorMsg('Booking Slot Interval must be at least 15 minutes.');
      return;
    }
    if (!Number.isFinite(notice) || notice < 0) {
      setErrorMsg('Booking Notice hours cannot be negative.');
      return;
    }

    setSaving(true);
    setSavedNotice(false);
    setErrorMsg(null);

    try {
      await adminApi.saveSettings(accessToken, {
        id: settings?.id,
        business_name: businessName.trim(),
        business_email: businessEmail.trim(),
        business_phone: businessPhone.trim(),
        business_address: businessAddress.trim(),
        slot_interval_minutes: interval,
        booking_notice_hours: notice,
      });

      await onRefresh();
      setSavedNotice(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to save business settings.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" />
        <span>Loading business settings...</span>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-3xl bg-white rounded-xl border border-slate-200 overflow-hidden"
    >
      <div className="px-4 py-4 sm:px-6 sm:py-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base sm:text-lg font-bold text-[#0B162C]">
            Business Settings
          </h2>
          <p className="text-xs text-slate-500">
            Company contact details and booking slot rules displayed across the
            public website.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 sm:px-5 sm:py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : savedNotice ? (
            <Check className="w-4 h-4" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          <span>{saving ? 'Saving...' : savedNotice ? 'Settings Saved' : 'Save Settings'}</span>
        </button>
      </div>

      <div className="p-4 sm:p-6 space-y-4 sm:space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          <div className="sm:col-span-2">
            <label
              htmlFor="settings-name"
              className="block text-sm font-medium text-[#0B162C] mb-1.5"
            >
              Company Name <span className="text-red-600">*</span>
            </label>
            <input
              id="settings-name"
              type="text"
              required
              value={businessName}
              onChange={(e) => {
                setSavedNotice(false);
                setBusinessName(e.target.value);
              }}
              placeholder="Buike Logistics"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg text-[#0B162C] focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>

          <div>
            <label
              htmlFor="settings-email"
              className="block text-sm font-medium text-[#0B162C] mb-1.5"
            >
              Business Email
            </label>
            <input
              id="settings-email"
              type="email"
              value={businessEmail}
              onChange={(e) => {
                setSavedNotice(false);
                setBusinessEmail(e.target.value);
              }}
              placeholder="dispatch@buikelogistics.com"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg text-[#0B162C] focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>

          <div>
            <label
              htmlFor="settings-phone"
              className="block text-sm font-medium text-[#0B162C] mb-1.5"
            >
              Business Phone
            </label>
            <input
              id="settings-phone"
              type="tel"
              value={businessPhone}
              onChange={(e) => {
                setSavedNotice(false);
                setBusinessPhone(e.target.value);
              }}
              placeholder="08137793889"
              className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg text-[#0B162C] focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="settings-address"
              className="block text-sm font-medium text-[#0B162C] mb-1.5"
            >
              Business Address
            </label>
            <input
              id="settings-address"
              type="text"
              value={businessAddress}
              onChange={(e) => {
                setSavedNotice(false);
                setBusinessAddress(e.target.value);
              }}
              placeholder="240 Commerce Way, Suite 120"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg text-[#0B162C] focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>

          <div>
            <label
              htmlFor="settings-interval"
              className="block text-sm font-medium text-[#0B162C] mb-1.5"
            >
              Booking Slot Interval (Minutes)
            </label>
            <input
              id="settings-interval"
              type="number"
              min={15}
              step={15}
              required
              value={slotIntervalMinutes}
              onChange={(e) => {
                setSavedNotice(false);
                setSlotIntervalMinutes(e.target.value);
              }}
              className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg text-[#0B162C] focus:outline-none focus:border-[#1D4ED8]"
            />
            <p className="text-xs text-slate-500 mt-1">
              Step size between start times for available collection windows.
            </p>
          </div>

          <div>
            <label
              htmlFor="settings-notice"
              className="block text-sm font-medium text-[#0B162C] mb-1.5"
            >
              Booking Notice (Hours)
            </label>
            <input
              id="settings-notice"
              type="number"
              min={0}
              step={1}
              required
              value={bookingNoticeHours}
              onChange={(e) => {
                setSavedNotice(false);
                setBookingNoticeHours(e.target.value);
              }}
              className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg text-[#0B162C] focus:outline-none focus:border-[#1D4ED8]"
            />
            <p className="text-xs text-slate-500 mt-1">
              Minimum lead time required before a customer can book a slot.
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {errorMsg}
          </div>
        )}
      </div>
    </form>
  );
}
