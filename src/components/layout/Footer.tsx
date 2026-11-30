import React from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../ui/BrandLogo';
import { BRAND_INFO } from '../../lib/seedData';
import { Mail, Phone, MessageSquare, ArrowUp, Shield, MapPin } from 'lucide-react';

export const Footer: React.FC = () => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-[#F5F6F8] border-t border-[#E5E7EB] text-[#626B75] relative overflow-hidden">
      {/* Orange top accent line */}
      <div className="absolute top-0 left-1/4 w-96 h-0.5 bg-gradient-to-r from-transparent via-[#FF6B18]/60 to-transparent" />

      {/* Main Footer Content */}
      <div className="max-w-7xl mx-auto px-6 md:px-10 pt-20 pb-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-8">
          {/* Brand Column (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            <BrandLogo size="footer" />
            <p className="text-xl md:text-2xl font-light text-[#171717] leading-snug tracking-tight">
              Building Infrastructure. <br />
              <span className="font-semibold text-[#FF6B18]">Powering Progress.</span>
            </p>
            <p className="text-sm leading-relaxed text-[#626B75] max-w-md font-sans">
              <strong className="text-[#171717]">TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED</strong> is a mining and infrastructure development company providing mining services, civil construction, road formation, bulk earthwork, and material handling across Maharashtra and regional industrial corridors.
            </p>
            <div className="flex items-center gap-4 pt-2">
              <a
                href={BRAND_INFO.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition-colors"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                WhatsApp +91 70285 32906
              </a>
              <a
                href={BRAND_INFO.telUrl}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#171717] bg-white border border-[#E5E7EB] hover:border-[#FF6B18] transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-[#FF6B18]" />
                Call Directly
              </a>
            </div>
          </div>

          {/* Quick Navigation (2 cols) */}
          <div className="lg:col-span-2 space-y-4">
            <p className="text-xs uppercase tracking-widest text-[#171717] font-bold">
              Navigation
            </p>
            <ul className="space-y-2.5 text-xs">
              {[
                { name: 'Home', path: '/' },
                { name: 'About Company', path: '/about' },
                { name: 'Capabilities & Services', path: '/services' },
                { name: 'Selected Projects', path: '/projects' },
                { name: 'Field Gallery', path: '/gallery' },
                { name: 'News & Updates', path: '/news' },
                { name: 'Contact & Quotes', path: '/contact' },
              ].map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="hover:text-[#FF6B18] transition-colors block py-0.5"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Capabilities (2 cols) */}
          <div className="lg:col-span-2 space-y-4">
            <p className="text-xs uppercase tracking-widest text-[#171717] font-bold">
              Sectors
            </p>
            <ul className="space-y-2.5 text-xs text-[#626B75]">
              {[
                'Mining Operations',
                'Infrastructure Development',
                'Civil Construction',
                'Road Construction',
                'Earthwork & Excavation',
                'Material Handling',
              ].map((sector) => (
                <li key={sector}>
                  <Link to="/services" className="hover:text-[#FF6B18] transition-colors">
                    {sector}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Direct Enquiries (3 cols) */}
          <div className="lg:col-span-3 space-y-4">
            <p className="text-xs uppercase tracking-widest text-[#171717] font-bold">
              Direct Inquiries
            </p>
            <div className="space-y-3 text-xs">
              <a
                href={`mailto:${BRAND_INFO.email}`}
                className="flex items-start gap-3 p-3 bg-white border border-[#E5E7EB] hover:border-[#FF6B18] transition-all group"
              >
                <Mail className="w-4 h-4 text-[#FF6B18] flex-shrink-0 mt-0.5" />
                <div className="overflow-hidden">
                  <span className="block text-[10px] uppercase tracking-wider text-[#626B75] font-medium">Email Inquiries</span>
                  <span className="text-[#171717] font-medium group-hover:text-[#FF6B18] transition-colors break-all">
                    {BRAND_INFO.email}
                  </span>
                </div>
              </a>

              <a
                href={BRAND_INFO.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-start gap-3 p-3 bg-white border border-[#E5E7EB] hover:border-emerald-400 transition-all group"
              >
                <MessageSquare className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-[#626B75] font-medium">WhatsApp Direct</span>
                  <span className="text-[#171717] font-medium group-hover:text-emerald-600 transition-colors">
                    {BRAND_INFO.phoneDisplay}
                  </span>
                </div>
              </a>

              <div className="flex items-start gap-3 p-3 bg-white border border-[#E5E7EB]">
                <MapPin className="w-4 h-4 text-[#FF6B18] flex-shrink-0 mt-0.5" />
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-[#626B75] font-medium">Operating Corridors</span>
                  <span className="text-[#171717] font-medium">
                    Maharashtra &amp; Central-Western Mining &amp; Infrastructure Zones, India
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Line */}
        <div className="mt-16 pt-8 border-t border-[#E5E7EB] flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#626B75]">
          <div className="flex items-center gap-3">
            <span>© {currentYear} TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED.</span>
            <span className="hidden sm:inline">•</span>
            <span className="hidden sm:inline">All rights reserved.</span>
          </div>

          <div className="flex items-center gap-6">
            <Link
              to="/admin/login"
              className="inline-flex items-center gap-1.5 text-[#626B75] hover:text-[#FF6B18] transition-colors font-medium"
            >
              <Shield className="w-3.5 h-3.5 text-[#FF6B18]" />
              Trimurti Portal Administration
            </Link>

            <button
              onClick={scrollToTop}
              className="inline-flex items-center gap-1.5 text-[#171717] hover:text-[#FF6B18] transition-colors"
            >
              Back to top
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
