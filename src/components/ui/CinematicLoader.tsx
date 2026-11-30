import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import trimurtiLoadingLogo from '../../assets/trimurti-loading-logo.png';

interface CinematicLoaderProps {
  onComplete: () => void;
}

const CRAWLER_UA_RE =
  /Googlebot|Google-InspectionTool|Bingbot|Slurp|DuckDuckBot|Baiduspider|YandexBot|facebookexternalhit|Twitterbot/i;

const SESSION_LOADER_KEY = 'trimurti_initial_loader_shown';

let initialLoaderShownInMemory = false;

function markLoaderShown(): void {
  initialLoaderShownInMemory = true;
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.setItem(SESSION_LOADER_KEY, '1');
    } catch {
      // Ignore storage failures in private browsing modes
    }
  }
}

export function shouldShowInitialLoader(): boolean {
  if (typeof window === 'undefined') return false;
  if (initialLoaderShownInMemory) return false;
  if (window.location.pathname.startsWith('/admin')) return false;

  try {
    if (window.sessionStorage.getItem(SESSION_LOADER_KEY) === '1') {
      return false;
    }
  } catch {
    // Ignore storage access errors
  }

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

function waitForLogoAsset(timeoutMs = 1000): Promise<void> {
  if (typeof Image === 'undefined') return Promise.resolve();
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve();
    };
    const timer = window.setTimeout(finish, timeoutMs);
    const img = new Image();
    img.onload = finish;
    img.onerror = finish;
    img.src = trimurtiLoadingLogo;
    if (img.complete) finish();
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
  const [logoRevealed, setLogoRevealed] = useState(Boolean(prefersReducedMotion));
  const [displayProgress, setDisplayProgress] = useState(prefersReducedMotion ? 100 : 12);
  const logoRevealedRef = useRef(Boolean(prefersReducedMotion));
  const targetProgressRef = useRef(28);
  const allReadyRef = useRef(false);

  // Ensure Stage 2 (company name + orange loading bar) reliably unlocks right after the logo fades in
  useEffect(() => {
    if (prefersReducedMotion) {
      logoRevealedRef.current = true;
      setLogoRevealed(true);
      return;
    }

    const revealFallback = window.setTimeout(() => {
      logoRevealedRef.current = true;
      setLogoRevealed(true);
    }, 450);

    return () => window.clearTimeout(revealFallback);
  }, [prefersReducedMotion]);

  // Track real page, font, logo asset, and above-the-fold image initialization
  useEffect(() => {
    let cancelled = false;

    const markReady = () => {
      if (cancelled) return;
      targetProgressRef.current = 100;
      allReadyRef.current = true;
    };

    const hardFailsafe = window.setTimeout(markReady, 1800);

    const trackReadiness = async () => {
      await Promise.all([waitForWindowLoad(1200), waitForLogoAsset(900)]);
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

  // Advance orange indicator smoothly once logo reveal has appeared and readiness completes
  useEffect(() => {
    let rafId = 0;
    let current = prefersReducedMotion ? 100 : 12;
    let finished = false;

    const tick = () => {
      if (finished) return;

      const stageReady = logoRevealedRef.current;
      const effectiveTarget = stageReady
        ? targetProgressRef.current
        : Math.min(targetProgressRef.current, 45);

      if (prefersReducedMotion) {
        current = allReadyRef.current ? 100 : effectiveTarget;
      } else {
        const rate = allReadyRef.current && stageReady ? 0.24 : 0.14;
        current += (effectiveTarget - current) * rate;
        if (Math.abs(effectiveTarget - current) < 0.6) {
          current = effectiveTarget;
        }
      }

      const rounded = Math.min(100, Math.round(current));
      setDisplayProgress(rounded);

      if (rounded >= 100 && allReadyRef.current && stageReady) {
        finished = true;
        markLoaderShown();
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
      className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 pointer-events-none bg-transparent select-none w-[min(92vw,440px)]"
    >
      <AnimatePresence onExitComplete={onComplete}>
        {visible && (
          <motion.div
            key="trimurti-front-loader"
            initial={{ opacity: 1 }}
            exit={{
              opacity: 0,
              scale: prefersReducedMotion ? 1 : 0.97,
              transition: {
                duration: prefersReducedMotion ? 0.08 : 0.28,
                ease: [0.16, 1, 0.3, 1],
              },
            }}
            className="flex flex-col items-center gap-3.5 bg-transparent text-center"
          >
            {/* Stage 1: Reveal official NEW Trimurti logo first with smooth fade-in and subtle scale */}
            <motion.div
              data-testid="front-loader-logo"
              initial={prefersReducedMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{
                duration: prefersReducedMotion ? 0.08 : 0.34,
                ease: [0.16, 1, 0.3, 1],
              }}
              onAnimationComplete={() => {
                logoRevealedRef.current = true;
                setLogoRevealed(true);
              }}
              className="bg-transparent flex justify-center"
            >
              <img
                src={trimurtiLoadingLogo}
                alt="TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED"
                loading="eager"
                decoding="sync"
                draggable={false}
                className="w-[250px] sm:w-[330px] max-w-[82vw] aspect-[1002/262] object-contain drop-shadow-[0_2px_10px_rgba(255,255,255,0.92)] select-none"
              />
            </motion.div>

            {/* Stage 2: Start company name + smooth #FF6B18 orange loading animation after logo appears */}
            <motion.div
              data-testid="front-loader-progress"
              initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }}
              animate={
                logoRevealed
                  ? { opacity: 1, y: 0 }
                  : { opacity: 0, y: prefersReducedMotion ? 0 : 6 }
              }
              transition={{
                duration: prefersReducedMotion ? 0.05 : 0.25,
                ease: 'easeOut',
              }}
              className="flex flex-col items-center gap-2.5 bg-transparent"
            >
              <p className="text-[10px] sm:text-[11px] font-extrabold tracking-[0.18em] uppercase text-[#171717] drop-shadow-[0_1px_8px_rgba(255,255,255,0.95)] px-2">
                TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED
              </p>

              <div className="w-28 sm:w-36 flex flex-col items-center gap-2 bg-transparent">
                <div className="relative w-full h-[3px] rounded-full bg-[#FF6B18]/20 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#FF6B18] shadow-[0_0_8px_rgba(255,107,24,0.55)] transition-[width] duration-100 ease-out"
                    style={{ width: `${logoRevealed ? displayProgress : 0}%` }}
                  />
                  {!prefersReducedMotion && logoRevealed && (
                    <motion.div
                      className="absolute inset-y-0 w-9 bg-gradient-to-r from-transparent via-white/80 to-transparent"
                      animate={{ x: [-36, 144] }}
                      transition={{ duration: 1.05, repeat: Infinity, ease: 'easeInOut' }}
                    />
                  )}
                </div>

                {!prefersReducedMotion && logoRevealed && (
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
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
