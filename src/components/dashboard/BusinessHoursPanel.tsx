import { useEffect, useState } from 'react';
import { Check, Loader2, Save } from 'lucide-react';
import { adminApi } from '../../lib/api';
import type { BusinessHour } from '../../types/database';
import { WEEKDAY_NAMES } from '../../utils/scheduling';

interface BusinessHoursPanelProps {
  accessToken: string;
  businessHours: BusinessHour[];
  loading: boolean;
  onRefresh: () => Promise<void>;
}

interface EditableHourRow {
  id: string | null;
  weekday: number;
  is_open: boolean;
  start_time: string;
  end_time: string;
}

const DISPLAY_ORDER = [1, 2, 3, 4, 5, 6, 0]; // Monday -> Sunday

function normalizeTimeInput(
  timeStr: string | null | undefined,
  fallback: string = '09:00'
): string {
  if (typeof timeStr !== 'string' || !timeStr.includes(':')) {
    return fallback;
  }
  const parts = timeStr.split(':');
  const hh = String(parts[0] ?? '09').padStart(2, '0');
  const mm = String(parts[1] ?? '00').padStart(2, '0');
  if (!/^\d{2}$/.test(hh) || !/^\d{2}$/.test(mm)) {
    return fallback;
  }
  return `${hh}:${mm}`;
}

export function BusinessHoursPanel({
  accessToken,
  businessHours,
  loading,
  onRefresh,
}: BusinessHoursPanelProps) {
  const [rows, setRows] = useState<EditableHourRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const safeHours = Array.isArray(businessHours) ? businessHours : [];
    const mapped = DISPLAY_ORDER.map((weekday) => {
      const existing = safeHours.find((h) => h.weekday === weekday);
      if (existing) {
        return {
          id: existing.id,
          weekday,
          is_open: Boolean(existing.is_open),
          start_time: normalizeTimeInput(existing.start_time, '08:00'),
          end_time: normalizeTimeInput(existing.end_time, '18:00'),
        };
      }
      return {
        id: null,
        weekday,
        is_open: weekday >= 1 && weekday <= 5,
        start_time: '08:00',
        end_time: '18:00',
      };
    });
    setRows(mapped);
  }, [businessHours]);

  const updateRow = (weekday: number, patch: Partial<EditableHourRow>) => {
    setSavedNotice(false);
    setRows((prev) =>
      prev.map((row) => (row.weekday === weekday ? { ...row, ...patch } : row))
    );
  };

  const handleSaveAll = async () => {
    setErrorMsg(null);
    setSavedNotice(false);

    for (const row of rows) {
      if (row.is_open && row.end_time <= row.start_time) {
        setErrorMsg(
          `Closing time must be after opening time for ${WEEKDAY_NAMES[row.weekday]}.`
        );
        return;
      }
    }

    setSaving(true);
    try {
      await adminApi.saveBusinessHours(
        accessToken,
        rows.map((row) => {
          const safeStart = normalizeTimeInput(row.start_time, '08:00');
          const safeEnd = normalizeTimeInput(row.end_time, '18:00');
          return {
            id: row.id,
            weekday: row.weekday,
            is_open: row.is_open,
            start_time: `${safeStart}:00`,
            end_time: `${safeEnd}:00`,
          };
        })
      );

      await onRefresh();
      setSavedNotice(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to save business hours.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" />
        <span>Loading operating schedule...</span>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div>
          <h2 className="font-display text-base sm:text-lg font-bold text-[#0B162C]">
            Weekly Operating Hours
          </h2>
          <p className="text-xs text-slate-500">
            Configure open collection days and dispatch windows. Updates take
            effect immediately in the public booking flow.
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={handleSaveAll}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : savedNotice ? (
            <Check className="w-4 h-4" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          <span>
            {saving ? 'Saving...' : savedNotice ? 'Hours Saved' : 'Save Weekly Hours'}
          </span>
        </button>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-200 overflow-hidden">
        {rows.map((row) => (
          <div
            key={row.weekday}
            className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4"
          >
            <div className="flex items-center justify-between md:w-56">
              <span className="font-display text-sm sm:text-base font-bold text-[#0B162C]">
                {WEEKDAY_NAMES[row.weekday]}
              </span>

              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={row.is_open}
                  onChange={(e) =>
                    updateRow(row.weekday, { is_open: e.target.checked })
                  }
                  className="w-4 h-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
                />
                <span
                  className={`text-xs font-semibold ${
                    row.is_open ? 'text-emerald-700' : 'text-slate-500'
                  }`}
                >
                  {row.is_open ? 'Open' : 'Closed'}
                </span>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <label
                  htmlFor={`start-${row.weekday}`}
                  className="text-xs font-medium text-slate-500"
                >
                  Opens
                </label>
                <input
                  id={`start-${row.weekday}`}
                  type="time"
                  disabled={!row.is_open}
                  value={row.start_time}
                  onChange={(e) =>
                    updateRow(row.weekday, { start_time: e.target.value })
                  }
                  className="px-2.5 py-1.5 sm:px-3 sm:py-2 text-xs sm:text-sm font-mono border border-slate-300 rounded-lg text-[#0B162C] disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <span className="text-slate-400 text-xs">to</span>

              <div className="flex items-center gap-1.5 sm:gap-2">
                <label
                  htmlFor={`end-${row.weekday}`}
                  className="text-xs font-medium text-slate-500"
                >
                  Closes
                </label>
                <input
                  id={`end-${row.weekday}`}
                  type="time"
                  disabled={!row.is_open}
                  value={row.end_time}
                  onChange={(e) =>
                    updateRow(row.weekday, { end_time: e.target.value })
                  }
                  className="px-2.5 py-1.5 sm:px-3 sm:py-2 text-xs sm:text-sm font-mono border border-slate-300 rounded-lg text-[#0B162C] disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
