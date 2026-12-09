import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

const PRELOADER_DESKTOP_VIDEO_URL =
  'https://res.cloudinary.com/w71qyvx6/video/upload/v1796520730/Website_loading_animation_sequence_f526a312_g9ofn0.mp4';

const PRELOADER_MOBILE_VIDEO_URL =
  'https://res.cloudinary.com/w71qyvx6/video/upload/v1796781031/Website_loading_animation_design_6ce05fe0_p8jcsk.mp4';

interface PreloaderProps {
  brandName?: string;
  onComplete: () => void;
}

export function Preloader({
  brandName = 'Buike Logistics',
  onComplete,
}: PreloaderProps) {
  const [visible, setVisible] = useState(true);
  const [videoFailed, setVideoFailed] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(max-width: 767px)').matches
      : false
  );
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const completedRef = useRef(false);

  const activeVideoUrl = isMobileViewport
    ? PRELOADER_MOBILE_VIDEO_URL
    : PRELOADER_DESKTOP_VIDEO_URL;

  const dismiss = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    setVisible(false);
  }, []);

  useEffect(() => {
    const mobileQuery = window.matchMedia('(max-width: 767px)');
    const handleViewportChange = (event: MediaQueryListEvent) => {
      setIsMobileViewport(event.matches);
    };
    setIsMobileViewport(mobileQuery.matches);
    mobileQuery.addEventListener('change', handleViewportChange);

    // Respect user reduced-motion preference by skipping the intro video
    const reducedMotionQuery = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    );
    if (reducedMotionQuery.matches) {
      dismiss();
      return () => {
        mobileQuery.removeEventListener('change', handleViewportChange);
      };
    }

    // Safety cap so visitors are never blocked if network or autoplay stalls
    const maxTimeout = window.setTimeout(() => {
      dismiss();
    }, 7500);

    return () => {
      mobileQuery.removeEventListener('change', handleViewportChange);
      window.clearTimeout(maxTimeout);
    };
  }, [dismiss]);

  useEffect(() => {
    if (!visible || videoFailed) return;
    const videoEl = videoRef.current;
    if (!videoEl) return;
    videoEl.muted = true;
    const playPromise = videoEl.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // If browser blocks autoplay, finish cleanly after a brief beat
        window.setTimeout(dismiss, 900);
      });
    }
  }, [activeVideoUrl, dismiss, videoFailed, visible]);

  useEffect(() => {
    if (!visible) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [visible]);

  const handleTimeUpdate = () => {
    const videoEl = videoRef.current;
    if (!videoEl || !videoEl.duration || Number.isNaN(videoEl.duration)) return;
    const ratio = Math.min(1, Math.max(0, videoEl.currentTime / videoEl.duration));
    setProgress(ratio);
  };

  const handleVideoError = () => {
    setVideoFailed(true);
    window.setTimeout(dismiss, 450);
  };

  return (
    <AnimatePresence onExitComplete={onComplete}>
      {visible && (
        <motion.div
          key="site-preloader"
          role="status"
          aria-live="polite"
          aria-label={`Loading ${brandName}`}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.015 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[100] w-full h-[100dvh] min-h-[100svh] flex items-center justify-center bg-[#020817] overflow-hidden select-none"
        >
          {/* Ambient navy/blue/orange depth backdrop (fallback while video buffers) */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_50%_48%,rgba(37,99,235,0.16),rgba(2,8,23,0.94)_70%)]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_72%_32%,rgba(234,88,12,0.10),transparent_55%)]"
          />

          {/* Video stage: mobile uses dedicated mobile video, tablet/laptop use desktop video */}
          {!videoFailed ? (
            <video
              key={activeVideoUrl}
              ref={videoRef}
              src={activeVideoUrl}
              autoPlay
              muted
              playsInline
              preload="auto"
              disablePictureInPicture
              onTimeUpdate={handleTimeUpdate}
              onEnded={dismiss}
              onError={handleVideoError}
              className="absolute inset-0 z-10 w-full h-full object-cover object-center"
            />
          ) : (
            <div className="relative z-10 flex flex-col items-center gap-3 text-center px-6">
              <p className="font-display text-lg sm:text-2xl font-bold tracking-tight text-white">
                {brandName}
              </p>
              <div className="w-32 h-0.5 rounded-full bg-white/15 overflow-hidden">
                <div className="h-full w-2/3 bg-gradient-to-r from-[#2563EB] to-[#F97316] rounded-full" />
              </div>
            </div>
          )}

          {/* Subtle bottom progress hairline */}
          <div className="absolute inset-x-0 bottom-0 z-20 px-4 sm:px-8 pt-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] bg-gradient-to-t from-[#020817]/45 to-transparent flex items-center justify-center pointer-events-none">
            <div className="w-full max-w-xs h-[2px] rounded-full bg-white/20 overflow-hidden">
              <div
                className="h-full w-full origin-left bg-gradient-to-r from-[#2563EB] via-[#3B82F6] to-[#F97316] transition-transform duration-150 ease-out"
                style={{ transform: `scaleX(${progress})` }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
