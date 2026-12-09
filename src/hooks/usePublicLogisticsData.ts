import { useCallback, useEffect, useState } from 'react';
import { publicApi } from '../lib/api';
import { subscribePublicRealtime } from '../lib/realtime';
import type {
  BlockedDate,
  BusinessHour,
  BusinessSettings,
  Service,
} from '../types/database';

interface PublicLogisticsState {
  configured: boolean;
  services: Service[];
  businessHours: BusinessHour[];
  blockedDates: BlockedDate[];
  settings: BusinessSettings | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

const PUBLIC_CATALOG_TABLES = new Set([
  'services',
  'business_hours',
  'blocked_dates',
  'business_settings',
  'reconnect',
]);

export function usePublicLogisticsData(
  options: { enabled?: boolean } = {}
): PublicLogisticsState {
  const { enabled = true } = options;
  const [configured, setConfigured] = useState<boolean>(true);
  const [services, setServices] = useState<Service[]>([]);
  const [businessHours, setBusinessHours] = useState<BusinessHour[]>([]);
  const [blockedDates, setBlockedDates] = useState<BlockedDate[]>([]);
  const [settings, setSettings] = useState<BusinessSettings | null>(null);
  const [loading, setLoading] = useState<boolean>(enabled);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true);
    }
    setError(null);

    try {
      const data = await publicApi.getLogistics();
      setConfigured(data.configured);
      setServices(data.services ?? []);
      setBusinessHours(data.businessHours ?? []);
      setBlockedDates(data.blockedDates ?? []);
      setSettings(data.settings ?? null);
    } catch (err) {
      if (!silent) {
        const message =
          err instanceof Error
            ? err.message
            : 'Failed to load logistics configuration.';
        setError(message);
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    loadData(false);
  }, [enabled, loadData]);

  useEffect(() => {
    if (!enabled) return;
    return subscribePublicRealtime((event) => {
      if (PUBLIC_CATALOG_TABLES.has(event.table)) {
        loadData(true);
      }
    });
  }, [enabled, loadData]);

  const refetch = useCallback(() => loadData(false), [loadData]);

  return {
    configured,
    services,
    businessHours,
    blockedDates,
    settings,
    loading,
    error,
    refetch,
  };
}
