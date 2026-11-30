import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { adminAuth, isLiveSupabase } from '../../lib/supabase';
import { BrandLogo } from '../../components/ui/BrandLogo';
import trimurtiLoadingLogo from '../../assets/trimurti-loading-logo.png';
import { Lock, Mail, ArrowRight, AlertCircle, CheckCircle2, ArrowLeft } from 'lucide-react';

const LOGIN_MIN_DURATION_MS = 6000;

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [loginProgress, setLoginProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);

  const submittingRef = useRef(false);
  const isMountedRef = useRef(true);
  const delayTimerRef = useRef<number | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    // Check if already authenticated
    adminAuth.getSession().then((session) => {
      if (isMountedRef.current && !submittingRef.current && session.authenticated) {
        navigate('/admin', { replace: true });
      }
    });

    return () => {
      isMountedRef.current = false;
      if (delayTimerRef.current !== null) {
        window.clearTimeout(delayTimerRef.current);
        delayTimerRef.current = null;
      }
    };
  }, [navigate]);

  // Smoothly animate the orange progress bar across the 6-second sign-in window
  useEffect(() => {
    if (!loading) {
      setLoginProgress(0);
      return;
    }

    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      if (!isMountedRef.current) return;
      const elapsed = now - startTime;
      if (prefersReducedMotion) {
        setLoginProgress(100);
        return;
      }
      const next = Math.min(96, Math.round((elapsed / 5700) * 96));
      setLoginProgress(next);
      if (elapsed < 5700) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [loading, prefersReducedMotion]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || loading || resettingPassword) {
      return;
    }

    submittingRef.current = true;
    const startedAt = Date.now();
    setLoading(true);
    setLoginProgress(prefersReducedMotion ? 100 : 4);
    setError(null);
    setResetSent(false);

    try {
      const result = await adminAuth.signIn(email, password);

      if (!isMountedRef.current) return;

      if (!result.success) {
        setLoading(false);
        submittingRef.current = false;
        setError(result.error || 'Authentication failed. Please verify credentials.');
        return;
      }

      const elapsed = Date.now() - startedAt;
      const remaining = Math.max(0, LOGIN_MIN_DURATION_MS - elapsed);

      if (remaining > 0) {
        await new Promise<void>((resolve) => {
          delayTimerRef.current = window.setTimeout(() => {
            delayTimerRef.current = null;
            resolve();
          }, remaining);
        });
      }

      if (!isMountedRef.current) return;

      setLoginProgress(100);
      navigate('/admin', { replace: true });
    } catch (err) {
      if (!isMountedRef.current) return;
      setLoading(false);
      submittingRef.current = false;
      setError(
        err instanceof Error ? err.message : 'Authentication failed. Please verify credentials.'
      );
    }
  };

  const handleForgotPassword = async () => {
    if (loading || resettingPassword || submittingRef.current) return;
    if (!email) {
      setError('Please enter your administrator email address first.');
      return;
    }
    setResettingPassword(true);
    setError(null);
    setResetSent(false);
    try {
      const res = await adminAuth.resetPassword(email);
      if (!isMountedRef.current) return;
      if (res.success) {
        setResetSent(true);
      } else {
        setError(res.error || 'Failed to dispatch password recovery link.');
      }
    } finally {
      if (isMountedRef.current) {
        setResettingPassword(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F6F8] text-[#171717] flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden">
      {/* Background industrial grid */}
      <div className="absolute inset-0 bg-grid-pattern opacity-40 pointer-events-none" />
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-[#FF6B18]/10 rounded-full blur-3xl pointer-events-none" />

      {/* Back to site link */}
      <div className="w-full max-w-md mb-6 relative z-10">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#626B75] hover:text-[#FF6B18] transition-colors uppercase tracking-wider"
        >
          <ArrowLeft className="w-4 h-4" />
          Return to Public Website
        </Link>
      </div>

      {loading ? (
        <div
          data-testid="admin-signing-in-loader"
          role="status"
          aria-live="polite"
          className="w-full max-w-md bg-white border border-[#E5E7EB] p-10 sm:p-12 shadow-elevated relative z-10 flex flex-col items-center text-center"
        >
          <img
            src={trimurtiLoadingLogo}
            alt="TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED"
            loading="eager"
            decoding="sync"
            draggable={false}
            className="w-[260px] sm:w-[310px] max-w-full aspect-[1002/262] object-contain select-none mb-8"
          />

          {/* Professional orange loading animation */}
          <div className="w-full max-w-[240px] flex flex-col items-center gap-3 mb-5">
            <div className="relative w-full h-1.5 rounded-full bg-[#FF6B18]/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#FF6B18] shadow-[0_0_10px_rgba(255,107,24,0.45)] transition-[width] duration-150 ease-out"
                style={{ width: `${loginProgress}%` }}
              />
              {!prefersReducedMotion && (
                <motion.div
                  className="absolute inset-y-0 w-14 bg-gradient-to-r from-transparent via-white/75 to-transparent"
                  animate={{ x: [-56, 240] }}
                  transition={{ duration: 1.15, repeat: Infinity, ease: 'easeInOut' }}
                />
              )}
            </div>

            {!prefersReducedMotion && (
              <div className="flex items-center gap-2">
                {[0, 1, 2].map((dot) => (
                  <motion.span
                    key={dot}
                    className="w-2 h-2 rounded-full bg-[#FF6B18]"
                    animate={{ opacity: [0.35, 1, 0.35], scale: [0.85, 1.2, 0.85] }}
                    transition={{
                      duration: 0.95,
                      repeat: Infinity,
                      ease: 'easeInOut',
                      delay: dot * 0.18,
                    }}
                  />
                ))}
              </div>
            )}
          </div>

          <p className="text-sm font-bold tracking-wide text-[#171717]">Signing in...</p>
          <p className="text-xs text-[#626B75] mt-1.5">
            Verifying administrator credentials and portal access
          </p>
        </div>
      ) : (
        <div className="w-full max-w-md bg-white border border-[#E5E7EB] p-8 sm:p-10 shadow-elevated relative z-10">
          {/* Header */}
          <div className="space-y-4 text-center mb-8">
            <div className="flex justify-center">
              <BrandLogo isAdmin={true} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#171717]">
                Administrator Authentication
              </h1>
              <p className="text-xs text-[#626B75] mt-1">
                Protected operations management portal
              </p>
            </div>
          </div>

          {/* Security Notice */}
          <div className="p-3.5 mb-6 bg-[#F5F6F8] border border-[#E5E7EB] text-[11px] text-[#626B75] leading-relaxed">
            <span className="font-bold text-[#FF6B18] block uppercase tracking-wider mb-0.5">
              Restricted Authorization
            </span>
            Authorized Trimurti personnel only. There is no public registration. Every login attempt is audited with IP and timestamp verification.
          </div>

          {/* Error Alert */}
          {error && (
            <div
              role="alert"
              className="p-3 mb-6 bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-500 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Password Reset Confirmation */}
          {resetSent && (
            <div className="p-3 mb-6 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-500 mt-0.5" />
              <span>Password reset instructions have been dispatched to your email address.</span>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#626B75]">
                Administrator Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  disabled={loading || resettingPassword}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@trimurti.com"
                  className="w-full bg-[#F5F6F8] border border-[#E5E7EB] pl-10 pr-4 py-3 text-xs text-[#171717] placeholder-[#9CA3AF] focus:outline-none focus:border-[#FF6B18] focus:bg-white transition-colors disabled:opacity-60"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#626B75]">
                  Password
                </label>
                <button
                  type="button"
                  disabled={loading || resettingPassword}
                  onClick={handleForgotPassword}
                  className="text-[10px] text-[#FF6B18] hover:underline uppercase tracking-wider font-semibold disabled:opacity-50"
                >
                  {resettingPassword ? 'Sending Reset…' : 'Reset Password'}
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  disabled={loading || resettingPassword}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-[#F5F6F8] border border-[#E5E7EB] pl-10 pr-4 py-3 text-xs text-[#171717] placeholder-[#9CA3AF] focus:outline-none focus:border-[#FF6B18] focus:bg-white transition-colors disabled:opacity-60"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || resettingPassword}
              className="btn-primary w-full py-3.5 text-xs tracking-wider justify-center disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <span>Secure Sign In</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </button>
          </form>

          {/* Demo Mode Notice */}
          {!isLiveSupabase && (
            <div className="mt-8 pt-6 border-t border-[#E5E7EB] text-center space-y-1">
              <span className="text-[10px] text-[#FF6B18] uppercase tracking-wider font-bold block">
                Demo Test Credentials
              </span>
              <p className="text-[11px] text-[#626B75]">
                Email: <code className="text-[#171717] bg-[#F5F6F8] border border-[#E5E7EB] px-1.5 py-0.5 font-mono">admin@trimurti.com</code>
              </p>
              <p className="text-[11px] text-[#626B75]">
                Password: <code className="text-[#171717] bg-[#F5F6F8] border border-[#E5E7EB] px-1.5 py-0.5 font-mono">Trimurti@2026</code>
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
