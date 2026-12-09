import React, { useMemo, useState } from 'react';
import { ForecastPoint } from '../../types/bi';
import { formatCompactINR, formatINR } from '../../lib/biEngine';

interface TrajectoryChartProps {
  series: ForecastPoint[];
  showConfidenceBand?: boolean;
  height?: number;
}

export const TrajectoryChart: React.FC<TrajectoryChartProps> = ({
  series,
  showConfidenceBand = false,
  height = 300,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 760;
  const padLeft = 68;
  const padRight = 28;
  const padTop = 24;
  const padBottom = 38;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const { minVal, maxVal, yTicks } = useMemo(() => {
    if (series.length === 0) {
      return { minVal: 0, maxVal: 500000, yTicks: [0, 100000, 200000, 300000, 400000, 500000] };
    }
    const vals: number[] = [];
    for (const pt of series) {
      if (pt.actualRevenue !== undefined) vals.push(pt.actualRevenue);
      if (pt.actualExpenses !== undefined) vals.push(pt.actualExpenses);
      vals.push(pt.predictedRevenue, pt.predictedExpenses);
      if (showConfidenceBand) vals.push(pt.upperBound, pt.lowerBound);
    }
    const rawMin = Math.min(...vals);
    const rawMax = Math.max(...vals);
    const span = Math.max(rawMax - rawMin, 50000);
    const step = Math.pow(10, Math.floor(Math.log10(span / 5))) * 5;
    const niceStep = Math.max(25000, Math.round(span / 5 / 25000) * 25000 || step);
    const min = Math.max(0, Math.floor((rawMin - niceStep * 0.4) / niceStep) * niceStep);
    const max = Math.ceil((rawMax + niceStep * 0.4) / niceStep) * niceStep;
    const ticks: number[] = [];
    const tickCount = 5;
    const tickDelta = (max - min) / tickCount;
    for (let i = 0; i <= tickCount; i++) {
      ticks.push(Math.round(min + tickDelta * i));
    }
    return { minVal: min, maxVal: max, yTicks: ticks };
  }, [series, showConfidenceBand]);

  if (series.length === 0) {
    return (
      <div className="h-[300px] flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        Add at least one monthly record to visualize revenue and ML trajectory.
      </div>
    );
  }

  const xFor = (idx: number) => {
    if (series.length === 1) return padLeft + innerW / 2;
    return padLeft + (idx / (series.length - 1)) * innerW;
  };

  const yFor = (val: number) => {
    const ratio = (val - minVal) / Math.max(1, maxVal - minVal);
    return padTop + innerH - ratio * innerH;
  };

  const historicalIndices = series
    .map((p, idx) => (!p.isForecast ? idx : -1))
    .filter((i) => i >= 0);
  const lastHistIdx = historicalIndices[historicalIndices.length - 1] ?? 0;

  const actualRevPath = historicalIndices
    .map((idx, pos) => `${pos === 0 ? 'M' : 'L'} ${xFor(idx).toFixed(1)} ${yFor(series[idx].actualRevenue!).toFixed(1)}`)
    .join(' ');

  const actualRevArea =
    historicalIndices.length > 0
      ? `${actualRevPath} L ${xFor(lastHistIdx).toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${xFor(historicalIndices[0]).toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`
      : '';

  const actualExpPath = historicalIndices
    .map((idx, pos) => `${pos === 0 ? 'M' : 'L'} ${xFor(idx).toFixed(1)} ${yFor(series[idx].actualExpenses!).toFixed(1)}`)
    .join(' ');

  const forecastIndices = series
    .map((p, idx) => (p.isForecast || idx === lastHistIdx ? idx : -1))
    .filter((i) => i >= 0);

  const forecastRevPath = forecastIndices
    .map((idx, pos) => {
      const val = idx === lastHistIdx && series[idx].actualRevenue !== undefined ? series[idx].actualRevenue! : series[idx].predictedRevenue;
      return `${pos === 0 ? 'M' : 'L'} ${xFor(idx).toFixed(1)} ${yFor(val).toFixed(1)}`;
    })
    .join(' ');

  const forecastExpPath = forecastIndices
    .map((idx, pos) => {
      const val = idx === lastHistIdx && series[idx].actualExpenses !== undefined ? series[idx].actualExpenses! : series[idx].predictedExpenses;
      return `${pos === 0 ? 'M' : 'L'} ${xFor(idx).toFixed(1)} ${yFor(val).toFixed(1)}`;
    })
    .join(' ');

  const confidenceArea =
    showConfidenceBand && forecastIndices.length > 1
      ? [
          ...forecastIndices.map((idx, pos) => `${pos === 0 ? 'M' : 'L'} ${xFor(idx).toFixed(1)} ${yFor(series[idx].upperBound).toFixed(1)}`),
          ...forecastIndices
            .slice()
            .reverse()
            .map((idx) => `L ${xFor(idx).toFixed(1)} ${yFor(series[idx].lowerBound).toFixed(1)}`),
          'Z',
        ].join(' ')
      : '';

  const activePoint = hoverIdx !== null ? series[hoverIdx] : null;

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Monthly Sales, Expenses and ML Forecast Trajectory Chart"
      >
        <defs>
          <linearGradient id="decisionRevArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#22D3EE" stopOpacity="0.01" />
          </linearGradient>
          <linearGradient id="decisionConfArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#818CF8" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#818CF8" stopOpacity="0.04" />
          </linearGradient>
        </defs>

        {yTicks.map((tick) => {
          const y = yFor(tick);
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                className="stroke-slate-200 dark:stroke-slate-800/80"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <text
                x={padLeft - 12}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-500 dark:fill-slate-400 text-[11px] font-mono-num"
              >
                {formatCompactINR(tick)}
              </text>
            </g>
          );
        })}

        {confidenceArea && <path d={confidenceArea} fill="url(#decisionConfArea)" />}
        {actualRevArea && <path d={actualRevArea} fill="url(#decisionRevArea)" />}
        {actualRevPath && (
          <path
            d={actualRevPath}
            fill="none"
            stroke="#22D3EE"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {actualExpPath && (
          <path
            d={actualExpPath}
            fill="none"
            stroke="#F59E0B"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {forecastRevPath && (
          <path
            d={forecastRevPath}
            fill="none"
            stroke="#818CF8"
            strokeWidth="2.5"
            strokeDasharray="6 5"
            strokeLinecap="round"
          />
        )}
        {forecastExpPath && showConfidenceBand && (
          <path
            d={forecastExpPath}
            fill="none"
            stroke="#F59E0B"
            strokeOpacity="0.65"
            strokeWidth="1.8"
            strokeDasharray="5 5"
            strokeLinecap="round"
          />
        )}

        {hoverIdx !== null && (
          <line
            x1={xFor(hoverIdx)}
            y1={padTop}
            x2={xFor(hoverIdx)}
            y2={padTop + innerH}
            className="stroke-slate-400 dark:stroke-cyan-400/50"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
        )}

        {series.map((pt, idx) => {
          const cx = xFor(idx);
          const revVal = pt.isForecast ? pt.predictedRevenue : (pt.actualRevenue ?? pt.predictedRevenue);
          const expVal = pt.isForecast ? pt.predictedExpenses : (pt.actualExpenses ?? pt.predictedExpenses);
          const isHovered = hoverIdx === idx;

          return (
            <g key={pt.period}>
              <text
                x={cx}
                y={height - 10}
                textAnchor="middle"
                className={`text-[10px] font-mono-num ${
                  pt.isForecast
                    ? 'fill-indigo-600 dark:fill-indigo-300 font-semibold'
                    : 'fill-slate-500 dark:fill-slate-400'
                }`}
              >
                {pt.period}
              </text>

              <circle
                cx={cx}
                cy={yFor(revVal)}
                r={isHovered ? 6 : 3.5}
                fill={pt.isForecast ? '#818CF8' : '#22D3EE'}
                stroke="#0A132C"
                strokeWidth="1.5"
              />

              <circle
                cx={cx}
                cy={yFor(expVal)}
                r={isHovered ? 5.5 : 3}
                fill="#F59E0B"
                stroke="#0A132C"
                strokeWidth="1.5"
              />

              <rect
                x={cx - innerW / Math.max(2, series.length * 2)}
                y={padTop}
                width={innerW / Math.max(1, series.length)}
                height={innerH + 24}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoverIdx(idx)}
                onMouseLeave={() => setHoverIdx(null)}
              />
            </g>
          );
        })}
      </svg>

      {activePoint && hoverIdx !== null && (
        <div
          className="pointer-events-none absolute top-2 z-20 rounded-lg border border-slate-200 dark:border-cyan-500/30 bg-white/95 dark:bg-[#09122B]/95 px-3.5 py-2.5 shadow-xl backdrop-blur-md text-xs space-y-1 min-w-[190px]"
          style={{
            left: hoverIdx > series.length / 2 ? '16px' : 'auto',
            right: hoverIdx <= series.length / 2 ? '16px' : 'auto',
          }}
        >
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-1">
            <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
              {activePoint.period}
            </span>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {activePoint.isForecast ? 'ML Forecast' : 'Actuals'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-cyan-700 dark:text-cyan-300 font-medium">Revenue</span>
            <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
              {formatINR(activePoint.isForecast ? activePoint.predictedRevenue : (activePoint.actualRevenue ?? 0))}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-amber-700 dark:text-amber-300 font-medium">Expenses</span>
            <span className="font-mono-num font-medium text-slate-700 dark:text-slate-200">
              {formatINR(activePoint.isForecast ? activePoint.predictedExpenses : (activePoint.actualExpenses ?? 0))}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4 pt-0.5 border-t border-slate-100 dark:border-slate-800">
            <span className="text-emerald-700 dark:text-emerald-400 font-medium">Net Profit</span>
            <span className="font-mono-num font-semibold text-emerald-700 dark:text-emerald-400">
              {formatINR(
                activePoint.isForecast
                  ? activePoint.predictedProfit
                  : (activePoint.actualRevenue ?? 0) - (activePoint.actualExpenses ?? 0)
              )}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
