import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CheckCircle2 } from 'lucide-react';

export const AboutSection: React.FC = () => {
  return (
    <section className="py-24 md:py-32 bg-white text-[#171717] relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 md:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Left Text Column (6 cols) */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.8 }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="inline-flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B18]" />
              <span className="text-xs font-bold tracking-[0.22em] text-[#FF6B18] uppercase">
                Who We Are
              </span>
            </div>

            <h2 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight leading-[1.1] text-[#171717]">
              Strength beneath <br />
              <span className="italic font-light text-[#FF6B18]">every</span> structure.
            </h2>

            <p className="text-base sm:text-lg text-[#171717] leading-relaxed font-normal">
              <strong>TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED</strong> provides mining services, infrastructure development, civil construction, road formation, bulk earthwork, and material handling with a practical, execution-first approach.
            </p>

            <p className="text-sm sm:text-base text-[#626B75] leading-relaxed">
              Led by Directors Gaurav Aabaso Darekar and Ayush Ravindra Shinde, we combine on-ground supervision, well-maintained heavy earthmoving equipment, and reliable project coordination. Every engagement follows careful planning, transparent communication, and respect for environmental and safety protocols.
            </p>

            {/* Core Values Checklist */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3">
              {[
                { title: 'Ground Execution', desc: 'Direct, hands-on site superintendence' },
                { title: 'Stringent Safety', desc: 'Zero-harm operational philosophy' },
                { title: 'Heavy Fleet Readiness', desc: 'High-availability machinery pool' },
                { title: 'Environmental Respect', desc: 'Regulated dust & water controls' },
              ].map((val) => (
                <div key={val.title} className="p-3.5 bg-[#F5F6F8] border border-[#E5E7EB] flex items-start gap-3">
                  <CheckCircle2 className="w-4 h-4 text-[#FF6B18] flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-[#171717]">{val.title}</p>
                    <p className="text-[11px] text-[#626B75]">{val.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-4 flex flex-wrap items-center gap-4">
              <Link to="/about" className="btn-primary text-xs">
                About Our Company
                <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
              </Link>
              <Link to="/services" className="btn-secondary text-xs">
                Discover Our Services
              </Link>
              <Link to="/projects" className="btn-secondary text-xs">
                View Projects
              </Link>
            </div>
          </motion.div>

          {/* Right Visual Image Column (6 cols) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.8, delay: 0.15 }}
            className="lg:col-span-6 relative"
          >
            <div className="relative group overflow-hidden border border-[#E5E7EB] shadow-card">
              <img
                src="https://images.unsplash.com/photo-1711012604128-8339024a3e12?auto=format&fit=crop&w=1400&q=85"
                alt="Hydraulic excavator loading material into a haul tipper for TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED"
                loading="lazy"
                decoding="async"
                className="w-full h-[420px] md:h-[520px] object-cover transition-transform duration-700 group-hover:scale-105"
              />

              {/* Floating info tag */}
              <div className="absolute bottom-6 left-6 right-6 p-4 bg-white/95 backdrop-blur-md border border-[#E5E7EB] flex items-center justify-between shadow-card">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#FF6B18] font-bold">
                    Field Capability
                  </p>
                  <p className="text-xs text-[#171717] font-medium">
                    Excavator loading material into a haul truck at an active pit
                  </p>
                </div>
                <span className="text-[10px] text-[#626B75] border border-[#E5E7EB] px-2 py-1 uppercase tracking-wider hidden sm:block">
                  Representative Imagery
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
