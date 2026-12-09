import React, { useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { formatCompactINR, formatINR } from '../../lib/biEngine';

interface QuarterPoint {
  quarter: string;
  revenue: number;
  units: number;
}

interface QuarterlyBarChartProps {
  data: QuarterPoint[];
}

export const QuarterlyBarChart: React.FC<QuarterlyBarChartProps> = ({ data }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxRev = Math.max(1, ...data.map((d) => d.revenue));

  return (
    <div className="flex flex-col justify-between h-full">
      <div className="flex items-center gap-2 mb-2">
        <TrendingUp className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
          Quarterly Sales Performance
        </h2>
      </div>

      <div className="relative h-44 flex items-end justify-around gap-3 pt-6 pb-2 px-1 border-b border-slate-200 dark:border-slate-800/70">
        {data.map((q, idx) => {
          const pct = Math.max(8, (q.revenue / maxRev) * 100);
          const isHov = hoveredIdx === idx;
          return (
            <div
              key={q.quarter}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="relative flex-1 flex flex-col items-center justify-end h-full cursor-pointer group"
            >
              <span className="text-[10px] font-mono-num font-semibold text-slate-700 dark:text-cyan-100 mb-1.5 whitespace-nowrap">
                {formatCompactINR(q.revenue)}
              </span>
              <div
                className={`w-full max-w-[46px] rounded-t-lg transition-all duration-200 bg-gradient-to-t from-blue-600 via-cyan-500 to-sky-300 ${
                  isHov ? 'brightness-110 shadow-[0_0_20px_rgba(34,211,238,0.5)]' : 'opacity-95'
                }`}
                style={{ height: `${pct}%` }}
              />
              {isHov && (
                <div className="pointer-events-none absolute -top-2 z-20 rounded-lg border border-slate-200 dark:border-cyan-500/30 bg-white dark:bg-[#09122B] px-2.5 py-1.5 shadow-xl text-[10px] whitespace-nowrap">
                  <div className="font-semibold text-slate-900 dark:text-white">{q.quarter}</div>
                  <div className="font-mono-num text-cyan-700 dark:text-cyan-300">
                    {formatINR(q.revenue)}
                  </div>
                  <div className="font-mono-num text-slate-500 dark:text-slate-400">
                    {q.units.toLocaleString()} units
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-around pt-2 px-1">
        {data.map((q) => (
          <span key={q.quarter} className="text-xs font-mono-num font-medium text-slate-600 dark:text-slate-400">
            {q.quarter}
          </span>
        ))}
      </div>
    </div>
  );
};
