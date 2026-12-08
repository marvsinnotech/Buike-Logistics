import { useEffect } from 'react';
import { Truck, X } from 'lucide-react';

interface UgVideoModalProps {
  brandName?: string;
  open: boolean;
  onClose: () => void;
  videoSrc: string;
  posterSrc: string;
}

export function UgVideoModal({
  brandName = 'Buike Logistics',
  open,
  onClose,
  videoSrc,
  posterSrc,
}: UgVideoModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ug-video-title"
      className="fixed inset-0 z-50 bg-[#020817]/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90svh] overflow-y-auto rounded-2xl bg-[#081329] border border-white/15 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 sm:px-6 sm:py-4 border-b border-white/10 flex items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <Truck className="w-4 h-4 sm:w-5 sm:h-5 text-[#3B82F6] shrink-0" />
            <div>
              <h2 id="ug-video-title" className="font-display text-sm sm:text-base font-bold text-white">
                {brandName} — Fleet & Dispatch Overview
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400">
                Dedicated capacity, disciplined dispatch, and highway freight visibility
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close video modal"
            onClick={onClose}
            className="p-1.5 sm:p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        <div className="relative aspect-video bg-[#020817]">
          <video
            autoPlay
            controls
            playsInline
            poster={posterSrc}
            className="w-full h-full object-cover"
          >
            <source src={videoSrc} type="video/mp4" />
          </video>
        </div>
      </div>
    </div>
  );
}
