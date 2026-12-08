import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldAlert,
} from 'lucide-react';
import type { AuthUser } from '../../types/database';

interface AdminLoginProps {
  businessName: string;
  user: AuthUser | null;
  isAdmin: boolean;
  loading: boolean;
  authError: string | null;
  isBackendConfigured: boolean;
  onSignIn: (email: string, password: string) => Promise<{ error: string | null }>;
  onSignOut: () => Promise<void>;
  onBackToSite: () => void;
}

export function AdminLogin({
  businessName,
  user,
  isAdmin,
  loading,
  authError,
  isBackendConfigured,
  onSignIn,
  onSignOut,
  onBackToSite,
}: AdminLoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!email.trim() || !password) {
      setFormError('Please enter both your admin email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await onSignIn(email, password);
      if (error) {
        setFormError(error);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B162C] text-white flex flex-col items-center justify-center px-4">
        <Loader2 className="w-8 h-8 animate-spin text-[#60A5FA] mb-4" />
        <p className="font-display text-base sm:text-lg font-semibold text-center">
          Checking administrator session...
        </p>
        <p className="text-xs sm:text-sm text-slate-400 mt-1 text-center">
          Verifying access permissions with {businessName}
        </p>
      </div>
    );
  }

  if (user && !isAdmin) {
    return (
      <div className="min-h-screen bg-[#F6F8FB] flex items-center justify-center px-4 py-8 sm:py-12">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 text-center space-y-4 sm:space-y-5">
          <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-5 h-5 text-amber-600" />
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-lg sm:text-xl font-bold text-[#0B162C]">
              Access Not Authorized
            </h1>
            <p className="text-sm text-slate-700 leading-relaxed">
              You are signed in, but you are not authorized as an admin.
            </p>
            {user.email && (
              <p className="text-xs font-mono text-slate-500 pt-1">
                Signed in as {user.email}
              </p>
            )}
            {authError && (
              <p className="text-xs text-red-600 pt-1">{authError}</p>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              onClick={onSignOut}
              className="flex-1 px-4 py-2.5 text-sm font-semibold text-white bg-[#0B162C] hover:bg-[#132242] rounded-lg transition-colors cursor-pointer"
            >
              Sign Out
            </button>
            <button
              type="button"
              onClick={onBackToSite}
              className="flex-1 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              Return to Website
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B162C] flex flex-col justify-center px-4 py-8 sm:py-12 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.2),transparent_50%)] pointer-events-none"
      />

      <div className="relative max-w-md w-full mx-auto space-y-5">
        <button
          type="button"
          onClick={onBackToSite}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to {businessName}</span>
        </button>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 sm:p-8 space-y-5">
          <div className="space-y-1.5">
            <div className="w-10 h-10 rounded-xl bg-[#0B162C] text-white flex items-center justify-center mb-3">
              <Lock className="w-5 h-5 text-[#93C5FD]" />
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0B162C]">
              Dispatch Admin Portal
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Sign in with your authorized administrator credentials to manage
              delivery bookings, services, and operating schedules.
            </p>
          </div>

          {!isBackendConfigured && (
            <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 leading-relaxed">
              Server database credentials are not configured yet. Configure the
              server environment variables before signing in.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-sm font-medium text-[#0B162C] mb-1.5"
              >
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="manager@buikelogistics.com"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#0B162C] placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-sm font-medium text-[#0B162C] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-[#0B162C] placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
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
              disabled={submitting || !isBackendConfigured}
              className="w-full py-2.5 sm:py-3 px-4 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{submitting ? 'Signing In...' : 'Sign In to Dashboard'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
