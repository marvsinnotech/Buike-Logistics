import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogOut,
  Package,
  RefreshCw,
  Search,
  Truck,
  UserPlus,
  X,
  XCircle,
} from 'lucide-react';
import { PageCrossLinks } from '../components/PageCrossLinks';
import { PageHeader } from '../components/PageHeader';
import { useCustomerAuth } from '../hooks/useCustomerAuth';
import { customerApi } from '../lib/api';
import { subscribeAuthenticatedRealtime } from '../lib/realtime';
import type { Appointment, AppointmentStatus, Service } from '../types/database';
import type { AppRoute } from '../types/navigation';
import {
  formatCurrency,
  formatDateLong,
  formatDateShort,
  formatTimeStringDisplay,
} from '../utils/scheduling';

interface CustomerPortalProps {
  businessName: string;
  onNavigate: (route: AppRoute) => void;
}

type AuthMode = 'signin' | 'register';
type ShipmentFilter = 'all' | AppointmentStatus;

function getTrackingCode(id: string): string {
  return `BL-${id.replace(/-/g, '').slice(0, 8).toUpperCase()}`;
}

function getMilestoneProgress(status: string): number {
  const normalized = status.toLowerCase();
  if (normalized === 'completed') return 4;
  if (normalized === 'confirmed') return 3;
  if (normalized === 'pending') return 1;
  return 0; // cancelled
}

function ShipmentStatusLabel({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  if (normalized === 'confirmed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8]">
        <Truck className="w-3.5 h-3.5 shrink-0" />
        <span>Confirmed · Active</span>
      </span>
    );
  }
  if (normalized === 'completed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>Delivered</span>
      </span>
    );
  }
  if (normalized === 'cancelled') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
        <XCircle className="w-3.5 h-3.5 shrink-0" />
        <span>Cancelled</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
      <Clock className="w-3.5 h-3.5 shrink-0" />
      <span>Pending Review</span>
    </span>
  );
}

export function CustomerPortal({ businessName, onNavigate }: CustomerPortalProps) {
  const {
    user,
    accessToken,
    isConfigured,
    loading: authLoading,
    authError,
    signIn,
    register,
    signOut,
  } = useCustomerAuth();

  const [authMode, setAuthMode] = useState<AuthMode>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submittingAuth, setSubmittingAuth] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [verificationNotice, setVerificationNotice] = useState<string | null>(null);

  const [shipments, setShipments] = useState<Appointment[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loadingShipments, setLoadingShipments] = useState(false);
  const [shipmentsError, setShipmentsError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<ShipmentFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedShipment, setSelectedShipment] = useState<Appointment | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchShipments = useCallback(
    async (silent = false) => {
      if (!accessToken) return;
      if (!silent) {
        setLoadingShipments(true);
      }
      setShipmentsError(null);
      try {
        const res = await customerApi.getShipments(accessToken);
        const nextShipments = res.shipments ?? [];
        setShipments(nextShipments);
        setServices(res.services ?? []);
        setSelectedShipment((prev) =>
          prev ? nextShipments.find((s) => s.id === prev.id) ?? null : null
        );
      } catch (err) {
        if (!silent) {
          setShipmentsError(
            err instanceof Error
              ? err.message
              : 'Unable to load your shipments right now.'
          );
        }
      } finally {
        if (!silent) {
          setLoadingShipments(false);
        }
      }
    },
    [accessToken]
  );

  useEffect(() => {
    if (user && accessToken) {
      fetchShipments(false);
      return subscribeAuthenticatedRealtime(
        '/api/realtime/customer',
        accessToken,
        () => {
          fetchShipments(true);
        }
      );
    } else {
      setShipments([]);
      setSelectedShipment(null);
    }
  }, [user, accessToken, fetchShipments]);

  const serviceMap = useMemo(() => {
    const map = new Map<string, Service>();
    for (const s of services) {
      map.set(s.id, s);
    }
    return map;
  }, [services]);

  const stats = useMemo(() => {
    const total = shipments.length;
    const pending = shipments.filter((s) => s.status.toLowerCase() === 'pending').length;
    const active = shipments.filter((s) => s.status.toLowerCase() === 'confirmed').length;
    const delivered = shipments.filter(
      (s) => s.status.toLowerCase() === 'completed'
    ).length;
    return { total, pending, active, delivered };
  }, [shipments]);

  const filteredShipments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return shipments.filter((item) => {
      if (statusFilter !== 'all' && item.status.toLowerCase() !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const code = getTrackingCode(item.id).toLowerCase();
      const serviceName = (serviceMap.get(item.service_id)?.name || '').toLowerCase();
      return (
        code.includes(q) ||
        serviceName.includes(q) ||
        (item.notes || '').toLowerCase().includes(q) ||
        item.appointment_date.includes(q)
      );
    });
  }, [shipments, statusFilter, searchQuery, serviceMap]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setVerificationNotice(null);

    if (!email.trim() || !password) {
      setFormError('Please enter your email address and password.');
      return;
    }

    if (authMode === 'register') {
      if (fullName.trim().length < 2) {
        setFormError('Please enter your full name.');
        return;
      }
      if (password.length < 8) {
        setFormError('Password must be at least 8 characters long.');
        return;
      }
    }

    setSubmittingAuth(true);
    try {
      if (authMode === 'signin') {
        const { error } = await signIn(email, password);
        if (error) setFormError(error);
      } else {
        const res = await register(fullName, email, password);
        if (res.error) {
          setFormError(res.error);
        } else if (res.requiresEmailVerification) {
          setVerificationNotice(
            res.message ||
              'Account created. Check your inbox to verify your email, then sign in.'
          );
          setAuthMode('signin');
          setPassword('');
        }
      }
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleCopyTracking = async (id: string) => {
    const code = getTrackingCode(id);
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  const filterTabs: { id: ShipmentFilter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'pending', label: 'Pending' },
    { id: 'confirmed', label: 'Active' },
    { id: 'completed', label: 'Delivered' },
    { id: 'cancelled', label: 'Cancelled' },
  ];

  const selectedService = selectedShipment
    ? serviceMap.get(selectedShipment.service_id)
    : undefined;

  return (
    <>
      <PageHeader
        eyebrow="Customer Portal"
        title={
          user ? 'Your Shipments & Product Tracking' : 'Customer Login & Order Tracking'
        }
        description={
          user
            ? 'Monitor scheduled collections, active dispatches, and completed deliveries tied to your account email.'
            : `Sign in or create a ${businessName} customer account with your booking email to track your products in real time.`
        }
        currentLabel="Track Order"
        onNavigate={onNavigate}
      />

      <section className="py-8 sm:py-14 bg-[#F6F8FB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {authLoading ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-7 h-7 animate-spin text-[#1D4ED8]" />
              <p className="text-sm font-medium text-slate-600">
                Checking your customer session...
              </p>
            </div>
          ) : !user ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-stretch">
              {/* Left Guidance Panel */}
              <div className="lg:col-span-5 rounded-2xl bg-[#0B162C] text-white p-5 sm:p-8 flex flex-col justify-between gap-6 border border-slate-800">
                <div className="space-y-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#FB923C]">
                    Real-Time Visibility
                  </p>
                  <h2 className="font-display text-xl sm:text-2xl font-bold leading-snug text-white [text-wrap:balance]">
                    Track every scheduled parcel and delivery milestone in one place
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    Use the same email address you entered when booking a delivery. All
                    bookings matching your verified account appear automatically.
                  </p>

                  <ol className="space-y-3 pt-2 border-t border-white/10 text-xs sm:text-sm text-slate-200">
                    <li className="flex items-start gap-2.5">
                      <span className="font-mono text-xs font-bold text-[#FB923C] mt-0.5 tabular-nums">
                        01
                      </span>
                      <span>
                        Sign in or register using your booking email address.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="font-mono text-xs font-bold text-[#60A5FA] mt-0.5 tabular-nums">
                        02
                      </span>
                      <span>
                        Review live dispatch confirmation, collection window, and rate.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="font-mono text-xs font-bold text-[#FB923C] mt-0.5 tabular-nums">
                        03
                      </span>
                      <span>
                        Follow each product through confirmation, transit, and delivery.
                      </span>
                    </li>
                  </ol>
                </div>

                <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-slate-300">
                    Need to schedule a new shipment?
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('/book')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Book a Delivery</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Right Auth Card */}
              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-8 flex flex-col justify-center">
                <div className="max-w-lg w-full mx-auto space-y-5">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div>
                      <h2 className="font-display text-lg sm:text-2xl font-bold text-[#0B162C]">
                        {authMode === 'signin'
                          ? 'Sign In to Track Products'
                          : 'Create Customer Account'}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                        {authMode === 'signin'
                          ? 'Enter your credentials to view your shipments.'
                          : 'Register with your booking email to link your orders.'}
                      </p>
                    </div>

                    <div
                      role="tablist"
                      aria-label="Customer authentication mode"
                      className="inline-flex items-center gap-1 p-1 bg-[#F6F8FB] rounded-lg border border-slate-200"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={authMode === 'signin'}
                        onClick={() => {
                          setAuthMode('signin');
                          setFormError(null);
                        }}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          authMode === 'signin'
                            ? 'bg-[#0B162C] text-white shadow-sm'
                            : 'text-slate-600 hover:text-[#0B162C]'
                        }`}
                      >
                        Sign In
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={authMode === 'register'}
                        onClick={() => {
                          setAuthMode('register');
                          setFormError(null);
                          setVerificationNotice(null);
                        }}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          authMode === 'register'
                            ? 'bg-[#0B162C] text-white shadow-sm'
                            : 'text-slate-600 hover:text-[#0B162C]'
                        }`}
                      >
                        Create Account
                      </button>
                    </div>
                  </div>

                  {!isConfigured && (
                    <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 leading-relaxed">
                      Customer portal authentication requires server database
                      credentials to be configured.
                    </div>
                  )}

                  {verificationNotice && (
                    <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs sm:text-sm text-emerald-800 flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600" />
                      <span>{verificationNotice}</span>
                    </div>
                  )}

                  <form onSubmit={handleAuthSubmit} className="space-y-4">
                    {authMode === 'register' && (
                      <div>
                        <label
                          htmlFor="customer-full-name"
                          className="block text-xs sm:text-sm font-medium text-[#0B162C] mb-1.5"
                        >
                          Full Name <span className="text-red-600">*</span>
                        </label>
                        <input
                          id="customer-full-name"
                          type="text"
                          autoComplete="name"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="e.g., Jordan Vance"
                          className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#0B162C] placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                        />
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="customer-email"
                        className="block text-xs sm:text-sm font-medium text-[#0B162C] mb-1.5"
                      >
                        Email Address <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="customer-email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@company.com"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#0B162C] placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="customer-password"
                        className="block text-xs sm:text-sm font-medium text-[#0B162C] mb-1.5"
                      >
                        Password <span className="text-red-600">*</span>
                      </label>
                      <div className="relative">
                        <input
                          id="customer-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete={
                            authMode === 'signin' ? 'current-password' : 'new-password'
                          }
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={
                            authMode === 'signin'
                              ? 'Enter your password'
                              : 'Minimum 8 characters'
                          }
                          className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#0B162C] placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                        />
                        <button
                          type="button"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {(formError || authError) && (
                      <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                        <span>{formError || authError}</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submittingAuth || !isConfigured}
                      className="w-full py-2.5 sm:py-3 px-4 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {submittingAuth ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : authMode === 'signin' ? (
                        <Lock className="w-4 h-4" />
                      ) : (
                        <UserPlus className="w-4 h-4" />
                      )}
                      <span>
                        {submittingAuth
                          ? authMode === 'signin'
                            ? 'Signing In...'
                            : 'Creating Account...'
                          : authMode === 'signin'
                            ? 'Sign In to Tracking Portal'
                            : 'Create Account & View Orders'}
                      </span>
                    </button>
                  </form>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4 sm:space-y-6">
              {/* Authenticated Customer Account Bar */}
              <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#1D4ED8]">
                    Signed-In Customer
                  </p>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-0.5">
                    <h2 className="font-display text-base sm:text-lg font-bold text-[#0B162C] truncate">
                      {user.fullName || user.email}
                    </h2>
                    {user.fullName && user.email && (
                      <span className="text-xs font-mono text-slate-500 truncate">
                        {user.email}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => fetchShipments(false)}
                    disabled={loadingShipments}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0B162C] bg-[#F6F8FB] hover:bg-slate-200/70 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${loadingShipments ? 'animate-spin' : ''}`}
                    />
                    <span>Refresh</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('/book')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Book Delivery</span>
                  </button>

                  <button
                    type="button"
                    onClick={signOut}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>

              {/* 4-Card Summary Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-5">
                  <p className="text-xs text-slate-500">Total Shipments</p>
                  <p className="font-mono text-xl sm:text-2xl font-bold text-[#0B162C] mt-1 tabular-nums">
                    {stats.total}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-5">
                  <p className="text-xs text-slate-500">Pending Review</p>
                  <p className="font-mono text-xl sm:text-2xl font-bold text-amber-700 mt-1 tabular-nums">
                    {stats.pending}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-5">
                  <p className="text-xs text-slate-500">Active / Confirmed</p>
                  <p className="font-mono text-xl sm:text-2xl font-bold text-[#1D4ED8] mt-1 tabular-nums">
                    {stats.active}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-5">
                  <p className="text-xs text-slate-500">Delivered</p>
                  <p className="font-mono text-xl sm:text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
                    {stats.delivered}
                  </p>
                </div>
              </div>

              {/* Filter & Search Bar */}
              <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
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
                    placeholder="Search tracking ID, service, notes..."
                    className="w-full pl-9 pr-4 py-2 text-sm bg-[#F6F8FB] border border-slate-200 rounded-lg text-[#0B162C] placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#1D4ED8]"
                  />
                </div>
              </div>

              {shipmentsError && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700 flex items-center justify-between gap-3">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>{shipmentsError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => fetchShipments(false)}
                    className="px-3 py-1.5 text-xs font-semibold bg-white border border-red-200 rounded-md hover:bg-red-100 cursor-pointer shrink-0"
                  >
                    Retry
                  </button>
                </div>
              )}

              {/* Shipments List */}
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                {loadingShipments ? (
                  <div className="p-10 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" />
                    <span>Loading your tracked shipments...</span>
                  </div>
                ) : shipments.length === 0 ? (
                  <div className="p-8 sm:p-12 text-center space-y-3">
                    <Package className="w-9 h-9 text-slate-300 mx-auto" />
                    <h3 className="font-display text-base sm:text-lg font-bold text-[#0B162C]">
                      No shipments found for {user.email}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
                      Any delivery booked with your account email address will appear
                      here with live dispatch milestones and tracking updates.
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate('/book')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer"
                    >
                      <span>Schedule a Delivery</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                ) : filteredShipments.length === 0 ? (
                  <div className="p-10 text-center space-y-2">
                    <p className="font-display font-semibold text-[#0B162C]">
                      No matching shipments
                    </p>
                    <p className="text-xs sm:text-sm text-slate-500">
                      Try clearing your search query or switching status filters.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Desktop Table */}
                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 bg-[#F6F8FB] text-xs font-semibold text-slate-500">
                            <th className="py-3 px-4">Tracking ID</th>
                            <th className="py-3 px-4">Service & Rate</th>
                            <th className="py-3 px-4">Collection Schedule</th>
                            <th className="py-3 px-4">Progress</th>
                            <th className="py-3 px-4">Status</th>
                            <th className="py-3 px-4 text-right">Details</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-sm">
                          {filteredShipments.map((item) => {
                            const service = serviceMap.get(item.service_id);
                            const code = getTrackingCode(item.id);
                            const stepCount = getMilestoneProgress(item.status);
                            const isCancelled =
                              item.status.toLowerCase() === 'cancelled';

                            return (
                              <tr
                                key={item.id}
                                className="hover:bg-[#F6F8FB]/70 transition-colors"
                              >
                                <td className="py-3.5 px-4">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-mono text-xs font-bold text-[#0B162C] tabular-nums">
                                      {code}
                                    </span>
                                    <button
                                      type="button"
                                      aria-label={`Copy tracking code ${code}`}
                                      onClick={() => handleCopyTracking(item.id)}
                                      className="p-1 text-slate-400 hover:text-[#1D4ED8] rounded cursor-pointer"
                                    >
                                      {copiedId === item.id ? (
                                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                                      ) : (
                                        <Copy className="w-3.5 h-3.5" />
                                      )}
                                    </button>
                                  </div>
                                </td>
                                <td className="py-3.5 px-4">
                                  <p className="font-semibold text-[#0B162C]">
                                    {service?.name || 'Courier Delivery'}
                                  </p>
                                  {service && (
                                    <p className="font-mono text-xs text-slate-500 tabular-nums">
                                      {formatCurrency(Number(service.price))}
                                    </p>
                                  )}
                                </td>
                                <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-slate-700">
                                  <span className="block font-semibold text-[#0B162C]">
                                    {formatDateShort(item.appointment_date)}
                                  </span>
                                  <span className="text-slate-500">
                                    {formatTimeStringDisplay(item.start_time)} –{' '}
                                    {formatTimeStringDisplay(item.end_time)}
                                  </span>
                                </td>
                                <td className="py-3.5 px-4 w-40">
                                  <div
                                    aria-label={`Shipment milestone ${stepCount} of 4`}
                                    className="grid grid-cols-4 gap-1"
                                  >
                                    {[1, 2, 3, 4].map((stage) => (
                                      <span
                                        key={stage}
                                        className={`h-1.5 rounded-full ${
                                          isCancelled
                                            ? 'bg-slate-200'
                                            : stage <= stepCount
                                              ? stepCount === 4
                                                ? 'bg-emerald-600'
                                                : 'bg-[#2563EB]'
                                              : 'bg-slate-200'
                                        }`}
                                      />
                                    ))}
                                  </div>
                                </td>
                                <td className="py-3.5 px-4">
                                  <ShipmentStatusLabel status={item.status} />
                                </td>
                                <td className="py-3.5 px-4 text-right">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedShipment(item)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B162C] bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>Track</span>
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
                      {filteredShipments.map((item) => {
                        const service = serviceMap.get(item.service_id);
                        const code = getTrackingCode(item.id);
                        const stepCount = getMilestoneProgress(item.status);
                        const isCancelled = item.status.toLowerCase() === 'cancelled';

                        return (
                          <div key={item.id} className="p-4 space-y-3">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <span className="font-mono text-xs font-bold text-[#1D4ED8] tabular-nums">
                                    {code}
                                  </span>
                                  <button
                                    type="button"
                                    aria-label={`Copy tracking code ${code}`}
                                    onClick={() => handleCopyTracking(item.id)}
                                    className="p-1 text-slate-400 hover:text-[#1D4ED8]"
                                  >
                                    {copiedId === item.id ? (
                                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                                    ) : (
                                      <Copy className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                </div>
                                <p className="font-display text-sm font-bold text-[#0B162C]">
                                  {service?.name || 'Courier Delivery'}
                                </p>
                              </div>
                              <ShipmentStatusLabel status={item.status} />
                            </div>

                            <div className="grid grid-cols-4 gap-1">
                              {[1, 2, 3, 4].map((stage) => (
                                <span
                                  key={stage}
                                  className={`h-1.5 rounded-full ${
                                    isCancelled
                                      ? 'bg-slate-200'
                                      : stage <= stepCount
                                        ? stepCount === 4
                                          ? 'bg-emerald-600'
                                          : 'bg-[#2563EB]'
                                        : 'bg-slate-200'
                                  }`}
                                />
                              ))}
                            </div>

                            <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
                              <span className="font-mono tabular-nums">
                                {formatDateShort(item.appointment_date)} ·{' '}
                                {formatTimeStringDisplay(item.start_time)}
                              </span>
                              <button
                                type="button"
                                onClick={() => setSelectedShipment(item)}
                                className="px-3 py-1.5 text-xs font-semibold text-[#0B162C] bg-slate-100 hover:bg-slate-200 rounded-md whitespace-nowrap cursor-pointer"
                              >
                                Track Details
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Shipment Milestone Tracking Modal */}
      {selectedShipment && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="shipment-tracking-title"
          className="fixed inset-0 z-50 bg-[#060D1A]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
          onClick={() => setSelectedShipment(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full max-h-[90svh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3.5 sm:px-6 sm:py-4 bg-[#0B162C] text-white flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] sm:text-xs font-mono text-[#93C5FD] tabular-nums">
                  {getTrackingCode(selectedShipment.id)}
                </p>
                <h3
                  id="shipment-tracking-title"
                  className="font-display text-base sm:text-lg font-bold"
                >
                  {selectedService?.name || 'Delivery Shipment'}
                </h3>
              </div>

              <button
                type="button"
                aria-label="Close tracking modal"
                onClick={() => setSelectedShipment(null)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-5">
              {/* Status & Rate */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                <div>
                  <p className="text-xs text-slate-500 mb-1">Current Status</p>
                  <ShipmentStatusLabel status={selectedShipment.status} />
                </div>
                {selectedService && (
                  <div className="text-right">
                    <p className="text-xs text-slate-500 mb-1">Service Rate</p>
                    <p className="font-mono text-sm font-bold text-[#0B162C] tabular-nums">
                      {formatCurrency(Number(selectedService.price))}
                    </p>
                  </div>
                )}
              </div>

              {/* Milestone Timeline */}
              <div>
                <p className="text-xs font-semibold text-slate-600 mb-3">
                  Delivery Milestones
                </p>
                {selectedShipment.status.toLowerCase() === 'cancelled' ? (
                  <div className="p-3.5 rounded-lg bg-slate-100 border border-slate-200 text-xs sm:text-sm text-slate-700 flex items-start gap-2.5">
                    <XCircle className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                    <span>
                      This delivery booking was marked as cancelled. Schedule a new
                      collection anytime.
                    </span>
                  </div>
                ) : (
                  <ol className="space-y-3">
                    {[
                      {
                        step: 1,
                        title: 'Booking Received',
                        detail: 'Shipment request logged with our dispatch desk.',
                      },
                      {
                        step: 2,
                        title: 'Dispatch Confirmed',
                        detail:
                          'Collection slot verified and assigned to courier route.',
                      },
                      {
                        step: 3,
                        title: 'Collection & Transit',
                        detail: `${formatDateShort(selectedShipment.appointment_date)} · ${formatTimeStringDisplay(selectedShipment.start_time)} – ${formatTimeStringDisplay(selectedShipment.end_time)}`,
                      },
                      {
                        step: 4,
                        title: 'Delivered',
                        detail: 'Package handoff completed at destination.',
                      },
                    ].map((milestone) => {
                      const currentStep = getMilestoneProgress(
                        selectedShipment.status
                      );
                      const reached = milestone.step <= currentStep;
                      return (
                        <li
                          key={milestone.step}
                          className="flex items-start gap-3 text-xs sm:text-sm"
                        >
                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 font-mono text-[11px] font-bold tabular-nums mt-0.5 ${
                              reached
                                ? currentStep === 4
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-[#1D4ED8] text-white'
                                : 'bg-slate-100 text-slate-400 border border-slate-200'
                            }`}
                          >
                            {reached ? '✓' : milestone.step}
                          </span>
                          <div>
                            <p
                              className={`font-semibold ${
                                reached ? 'text-[#0B162C]' : 'text-slate-400'
                              }`}
                            >
                              {milestone.title}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {milestone.detail}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>

              {/* Collection Window & Contact */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-4 border-t border-slate-200">
                <div>
                  <p className="text-xs text-slate-500 mb-0.5">Collection Date</p>
                  <p className="text-sm font-semibold text-[#0B162C]">
                    {formatDateLong(selectedShipment.appointment_date)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-0.5">Window</p>
                  <p className="font-mono text-sm font-semibold text-[#1D4ED8] tabular-nums">
                    {formatTimeStringDisplay(selectedShipment.start_time)} –{' '}
                    {formatTimeStringDisplay(selectedShipment.end_time)}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs text-slate-500 mb-1">
                  Package & Delivery Instructions
                </p>
                <div className="p-3 rounded-lg bg-[#F6F8FB] border border-slate-200 text-xs sm:text-sm text-slate-700 whitespace-pre-wrap">
                  {selectedShipment.notes || 'No special delivery instructions provided.'}
                </div>
              </div>

              <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedShipment(null);
                    onNavigate('/book');
                  }}
                  className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#1D4ED8] bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
                >
                  Book Another Delivery
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedShipment(null)}
                  className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0B162C] hover:bg-[#132242] rounded-lg transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <PageCrossLinks
        onNavigate={onNavigate}
        links={[
          {
            route: '/book',
            eyebrow: 'New Dispatch',
            title: 'Book a Delivery',
            description:
              'Schedule another collection window using your account email so it links here automatically.',
          },
          {
            route: '/services',
            eyebrow: 'Courier Catalog',
            title: 'Explore Services',
            description:
              'Compare same-day, express document, and scheduled parcel service rates.',
          },
          {
            route: '/contact',
            eyebrow: 'Dispatch Support',
            title: 'Contact Operations',
            description:
              'Need to update collection instructions or check dispatch hours? Reach our team.',
          },
        ]}
      />
    </>
  );
}

export default CustomerPortal;
