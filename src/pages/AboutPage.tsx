import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { INITIAL_COMPANY_PROFILE } from '../lib/seedData';
import { fetchCompanyProfile } from '../lib/supabase';
import { CompanyProfile } from '../types';
import { ShareholdingChart } from '../components/about/ShareholdingChart';
import {
  Shield, Target, Compass, CheckCircle2, ArrowUpRight,
  Pickaxe, Building2, Briefcase, Award, Users, Mail, Phone, Globe, FileText,
} from 'lucide-react';

function getInitials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() || '').join('');
}

export const AboutPage: React.FC = () => {
  const [profile, setProfile] = useState<CompanyProfile>(INITIAL_COMPANY_PROFILE);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    fetchCompanyProfile()
      .then((data) => { if (data) setProfile(data); setLoadError(null); })
      .catch((err) => {
        console.warn('Failed to fetch company profile:', err);
        setLoadError('Unable to reach live directory; displaying baseline verified corporate records.');
      })
      .finally(() => setLoading(false));
  }, []);

  const orderedDirectors = [...(profile.directors || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const companyDetailRows = [
    { label: 'Legal Company Name', value: profile.details.legalName },
    { label: 'Company Type', value: profile.details.companyType },
    { label: 'Business Sector', value: profile.details.businessSector },
    { label: 'Registered Office Address', value: profile.details.registeredOfficeAddress },
    { label: 'CIN (Corporate Identification Number)', value: profile.details.cin },
    { label: 'Incorporation Date', value: profile.details.incorporationDate },
    { label: 'Official Email', value: profile.details.officialEmail, href: profile.details.officialEmail ? `mailto:${profile.details.officialEmail}` : undefined },
    { label: 'Contact Number', value: profile.details.contactNumber, href: profile.details.contactNumber ? `tel:${profile.details.contactNumber.replace(/\s+/g, '')}` : undefined },
    {
      label: 'Website',
      value: profile.details.website,
      href: profile.details.website
        ? /^https?:\/\//i.test(profile.details.website.trim())
          ? profile.details.website.trim()
          : `https://${profile.details.website.trim()}`
        : undefined,
      external: true,
    },
  ];

  return (
    <div className="pt-32 pb-24 bg-white text-[#171717] min-h-screen">
      {/* Page Header */}
      <section className="max-w-7xl mx-auto px-6 md:px-10 pb-16 border-b border-[#E5E7EB]">
        <div className="max-w-4xl space-y-5">
          <div className="inline-flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B18]" />
            <span className="text-xs font-bold tracking-[0.22em] text-[#FF6B18] uppercase">
              Corporate Profile &amp; Leadership
            </span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-black tracking-tight leading-[1.05] text-[#171717]">
            <span className="block text-xs sm:text-sm font-bold tracking-[0.22em] text-[#626B75] uppercase mb-3">
              {profile.companyName}
            </span>
            Strength beneath <br />
            <span className="text-[#FF6B18]">every structure.</span>
          </h1>

          <p className="inline-block px-3.5 py-1.5 bg-[#F5F6F8] border border-[#FF6B18]/40 text-xs sm:text-sm font-bold tracking-wider text-[#171717] uppercase">
            {profile.tagline}
          </p>

          <p className="text-base sm:text-lg text-[#626B75] font-light leading-relaxed pt-1">
            {profile.introduction}
          </p>
        </div>
      </section>

      {/* 1. COMPANY OVERVIEW SECTION */}
      <section id="company-overview" className="max-w-7xl mx-auto px-6 md:px-10 py-20 space-y-12 border-b border-[#E5E7EB]">
        {loading && (
          <div className="p-3 bg-[#F5F6F8] border border-[#E5E7EB] text-xs text-[#626B75] flex items-center gap-2">
            <span className="w-3.5 h-3.5 border-2 border-[#FF6B18] border-t-transparent rounded-full animate-spin" />
            <span>Synchronizing latest verified corporate records…</span>
          </div>
        )}
        {loadError && (
          <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 text-xs">{loadError}</div>
        )}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-[#FF6B18]">
              <Building2 className="w-4 h-4" />
              <span>Corporate Profile</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-[#171717]">Company Overview</h2>
          </div>
          <p className="text-xs sm:text-sm text-[#626B75] max-w-md">
            Structured mining support, industrial earthwork, and infrastructure delivery guided by field accountability.
          </p>
        </div>

        {/* Introduction, About, Nature of Business, Mining & Infra Activities */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[
            { num: '01', icon: null, label: 'Company Introduction', title: 'Who We Are', content: profile.introduction },
            { num: '02', icon: null, label: 'Corporate Capability', title: 'About Our Company', content: profile.aboutCompany },
            { num: '03', icon: <Briefcase className="w-4 h-4" />, label: 'Nature of Business', title: 'Core Operating Sectors', content: profile.natureOfBusiness },
            { num: '04', icon: <Pickaxe className="w-4 h-4" />, label: 'Mining & Infrastructure Operations', title: 'Our Business Activities', content: profile.miningAndInfraActivities },
          ].map((item, idx) => (
            <motion.article
              key={item.num}
              initial={{ opacity: 1, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.45, delay: idx * 0.05 }}
              className="p-8 bg-[#F5F6F8] border border-[#E5E7EB] space-y-3 hover:border-[#FF6B18]/50 transition-colors"
            >
              <div className="flex items-center gap-2 text-[#FF6B18]">
                {item.icon}
                <span className="text-[11px] font-bold uppercase tracking-[0.2em]">
                  {item.num} · {item.label}
                </span>
              </div>
              <h3 className="text-xl font-bold text-[#171717]">{item.title}</h3>
              <p className="text-sm text-[#626B75] leading-relaxed">{item.content}</p>
            </motion.article>
          ))}
        </div>

        {/* Vision & Mission */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <motion.div
            initial={{ opacity: 1, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.45 }}
            className="p-8 bg-white border-l-4 border-l-[#FF6B18] border-y border-r border-[#E5E7EB] space-y-3 shadow-card"
          >
            <div className="flex items-center gap-2.5 text-[#FF6B18]">
              <Compass className="w-5 h-5" />
              <h3 className="text-lg font-bold uppercase tracking-wider text-[#171717]">Vision</h3>
            </div>
            <p className="text-sm sm:text-base text-[#626B75] leading-relaxed">{profile.vision}</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 1, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.45, delay: 0.08 }}
            className="p-8 bg-white border-l-4 border-l-[#626B75] border-y border-r border-[#E5E7EB] space-y-3 shadow-card"
          >
            <div className="flex items-center gap-2.5 text-[#FF6B18]">
              <Target className="w-5 h-5" />
              <h3 className="text-lg font-bold uppercase tracking-wider text-[#171717]">Mission</h3>
            </div>
            <p className="text-sm sm:text-base text-[#626B75] leading-relaxed">{profile.mission}</p>
          </motion.div>
        </div>

        {/* Core Values */}
        {profile.coreValues && profile.coreValues.length > 0 && (
          <div className="space-y-6 pt-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-[#FF6B18]">
              <Award className="w-4 h-4" />
              <h3>Core Values</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {profile.coreValues.map((val, idx) => (
                <div
                  key={`${val.title}-${idx}`}
                  className="p-6 bg-white border border-[#E5E7EB] space-y-2.5 hover:border-[#FF6B18]/60 hover:shadow-card transition-all"
                >
                  <CheckCircle2 className="w-5 h-5 text-[#FF6B18]" />
                  <h4 className="text-sm font-bold text-[#171717]">{val.title}</h4>
                  <p className="text-xs text-[#626B75] leading-relaxed">{val.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Commitment to Quality and Safety */}
        <div className="p-8 sm:p-10 bg-gradient-to-r from-[#FFF7F3] to-[#FFF5F0] border border-[#FF6B18]/20 flex flex-col md:flex-row items-start md:items-center gap-6">
          <div className="p-4 bg-[#FF6B18]/10 border border-[#FF6B18]/30 text-[#FF6B18] flex-shrink-0">
            <Shield className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-[#171717]">Quality &amp; Safety Commitment</h3>
            <p className="text-sm text-[#626B75] leading-relaxed">{profile.qualityAndSafetyCommitment}</p>
          </div>
        </div>
      </section>

      {/* Philosophy & Highwall Showcase Section */}
      <section className="max-w-7xl mx-auto px-6 md:px-10 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <div className="lg:col-span-6 space-y-6">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#171717]">
              Execution-First Philosophy
            </h2>
            <p className="text-sm sm:text-base text-[#626B75] leading-relaxed">
              We bring together rigorous on-ground coordination, capable heavy plant resources and an unyielding commitment to dependable delivery. Every engagement is approached with disciplined planning, transparent client communication, and strict adherence to environmental protocols.
            </p>
            <p className="text-sm sm:text-base text-[#626B75] leading-relaxed">
              From open-cast mining overburden extraction to multi-hectare industrial earthwork and reinforced haul road construction, Trimurti operates where terrain demands resilience, precision and heavy machinery mobilization.
            </p>

            <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 bg-[#F5F6F8] border border-[#E5E7EB]">
                <Target className="w-6 h-6 text-[#FF6B18] mb-2" />
                <h3 className="text-sm font-bold text-[#171717]">Accountable Delivery</h3>
                <p className="text-xs text-[#626B75] mt-1">Direct managerial superintendence across active sites.</p>
              </div>
              <div className="p-4 bg-[#F5F6F8] border border-[#E5E7EB]">
                <Shield className="w-6 h-6 text-[#FF6B18] mb-2" />
                <h3 className="text-sm font-bold text-[#171717]">Zero-Harm Standard</h3>
                <p className="text-xs text-[#626B75] mt-1">Daily safety briefings, PPE protocols, and pit slope checks.</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative group overflow-hidden border border-[#E5E7EB] shadow-card bg-white">
              <img
                src="https://images.unsplash.com/photo-1680463990599-9d318aaecf71?auto=format&fit=crop&w=1600&q=85"
                alt="Open-cast surface mining highwall excavation by Trimurti Mining and Infrastructure"
                loading="lazy"
                className="w-full h-[450px] object-cover"
              />
              <div className="absolute bottom-6 left-6 right-6 p-4 bg-white/95 backdrop-blur-md border border-[#E5E7EB] shadow-card">
                <p className="text-xs font-bold text-[#FF6B18] uppercase tracking-wider">Demanding Ground Realities</p>
                <p className="text-xs text-[#171717]">Continuous operations executed with heavy hydraulic plant machinery</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2 & 3. MEET OUR LEADERSHIP & SHAREHOLDING */}
      <section id="leadership" className="bg-[#F5F6F8] py-20 border-y border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-6 md:px-10 space-y-14">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E5E7EB] pb-8">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-[#FF6B18]">
                <Users className="w-4 h-4" />
                <span>Board of Directors</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-[#171717]">
                MEET OUR LEADERSHIP
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#626B75] max-w-md">
              Ownership stewardship and executive governance driving TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED.
            </p>
          </div>

          {/* Director Profile Cards — Passport Portrait Style */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
            {orderedDirectors.map((director, idx) => (
              <motion.article
                key={director.id || idx}
                initial={{ opacity: 1, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.45, delay: idx * 0.08 }}
                className="bg-white border border-[#E5E7EB] overflow-hidden flex flex-col justify-between h-full hover:border-[#FF6B18]/50 hover:shadow-card transition-all"
              >
                <div>
                  {/* Director Photo — True 3:4 Passport Portrait Stage */}
                  <div className="relative bg-[#F5F6F8] border-b border-[#E5E7EB] px-6 py-8 flex items-center justify-center">
                    <div className="w-full max-w-[260px] sm:max-w-[290px] aspect-[3/4] bg-white border border-[#E5E7EB] shadow-card overflow-hidden p-2 flex items-center justify-center">
                      {director.photoUrl ? (
                        <img
                          src={director.photoUrl}
                          alt={`${director.name} - ${director.designation}, TRIMURTI MINING AND INFRASTRUCTURE PRIVATE LIMITED`}
                          className="w-full h-full object-contain object-center"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-[#F5F6F8] select-none px-6 text-center">
                          <div className="w-24 h-24 border-2 border-[#FF6B18]/50 bg-white flex items-center justify-center mb-3">
                            <span className="text-3xl font-black tracking-wider text-[#FF6B18]">
                              {getInitials(director.name)}
                            </span>
                          </div>
                          <span className="text-[11px] uppercase tracking-[0.2em] text-[#626B75] font-semibold">
                            {director.designation}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Ownership Share Badge */}
                    <div className="absolute top-4 right-4">
                      <span className="px-3 py-1.5 bg-white/95 backdrop-blur-md border border-[#FF6B18]/50 text-xs font-mono font-bold text-[#FF6B18] shadow-card">
                        Ownership Share: {director.ownershipPercent}%
                      </span>
                    </div>
                  </div>

                  {/* Director Content */}
                  <div className="p-8 space-y-4">
                    <div className="space-y-1">
                      <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#FF6B18] block">
                        {director.designation}
                      </span>
                      <h3 className="text-2xl font-black text-[#171717] tracking-tight">
                        {director.name}
                      </h3>
                    </div>

                    {director.bio && (
                      <p className="text-sm text-[#626B75] leading-relaxed">{director.bio}</p>
                    )}
                  </div>
                </div>

                {/* Optional Admin-Entered Contact Info */}
                {(director.email || director.phone) && (
                  <div className="px-8 py-4 bg-[#F5F6F8] border-t border-[#E5E7EB] flex flex-wrap items-center gap-4 text-xs text-[#626B75]">
                    {director.email && (
                      <a
                        href={`mailto:${director.email}`}
                        className="inline-flex items-center gap-1.5 hover:text-[#FF6B18] transition-colors"
                      >
                        <Mail className="w-3.5 h-3.5 text-[#FF6B18]" />
                        <span>{director.email}</span>
                      </a>
                    )}
                    {director.phone && (
                      <a
                        href={`tel:${director.phone.replace(/\s+/g, '')}`}
                        className="inline-flex items-center gap-1.5 hover:text-[#FF6B18] transition-colors"
                      >
                        <Phone className="w-3.5 h-3.5 text-[#FF6B18]" />
                        <span>{director.phone}</span>
                      </a>
                    )}
                  </div>
                )}
              </motion.article>
            ))}
          </div>

          {/* Shareholding Distribution Graphic */}
          {orderedDirectors.length > 0 && <ShareholdingChart directors={orderedDirectors} />}
        </div>
      </section>

      {/* Pillars Section */}
      <section className="bg-white py-20 border-b border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-6 md:px-10">
          <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#FF6B18]">Our Foundation</p>
            <h2 className="text-3xl font-black text-[#171717]">Operational Principles</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { num: '01', title: 'Site-Level Leadership', desc: 'Our leadership team is present on the ground. Decisions are made with direct observation of terrain conditions, machine telematics, and weather factors.' },
              { num: '02', title: 'Fleet Reliability', desc: 'Preventive maintenance schedules, mobile fuel bowsers, on-site mechanical teams and fast spare dispatch safeguard continuous cycle times.' },
              { num: '03', title: 'Environmental Stewardship', desc: 'Systematic water sprinkling for dust control, organized overburden slope stabilization, and drainage management safeguard the surrounding biosphere.' },
            ].map((p) => (
              <div key={p.num} className="p-8 bg-[#F5F6F8] border border-[#E5E7EB] space-y-4 hover:border-[#FF6B18]/50 hover:shadow-card transition-all">
                <span className="text-2xl font-black text-[#FF6B18] font-mono">{p.num}</span>
                <h3 className="text-xl font-bold text-[#171717]">{p.title}</h3>
                <p className="text-xs sm:text-sm text-[#626B75] leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Company Details Table */}
      {companyDetailRows.length > 0 && (
        <section id="company-details" className="max-w-7xl mx-auto px-6 md:px-10 pt-20">
          <div className="bg-white border border-[#E5E7EB] overflow-hidden shadow-card">
            <div className="p-6 sm:p-8 bg-[#F5F6F8] border-b border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-[#FF6B18]">
                  <FileText className="w-4 h-4" />
                  <span>Corporate Records</span>
                </div>
                <h2 className="text-2xl font-black text-[#171717]">Company Details</h2>
              </div>
              <span className="text-[11px] text-[#626B75] font-mono uppercase">
                Verified Enterprise Information
              </span>
            </div>

            <div className="divide-y divide-[#E5E7EB]">
              {companyDetailRows.map((row) => {
                const hasValue = Boolean(row.value && row.value.trim().length > 0);
                return (
                  <div
                    key={row.label}
                    className="grid grid-cols-1 md:grid-cols-12 px-6 sm:px-8 py-4 gap-2 md:gap-6 items-center hover:bg-[#F5F6F8] transition-colors"
                  >
                    <div className="md:col-span-4 text-xs font-bold uppercase tracking-wider text-[#626B75]">
                      {row.label}
                    </div>
                    <div className="md:col-span-8 text-sm font-medium text-[#171717] break-words">
                      {hasValue ? (
                        row.href ? (
                          <a
                            href={row.href}
                            target={row.external ? '_blank' : undefined}
                            rel={row.external ? 'noreferrer' : undefined}
                            className="inline-flex items-center gap-1.5 text-[#FF6B18] hover:underline"
                          >
                            {row.external && <Globe className="w-3.5 h-3.5 flex-shrink-0" />}
                            <span>{row.value}</span>
                          </a>
                        ) : (row.value)
                      ) : (
                        <span className="text-xs text-[#9CA3AF] italic" aria-label="Not yet verified">—</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* CTA Box */}
      <section className="max-w-7xl mx-auto px-6 md:px-10 pt-20">
        <div className="p-10 md:p-14 bg-gradient-to-r from-[#F5F6F8] to-[#EEF0F3] border border-[#E5E7EB] flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-2">
            <h3 className="text-2xl sm:text-3xl font-bold text-[#171717]">Partner With Trimurti</h3>
            <p className="text-xs sm:text-sm text-[#626B75] max-w-xl">
              Discuss tender requirements, plant mobilization schedules, and project timelines with our operations division.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/services" className="btn-secondary text-xs whitespace-nowrap">Explore Services</Link>
            <Link to="/projects" className="btn-secondary text-xs whitespace-nowrap">View Projects</Link>
            <Link to="/contact" className="btn-primary text-xs whitespace-nowrap">
              Initiate Project Discussion
              <ArrowUpRight className="w-4 h-4 ml-1" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
