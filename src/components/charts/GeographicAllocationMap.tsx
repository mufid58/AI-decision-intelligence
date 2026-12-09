import React from 'react';
import { Globe, Maximize2 } from 'lucide-react';
import { RegionName } from '../../types/bi';
import { formatCompactINR } from '../../lib/biEngine';

interface RegionItem {
  region: RegionName;
  revenue: number;
  percentage: number;
  transactions: number;
}

interface GeographicAllocationMapProps {
  regions: RegionItem[];
  selectedRegion: string;
  onSelectRegion: (region: string) => void;
  onExpand?: () => void;
}

const REGION_META: Record<
  RegionName,
  {
    nodeX: number;
    nodeY: number;
    badgePos: string;
    lineToX: number;
    lineToY: number;
    color: string;
    borderClass: string;
  }
> = {
  North: {
    nodeX: 112,
    nodeY: 46,
    badgePos: 'top-2 left-2',
    lineToX: 62,
    lineToY: 32,
    color: '#A855F7',
    borderClass: 'border-violet-400/50 dark:border-violet-500/45',
  },
  East: {
    nodeX: 222,
    nodeY: 54,
    badgePos: 'top-2 right-2',
    lineToX: 274,
    lineToY: 32,
    color: '#22D3EE',
    borderClass: 'border-cyan-400/50 dark:border-cyan-500/45',
  },
  West: {
    nodeX: 120,
    nodeY: 112,
    badgePos: 'bottom-2 left-2',
    lineToX: 62,
    lineToY: 124,
    color: '#10B981',
    borderClass: 'border-emerald-400/50 dark:border-emerald-500/45',
  },
  South: {
    nodeX: 215,
    nodeY: 110,
    badgePos: 'bottom-2 right-2',
    lineToX: 274,
    lineToY: 124,
    color: '#F59E0B',
    borderClass: 'border-amber-400/50 dark:border-amber-500/45',
  },
};

export const GeographicAllocationMap: React.FC<GeographicAllocationMapProps> = ({
  regions,
  selectedRegion,
  onSelectRegion,
  onExpand,
}) => {
  return (
    <div className="flex flex-col justify-between h-full gap-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Geographic Revenue Allocation
          </h2>
        </div>
        {onExpand && (
          <button
            type="button"
            onClick={onExpand}
            aria-label="Expand geographic allocation"
            className="p-1 rounded-md text-slate-400 hover:text-cyan-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Dotted World Silhouette + Corner Glass Territory Cards */}
      <div className="relative flex-1 min-h-[175px] rounded-xl bg-slate-100/80 dark:bg-[#060E26]/90 border border-slate-200 dark:border-slate-800/80 overflow-hidden">
        <svg viewBox="0 0 340 160" className="w-full h-full select-none">
          <defs>
            <pattern id="dotWorldGrid" width="6" height="6" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1" className="fill-slate-400/50 dark:fill-blue-400/35" />
            </pattern>
            <clipPath id="continentsClip">
              <path d="M 55 28 Q 92 18 135 32 Q 145 55 112 68 Q 74 72 52 52 Z" />
              <path d="M 98 78 Q 130 78 136 108 Q 124 138 104 132 Q 92 110 98 78 Z" />
              <path d="M 160 28 Q 200 18 242 30 Q 258 54 226 68 Q 178 72 158 50 Z" />
              <path d="M 168 72 Q 204 68 214 96 Q 202 126 178 122 Q 160 98 168 72 Z" />
              <path d="M 232 88 Q 272 82 288 108 Q 276 132 240 128 Q 222 112 232 88 Z" />
            </clipPath>
          </defs>

          <rect
            x="0"
            y="0"
            width="340"
            height="160"
            fill="url(#dotWorldGrid)"
            clipPath="url(#continentsClip)"
          />

          {/* Connecting Dashed Leader Lines & Glowing Nodes */}
          {regions.map((item) => {
            const meta = REGION_META[item.region];
            const isSelected = selectedRegion === item.region;
            const dimmed = selectedRegion !== 'All' && !isSelected;
            return (
              <g key={item.region} opacity={dimmed ? 0.35 : 1}>
                <line
                  x1={meta.lineToX}
                  y1={meta.lineToY}
                  x2={meta.nodeX}
                  y2={meta.nodeY}
                  stroke={meta.color}
                  strokeWidth="1.2"
                  strokeDasharray="3 3"
                  strokeOpacity="0.8"
                />
                <circle cx={meta.nodeX} cy={meta.nodeY} r="9" fill={meta.color} fillOpacity="0.22" />
                <circle
                  cx={meta.nodeX}
                  cy={meta.nodeY}
                  r="4.2"
                  fill={meta.color}
                  stroke="#FFFFFF"
                  strokeWidth="1.2"
                />
              </g>
            );
          })}
        </svg>

        {/* 4 Interactive Corner Floating Cards */}
        {regions.map((item) => {
          const meta = REGION_META[item.region];
          const isSelected = selectedRegion === item.region;
          return (
            <button
              key={item.region}
              type="button"
              onClick={() => onSelectRegion(isSelected ? 'All' : item.region)}
              title={`${item.region}: ${formatCompactINR(item.revenue)} (${item.transactions} tx)`}
              className={`absolute ${meta.badgePos} px-2.5 py-1.5 rounded-lg border backdrop-blur-md text-left transition-all cursor-pointer ${
                isSelected
                  ? 'bg-cyan-500/20 border-cyan-400 shadow-md shadow-cyan-500/20'
                  : `bg-white/90 dark:bg-[#09122B]/90 ${meta.borderClass} hover:brightness-110`
              }`}
            >
              <div className="text-[10px] font-medium text-slate-600 dark:text-slate-300 leading-tight">
                {item.region}
              </div>
              <div className="text-xs font-bold font-mono-num text-slate-900 dark:text-white leading-tight">
                {item.percentage.toFixed(1)}%
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
