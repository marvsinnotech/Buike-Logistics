import { ArrowRight } from 'lucide-react';
import type { AppRoute } from '../types/navigation';

export interface CrossLinkCard {
  route: AppRoute;
  eyebrow: string;
  title: string;
  description: string;
}

interface PageCrossLinksProps {
  heading?: string;
  links: CrossLinkCard[];
  onNavigate: (route: AppRoute) => void;
}

export function PageCrossLinks({
  heading = 'Continue Exploring',
  links,
  onNavigate,
}: PageCrossLinksProps) {
  return (
    <section className="py-8 sm:py-14 bg-[#F6F8FB] border-t border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 mb-4 sm:mb-6">
          <h2 className="font-display text-lg sm:text-2xl font-bold text-[#0B162C]">
            {heading}
          </h2>
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="text-xs sm:text-sm font-semibold text-[#1D4ED8] hover:text-[#1E40AF] transition-colors whitespace-nowrap"
          >
            Back to Home
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-5">
          {links.map((item) => (
            <a
              key={item.route}
              href={item.route}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(item.route);
              }}
              className="group p-4 sm:p-6 rounded-xl bg-white border border-slate-200 hover:border-[#2563EB]/50 hover:shadow-md transition-all duration-150 flex flex-col justify-between gap-3 sm:gap-4"
            >
              <div>
                <p className="text-[11px] sm:text-xs font-semibold text-[#EA580C] mb-1">
                  {item.eyebrow}
                </p>
                <h3 className="font-display text-base sm:text-lg font-bold text-[#0B162C] group-hover:text-[#1D4ED8] transition-colors mb-1.5">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {item.description}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.08em] text-[#1D4ED8]">
                <span>Open Page</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-1" />
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
