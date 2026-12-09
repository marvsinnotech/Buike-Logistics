import { useState } from 'react';
import { FileText, Menu, Phone, X } from 'lucide-react';
import { PUBLIC_NAV_ITEMS, type AppRoute } from '../../types/navigation';
import { UgLogo } from './UgLogo';

interface UgNavbarProps {
  brandName?: string;
  phoneNumber?: string | null;
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

export function UgNavbar({
  brandName = 'Buike Logistics',
  phoneNumber,
  currentRoute,
  onNavigate,
}: UgNavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const rawPhone = phoneNumber?.trim() || '';
  const displayPhone = !rawPhone || rawPhone.includes('555') ? '08137793889' : rawPhone;
  const telHref = `tel:${displayPhone.replace(/[^\d+]/g, '')}`;

  const handleRouteClick = (route: AppRoute) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  return (
    <header className="fixed top-0 inset-x-0 z-40 w-full px-3 sm:px-6 lg:px-8 pt-1.5 sm:pt-2 pointer-events-none">
      <div className="pointer-events-auto max-w-[1320px] mx-auto h-10 sm:h-11 px-2.5 sm:px-4 rounded-xl bg-white/80 backdrop-blur-2xl backdrop-saturate-150 border border-white/75 ring-1 ring-slate-900/5 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_10px_28px_rgba(2,8,23,0.14)] flex items-center justify-between gap-2 sm:gap-3 transition-colors duration-200 overflow-visible">
        {/* Left: Brand Logo */}
        <div className="shrink-0 flex items-center">
          <UgLogo
            brandName={brandName}
            tone="light"
            compact
            onNavigateHome={() => handleRouteClick('/')}
          />
        </div>

        {/* Middle: Interconnected Page Links (Drivers removed) */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-3.5 xl:gap-5"
        >
          {PUBLIC_NAV_ITEMS.map((item) => {
            const isActive = currentRoute === item.route;
            return (
              <a
                key={item.route}
                href={item.route}
                onClick={(e) => {
                  e.preventDefault();
                  handleRouteClick(item.route);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-0.5 text-[10.5px] xl:text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors duration-200 whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'text-[#0B162C]'
                    : 'text-slate-700 hover:text-[#2563EB]'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute left-1/2 -translate-x-1/2 -bottom-0.5 h-[2px] rounded-full bg-gradient-to-r from-[#2563EB] to-[#F97316] transition-all duration-200 ${
                    isActive ? 'w-5 opacity-100' : 'w-0 opacity-0'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        {/* Right: Phone Contact + Book a Delivery CTA */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
          <a
            href={telHref}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-[#0B162C] hover:text-[#2563EB] bg-white/60 hover:bg-white/90 border border-slate-200/80 rounded-lg backdrop-blur-md transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
          >
            <Phone className="w-3 h-3 text-[#EA580C]" />
            <span className="tabular-nums">{displayPhone}</span>
          </a>

          <a
            href="/book"
            onClick={(e) => {
              e.preventDefault();
              handleRouteClick('/book');
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.07em] text-white rounded-lg transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
              currentRoute === '/book'
                ? 'bg-[#EA580C] hover:bg-[#C2410C] shadow-[0_4px_14px_rgba(234,88,12,0.28)]'
                : 'bg-[#2563EB] hover:bg-[#1D4ED8] hover:-translate-y-0.5 active:translate-y-0 shadow-[0_4px_14px_rgba(37,99,235,0.24)]'
            }`}
          >
            <FileText className="w-3 h-3" />
            <span>Book a Delivery</span>
          </a>
        </div>

        {/* Mobile Hamburger Toggle */}
        <button
          type="button"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="lg:hidden inline-flex items-center justify-center w-7 h-7 rounded-lg bg-white/70 border border-slate-200/80 text-[#0B162C] hover:bg-white/95 backdrop-blur-md transition-colors cursor-pointer shrink-0"
        >
          {mobileOpen ? <X className="w-3.5 h-3.5" /> : <Menu className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Mobile White Glassmorphic Navigation Drawer */}
      {mobileOpen && (
        <div className="pointer-events-auto lg:hidden max-w-[1380px] mx-auto mt-2 rounded-2xl bg-white/85 backdrop-blur-2xl backdrop-saturate-150 border border-white/75 ring-1 ring-slate-900/10 p-4 space-y-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_18px_48px_rgba(2,8,23,0.24)]">
          <nav aria-label="Mobile Navigation" className="grid grid-cols-2 gap-2">
            {PUBLIC_NAV_ITEMS.map((item) => {
              const isActive = currentRoute === item.route;
              return (
                <a
                  key={item.route}
                  href={item.route}
                  onClick={(e) => {
                    e.preventDefault();
                    handleRouteClick(item.route);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold uppercase tracking-[0.12em] transition-colors ${
                    isActive
                      ? 'bg-[#EFF6FF]/90 text-[#1D4ED8] border border-[#F97316]/50'
                      : 'text-slate-700 hover:bg-white/80 hover:text-[#0B162C]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="pt-3 border-t border-slate-200/80 flex flex-col sm:flex-row gap-2.5">
            <a
              href={telHref}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#0B162C] bg-white/75 border border-slate-200/80 rounded-xl"
            >
              <Phone className="w-3.5 h-3.5 text-[#EA580C]" />
              <span className="tabular-nums">{displayPhone}</span>
            </a>

            <a
              href="/book"
              onClick={(e) => {
                e.preventDefault();
                handleRouteClick('/book');
              }}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-[0.08em] text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Book a Delivery</span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
