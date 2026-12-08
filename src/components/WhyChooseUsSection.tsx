import {
  Briefcase,
  CalendarCheck,
  Clock,
  Layers,
  ShieldCheck,
  Users,
} from 'lucide-react';

const VALUE_PILLARS = [
  {
    icon: ShieldCheck,
    title: 'Dependable Delivery Services',
    description:
      'Consistent collection and dispatch routines built around punctual arrivals and structured route planning.',
  },
  {
    icon: Layers,
    title: 'Professional Parcel Handling',
    description:
      'Every envelope, carton, and business consignment is handled carefully from reception pickup to final drop-off.',
  },
  {
    icon: CalendarCheck,
    title: 'Convenient Online Booking',
    description:
      'Reserve your preferred date and collection window online in moments without phone queues or manual back-and-forth.',
  },
  {
    icon: Clock,
    title: 'Flexible Delivery Options',
    description:
      'Choose from urgent document courier runs, same-day parcels, standard deliveries, or pre-scheduled pickups.',
  },
  {
    icon: Users,
    title: 'Customer-Focused Service',
    description:
      'Clear communication and dedicated attention to custom pickup instructions entered with your booking.',
  },
  {
    icon: Briefcase,
    title: 'Business Dispatch Support',
    description:
      'Practical multi-package staging and recurring pickup support tailored for offices, retailers, and growing teams.',
  },
] as const;

export function WhyChooseUsSection() {
  return (
    <section className="py-10 sm:py-20 bg-white border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 lg:gap-12">
          <div className="lg:col-span-4 space-y-2.5 sm:space-y-4">
            <p className="text-xs sm:text-sm font-semibold text-[#1D4ED8]">
              Why Choose Us
            </p>
            <h2 className="font-display text-xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#0B162C] [text-wrap:balance]">
              Built around clarity, care, and operational discipline
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Sending business documents or customer orders should feel effortless.
              We combine clean scheduling with accountable parcel handling at every
              step.
            </p>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-6">
            {VALUE_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="p-4 sm:p-6 rounded-xl bg-[#F1F5F9] border border-slate-200 flex flex-col gap-2 sm:gap-3"
                >
                  <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-[#0B162C] text-white flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 sm:w-5 sm:h-5 text-[#F97316]" strokeWidth={1.75} />
                  </div>
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#0B162C]">
                    {pillar.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {pillar.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
