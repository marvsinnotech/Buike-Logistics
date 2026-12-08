import { useCallback, useEffect, useState } from 'react';
import {
  CalendarOff,
  Clock,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  RefreshCw,
  Settings,
  Truck,
  X,
} from 'lucide-react';
import { adminApi } from '../../lib/api';
import { subscribeAuthenticatedRealtime } from '../../lib/realtime';
import type {
  Appointment,
  AuthUser,
  BlockedDate,
  BusinessHour,
  BusinessSettings,
  Service,
} from '../../types/database';
import { BlockedDatesPanel } from './BlockedDatesPanel';
import { BookingsPanel } from './BookingsPanel';
import { BusinessHoursPanel } from './BusinessHoursPanel';
import { BusinessSettingsPanel } from './BusinessSettingsPanel';
import { OverviewPanel } from './OverviewPanel';
import { ServicesPanel } from './ServicesPanel';

export type AdminTab =
  | 'overview'
  | 'bookings'
  | 'services'
  | 'hours'
  | 'blocked'
  | 'settings';

interface AdminDashboardProps {
  user: AuthUser;
  accessToken: string;
  onSignOut: () => Promise<void>;
  onNavigateHome: () => void;
  onPublicDataMutated: () => Promise<void>;
}

const NAV_ITEMS: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'bookings', label: 'Delivery Bookings', icon: Truck },
  { id: 'services', label: 'Services', icon: Package },
  { id: 'hours', label: 'Business Hours', icon: Clock },
  { id: 'blocked', label: 'Blocked Dates', icon: CalendarOff },
  { id: 'settings', label: 'Business Settings', icon: Settings },
];

export function AdminDashboard({
  user,
  accessToken,
  onSignOut,
  onNavigateHome,
  onPublicDataMutated,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [businessHours, setBusinessHours] = useState<BusinessHour[]>([]);
  const [blockedDates, setBlockedDates] = useState<BlockedDate[]>([]);
  const [settings, setSettings] = useState<BusinessSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<Appointment | null>(null);

  const fetchAllAdminData = useCallback(
    async (silent = false) => {
      if (!silent) {
        setLoading(true);
      }
      setError(null);

      try {
        const res = await adminApi.getDashboard(accessToken);
        const nextAppointments = res.appointments ?? [];
        setAppointments(nextAppointments);
        setServices(res.services ?? []);
        setBusinessHours(res.businessHours ?? []);
        setBlockedDates(res.blockedDates ?? []);
        setSettings(res.settings ?? null);
        setSelectedBooking((prev) =>
          prev ? nextAppointments.find((a) => a.id === prev.id) ?? null : null
        );
      } catch (err) {
        if (!silent) {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to load dashboard data.'
          );
        }
      } finally {
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [accessToken]
  );

  useEffect(() => {
    fetchAllAdminData(false);
    return subscribeAuthenticatedRealtime(
      '/api/realtime/admin',
      accessToken,
      () => {
        fetchAllAdminData(true);
        onPublicDataMutated();
      }
    );
  }, [fetchAllAdminData, accessToken, onPublicDataMutated]);

  const handleDataRefresh = useCallback(async () => {
    await Promise.all([fetchAllAdminData(false), onPublicDataMutated()]);
  }, [fetchAllAdminData, onPublicDataMutated]);

  const companyName = settings?.business_name || 'Buike Logistics';
  const activeNav = NAV_ITEMS.find((n) => n.id === activeTab)!;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0B162C] text-white">
      <div className="px-6 py-5 border-b border-white/10">
        <p className="font-display text-lg font-bold tracking-tight text-white">
          {companyName}
        </p>
        <p className="text-xs text-[#93C5FD] mt-0.5">Dispatch Admin Console</p>
      </div>

      <nav aria-label="Admin Navigation" className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#1D4ED8] text-white'
                  : 'text-slate-300 hover:bg-white/8 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-2">
        <div className="px-2 pb-2">
          <p className="text-[11px] text-slate-400">Signed in</p>
          <p className="text-xs font-mono text-slate-200 truncate">{user.email}</p>
        </div>

        <button
          type="button"
          onClick={onNavigateHome}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-200 hover:text-white hover:bg-white/8 rounded-lg transition-colors cursor-pointer"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>View Public Website</span>
        </button>

        <button
          type="button"
          onClick={onSignOut}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-red-300 hover:text-red-200 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F8FB] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[260px] shrink-0 border-r border-slate-800 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#060D1A]/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-full h-full z-10 shadow-2xl">
            <button
              type="button"
              aria-label="Close navigation drawer"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-4 right-4 p-2 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-8 h-14 sm:h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open admin menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline">Admin</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <h1 className="font-display font-bold text-[#0B162C] truncate">
                {activeNav.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleDataRefresh}
              disabled={loading}
              className="inline-flex items-center gap-2 px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs font-semibold text-[#0B162C] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-3.5 sm:p-8 max-w-7xl w-full mx-auto">
          {error && (
            <div className="mb-4 sm:mb-6 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700">
              {error}
            </div>
          )}

          {activeTab === 'overview' && (
            <OverviewPanel
              appointments={appointments}
              services={services}
              loading={loading}
              onNavigateTab={(tab) => setActiveTab(tab)}
              onInspectBooking={(booking) => {
                setSelectedBooking(booking);
                setActiveTab('bookings');
              }}
            />
          )}

          {activeTab === 'bookings' && (
            <BookingsPanel
              accessToken={accessToken}
              appointments={appointments}
              services={services}
              loading={loading}
              selectedBooking={selectedBooking}
              onSelectBooking={setSelectedBooking}
              onRefresh={handleDataRefresh}
            />
          )}

          {activeTab === 'services' && (
            <ServicesPanel
              accessToken={accessToken}
              services={services}
              loading={loading}
              onRefresh={handleDataRefresh}
            />
          )}

          {activeTab === 'hours' && (
            <BusinessHoursPanel
              accessToken={accessToken}
              businessHours={businessHours}
              loading={loading}
              onRefresh={handleDataRefresh}
            />
          )}

          {activeTab === 'blocked' && (
            <BlockedDatesPanel
              accessToken={accessToken}
              blockedDates={blockedDates}
              loading={loading}
              onRefresh={handleDataRefresh}
            />
          )}

          {activeTab === 'settings' && (
            <BusinessSettingsPanel
              accessToken={accessToken}
              settings={settings}
              loading={loading}
              onRefresh={handleDataRefresh}
            />
          )}
        </main>
      </div>
    </div>
  );
}
