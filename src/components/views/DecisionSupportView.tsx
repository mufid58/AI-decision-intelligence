import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  Sliders,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  DecisionRecommendation,
  MonthlyRecord,
} from '../../types/bi';
import { formatINR } from '../../lib/biEngine';

interface DecisionSupportViewProps {
  activeRecord: MonthlyRecord | null;
  recommendations: DecisionRecommendation[];
  mode?: 'decisions' | 'simulator';
}

const SCENARIO_PRESETS = [
  { id: 'aggressive', label: 'Aggressive Growth', volume: 25, price: 8, cost: 10 },
  { id: 'margin', label: 'Margin Defense', volume: 5, price: 12, cost: -14 },
  { id: 'conservative', label: 'Conservative Downside', volume: -15, price: -5, cost: -8 },
];

export const DecisionSupportView: React.FC<DecisionSupportViewProps> = ({
  activeRecord,
  recommendations,
  mode = 'decisions',
}) => {
  const [volumeAdj, setVolumeAdj] = useState<number>(0);
  const [priceAdj, setPriceAdj] = useState<number>(0);
  const [costAdj, setCostAdj] = useState<number>(0);

  const baseRevenue = activeRecord?.revenue ?? 500000;
  const baseExpenses = activeRecord?.expenses ?? 320000;
  const baseNetProfit = baseRevenue - baseExpenses;

  const simulation = useMemo(() => {
    const volumeFactor = 1 + volumeAdj / 100;
    const priceFactor = 1 + priceAdj / 100;
    const costFactor = 1 + costAdj / 100;

    const simulatedRevenue = baseRevenue * volumeFactor * priceFactor;
    const variableBaseline = baseExpenses * 0.4 * volumeFactor;
    const fixedBaseline = baseExpenses * 0.6;
    const simulatedExpenses = (variableBaseline + fixedBaseline) * costFactor;
    const simulatedNetProfit = simulatedRevenue - simulatedExpenses;
    const simulatedMargin = simulatedRevenue > 0 ? (simulatedNetProfit / simulatedRevenue) * 100 : 0;

    const profitDelta = simulatedNetProfit - baseNetProfit;
    const profitDeltaPct = baseNetProfit !== 0 ? (profitDelta / Math.abs(baseNetProfit)) * 100 : 0;

    return {
      simulatedRevenue,
      simulatedExpenses,
      simulatedNetProfit,
      simulatedMargin,
      profitDelta,
      profitDeltaPct,
    };
  }, [baseExpenses, baseNetProfit, baseRevenue, costAdj, priceAdj, volumeAdj]);

  const handleReset = () => {
    setVolumeAdj(0);
    setPriceAdj(0);
    setCostAdj(0);
  };

  const applyPreset = (v: number, p: number, c: number) => {
    setVolumeAdj(v);
    setPriceAdj(p);
    setCostAdj(c);
  };

  const recommendationsSection = (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {recommendations.length === 0 ? (
          <div className="lg:col-span-2 bg-white dark:bg-[#0B1535]/85 border border-slate-200 dark:border-blue-500/25 rounded-xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Add business records to generate strategic decision insights.
          </div>
        ) : (
          recommendations.map((rec) => {
            const icon =
              rec.severity === 'critical' || rec.severity === 'warning' ? (
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
              ) : rec.severity === 'positive' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              ) : (
                <Sparkles className="w-4 h-4 text-cyan-500 shrink-0" />
              );

            const metricColor =
              rec.severity === 'critical'
                ? 'text-rose-500'
                : rec.severity === 'warning'
                ? 'text-amber-600 dark:text-amber-400'
                : rec.severity === 'positive'
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-cyan-700 dark:text-cyan-400';

            return (
              <div
                key={rec.id}
                className="bg-white dark:bg-[#0B1535]/85 backdrop-blur-md border border-slate-200 dark:border-blue-500/25 hover:border-cyan-400/50 rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      {icon}
                      <h2 className="text-sm font-semibold text-slate-900 dark:text-white truncate">{rec.title}</h2>
                    </div>
                    <span className={`text-xs font-mono-num font-semibold shrink-0 ${metricColor}`}>
                      {rec.metricLabel}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{rec.summary}</p>
                </div>

                <div className="border-t border-slate-100 dark:border-slate-800 pt-3 flex items-start gap-2 text-xs text-cyan-700 dark:text-cyan-300 font-medium">
                  <ArrowRight className="w-3.5 h-3.5 mt-0.5 shrink-0 text-cyan-600 dark:text-cyan-400" />
                  <span>{rec.actionItem}</span>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 px-1">
        <span>
          Continuous monitor thresholds: Margins &lt; 20% · Expenses &gt; 70% of revenue · Demand inflections
        </span>
        <span>Recommendations updated dynamically upon data ingest</span>
      </div>
    </div>
  );

  const simulatorSection = (
    <div className="bg-white dark:bg-[#0B1535]/85 backdrop-blur-md border border-slate-200 dark:border-blue-500/25 rounded-xl p-6 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-100 dark:border-blue-500/20 pb-4">
        <div className="flex items-start gap-2.5">
          <Sliders className="w-5 h-5 text-cyan-600 dark:text-cyan-400 mt-0.5 shrink-0" />
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Interactive &ldquo;What-If&rdquo; Scenario Simulator
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Adjust business variables in real-time to preview financial outcomes, margin shifts, and net profit impact
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {SCENARIO_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.volume, preset.price, preset.cost)}
              className="px-3 py-1.5 rounded-full bg-slate-100 dark:bg-[#060D24] hover:bg-cyan-500/15 border border-slate-200 dark:border-blue-500/25 hover:border-cyan-400/50 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-100 dark:bg-[#060D24] hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-blue-500/25 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        {/* Left: 3 Precision Sliders */}
        <div className="space-y-6">
          {/* Slider 1: Sales Volume */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="sim-volume" className="font-medium text-slate-800 dark:text-slate-200">
                Sales Volume Adjustment
              </label>
              <span className="font-mono-num font-semibold text-cyan-700 dark:text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 rounded px-2 py-0.5">
                {volumeAdj > 0 ? `+${volumeAdj}%` : `${volumeAdj}%`}
              </span>
            </div>
            <input
              id="sim-volume"
              type="range"
              min={-50}
              max={50}
              step={1}
              value={volumeAdj}
              onChange={(e) => setVolumeAdj(Number(e.target.value))}
              className="decision-slider"
            />
            <div className="flex items-center justify-between text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
              <span>-50% (Slump)</span>
              <span>Baseline (0%)</span>
              <span>+50% (Surge)</span>
            </div>
          </div>

          {/* Slider 2: Pricing / Rate */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="sim-price" className="font-medium text-slate-800 dark:text-slate-200">
                Pricing / Rate Adjustment
              </label>
              <span className="font-mono-num font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-500/10 border border-indigo-500/30 rounded px-2 py-0.5">
                {priceAdj > 0 ? `+${priceAdj}%` : `${priceAdj}%`}
              </span>
            </div>
            <input
              id="sim-price"
              type="range"
              min={-30}
              max={30}
              step={1}
              value={priceAdj}
              onChange={(e) => setPriceAdj(Number(e.target.value))}
              className="decision-slider"
            />
            <div className="flex items-center justify-between text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
              <span>-30% Discount</span>
              <span>Current Price</span>
              <span>+30% Premium</span>
            </div>
          </div>

          {/* Slider 3: Operating Cost */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="sim-cost" className="font-medium text-slate-800 dark:text-slate-200">
                Operating Cost Reduction / Increase
              </label>
              <span className="font-mono-num font-semibold text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded px-2 py-0.5">
                {costAdj > 0 ? `+${costAdj}%` : `${costAdj}%`}
              </span>
            </div>
            <input
              id="sim-cost"
              type="range"
              min={-30}
              max={30}
              step={1}
              value={costAdj}
              onChange={(e) => setCostAdj(Number(e.target.value))}
              className="decision-slider"
            />
            <div className="flex items-center justify-between text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
              <span>-30% Cut Overhead</span>
              <span>Current Burn</span>
              <span>+30% Expansion</span>
            </div>
          </div>
        </div>

        {/* Right: Projected Financial Outcomes */}
        <div className="bg-slate-50 dark:bg-[#060E26]/90 border border-slate-200 dark:border-blue-500/20 rounded-xl p-5 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold tracking-wider text-slate-700 dark:text-slate-300 uppercase">
              Projected Financial Outcomes
            </h3>
            <TrendingUp className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-gradient-to-br from-cyan-50 to-white dark:from-[#0A2547] dark:to-[#081228] border border-cyan-200 dark:border-cyan-400/40 rounded-xl p-3.5 space-y-1">
              <div className="text-xs text-slate-500 dark:text-slate-300">Simulated Revenue</div>
              <div className="text-xl font-bold text-slate-900 dark:text-white font-mono-num">
                {formatINR(simulation.simulatedRevenue, true)}
              </div>
            </div>

            <div className="bg-gradient-to-br from-amber-50 to-white dark:from-[#292115] dark:to-[#081228] border border-amber-200 dark:border-amber-400/40 rounded-xl p-3.5 space-y-1">
              <div className="text-xs text-slate-500 dark:text-slate-300">Simulated Expenses</div>
              <div className="text-xl font-bold text-amber-600 dark:text-amber-300 font-mono-num">
                {formatINR(simulation.simulatedExpenses, true)}
              </div>
            </div>

            <div className="bg-gradient-to-br from-emerald-50 to-white dark:from-[#0B2C2B] dark:to-[#081228] border border-emerald-200 dark:border-emerald-400/40 rounded-xl p-3.5 space-y-1">
              <div className="text-xs text-slate-500 dark:text-slate-300">Simulated Net Profit</div>
              <div
                className={`text-xl font-bold font-mono-num ${
                  simulation.simulatedNetProfit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                }`}
              >
                {formatINR(simulation.simulatedNetProfit, true)}
              </div>
            </div>

            <div className="bg-gradient-to-br from-indigo-50 to-white dark:from-[#191B45] dark:to-[#081228] border border-indigo-200 dark:border-indigo-400/40 rounded-xl p-3.5 space-y-1">
              <div className="text-xs text-slate-500 dark:text-slate-300">Simulated Margin</div>
              <div
                className={`text-xl font-bold font-mono-num ${
                  simulation.simulatedMargin >= 20 ? 'text-cyan-600 dark:text-cyan-300' : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {simulation.simulatedMargin.toFixed(1)}%
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-3.5 flex items-center justify-between text-xs">
            <span className="text-slate-700 dark:text-slate-300 font-medium">Net Profit Variance vs. Current:</span>
            <span
              className={`font-mono-num font-semibold ${
                simulation.profitDelta > 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : simulation.profitDelta < 0
                  ? 'text-rose-500'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              {simulation.profitDelta >= 0 ? '+' : ''}
              {formatINR(simulation.profitDelta, true)} ({simulation.profitDeltaPct >= 0 ? '+' : ''}
              {simulation.profitDeltaPct.toFixed(1)}%)
            </span>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            Simulates non-linear cost scaling (40% variable expenses / 60% fixed operational baseline).
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-baseline gap-3">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {mode === 'simulator'
              ? 'What-If Scenario Simulator'
              : 'Decision Intelligence & Strategic Guidance'}
          </h1>
          <span className="text-xs font-medium text-cyan-700 dark:text-cyan-400">
            Active Period {activeRecord?.period ?? 'Baseline'} · Sensitivity Engine
          </span>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
          {mode === 'simulator'
            ? 'Stress-test volume, pricing, and operating cost assumptions against live fiscal baselines'
            : 'Automated strategic recommendations and real-time financial outcome modeling'}
        </p>
      </div>

      {mode === 'simulator' ? (
        <>
          {simulatorSection}
          {recommendationsSection}
        </>
      ) : (
        <>
          {recommendationsSection}
          {simulatorSection}
        </>
      )}
    </div>
  );
};
