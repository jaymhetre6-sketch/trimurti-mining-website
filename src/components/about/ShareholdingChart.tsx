import React from 'react';
import { motion } from 'framer-motion';
import { DirectorProfile } from '../../types';
import { PieChart } from 'lucide-react';

interface ShareholdingChartProps {
  directors: DirectorProfile[];
}

const SLICE_COLORS = ['#FF6B18', '#B9C0C9', '#64748B', '#F59E0B', '#94A3B8'];

/**
 * Interactive SVG circular donut chart and horizontal percentage bars displaying director equity distribution.
 */
export const ShareholdingChart: React.FC<ShareholdingChartProps> = ({ directors }) => {
  const sorted = [...directors].sort((a, b) => (b.ownershipPercent || 0) - (a.ownershipPercent || 0));
  const totalShare = sorted.reduce((sum, d) => sum + Math.max(0, Number(d.ownershipPercent) || 0), 0);
  const normalizedTotal = totalShare > 0 ? totalShare : 100;

  const radius = 82;
  const strokeWidth = 24;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;
  const segments = sorted.map((director, idx) => {
    const share = Math.max(0, Number(director.ownershipPercent) || 0);
    const ratio = share / normalizedTotal;
    const segmentLength = ratio * circumference;
    const dashOffset = -cumulativeOffset;
    cumulativeOffset += segmentLength;

    return {
      director,
      share,
      ratioPercent: totalShare > 0 ? (share / totalShare) * 100 : 0,
      segmentLength,
      dashOffset,
      color: SLICE_COLORS[idx % SLICE_COLORS.length],
    };
  });

  return (
    <div className="p-8 sm:p-10 bg-[#171A20] border border-white/10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-white/[0.08]">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-[#FF6B18]">
            <PieChart className="w-4 h-4" />
            <span>Equity Structure</span>
          </div>
          <h3 className="text-2xl sm:text-3xl font-black text-[#F5F5F2] tracking-tight">
            Shareholding Distribution
          </h3>
        </div>
        <p className="text-xs sm:text-sm text-[#B9C0C9] max-w-md">
          Authorized shareholding structure across company directors as maintained in official administrative records.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-10 items-center">
        {/* Circular Donut Graphic */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center">
          <div className="relative w-56 h-56 sm:w-64 sm:h-64 flex items-center justify-center">
            <svg viewBox="0 0 220 220" className="w-full h-full -rotate-90" aria-label="Shareholding Distribution Chart">
              <circle
                cx="110"
                cy="110"
                r={radius}
                fill="none"
                stroke="#111318"
                strokeWidth={strokeWidth}
              />
              {segments.map((seg, i) => (
                <motion.circle
                  key={seg.director.id || i}
                  cx="110"
                  cy="110"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={strokeWidth}
                  strokeLinecap="butt"
                  strokeDasharray={`${Math.max(0, seg.segmentLength - (segments.length > 1 ? 3 : 0))} ${circumference}`}
                  strokeDashoffset={seg.dashOffset}
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.7, delay: i * 0.15 }}
                />
              ))}
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
              <span className="text-3xl sm:text-4xl font-black text-[#F5F5F2] font-mono">
                {totalShare}%
              </span>
              <span className="text-[10px] uppercase tracking-[0.2em] text-[#B9C0C9] font-semibold mt-1">
                Total Equity
              </span>
            </div>
          </div>
        </div>

        {/* Horizontal Stacked Bar & Breakdown */}
        <div className="lg:col-span-7 space-y-6">
          {/* Combined Horizontal Stacked Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] uppercase tracking-wider font-bold text-[#B9C0C9]">
              <span>Combined Ownership Allocation</span>
              <span className="font-mono text-[#F5F5F2]">{totalShare}% Allocated</span>
            </div>
            <div className="w-full h-4 bg-[#111318] border border-white/10 overflow-hidden flex">
              {segments.map((seg, i) => (
                <motion.div
                  key={seg.director.id || i}
                  initial={{ width: 0 }}
                  whileInView={{ width: `${seg.ratioPercent}%` }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.8, delay: i * 0.1 }}
                  style={{ backgroundColor: seg.color }}
                  className="h-full border-r border-[#111318] last:border-r-0"
                  title={`${seg.director.name} – ${seg.share}%`}
                />
              ))}
            </div>
          </div>

          {/* Individual Percentage Rows */}
          <div className="space-y-4">
            {segments.map((seg, i) => (
              <div
                key={seg.director.id || i}
                className="p-4 sm:p-5 bg-[#111318] border border-white/[0.08] space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span
                      className="w-3.5 h-3.5 flex-shrink-0"
                      style={{ backgroundColor: seg.color }}
                    />
                    <div>
                      <p className="text-sm sm:text-base font-bold text-[#F5F5F2]">
                        {seg.director.name}
                      </p>
                      <p className="text-[11px] uppercase tracking-wider text-[#B9C0C9]">
                        {seg.director.designation}
                      </p>
                    </div>
                  </div>
                  <span className="text-xl sm:text-2xl font-black font-mono text-[#FF6B18]">
                    {seg.share}%
                  </span>
                </div>

                <div className="w-full h-2 bg-white/[0.06] overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    whileInView={{ width: `${Math.min(100, seg.ratioPercent)}%` }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.8, delay: 0.1 + i * 0.1 }}
                    style={{ backgroundColor: seg.color }}
                    className="h-full"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
