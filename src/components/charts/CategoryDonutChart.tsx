import React, { useState } from 'react';
import { formatCompactINR } from '../../lib/biEngine';

interface CategoryItem {
  category: string;
  revenue: number;
  percentage: number;
  color: string;
}

interface CategoryDonutChartProps {
  items: CategoryItem[];
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
}

export const CategoryDonutChart: React.FC<CategoryDonutChartProps> = ({
  items,
  selectedCategory,
  onSelectCategory,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (items.length === 0) {
    return (
      <div className="h-[200px] flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
        No category sales data for selected filter.
      </div>
    );
  }

  const total = items.reduce((s, i) => s + i.revenue, 0);
  const size = 152;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 54;
  const strokeWidth = 21;
  const circumference = 2 * Math.PI * radius;

  let cumulative = 0;
  const segments = items.map((item, idx) => {
    const pct = total > 0 ? item.revenue / total : 0;
    const dashLen = Math.max(0, pct * circumference - 2);
    const dashOffset = -cumulative * circumference;
    cumulative += pct;
    return {
      ...item,
      idx,
      dashArray: `${dashLen} ${circumference - dashLen}`,
      dashOffset,
    };
  });

  const active = hoveredIdx !== null ? segments[hoveredIdx] : null;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 flex-1">
      {/* Left: Interactive Category Legend */}
      <div className="w-full sm:w-auto sm:flex-1 space-y-1.5 min-w-0">
        {segments.map((seg) => {
          const isSelected = selectedCategory === seg.category;
          return (
            <button
              key={seg.category}
              type="button"
              onMouseEnter={() => setHoveredIdx(seg.idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onClick={() => onSelectCategory(isSelected ? 'All' : seg.category)}
              className={`w-full flex items-center justify-between gap-2 text-[11px] px-2 py-1 rounded-md transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 font-semibold'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: seg.color }} />
                <span className="truncate">{seg.category}</span>
              </span>
              <span className="font-mono-num text-slate-600 dark:text-slate-300 font-medium shrink-0">
                {seg.percentage.toFixed(1)}%
              </span>
            </button>
          );
        })}
      </div>

      {/* Right: Thick Vibrant Donut */}
      <div className="relative flex items-center justify-center shrink-0">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            className="stroke-slate-100 dark:stroke-slate-800/70"
            strokeWidth={strokeWidth}
          />
          {segments.map((seg) => {
            const isSelected = selectedCategory === seg.category;
            return (
              <circle
                key={seg.category}
                cx={cx}
                cy={cy}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeOpacity={selectedCategory === 'All' || isSelected ? 1 : 0.3}
                strokeWidth={hoveredIdx === seg.idx || isSelected ? strokeWidth + 4 : strokeWidth}
                strokeDasharray={seg.dashArray}
                strokeDashoffset={seg.dashOffset}
                className="transition-all duration-150 cursor-pointer"
                onMouseEnter={() => setHoveredIdx(seg.idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onClick={() => onSelectCategory(isSelected ? 'All' : seg.category)}
              />
            );
          })}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-3">
          <span className="text-sm font-bold text-slate-900 dark:text-white font-mono-num">
            {active ? formatCompactINR(active.revenue) : formatCompactINR(total)}
          </span>
          <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[80px]">
            {active ? active.category : 'Total'}
          </span>
        </div>
      </div>
    </div>
  );
};
