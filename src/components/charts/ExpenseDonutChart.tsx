import React, { useState } from 'react';
import { ExpenseCategoryBreakdown } from '../../types/bi';
import { formatCompactINR, formatINR } from '../../lib/biEngine';

interface ExpenseDonutChartProps {
  breakdown: ExpenseCategoryBreakdown[];
}

export const ExpenseDonutChart: React.FC<ExpenseDonutChartProps> = ({ breakdown }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (breakdown.length === 0) {
    return (
      <div className="h-[260px] flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        No categorized expenses logged for this period.
      </div>
    );
  }

  const total = breakdown.reduce((sum, item) => sum + item.amount, 0);
  const size = 200;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 70;
  const strokeWidth = 22;
  const circumference = 2 * Math.PI * radius;

  let cumulativePercent = 0;
  const segments = breakdown.map((item, idx) => {
    const pct = total > 0 ? item.amount / total : 0;
    const dashLength = Math.max(0, pct * circumference - 2);
    const dashOffset = -cumulativePercent * circumference;
    cumulativePercent += pct;
    return {
      ...item,
      idx,
      dashArray: `${dashLength} ${circumference - dashLength}`,
      dashOffset,
    };
  });

  const activeItem = hoveredIdx !== null ? segments[hoveredIdx] : null;

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative flex items-center justify-center">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            className="stroke-slate-100 dark:stroke-slate-800/70"
            strokeWidth={strokeWidth}
          />
          {segments.map((seg) => (
            <circle
              key={seg.category}
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth={hoveredIdx === seg.idx ? strokeWidth + 4 : strokeWidth}
              strokeDasharray={seg.dashArray}
              strokeDashoffset={seg.dashOffset}
              className="transition-all duration-150 cursor-pointer"
              onMouseEnter={() => setHoveredIdx(seg.idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            />
          ))}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate max-w-[115px]">
            {activeItem ? activeItem.category : 'Total Operating'}
          </span>
          <span className="text-lg font-bold text-slate-900 dark:text-white font-mono-num">
            {activeItem ? formatCompactINR(activeItem.amount) : formatCompactINR(total)}
          </span>
          {activeItem && (
            <span className="text-[11px] font-mono-num font-semibold text-cyan-600 dark:text-cyan-300">
              {activeItem.percentage.toFixed(1)}%
            </span>
          )}
        </div>
      </div>

      <div className="w-full space-y-1.5 border-t border-slate-100 dark:border-slate-800/70 pt-3">
        {segments.map((seg) => (
          <div
            key={seg.category}
            onMouseEnter={() => setHoveredIdx(seg.idx)}
            onMouseLeave={() => setHoveredIdx(null)}
            className={`flex items-center justify-between text-xs px-2 py-1 rounded-md transition-colors cursor-pointer ${
              hoveredIdx === seg.idx
                ? 'bg-slate-100 dark:bg-slate-800/70'
                : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: seg.color }} />
              <span className="text-slate-700 dark:text-slate-300 font-medium truncate">{seg.category}</span>
            </div>
            <div className="flex items-center gap-3 shrink-0 font-mono-num">
              <span className="text-slate-500 dark:text-slate-400">{seg.percentage.toFixed(1)}%</span>
              <span className="text-slate-900 dark:text-white font-semibold">{formatINR(seg.amount)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
