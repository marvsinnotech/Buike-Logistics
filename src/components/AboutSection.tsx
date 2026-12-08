import { ArrowRight } from 'lucide-react';
import { LOGISTICS_IMAGES } from '../config/images';
import { ResilientImage } from './ResilientImage';

interface AboutSectionProps {
  businessName: string;
  onBookClick: () => void;
}

const PRINCIPLES = [
  'Careful chain-of-custody handoff from sender to courier',
  'Dedicated dispatch preparation for single parcels and multi-box orders',
  'Upfront time-window availability aligned with active operating hours',
  'Responsive support for offices, retail storefronts, and individual senders',
] as const;

export function AboutSection({ businessName, onBookClick }: AboutSectionProps) {
  return (
    <section id="about" className="py-10 sm:py-20 bg-[#F6F8FB] border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 lg:gap-14 items-stretch">
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div className="rounded-xl overflow-hidden border border-slate-200 bg-white sm:row-span-2 min-h-[160px] sm:min-h-[260px]">
              <ResilientImage
                src={LOGISTICS_IMAGES.sortingFacility.src}
                alt={LOGISTICS_IMAGES.sortingFacility.alt}
                fallbackLabel={LOGISTICS_IMAGES.sortingFacility.caption}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="rounded-xl overflow-hidden border border-slate-200 bg-white min-h-[130px] sm:min-h-[180px]">
              <ResilientImage
                src={LOGISTICS_IMAGES.courierPickup.src}
                alt={LOGISTICS_IMAGES.courierPickup.alt}
                fallbackLabel={LOGISTICS_IMAGES.courierPickup.caption}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="rounded-xl bg-[#0B162C] text-white p-4 sm:p-6 flex flex-col justify-between">
              <p className="text-[11px] sm:text-xs font-semibold text-[#F97316]">
                Operational Focus
              </p>
              <p className="font-display text-base sm:text-lg font-semibold leading-snug mt-2 sm:mt-3">
                Organized collection windows and accountable parcel care across every
                booked route.
              </p>
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs sm:text-sm font-semibold text-[#1D4ED8] mb-1.5 sm:mb-2">
              About {businessName}
            </p>
            <h2 className="font-display text-xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#0B162C] [text-wrap:balance] mb-3 sm:mb-5">
              Modern logistics built for everyday senders and growing businesses
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-3 sm:mb-4">
              {businessName} is a modern courier and logistics company focused on
              making parcel delivery, document dispatch, and scheduled collections
              straightforward and dependable. Whether you are sending urgent office
              paperwork or coordinating recurring retail dispatches, our team treats
              every booking with care.
            </p>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-5 sm:mb-7">
              By pairing structured dispatch scheduling with trained couriers and
              clear communication, we remove the friction from arranging pickups and
              deliveries.
            </p>

            <ul className="space-y-2 sm:space-y-3 mb-5 sm:mb-8 border-t border-slate-200 pt-4 sm:pt-6">
              {PRINCIPLES.map((item) => (
                <li
                  key={item}
                  className="text-xs sm:text-sm font-medium text-slate-700 flex items-start gap-2.5 sm:gap-3"
                >
                  <span className="font-mono text-xs sm:text-sm font-bold text-[#EA580C] mt-0.5 tabular-nums">
                    +
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div>
              <button
                type="button"
                onClick={onBookClick}
                className="inline-flex items-center gap-2 px-4 py-2.5 sm:px-5 sm:py-3 text-xs sm:text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer"
              >
                <span>Schedule a Collection</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
