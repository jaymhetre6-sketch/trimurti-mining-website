import React from 'react';
import { Link } from 'react-router-dom';
import { ContactSection } from '../components/home/ContactSection';
import { BRAND_INFO } from '../lib/seedData';
import { Clock, MessageSquare, ShieldCheck, ArrowUpRight } from 'lucide-react';

export const ContactPage: React.FC = () => {
  return (
    <div className="pt-32 pb-12 bg-white text-[#171717] min-h-screen">
      {/* Page Header */}
      <section className="max-w-7xl mx-auto px-6 md:px-10 pb-12 border-b border-[#E5E7EB]">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B18]" />
            <span className="text-xs font-bold tracking-[0.22em] text-[#FF6B18] uppercase">Direct Communications</span>
          </div>
          <h1 className="text-4xl sm:text-6xl font-black tracking-tight leading-[1.05] text-[#171717]">
            Contact &amp; <br />
            <span className="text-[#FF6B18]">mobilization.</span>
          </h1>
          <p className="text-base sm:text-lg text-[#626B75] font-light leading-relaxed pt-2">
            Connect with TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED for open-cast mining services, bulk excavation tenders, road construction quotes, and heavy machinery mobilization.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link to="/services" className="btn-secondary text-xs py-2.5 px-4">
              Mining &amp; Infra Services
              <ArrowUpRight className="w-3.5 h-3.5 text-[#FF6B18]" />
            </Link>
            <Link to="/projects" className="btn-secondary text-xs py-2.5 px-4">View Projects</Link>
            <Link to="/about" className="btn-secondary text-xs py-2.5 px-4">Company &amp; Leadership</Link>
          </div>
        </div>
      </section>

      {/* Embed Contact Section */}
      <ContactSection />

      {/* Regional Operational Corridors */}
      <section className="max-w-7xl mx-auto px-6 md:px-10 py-16 border-t border-[#E5E7EB]">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 bg-[#F5F6F8] border border-[#E5E7EB] space-y-2">
            <Clock className="w-5 h-5 text-[#FF6B18]" />
            <h2 className="text-sm font-bold text-[#171717]">Operating Hours</h2>
            <p className="text-xs text-[#626B75] leading-relaxed">
              Administrative: Mon – Sat: 08:30 – 19:00 IST <br />
              Field Operations &amp; Haulage: 24 Hours / 7 Days continuous dispatch.
            </p>
          </div>

          <div className="p-6 bg-[#F5F6F8] border border-[#E5E7EB] space-y-2">
            <ShieldCheck className="w-5 h-5 text-emerald-500" />
            <h2 className="text-sm font-bold text-[#171717]">Tender &amp; RFP Response</h2>
            <p className="text-xs text-[#626B75] leading-relaxed">
              Target response time for commercial inquiries and tender scope documents is within 24 to 48 business hours.
            </p>
          </div>

          <div className="p-6 bg-[#F5F6F8] border border-[#E5E7EB] space-y-2">
            <MessageSquare className="w-5 h-5 text-[#FF6B18]" />
            <h2 className="text-sm font-bold text-[#171717]">Instant WhatsApp Channel</h2>
            <p className="text-xs text-[#626B75] leading-relaxed">
              For urgent mobilization needs or machinery availability queries, connect directly to our operations line via WhatsApp: +91 70285 32906.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
