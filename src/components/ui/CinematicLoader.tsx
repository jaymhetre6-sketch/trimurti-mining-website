import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { BrandMark } from './BrandLogo';

interface CinematicLoaderProps {
  onComplete: () => void;
}

const HERO_IMAGE_URL =
  'https://images.unsplash.com/photo-1680463990599-9d318aaecf71?auto=format&fit=crop&w=1920&q=80';

const DUST_PARTICLES = [
  { left: '12%', top: '76%', size: 2, duration: 5.5, delay: 0.1, color: '#CBD5E1' },
  { left: '22%', top: '62%', size: 2.5, duration: 6.2, delay: 0.6, color: '#FF6B18' },
  { left: '31%', top: '82%', size: 1.5, duration: 4.8, delay: 0.3, color: '#CBD5E1' },
  { left: '42%', top: '72%', size: 2, duration: 5.9, delay: 0.9, color: '#CBD5E1' },
  { left: '54%', top: '84%', size: 2.5, duration: 6.4, delay: 0.2, color: '#FF6B18' },
  { left: '66%', top: '68%', size: 2, duration: 5.1, delay: 0.5, color: '#CBD5E1' },
  { left: '75%', top: '79%', size: 1.5, duration: 5.7, delay: 0.8, color: '#CBD5E1' },
  { left: '84%', top: '64%', size: 2.5, duration: 6.1, delay: 0.4, color: '#FF6B18' },
  { left: '18%', top: '36%', size: 1.5, duration: 5.4, delay: 0.7, color: '#CBD5E1' },
  { left: '62%', top: '28%', size: 2, duration: 6.0, delay: 0.2, color: '#CBD5E1' },
  { left: '88%', top: '40%', size: 1.5, duration: 5.2, delay: 0.6, color: '#CBD5E1' },
  { left: '37%', top: '25%', size: 2, duration: 5.8, delay: 0.4, color: '#FF6B18' },
];

let initialLoaderShownInMemory = false;

export function shouldShowInitialLoader(): boolean {
  if (typeof window === 'undefined') return false;
  if (initialLoaderShownInMemory) return false;
  if (window.location.pathname.startsWith('/admin')) return false;
  if (typeof navigator !== 'undefined') {
    const ua = navigator.userAgent || '';
    if (
      /Googlebot|Google-InspectionTool|Bingbot|Slurp|DuckDuckBot|Baiduspider|YandexBot|facebookexternalhit|Twitterbot/i.test(
        ua
      )
    ) {
      return false;
    }
  }
  return true;
}

function waitForImage(src: string, timeoutMs = 3500): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve();
    };
    const timer = window.setTimeout(finish, timeoutMs);
    img.onload = finish;
    img.onerror = finish;
    img.src = src;
    if (img.complete) finish();
  });
}

function waitForVisibleDomImages(timeoutMs = 3500): Promise<void> {
  const imgs = Array.from(document.images).filter((img) => {
    const rect = img.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && rect.top < window.innerHeight;
  });
  if (imgs.length === 0) return Promise.resolve();

  return new Promise((resolve) => {
    let settled = false;
    let remaining = imgs.length;
    const done = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve();
    };
    const onOne = () => {
      remaining -= 1;
      if (remaining <= 0) done();
    };
    const timer = window.setTimeout(done, timeoutMs);

    imgs.forEach((img) => {
      if (img.complete) {
        onOne();
      } else {
        img.addEventListener('load', onOne, { once: true });
        img.addEventListener('error', onOne, { once: true });
      }
    });
  });
}

/**
 * Full-screen industrial preloader tracking actual document, font, and above-the-fold media readiness.
 */
export const CinematicLoader: React.FC<CinematicLoaderProps> = ({ onComplete }) => {
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(true);
  const [displayProgress, setDisplayProgress] = useState(0);
  const targetProgressRef = useRef(12);
  const allReadyRef = useRef(false);

  // Lock background scrolling cleanly while loader is active
  useEffect(() => {
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, []);

  // Track real page readiness signals (DOM, fonts, window.load, initial hero/viewport media)
  useEffect(() => {
    let cancelled = false;
    let domDone = document.readyState !== 'loading';
    let fontsDone = false;
    let windowLoaded = document.readyState === 'complete';
    let mediaDone = false;

    const recomputeTarget = () => {
      if (cancelled) return;
      let next = 12;
      if (domDone) next += 23; // 35%
      if (fontsDone) next += 25; // 60%
      if (windowLoaded) next += 25; // 85%
      if (mediaDone) next += 15; // 100%
      targetProgressRef.current = Math.max(targetProgressRef.current, next);
      if (domDone && fontsDone && windowLoaded && mediaDone) {
        allReadyRef.current = true;
      }
    };

    recomputeTarget();

    const onDomReady = () => {
      domDone = true;
      recomputeTarget();
    };
    if (!domDone) {
      document.addEventListener('DOMContentLoaded', onDomReady, { once: true });
    }

    const fontsPromise = document.fonts ? document.fonts.ready.catch(() => undefined) : Promise.resolve();
    fontsPromise.then(() => {
      fontsDone = true;
      recomputeTarget();
    });

    const onWindowLoad = () => {
      windowLoaded = true;
      recomputeTarget();
    };
    if (!windowLoaded) {
      window.addEventListener('load', onWindowLoad, { once: true });
    }

    const mediaTasks: Array<Promise<void>> = [waitForVisibleDomImages(2500)];
    if (window.location.pathname === '/') {
      mediaTasks.push(waitForImage(HERO_IMAGE_URL, 2500));
    }
    Promise.all(mediaTasks).then(() => {
      mediaDone = true;
      recomputeTarget();
    });

    // Hard safety cap in case a network resource stalls indefinitely
    const failsafeTimer = window.setTimeout(() => {
      domDone = true;
      fontsDone = true;
      windowLoaded = true;
      mediaDone = true;
      recomputeTarget();
    }, 3500);

    return () => {
      cancelled = true;
      document.removeEventListener('DOMContentLoaded', onDomReady);
      window.removeEventListener('load', onWindowLoad);
      window.clearTimeout(failsafeTimer);
    };
  }, []);

  // Smooth RAF interpolation strictly bounded by actual targetProgress
  useEffect(() => {
    let rafId = 0;
    let finishTimer = 0;
    let current = 0;

    const tick = () => {
      const target = targetProgressRef.current;

      if (prefersReducedMotion) {
        current = target;
      } else if (current < target) {
        const diff = target - current;
        const step = Math.max(0.85, diff * 0.14);
        current = Math.min(target, current + step);
      }

      const rounded = Math.min(100, Math.round(current));
      setDisplayProgress(rounded);

      if (rounded >= 100 && allReadyRef.current) {
        initialLoaderShownInMemory = true;
        setVisible(false);
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (finishTimer) window.clearTimeout(finishTimer);
    };
  }, [prefersReducedMotion]);

  const statusLabel =
    displayProgress >= 100
      ? 'SITE READY'
      : displayProgress >= 60
      ? 'LOADING MEDIA & ASSETS'
      : 'INITIALIZING OPERATIONS';

  return (
    <AnimatePresence onExitComplete={onComplete}>
      {visible && (
        <motion.div
          key="trimurti-cinematic-loader"
          aria-hidden="true"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            transition: {
              duration: prefersReducedMotion ? 0.1 : 0.35,
              ease: [0.16, 1, 0.3, 1],
            },
          }}
          className="fixed inset-0 z-[100] bg-white text-[#171717] flex flex-col items-center justify-center px-6 overflow-hidden select-none"
        >
          {/* Subtle Industrial Background Grid & Soft Orange Ambient Glow */}
          <div
            className="absolute inset-0 bg-grid-pattern opacity-45 pointer-events-none"
            style={{ backgroundSize: '28px 28px' }}
          />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,107,24,0.06)_0%,rgba(255,255,255,0.92)_62%,#FFFFFF_100%)] pointer-events-none" />

          {/* Architectural Strata / Survey Hairline Animation */}
          {!prefersReducedMotion && (
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              <motion.div
                initial={{ x: '-35%', opacity: 0 }}
                animate={{ x: '115%', opacity: [0, 0.45, 0] }}
                transition={{ duration: 2.6, ease: 'easeInOut', repeat: Infinity, repeatDelay: 0.8 }}
                className="absolute top-1/3 left-0 w-1/3 h-px bg-gradient-to-r from-transparent via-[#FF6B18]/45 to-transparent"
              />
              <motion.div
                initial={{ x: '115%', opacity: 0 }}
                animate={{ x: '-35%', opacity: [0, 0.3, 0] }}
                transition={{ duration: 3.1, ease: 'easeInOut', repeat: Infinity, repeatDelay: 0.6 }}
                className="absolute bottom-1/3 left-0 w-1/3 h-px bg-gradient-to-r from-transparent via-[#CBD5E1] to-transparent"
              />

              {/* Subtle Mineral Dust Motes */}
              {DUST_PARTICLES.map((p, idx) => (
                <motion.span
                  key={idx}
                  initial={{ y: 0, x: 0, opacity: 0 }}
                  animate={{
                    y: [-6, -34, -56],
                    x: [0, idx % 2 === 0 ? 12 : -10, idx % 2 === 0 ? 18 : -14],
                    opacity: [0, 0.45, 0],
                  }}
                  transition={{
                    duration: p.duration,
                    delay: p.delay,
                    repeat: Infinity,
                    ease: 'linear',
                  }}
                  style={{
                    left: p.left,
                    top: p.top,
                    width: `${p.size}px`,
                    height: `${p.size}px`,
                    backgroundColor: p.color,
                  }}
                  className="absolute rounded-full pointer-events-none"
                />
              ))}
            </div>
          )}

          {/* Center Cinematic Content */}
          <div className="relative z-10 flex flex-col items-center max-w-xl w-full text-center space-y-7">
            {/* Framed Geometric Brand Emblem */}
            <motion.div
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="relative p-5 sm:p-6 bg-[#F5F6F8] border border-[#E5E7EB] shadow-card"
            >
              {/* Subtle Industrial Corner Brackets */}
              <span className="absolute -top-px -left-px w-2.5 h-2.5 border-t-2 border-l-2 border-[#FF6B18]" />
              <span className="absolute -top-px -right-px w-2.5 h-2.5 border-t-2 border-r-2 border-[#FF6B18]" />
              <span className="absolute -bottom-px -left-px w-2.5 h-2.5 border-b-2 border-l-2 border-[#FF6B18]" />
              <span className="absolute -bottom-px -right-px w-2.5 h-2.5 border-b-2 border-r-2 border-[#FF6B18]" />

              <div className="w-16 h-[59px] sm:w-20 sm:h-[74px]">
                <BrandMark ridgeClassName="stroke-[#4B5563]" />
              </div>
            </motion.div>

            {/* Brand Name & Tagline */}
            <motion.div
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: prefersReducedMotion ? 0 : 0.5,
                delay: prefersReducedMotion ? 0 : 0.08,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="space-y-2.5"
            >
              <p className="text-sm sm:text-base md:text-lg font-extrabold tracking-[0.26em] text-[#171717] uppercase">
                TRIMURTI MINING AND INFRASTRUCTURE
              </p>
              <p className="text-xs sm:text-sm text-[#626B75] font-normal italic tracking-wide">
                &ldquo;Building Infrastructure. Powering Progress.&rdquo;
              </p>
            </motion.div>

            {/* Progress Bar & Live Counter */}
            <motion.div
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: prefersReducedMotion ? 0 : 0.45,
                delay: prefersReducedMotion ? 0 : 0.14,
              }}
              className="w-64 sm:w-80 md:w-96 space-y-2.5 pt-2"
            >
              <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-mono tracking-[0.18em]">
                <span className="text-[#626B75] uppercase font-semibold">{statusLabel}</span>
                <span className="text-[#FF6B18] font-bold tabular-nums">{displayProgress}%</span>
              </div>

              <div className="h-[4px] w-full bg-[#E5E7EB] overflow-hidden relative">
                <div
                  className="h-full bg-gradient-to-r from-[#FF6B18] via-[#FF853D] to-[#FFA768] transition-[width] duration-75 ease-out shadow-[0_0_10px_rgba(255,107,24,0.4)]"
                  style={{ width: `${displayProgress}%` }}
                />
              </div>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
