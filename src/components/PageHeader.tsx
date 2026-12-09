import { ChevronRight } from 'lucide-react';
import type { AppRoute } from '../types/navigation';

interface PageHeaderProps {
  eyebrow: string;
  title: string;
  description: string;
  currentLabel: string;
  onNavigate: (route: AppRoute) => void;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  currentLabel,
  onNavigate,
}: PageHeaderProps) {
  return (
    <section className="relative overflow-hidden bg-[#020817] text-white pt-16 sm:pt-22 pb-8 sm:pb-14 border-b border-white/10">
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_20%_25%,rgba(37,99,235,0.22),transparent_55%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_85%_30%,rgba(234,88,12,0.14),transparent_50%)]"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-[11px] sm:text-xs text-slate-300 mb-3 sm:mb-5"
        >
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="hover:text-white transition-colors"
          >
            Home
          </a>
          <ChevronRight className="w-3.5 h-3.5 text-[#FB923C]" />
          <span className="text-white font-semibold">{currentLabel}</span>
        </nav>

        <div className="max-w-2xl">
          <div className="flex items-center gap-2 mb-2">
            <span
              aria-hidden="true"
              className="w-4 sm:w-5 h-[2px] bg-[#F97316] rounded-full shrink-0"
            />
            <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-[1.8px] sm:tracking-[2px] text-[#60A5FA]">
              {eyebrow}
            </p>
          </div>
          <h1 className="font-display text-xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white [text-wrap:balance] mb-2">
            {title}
          </h1>
          <p className="text-xs sm:text-base text-slate-300 leading-relaxed">
            {description}
          </p>
        </div>
      </div>
    </section>
  );
}
