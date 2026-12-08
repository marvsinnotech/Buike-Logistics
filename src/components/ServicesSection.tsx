import { ArrowRight, Clock, Package } from 'lucide-react';
import { LOGISTICS_IMAGES, type LogisticsImageAsset } from '../config/images';
import type { Service } from '../types/database';
import { formatCurrency } from '../utils/scheduling';
import { ResilientImage } from './ResilientImage';

interface ServicesSectionProps {
  services: Service[];
  loading: boolean;
  error: string | null;
  selectedServiceId: string | null;
  isBackendConfigured: boolean;
  onSelectService: (service: Service) => void;
}

function getServiceVisual(serviceName: string, index: number): LogisticsImageAsset {
  const lower = serviceName.toLowerCase();
  if (lower.includes('document') || lower.includes('paper')) {
    return LOGISTICS_IMAGES.courierPickup;
  }
  if (lower.includes('bulk') || lower.includes('business')) {
    return LOGISTICS_IMAGES.dispatchPrep;
  }
  if (lower.includes('intercity') || lower.includes('freight') || lower.includes('van')) {
    return LOGISTICS_IMAGES.heroFleet;
  }
  if (lower.includes('same-day') || lower.includes('same day') || lower.includes('express')) {
    return LOGISTICS_IMAGES.customerHandoff;
  }
  if (lower.includes('standard') || lower.includes('parcel')) {
    return LOGISTICS_IMAGES.sortingFacility;
  }
  const rotation: LogisticsImageAsset[] = [
    LOGISTICS_IMAGES.customerHandoff,
    LOGISTICS_IMAGES.courierPickup,
    LOGISTICS_IMAGES.sortingFacility,
    LOGISTICS_IMAGES.heroFleet,
    LOGISTICS_IMAGES.dispatchPrep,
  ];
  return rotation[index % rotation.length];
}

export function ServicesSection({
  services,
  loading,
  error,
  selectedServiceId,
  isBackendConfigured,
  onSelectService,
}: ServicesSectionProps) {
  return (
    <section id="services" className="py-10 sm:py-16 lg:py-20 bg-[#F1F5F9] border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-6 mb-7 sm:mb-10">
          <div className="max-w-2xl">
            <p className="text-xs sm:text-sm font-semibold text-[#1D4ED8] mb-1.5">
              Delivery Services
            </p>
            <h2 className="font-display text-xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#0B162C] [text-wrap:balance]">
              Tailored courier options for every consignment
            </h2>
          </div>
          <p className="text-xs sm:text-base text-slate-600 max-w-md leading-relaxed">
            Choose an active service below to check open collection windows and
            reserve your pickup slot directly.
          </p>
        </div>

        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden animate-pulse"
              >
                <div className="aspect-[16/9] bg-slate-200" />
                <div className="p-4 sm:p-6 space-y-2.5">
                  <div className="h-3.5 w-24 bg-slate-200 rounded" />
                  <div className="h-5 w-3/4 bg-slate-200 rounded" />
                  <div className="h-10 w-full bg-slate-100 rounded" />
                  <div className="h-9 w-full bg-slate-200 rounded-lg mt-3" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="bg-white rounded-xl border border-red-200 p-6 sm:p-8 text-center max-w-xl mx-auto">
            <p className="font-display text-sm sm:text-base font-semibold text-[#0B162C] mb-1">
              Unable to load delivery services
            </p>
            <p className="text-xs sm:text-sm text-slate-600">{error}</p>
          </div>
        )}

        {!loading && !error && services.length === 0 && (
          <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-10 text-center max-w-2xl mx-auto">
            <Package className="w-8 h-8 sm:w-10 sm:h-10 text-[#EA580C] mx-auto mb-2.5" strokeWidth={1.5} />
            <h3 className="font-display text-base sm:text-lg font-semibold text-[#0B162C] mb-1.5">
              {isBackendConfigured
                ? 'No active delivery services published yet'
                : 'Backend data service is awaiting configuration'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {isBackendConfigured
                ? 'Active services added by the dispatch manager in the Admin Portal will appear here automatically for customer booking.'
                : 'Configure the server database environment variables to publish live delivery services and booking availability.'}
            </p>
          </div>
        )}

        {!loading && !error && services.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {services.map((service, index) => {
              const visual = getServiceVisual(service.name, index);
              const isSelected = selectedServiceId === service.id;
              const numLabel = String(index + 1).padStart(2, '0');

              return (
                <article
                  key={service.id}
                  className={`group flex flex-col bg-white rounded-xl overflow-hidden border transition-all duration-150 ${
                    isSelected
                      ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]/20 shadow-md'
                      : 'border-slate-200 hover:border-slate-300 hover:shadow-md'
                  }`}
                >
                  <div className="relative aspect-[16/9] bg-slate-100 overflow-hidden">
                    <ResilientImage
                      src={visual.src}
                      alt={visual.alt}
                      fallbackLabel={service.name}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#0B162C]/65 via-transparent to-transparent"
                    />
                    <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center justify-between text-white">
                      <span className="font-mono text-xs font-semibold tracking-wide text-[#FDBA74] tabular-nums">
                        {numLabel}
                      </span>
                      <span className="font-mono text-xs sm:text-sm font-semibold tabular-nums">
                        {formatCurrency(Number(service.price))}
                      </span>
                    </div>
                  </div>

                  <div className="flex-1 p-4 sm:p-5 flex flex-col">
                    <div className="flex items-center gap-2 text-[11px] sm:text-xs text-slate-500 mb-1.5 tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-[#EA580C]" />
                      <span>{service.duration_minutes} min collection slot</span>
                    </div>

                    <h3 className="font-display text-base sm:text-xl font-bold text-[#0B162C] mb-1.5">
                      {service.name}
                    </h3>

                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed flex-1 mb-4 sm:mb-5">
                      {service.description ||
                        'Scheduled collection and reliable dispatch handled by our courier operations team.'}
                    </p>

                    <div className="pt-3 sm:pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                      <div>
                        <span className="block text-[11px] text-slate-500">Rate</span>
                        <span className="font-mono text-sm sm:text-base font-semibold text-[#0B162C] tabular-nums">
                          {formatCurrency(Number(service.price))}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectService(service)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] ${
                          isSelected
                            ? 'bg-[#EA580C] hover:bg-[#C2410C] text-white'
                            : 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white'
                        }`}
                      >
                        <span>{isSelected ? 'Selected' : 'Select Service'}</span>
                        <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
