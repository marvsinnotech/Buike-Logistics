import { useState } from 'react';
import { PackageCheck } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackLabel,
}: ResilientImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0B162C] via-[#132242] to-[#1D335E] text-white/80 p-6 ${className}`}
      >
        <PackageCheck className="w-8 h-8 mb-2 text-[#60A5FA]" strokeWidth={1.5} />
        <span className="text-xs font-medium tracking-wide text-center text-slate-200 max-w-[220px]">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
