import React from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowUpRight, ShieldCheck, Clock, Award, Hammer } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BRAND_INFO } from '../../lib/seedData';

export const Hero: React.FC = () => {
  const scrollToExplore = () => {
    const el = document.getElementById('services-overview');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section className="relative min-h-screen flex flex-col justify-between pt-32 pb-12 px-6 md:px-10 overflow-hidden bg-white text-[#171717] border-b border-[#E5E7EB]">
      {/* Original Industrial Background Image with Subtle Readability Gradient */}
      <motion.div
        initial={{ scale: 1.04, opacity: 1 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        className="absolute inset-0 z-0 overflow-hidden bg-[#F5F6F8] bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1680463990599-9d318aaecf71?auto=format&fit=crop&w=1920&q=80')",
        }}
      >
        <img
          src="https://images.unsplash.com/photo-1680463990599-9d318aaecf71?auto=format&fit=crop&w=1920&q=80"
          alt="TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED open-cast mining operations in Maharashtra"
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-100"
        />
        {/* Balanced readability gradients that keep the mining & machinery imagery clearly visible */}
        <div className="absolute inset-0 bg-gradient-to-b from-white/75 via-white/45 to-white/80 md:hidden" />
        <div className="hidden md:block absolute inset-0 bg-gradient-to-r from-white/90 via-white/60 to-white/15" />
        <div className="hidden md:block absolute inset-0 bg-gradient-to-b from-white/50 via-transparent to-white/75" />
        <div className="absolute inset-0 bg-grid-pattern opacity-25" />
      </motion.div>

      {/* Main Hero Content */}
      <div className="relative z-10 max-w-7xl mx-auto w-full my-auto py-12">
        <div className="max-w-4xl space-y-6">
          {/* Eyebrow / Kicker */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="inline-flex items-center gap-2.5 px-3.5 py-1.5 bg-[#F5F6F8] border border-[#E5E7EB] shadow-card"
          >
            <span className="w-2 h-2 rounded-full bg-[#FF6B18] animate-pulse" />
            <span className="text-[11px] font-bold tracking-[0.22em] uppercase text-[#171717]">
              Built for Demanding Ground
            </span>
          </motion.div>

          {/* Core Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="text-4xl sm:text-6xl lg:text-7xl xl:text-8xl font-black text-[#171717] tracking-tight leading-[1.04]"
          >
            <span className="block text-xs sm:text-sm font-bold tracking-[0.22em] text-[#FF6B18] uppercase mb-3">
              TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED
            </span>
            Building <br />
            Infrastructure.{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FF6B18] via-[#E55807] to-[#FF8A3D]">
              Powering Progress.
            </span>
          </motion.h1>

          {/* Subtitle / Value Proposition */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.35 }}
            className="text-base sm:text-lg md:text-xl text-[#374151] max-w-2xl font-medium leading-relaxed pt-2"
          >
            Trimurti Mining and Infrastructure is a mining and infrastructure company in Maharashtra delivering mining services, infrastructure development, bulk earthwork, civil construction, and heavy fleet haulage.
          </motion.p>

          {/* Call-to-Action Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
            className="flex flex-wrap items-center gap-4 pt-4"
          >
            <button
              onClick={scrollToExplore}
              className="btn-primary text-xs tracking-wider"
            >
              Explore Capabilities
              <ArrowDown className="w-3.5 h-3.5 ml-1" />
            </button>

            <Link
              to="/contact"
              className="btn-secondary text-xs tracking-wider shadow-card"
            >
              Start a Conversation
              <ArrowUpRight className="w-3.5 h-3.5 ml-1 text-[#FF6B18]" />
            </Link>

            <a
              href={BRAND_INFO.whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex items-center gap-2 px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition-colors"
            >
              <span>WhatsApp Direct</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </motion.div>
        </div>
      </div>

      {/* Hero Foot: Metrics & Scroll Prompt */}
      <div className="relative z-10 max-w-7xl mx-auto w-full pt-8 border-t border-[#E5E7EB]">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 items-center">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#F5F6F8] border border-[#E5E7EB] text-[#FF6B18]">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#171717]">100% Safety</p>
              <p className="text-[11px] text-[#626B75]">Zero-Harm Protocol</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#F5F6F8] border border-[#E5E7EB] text-[#FF6B18]">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#171717]">24/7 Operations</p>
              <p className="text-[11px] text-[#626B75]">Continuous Logistics</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#F5F6F8] border border-[#E5E7EB] text-[#FF6B18]">
              <Hammer className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#171717]">Heavy Machinery</p>
              <p className="text-[11px] text-[#626B75]">Excavators &amp; Tippers</p>
            </div>
          </div>

          <div className="flex items-center justify-start md:justify-end">
            <button
              onClick={scrollToExplore}
              className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#626B75] hover:text-[#FF6B18] transition-colors uppercase"
            >
              <span>Scroll to explore</span>
              <ArrowDown className="w-3.5 h-3.5 animate-bounce text-[#FF6B18]" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
