import { LOGISTICS_IMAGES } from '../config/images';
import { ResilientImage } from './ResilientImage';

const PROCESS_STEPS = [
  {
    number: '01',
    title: 'Choose Your Service',
    description:
      'Browse active courier and delivery services, compare collection window durations and transparent rates, and select the option that fits your parcel.',
  },
  {
    number: '02',
    title: 'Select Your Preferred Date & Time',
    description:
      'Pick a convenient date and choose from real-time open collection windows tailored to operating hours and dispatch availability.',
  },
  {
    number: '03',
    title: 'Submit Your Contact Details',
    description:
      'Enter your sender name, email, phone number, and any helpful collection or delivery instructions in the booking notes.',
  },
  {
    number: '04',
    title: 'Receive Your Booking Confirmation',
    description:
      'Review your complete delivery booking summary right away as our dispatch desk prepares your scheduled collection.',
  },
] as const;

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="py-10 sm:py-20 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-xs sm:text-sm font-semibold text-[#1D4ED8] mb-1.5 sm:mb-2">
              How It Works
            </p>
            <h2 className="font-display text-xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#0B162C] [text-wrap:balance] mb-5 sm:mb-10">
              From service selection to confirmed collection in four clear steps
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-6">
              {PROCESS_STEPS.map((step) => (
                <div
                  key={step.number}
                  className="p-4 sm:p-6 rounded-xl bg-[#F1F5F9] border border-slate-200 space-y-2 sm:space-y-3"
                >
                  <span className="font-mono text-xs sm:text-sm font-bold text-[#EA580C] tabular-nums">
                    {step.number}
                  </span>
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#0B162C]">
                    {step.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 flex">
            <div className="relative w-full rounded-xl overflow-hidden border border-slate-200 bg-[#0B162C] min-h-[220px] sm:min-h-[300px] shadow-md">
              <ResilientImage
                src={LOGISTICS_IMAGES.customerHandoff.src}
                alt={LOGISTICS_IMAGES.customerHandoff.alt}
                fallbackLabel={LOGISTICS_IMAGES.customerHandoff.caption}
                className="w-full h-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0B162C]/85 via-[#0B162C]/15 to-transparent"
              />
              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6">
                <p className="text-[11px] sm:text-xs font-semibold text-[#F97316] mb-1">
                  Accountable Handoff
                </p>
                <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
                  Every scheduled booking keeps your sender details and special
                  delivery instructions organized for our courier team.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
