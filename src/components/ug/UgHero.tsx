import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ClipboardList,
  Clock,
  FileText,
  Map,
  Play,
  ShieldCheck,
} from 'lucide-react';
import { UgVideoModal } from './UgVideoModal';

const HERO_VIDEO_URL =
  'https://res.cloudinary.com/w71qyvx6/video/upload/v1796782850/Untitled_Scene_12-09_02_14_42_20261209031842_hbbwuo.mp4';
const HERO_POSTER_FALLBACK = '/src/assets/images/hero_logistics_fleet_1796448660055.jpg';

const HERO_FEATURES = [
  {
    icon: Clock,
    title: '24/7 SUPPORT',
    description: 'Live dispatch, always on.',
    accent: 'orange' as const,
  },
  {
    icon: Map,
    title: 'REAL-TIME TRACKING',
    description: 'Milestone pings you can trust.',
    accent: 'blue' as const,
  },
  {
    icon: ShieldCheck,
    title: 'SAFETY-FOCUSED',
    description: 'Verified, trained, accountable.',
    accent: 'orange' as const,
  },
  {
    icon: ClipboardList,
    title: 'TRANSPARENT DISPATCH',
    description: 'Clear updates, no guesswork.',
    accent: 'blue' as const,
  },
] as const;

interface UgHeroProps {
  brandName?: string;
  onBookDelivery: () => void;
  onTrackOrder?: () => void;
  onExploreServices?: () => void;
}

export function UgHero({
  brandName = 'Buike Logistics',
  onBookDelivery,
  onTrackOrder,
  onExploreServices,
}: UgHeroProps) {
  const [videoOpen, setVideoOpen] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;
    videoEl.muted = true;
    const playPromise = videoEl.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Autoplay fallback handled gracefully by poster & dark navy backdrop
      });
    }
  }, []);

  return (
    <section
      id="hero"
      className="relative min-h-[100svh] flex flex-col justify-between overflow-hidden bg-[#020817] text-white pt-14 sm:pt-20"
    >
      {/* Background Video + Dark Navy Fallback */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        className="absolute inset-0 z-0 pointer-events-none"
      >
        {!videoFailed ? (
          <video
            ref={videoRef}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            poster={HERO_POSTER_FALLBACK}
            onError={() => setVideoFailed(true)}
            className="absolute inset-0 h-full w-full object-cover object-[72%_center] sm:object-center lg:object-[68%_center]"
          >
            <source src={HERO_VIDEO_URL} type="video/mp4" />
          </video>
        ) : (
          <img
            src={HERO_POSTER_FALLBACK}
            alt={`${brandName} fleet backdrop`}
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
        )}

        {/* Left-to-right midnight navy readability gradient */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#020817] via-[#020817]/80 to-[#020817]/15 sm:to-transparent" />
        {/* Bottom and subtle top atmospheric depth gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#020817]/95 via-[#020817]/35 sm:via-transparent to-[#020817]/40" />
        {/* Warm orange dusk blend accent on horizon */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_78%_38%,rgba(234,88,12,0.16),transparent_54%)]" />
      </motion.div>

      {/* Layered Foreground Container */}
      <div className="relative z-10 flex-1 flex flex-col justify-between">
        {/* Main Left-Aligned Hero Content (compact mobile & balanced desktop fit) */}
        <div className="flex-1 flex items-center">
          <div className="max-w-[1380px] w-full mx-auto px-4 sm:px-8 lg:px-10 py-3 sm:py-10 lg:py-12">
            <div className="max-w-2xl">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="flex items-center gap-2 mb-2 sm:mb-4"
              >
                <span aria-hidden="true" className="w-4 sm:w-5 h-[2px] bg-[#F97316] rounded-full shrink-0" />
                <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[1.8px] sm:tracking-[2.4px] text-[#60A5FA]">
                  {brandName.toUpperCase()} · LOGISTICS SOLUTIONS
                </p>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="font-display font-extrabold text-[21px] sm:text-[32px] lg:text-[42px] xl:text-[46px] leading-[1.14] tracking-[-0.02em] text-white [text-wrap:balance] mb-2 sm:mb-4"
              >
                <span className="block">Delivering more than packages,</span>
                <span className="block">
                  <span className="text-[#3B82F6]">Delivering </span>
                  <span className="text-[#FB923C]">Peace of Mind</span>
                </span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="text-[12px] sm:text-[15px] lg:text-[16px] text-slate-200 sm:text-slate-300 leading-[1.45] sm:leading-[1.55] max-w-[470px] mb-3.5 sm:mb-7"
              >
                Reliable courier and logistics solutions designed to make sending
                parcels, dispatching documents, and managing scheduled deliveries
                effortless.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-wrap items-center gap-2 sm:gap-4"
              >
                <button
                  type="button"
                  onClick={onBookDelivery}
                  className="inline-flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3.5 text-[11px] sm:text-xs font-bold uppercase tracking-[0.07em] text-white bg-[#2563EB] hover:bg-[#1D4ED8] hover:-translate-y-0.5 active:translate-y-0 rounded-xl shadow-[0_10px_28px_rgba(37,99,235,0.4)] transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#60A5FA]"
                >
                  <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
                  <span>Book a Delivery</span>
                </button>

                {onTrackOrder ? (
                  <button
                    type="button"
                    onClick={onTrackOrder}
                    className="inline-flex items-center justify-center px-3.5 sm:px-5 py-2.5 sm:py-3.5 text-[11px] sm:text-xs font-bold uppercase tracking-[0.07em] text-white bg-white/10 hover:bg-white/18 backdrop-blur-md border border-white/20 rounded-xl transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    Track Order
                  </button>
                ) : onExploreServices ? (
                  <button
                    type="button"
                    onClick={onExploreServices}
                    className="inline-flex items-center justify-center px-3.5 sm:px-5 py-2.5 sm:py-3.5 text-[11px] sm:text-xs font-bold uppercase tracking-[0.07em] text-white bg-white/10 hover:bg-white/18 backdrop-blur-md border border-white/20 rounded-xl transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    Explore Services
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={() => setVideoOpen(true)}
                  className="group inline-flex items-center justify-start gap-2 py-1.5 px-2.5 sm:px-1 text-[11px] sm:text-xs font-bold uppercase tracking-[0.08em] text-white hover:text-[#FB923C] bg-white/[0.05] sm:bg-transparent border border-white/12 sm:border-transparent rounded-xl transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FB923C]"
                >
                  <span className="w-7 h-7 sm:w-10 sm:h-10 rounded-full border border-[#FB923C]/65 group-hover:border-[#FB923C] group-hover:bg-[#EA580C]/20 flex items-center justify-center transition-all duration-200 shrink-0">
                    <Play className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#FB923C] fill-[#FB923C] ml-0.5" />
                  </span>
                  <span>WATCH VIDEO</span>
                </button>
              </motion.div>
            </div>
          </div>
        </div>

        {/* Bottom 4-Column Glassmorphism Feature Highlights */}
        <div className="max-w-[1380px] w-full mx-auto px-3 sm:px-8 lg:px-10 pb-3 sm:pb-8 lg:pb-10">
          <div className="rounded-2xl bg-[#07132B]/70 backdrop-blur-xl border border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_16px_48px_rgba(0,0,0,0.45)] overflow-hidden">
            <div
              aria-hidden="true"
              className="h-[2px] w-full bg-gradient-to-r from-[#F97316] via-[#3B82F6] to-transparent"
            />
            <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-white/10">
              {HERO_FEATURES.map((feature, index) => {
                const Icon = feature.icon;
                const isOrange = feature.accent === 'orange';
                return (
                  <motion.div
                    key={feature.title}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.45,
                      delay: 0.28 + index * 0.07,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="px-2.5 py-2.5 sm:px-6 sm:py-4 flex items-center gap-2 sm:gap-3.5"
                  >
                    <div
                      className={`w-7 h-7 sm:w-10 sm:h-10 rounded-full border flex items-center justify-center shrink-0 ${
                        isOrange
                          ? 'bg-[#EA580C]/20 border-[#FB923C]/40'
                          : 'bg-[#2563EB]/20 border-[#3B82F6]/35'
                      }`}
                    >
                      <Icon
                        className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                          isOrange ? 'text-[#FB923C]' : 'text-[#3B82F6]'
                        }`}
                        strokeWidth={1.9}
                      />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-display text-[9.5px] sm:text-xs font-bold uppercase tracking-[0.06em] sm:tracking-[0.1em] text-white truncate">
                        {feature.title}
                      </h2>
                      <p className="text-[10px] sm:text-xs text-slate-300/90 mt-0.5 leading-snug line-clamp-1 sm:line-clamp-none">
                        {feature.description}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <UgVideoModal
        brandName={brandName}
        open={videoOpen}
        onClose={() => setVideoOpen(false)}
        videoSrc={HERO_VIDEO_URL}
        posterSrc={HERO_POSTER_FALLBACK}
      />
    </section>
  );
}
