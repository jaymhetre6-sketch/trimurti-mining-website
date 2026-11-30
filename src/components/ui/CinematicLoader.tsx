import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { BrandMark } from './BrandLogo';

interface CinematicLoaderProps {
  onComplete: () => void;
}

const CRAWLER_UA_RE =
  /Googlebot|Google-InspectionTool|Bingbot|Slurp|DuckDuckBot|Baiduspider|YandexBot|facebookexternalhit|Twitterbot/i;

let initialLoaderShownInMemory = false;

export function shouldShowInitialLoader(): boolean {
  if (typeof window === 'undefined') return false;
  if (initialLoaderShownInMemory) return false;
  if (window.location.pathname.startsWith('/admin')) return false;
  if (typeof navigator !== 'undefined' && CRAWLER_UA_RE.test(navigator.userAgent || '')) {
    return false;
  }
  return true;
}

function withRaceTimeout(promise: Promise<unknown>, timeoutMs: number): Promise<void> {
  return new Promise((resolve) => {
    const timer = window.setTimeout(resolve, timeoutMs);
    promise.finally(() => {
      window.clearTimeout(timer);
      resolve();
    });
  });
}

function waitForWindowLoad(timeoutMs = 1200): Promise<void> {
  if (typeof document === 'undefined' || document.readyState === 'complete') {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.removeEventListener('load', finish);
      window.clearTimeout(timer);
      resolve();
    };
    const timer = window.setTimeout(finish, timeoutMs);
    window.addEventListener('load', finish, { once: true });
  });
}

function waitForVisibleDomImages(timeoutMs = 1200): Promise<void> {
  if (typeof document === 'undefined') return Promise.resolve();
  const pending = Array.from(document.querySelectorAll('img')).filter((img) => {
    if (img.complete) return false;
    const rect = img.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < window.innerHeight;
  });

  if (pending.length === 0) return Promise.resolve();

  return new Promise((resolve) => {
    let remaining = pending.length;
    let settled = false;
    const cleanups: Array<() => void> = [];

    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanups.forEach((fn) => fn());
      resolve();
    };

    const timer = window.setTimeout(finish, timeoutMs);

    pending.forEach((img) => {
      const onDone = () => {
        remaining -= 1;
        if (remaining <= 0) finish();
      };
      img.addEventListener('load', onDone, { once: true });
      img.addEventListener('error', onDone, { once: true });
      cleanups.push(() => {
        img.removeEventListener('load', onDone);
        img.removeEventListener('error', onDone);
      });
    });
  });
}

export const CinematicLoader: React.FC<CinematicLoaderProps> = ({ onComplete }) => {
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(true);
  const [displayProgress, setDisplayProgress] = useState(prefersReducedMotion ? 100 : 18);
  const targetProgressRef = useRef(30);
  const allReadyRef = useRef(false);

  // Track real page, font, and above-the-fold media initialization without blocking interaction
  useEffect(() => {
    let cancelled = false;

    const markReady = () => {
      if (cancelled) return;
      targetProgressRef.current = 100;
      allReadyRef.current = true;
    };

    const hardFailsafe = window.setTimeout(markReady, 1800);

    const trackReadiness = async () => {
      await waitForWindowLoad(1200);
      if (cancelled) return;
      targetProgressRef.current = Math.max(targetProgressRef.current, 68);

      const fontsReady =
        typeof document !== 'undefined' && 'fonts' in document
          ? withRaceTimeout(document.fonts.ready, 600)
          : Promise.resolve();

      await Promise.all([fontsReady, waitForVisibleDomImages(1200)]);
      markReady();
    };

    trackReadiness();

    return () => {
      cancelled = true;
      window.clearTimeout(hardFailsafe);
    };
  }, []);

  // Smoothly advance indicator without artificial minimum hold delays
  useEffect(() => {
    let rafId = 0;
    let current = prefersReducedMotion ? 100 : 18;
    let finished = false;

    const tick = () => {
      if (finished) return;

      const target = targetProgressRef.current;
      if (prefersReducedMotion) {
        current = allReadyRef.current ? 100 : target;
      } else {
        const rate = allReadyRef.current ? 0.28 : 0.14;
        current += (target - current) * rate;
        if (Math.abs(target - current) < 0.6) {
          current = target;
        }
      }

      const rounded = Math.min(100, Math.round(current));
      setDisplayProgress(rounded);

      if (rounded >= 100 && allReadyRef.current) {
        finished = true;
        initialLoaderShownInMemory = true;
        setVisible(false);
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      finished = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [prefersReducedMotion]);

  return (
    <div
      data-testid="front-loader"
      aria-hidden="true"
      className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 pointer-events-none bg-transparent select-none"
    >
      <AnimatePresence onExitComplete={onComplete}>
        {visible && (
          <motion.div
            key="trimurti-front-loader"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
            exit={{
              opacity: 0,
              scale: prefersReducedMotion ? 1 : 0.97,
              transition: {
                duration: prefersReducedMotion ? 0.08 : 0.25,
                ease: [0.16, 1, 0.3, 1],
              },
            }}
            transition={{ duration: prefersReducedMotion ? 0.08 : 0.2, ease: 'easeOut' }}
            className="flex flex-col items-center gap-3 bg-transparent"
          >
            {/* Official TRIMURTI MINING company mark in original 50:46 proportions, zero card/backdrop */}
            <motion.div
              animate={
                prefersReducedMotion
                  ? undefined
                  : {
                      scale: [1, 1.03, 1],
                    }
              }
              transition={
                prefersReducedMotion
                  ? undefined
                  : {
                      duration: 1.8,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }
              }
              className="bg-transparent"
            >
              <BrandMark
                className="w-[58px] sm:w-[66px] aspect-[50/46] drop-shadow-[0_2px_10px_rgba(255,255,255,0.85)]"
                ridgeClassName="stroke-[#374151]"
              />
            </motion.div>

            {/* Minimal orange loading indicator directly below the logo */}
            <div className="w-20 sm:w-24 flex flex-col items-center gap-2 bg-transparent">
              <div className="relative w-full h-[3px] rounded-full bg-[#FF6B18]/20 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#FF6B18] shadow-[0_0_8px_rgba(255,107,24,0.55)] transition-[width] duration-100 ease-out"
                  style={{ width: `${displayProgress}%` }}
                />
                {!prefersReducedMotion && (
                  <motion.div
                    className="absolute inset-y-0 w-7 bg-gradient-to-r from-transparent via-white/75 to-transparent"
                    animate={{ x: [-28, 96] }}
                    transition={{ duration: 1.05, repeat: Infinity, ease: 'easeInOut' }}
                  />
                )}
              </div>

              {!prefersReducedMotion && (
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  {[0, 1, 2].map((dot) => (
                    <motion.span
                      key={dot}
                      className="w-1.5 h-1.5 rounded-full bg-[#FF6B18]"
                      animate={{ opacity: [0.35, 1, 0.35], scale: [0.85, 1.15, 0.85] }}
                      transition={{
                        duration: 0.9,
                        repeat: Infinity,
                        ease: 'easeInOut',
                        delay: dot * 0.18,
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
