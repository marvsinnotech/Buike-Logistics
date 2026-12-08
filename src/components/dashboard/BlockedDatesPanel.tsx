import { useState, type FormEvent } from 'react';
import { CalendarOff, Loader2, Plus, Trash2 } from 'lucide-react';
import { adminApi } from '../../lib/api';
import type { BlockedDate } from '../../types/database';
import { formatDateLong, formatDbDate } from '../../utils/scheduling';

interface BlockedDatesPanelProps {
  accessToken: string;
  blockedDates: BlockedDate[];
  loading: boolean;
  onRefresh: () => Promise<void>;
}

export function BlockedDatesPanel({
  accessToken,
  blockedDates,
  loading,
  onRefresh,
}: BlockedDatesPanelProps) {
  const todayStr = formatDbDate(new Date());
  const [dateInput, setDateInput] = useState(todayStr);
  const [reasonInput, setReasonInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const sortedDates = [...blockedDates].sort((a, b) =>
    a.blocked_date.localeCompare(b.blocked_date)
  );

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!dateInput) {
      setErrorMsg('Please select a date to block.');
      return;
    }

    if (blockedDates.some((b) => b.blocked_date === dateInput)) {
      setErrorMsg('This date is already blocked.');
      return;
    }

    setSubmitting(true);
    try {
      await adminApi.addBlockedDate(accessToken, {
        blocked_date: dateInput,
        reason: reasonInput.trim() || null,
      });

      setReasonInput('');
      await onRefresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to block selected date.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async (id: string) => {
    setDeletingId(id);
    setErrorMsg(null);
    try {
      await adminApi.removeBlockedDate(accessToken, id);
      await onRefresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to remove blocked date.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
      <form
        onSubmit={handleAdd}
        className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-4 sm:p-6 space-y-3.5 sm:space-y-4"
      >
        <div>
          <h2 className="font-display text-base sm:text-lg font-bold text-[#0B162C]">
            Block a Dispatch Date
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Prevent customers from booking collections on public holidays or
            fleet maintenance days.
          </p>
        </div>

        <div>
          <label
            htmlFor="blocked-date-input"
            className="block text-sm font-medium text-[#0B162C] mb-1.5"
          >
            Date <span className="text-red-600">*</span>
          </label>
          <input
            id="blocked-date-input"
            type="date"
            required
            value={dateInput}
            onChange={(e) => setDateInput(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg text-[#0B162C] focus:outline-none focus:border-[#1D4ED8]"
          />
        </div>

        <div>
          <label
            htmlFor="blocked-reason-input"
            className="block text-sm font-medium text-[#0B162C] mb-1.5"
          >
            Reason
          </label>
          <input
            id="blocked-reason-input"
            type="text"
            value={reasonInput}
            onChange={(e) => setReasonInput(e.target.value)}
            placeholder="e.g., Public Holiday or Fleet Inspection"
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg text-[#0B162C] placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8]"
          />
        </div>

        {errorMsg && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {errorMsg}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Plus className="w-4 h-4" />
          )}
          <span>{submitting ? 'Blocking Date...' : 'Add Blocked Date'}</span>
        </button>
      </form>

      <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-3.5 sm:px-6 sm:py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="font-display text-sm sm:text-base font-bold text-[#0B162C]">
              Scheduled Blocked Dates
            </h2>
            <p className="text-xs text-slate-500">
              {sortedDates.length} {sortedDates.length === 1 ? 'date' : 'dates'}{' '}
              currently blocked
            </p>
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" />
            <span>Loading blocked dates...</span>
          </div>
        ) : sortedDates.length === 0 ? (
          <div className="p-8 sm:p-12 text-center space-y-2">
            <CalendarOff className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="font-display font-semibold text-[#0B162C]">
              No blocked dates configured
            </p>
            <p className="text-xs text-slate-500">
              All open weekdays remain bookable according to Business Hours.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {sortedDates.map((item) => (
              <div
                key={item.id}
                className="px-4 py-3 sm:px-6 sm:py-4 flex items-center justify-between gap-3 sm:gap-4 hover:bg-[#F6F8FB]"
              >
                <div>
                  <p className="font-mono text-sm font-semibold text-[#0B162C] tabular-nums">
                    {formatDateLong(item.blocked_date)}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {item.reason || 'No reason specified'}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={deletingId === item.id}
                  onClick={() => handleRemove(item.id)}
                  aria-label={`Remove blocked date ${item.blocked_date}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
