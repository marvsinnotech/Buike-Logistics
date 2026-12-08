import { BRAND_LOGO_URL } from './ug/UgLogo';
import type { BusinessSettings } from '../types/database';
import type { AppRoute } from '../types/navigation';

interface FooterProps {
  settings: BusinessSettings | null;
  onNavigate: (route: AppRoute) => void;
}

const FOOTER_LINKS: { route: AppRoute; label: string }[] = [
  { route: '/', label: 'Home' },
  { route: '/services', label: 'Services' },
  { route: '/why-us', label: 'Why Us' },
  { route: '/how-it-works', label: 'How It Works' },
  { route: '/about', label: 'About' },
  { route: '/book', label: 'Book a Delivery' },
  { route: '/portal', label: 'Track Order' },
  { route: '/contact', label: 'Contact' },
];

export function Footer({ settings, onNavigate }: FooterProps) {
  const businessName = settings?.business_name || 'Buike Logistics';
  const email = settings?.business_email?.trim() || '';
  const rawPhone = settings?.business_phone?.trim() || '';
  const phone = !rawPhone || rawPhone.includes('555') ? '08137793889' : rawPhone;
  const address = settings?.business_address?.trim() || '';
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-[#0B162C] text-slate-300 border-t-4 border-[#EA580C]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 pb-6 sm:pb-10 border-b border-[#EA580C]/40">
          <div className="md:col-span-5 space-y-2.5 sm:space-y-3">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="inline-flex items-center gap-2.5 sm:gap-3 hover:opacity-90 transition-opacity"
            >
              <img
                src={BRAND_LOGO_URL}
                alt={`${businessName} logo`}
                referrerPolicy="no-referrer"
                className="h-8 sm:h-10 w-auto object-contain shrink-0"
              />
              <p className="font-display text-lg sm:text-xl font-bold text-white tracking-tight">
                {businessName}
              </p>
            </a>
            <div className="h-0.5 w-12 bg-[#EA580C]" />
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-sm">
              Dependable courier and logistics services for scheduled parcel
              collection, express document dispatch, and business deliveries.
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5 sm:space-y-3">
            <div>
              <h3 className="font-display text-xs sm:text-sm font-bold text-white tracking-wide">
                Navigation
              </h3>
              <div className="h-0.5 w-8 bg-[#EA580C] mt-1.5" />
            </div>
            <ul className="grid grid-cols-2 sm:grid-cols-1 gap-x-4 gap-y-2 text-xs sm:text-sm">
              {FOOTER_LINKS.map((link) => (
                <li key={link.route}>
                  <a
                    href={link.route}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(link.route);
                    }}
                    className="hover:text-white transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2.5 sm:space-y-3">
            <div>
              <h3 className="font-display text-xs sm:text-sm font-bold text-white tracking-wide">
                Company Contact
              </h3>
              <div className="h-0.5 w-8 bg-[#EA580C] mt-1.5" />
            </div>
            <div className="space-y-1.5 sm:space-y-2 text-xs sm:text-sm text-slate-300">
              {email && (
                <p>
                  <a
                    href={`mailto:${email}`}
                    className="hover:text-white transition-colors break-all"
                  >
                    {email}
                  </a>
                </p>
              )}
              {phone && (
                <p>
                  <a
                    href={`tel:${phone.replace(/[^\d+]/g, '')}`}
                    className="font-mono hover:text-white transition-colors tabular-nums"
                  >
                    {phone}
                  </a>
                </p>
              )}
              {address && <p className="text-slate-300">{address}</p>}
              {!email && !phone && !address && (
                <p className="text-slate-400">
                  Contact details managed via Business Settings.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="pt-5 sm:pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 text-xs text-slate-400">
          <p>
            &copy; {currentYear} {businessName}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
