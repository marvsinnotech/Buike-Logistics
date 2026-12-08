import { ArrowRight } from 'lucide-react';
import { LOGISTICS_IMAGES } from '../config/images';
import { ResilientImage } from './ResilientImage';

interface HeroSectionProps {
  businessName: string;
  activeServicesCount: number;
  onBookClick: () => void;
  onExploreServices: () => void;
}

const OPERATIONAL_PILLARS = [
  {
    code: '01',
    title: 'Scheduled Collection Windows',
    detail: 'Select exact pickup slots aligned with daily operating hours.',
  },
  {
    code: '02',
    title: 'Transparent Slot Pricing',
    detail: 'Clear upfront service durations and published courier rates.',
  },
  {
    code: '03',
    title: 'Dedicated Business Dispatch',
    detail: 'Structured handling for offices, retail orders, and documents.',
  },
  {
    code: '04',
    title: 'Direct Booking Confirmation',
    detail: 'Immediate schedule reservation with custom delivery notes.',
  },
] as const;

export function HeroSection({
  businessName,
  activeServicesCount,
  onBookClick,
  onExploreServices,
}: HeroSectionProps) {
  return (
    <section id="top" className="bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center py-2 lg:py-4">
            <p className="text-sm font-semibold text-[#1D4ED8] tracking-wide mb-4">
              {businessName} · Courier & Dispatch Operations
            </p>

            <h1 className="font-display text-[clamp(2.25rem,4vw,3.6rem)] font-bold leading-[1.08] tracking-tight text-[#0B162C] [text-wrap:balance] mb-6">
              Delivering More Than Packages. Delivering Peace of Mind.
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mb-8">
              Reliable courier and logistics solutions designed to make sending
              parcels, dispatching documents, and managing deliveries easier.
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onBookClick}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-all duration-150 shadow-sm whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
              >
                <span>Book a Delivery</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onExploreServices}
                className="inline-flex items-center justify-center px-6 py-3.5 text-sm font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-lg transition-colors duration-150 shadow-sm whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C]"
              >
                Explore Our Services
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 flex">
            <div className="relative w-full rounded-xl overflow-hidden border border-slate-200 bg-[#0B162C] shadow-lg min-h-[280px] sm:min-h-[360px] lg:min-h-[430px]">
              <ResilientImage
                src={LOGISTICS_IMAGES.heroFleet.src}
                alt={LOGISTICS_IMAGES.heroFleet.alt}
                fallbackLabel={LOGISTICS_IMAGES.heroFleet.caption}
                className="w-full h-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0B162C]/85 via-[#0B162C]/15 to-transparent"
              />
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#F97316] mb-1">
                    Fleet & Dispatch Hub
                  </p>
                  <p className="text-sm font-medium text-white">
                    Coordinated collection routes for individuals, offices, and retailers
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Royal Blue Statistics / Operational Highlights Band */}
      <div className="bg-[#1D4ED8] text-white border-y border-[#1E40AF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {OPERATIONAL_PILLARS.map((item, idx) => (
              <div
                key={item.title}
                className="space-y-1.5 border-t sm:border-t-0 sm:border-l border-white/20 pt-4 sm:pt-0 sm:pl-6 first:border-t-0 first:sm:border-l-0 first:pt-0 first:sm:pl-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-mono font-semibold text-[#FDBA74] tabular-nums">
                    {item.code}
                  </p>
                  {idx === 0 && activeServicesCount > 0 && (
                    <span className="text-xs font-mono text-blue-100 tabular-nums">
                      {activeServicesCount} active services
                    </span>
                  )}
                </div>
                <h2 className="font-display text-sm font-bold text-white">
                  {item.title}
                </h2>
                <p className="text-sm text-blue-100 leading-relaxed">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
