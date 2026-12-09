import React, { useMemo, useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { formatCompactINR, formatINR } from '../../lib/biEngine';

interface YoYPoint {
  month: string;
  currentRevenue: number;
  priorRevenue: number;
  currentUnits: number;
  priorUnits: number;
}

interface YoYTrendChartProps {
  data: YoYPoint[];
  activeYearLabel: string;
  yoyPct?: number;
}

export const YoYTrendChart: React.FC<YoYTrendChartProps> = ({
  data,
  activeYearLabel,
  yoyPct = 0,
}) => {
  const [metric, setMetric] = useState<'revenue' | 'units'>('revenue');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [pinnedIdx, setPinnedIdx] = useState<number | null>(null);

  const width = 540;
  const height = 210;
  const padLeft = 48;
  const padRight = 14;
  const padTop = 18;
  const padBottom = 30;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const points = useMemo(() => {
    return data.map((d) => ({
      month: d.month,
      current: metric === 'revenue' ? d.currentRevenue : d.currentUnits,
      prior: metric === 'revenue' ? d.priorRevenue : d.priorUnits,
    }));
  }, [data, metric]);

  const { maxVal, yTicks } = useMemo(() => {
    if (points.length === 0) return { maxVal: 500000, yTicks: [0, 250000, 500000] };
    const maxRaw = Math.max(10, ...points.flatMap((p) => [p.current, p.prior]));
    const padded = maxRaw * 1.15;
    const step = padded / 4;
    return {
      maxVal: padded,
      yTicks: [0, step, step * 2, step * 3, padded],
    };
  }, [points]);

  const xFor = (idx: number) =>
    points.length <= 1 ? padLeft + innerW / 2 : padLeft + (idx / (points.length - 1)) * innerW;

  const yFor = (val: number) => padTop + innerH - (val / Math.max(1, maxVal)) * innerH;

  const buildSmoothPath = (vals: number[]) => {
    if (vals.length === 0) return '';
    return vals
      .map((v, idx) => {
        const x = xFor(idx);
        const y = yFor(v);
        if (idx === 0) return `M ${x.toFixed(1)} ${y.toFixed(1)}`;
        const prevX = xFor(idx - 1);
        const prevY = yFor(vals[idx - 1]);
        const cx = (prevX + x) / 2;
        return `C ${cx.toFixed(1)} ${prevY.toFixed(1)}, ${cx.toFixed(1)} ${y.toFixed(1)}, ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const currPath = buildSmoothPath(points.map((p) => p.current));
  const priorPath = buildSmoothPath(points.map((p) => p.prior));
  const currArea =
    points.length > 0
      ? `${currPath} L ${xFor(points.length - 1).toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${xFor(0).toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`
      : '';

  const activeIdx =
    hoverIdx !== null
      ? hoverIdx
      : pinnedIdx !== null && pinnedIdx < points.length
      ? pinnedIdx
      : null;
  const hovered = activeIdx !== null ? points[activeIdx] : null;

  return (
    <div className="flex flex-col h-full justify-between">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex flex-wrap items-center gap-2">
          <TrendingUp className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Monthly Revenue Trend vs. Prior Year
          </h2>
          <span
            className={`text-xs font-mono-num font-semibold ${
              yoyPct >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
            }`}
          >
            {yoyPct >= 0 ? '▲ +' : '▼ '}
            {yoyPct.toFixed(1)}% YoY
          </span>
        </div>

        <div className="flex items-center p-0.5 rounded-full bg-slate-100 dark:bg-[#060D24] border border-slate-200 dark:border-blue-500/25">
          <button
            type="button"
            onClick={() => setMetric('revenue')}
            className={`px-3 py-1 text-[11px] font-medium rounded-full transition-colors cursor-pointer whitespace-nowrap ${
              metric === 'revenue'
                ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-semibold'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Revenue
          </button>
          <button
            type="button"
            onClick={() => setMetric('units')}
            className={`px-3 py-1 text-[11px] font-medium rounded-full transition-colors cursor-pointer whitespace-nowrap ${
              metric === 'units'
                ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-semibold'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Units
          </button>
        </div>
      </div>

      {/* Inline Legend */}
      <div className="flex items-center justify-end gap-4 mb-1 text-[11px] text-slate-500 dark:text-slate-300">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-cyan-400" />
          Current Year ({activeYearLabel})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-violet-500" />
          Prior Year
        </span>
      </div>

      {points.length === 0 ? (
        <div className="h-[210px] flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
          No monthly trend records match the active filter.
        </div>
      ) : (
        <div className="relative w-full select-none rounded-xl bg-slate-50/60 dark:bg-[#07112B]/65 p-1.5">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
            <defs>
              <linearGradient id="yoyCyanGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#22D3EE" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {yTicks.map((t, idx) => {
              const y = yFor(t);
              return (
                <g key={idx}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    className="stroke-slate-200 dark:stroke-blue-500/15"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono-num"
                  >
                    {metric === 'revenue' ? formatCompactINR(t) : Math.round(t).toLocaleString()}
                  </text>
                </g>
              );
            })}

            {currArea && <path d={currArea} fill="url(#yoyCyanGrad)" />}
            {priorPath && (
              <path
                d={priorPath}
                fill="none"
                stroke="#8B5CF6"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeOpacity="0.9"
              />
            )}
            {currPath && (
              <path
                d={currPath}
                fill="none"
                stroke="#22D3EE"
                strokeWidth="2.6"
                strokeLinecap="round"
                style={{ filter: 'drop-shadow(0 0 6px rgba(34,211,238,0.45))' }}
              />
            )}

            {activeIdx !== null && (
              <line
                x1={xFor(activeIdx)}
                y1={padTop}
                x2={xFor(activeIdx)}
                y2={padTop + innerH}
                className="stroke-slate-400 dark:stroke-cyan-400/65"
                strokeWidth="1.2"
                strokeDasharray="4 3"
              />
            )}

            {points.map((pt, idx) => {
              const cx = xFor(idx);
              const isHov = activeIdx === idx;
              return (
                <g key={pt.month}>
                  {isHov && (
                    <rect
                      x={cx - 14}
                      y={height - 20}
                      width="28"
                      height="16"
                      rx="6"
                      fill="#2563EB"
                    />
                  )}
                  <text
                    x={cx}
                    y={height - 9}
                    textAnchor="middle"
                    className={`text-[10px] font-mono-num ${
                      isHov ? 'fill-white font-semibold' : 'fill-slate-500 dark:fill-slate-400'
                    }`}
                  >
                    {pt.month}
                  </text>
                  <circle
                    cx={cx}
                    cy={yFor(pt.prior)}
                    r={isHov ? 4.5 : 2.8}
                    fill="#8B5CF6"
                  />
                  <circle
                    cx={cx}
                    cy={yFor(pt.current)}
                    r={isHov ? 6 : 3.4}
                    fill="#22D3EE"
                    stroke="#0A132C"
                    strokeWidth="1.5"
                  />
                  <rect
                    x={cx - innerW / Math.max(2, points.length * 2)}
                    y={padTop}
                    width={innerW / Math.max(1, points.length)}
                    height={innerH + 24}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoverIdx(idx)}
                    onMouseLeave={() => setHoverIdx(null)}
                    onClick={() => setPinnedIdx((p) => (p === idx ? null : idx))}
                  />
                </g>
              );
            })}
          </svg>

          {hovered && activeIdx !== null && (
            <div
              className="pointer-events-none absolute top-2 z-20 rounded-xl border border-slate-200 dark:border-cyan-400/45 bg-white/95 dark:bg-[#0A1432]/95 px-3 py-2 shadow-xl backdrop-blur-md text-[11px] space-y-1 min-w-[168px]"
              style={{
                left: activeIdx > points.length / 2 ? '14px' : 'auto',
                right: activeIdx <= points.length / 2 ? '14px' : 'auto',
              }}
            >
              <div className="font-mono-num font-semibold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-0.5">
                {hovered.month} {activeYearLabel}
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-cyan-700 dark:text-cyan-300">
                  <span className="w-2 h-2 rounded-full bg-cyan-400" />
                  Current:
                </span>
                <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
                  {metric === 'revenue' ? formatINR(hovered.current) : `${hovered.current.toLocaleString()} u`}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-violet-700 dark:text-violet-300">
                  <span className="w-2 h-2 rounded-full bg-violet-500" />
                  Prior:
                </span>
                <span className="font-mono-num text-slate-600 dark:text-slate-300">
                  {metric === 'revenue' ? formatINR(hovered.prior) : `${hovered.prior.toLocaleString()} u`}
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
