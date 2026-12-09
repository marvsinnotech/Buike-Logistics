import { useState } from 'react';
import { Truck } from 'lucide-react';

export const BRAND_LOGO_URL =
  'https://res.cloudinary.com/w71qyvx6/image/upload/v1796449755/041abb0a-ea07-425e-ab53-4cdad522defa_removalai_preview_sedifv.png';

interface UgLogoProps {
  brandName?: string;
  tone?: 'light' | 'dark';
  compact?: boolean;
  onNavigateHome?: () => void;
}

export function UgLogo({
  brandName = 'Buike Logistics',
  tone = 'light',
  compact = false,
  onNavigateHome,
}: UgLogoProps) {
  const [imgError, setImgError] = useState(false);

  const isLightSurface = tone === 'light';

  return (
    <a
      href="/"
      onClick={(e) => {
        if (onNavigateHome) {
          e.preventDefault();
          onNavigateHome();
        }
      }}
      aria-label={`${brandName} Home`}
      className={`inline-flex items-center group focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563EB] rounded shrink-0 ${
        compact ? 'gap-1.5 sm:gap-2' : 'gap-2 sm:gap-3'
      }`}
    >
      {!imgError ? (
        <img
          src={BRAND_LOGO_URL}
          alt={`${brandName} logo`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={`object-contain shrink-0 transition-transform duration-200 group-hover:scale-[1.03] ${
            compact
              ? 'w-[50px] h-[50px] -my-2 drop-shadow-[0_2px_6px_rgba(2,8,23,0.16)]'
              : 'w-auto h-7 sm:h-9'
          }`}
        />
      ) : (
        <span
          className={`rounded-lg border flex items-center justify-center shrink-0 ${
            compact ? 'w-5 h-5 sm:w-6 sm:h-6' : 'w-7 h-7 sm:w-9 sm:h-9'
          } ${
            isLightSurface
              ? 'bg-[#EFF6FF] border-[#2563EB]/25'
              : 'bg-[#2563EB]/20 border-[#3B82F6]/40'
          }`}
        >
          <Truck
            className={`${compact ? 'w-3 h-3 sm:w-3.5 sm:h-3.5' : 'w-4 h-4 sm:w-5 sm:h-5'} ${
              isLightSurface ? 'text-[#2563EB]' : 'text-[#3B82F6]'
            }`}
          />
        </span>
      )}
      <span
        className={`font-display font-bold tracking-tight whitespace-nowrap ${
          compact ? 'text-xs sm:text-sm' : 'text-[13px] sm:text-base'
        } ${isLightSurface ? 'text-[#0B162C]' : 'text-white'}`}
      >
        {brandName}
      </span>
    </a>
  );
}
