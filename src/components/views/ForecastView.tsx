import React, { useMemo, useState } from 'react';
import { LineChart, SlidersHorizontal, TrendingUp } from 'lucide-react';
import { MonthlyRecord } from '../../types/bi';
import { buildForecastSeries, formatINR } from '../../lib/biEngine';
import { TrajectoryChart } from '../charts/TrajectoryChart';

interface ForecastViewProps {
  monthlyRecords: MonthlyRecord[];
}

export const ForecastView: React.FC<ForecastViewProps> = ({ monthlyRecords }) => {
  const [horizon, setHorizon] = useState<number>(6);

  const forecast = useMemo(
    () => buildForecastSeries(monthlyRecords, horizon),
    [monthlyRecords, horizon]
  );

  const futurePoints = useMemo(
    () => forecast.series.filter((pt) => pt.isForecast),
    [forecast.series]
  );

  const cumulativeRevenue = futurePoints.reduce((sum, pt) => sum + pt.predictedRevenue, 0);
  const cumulativeProfit = futurePoints.reduce((sum, pt) => sum + pt.predictedProfit, 0);

  if (monthlyRecords.length === 0) {
    return (
      <div className="bg-white dark:bg-[#0B1535]/85 backdrop-blur-md border border-slate-200 dark:border-blue-500/25 rounded-xl p-10 text-center max-w-xl mx-auto my-8 space-y-3">
        <LineChart className="w-8 h-8 text-cyan-600 dark:text-cyan-400 mx-auto" />
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Insufficient Historical Data</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Add monthly records or seed benchmark data to train the OLS linear regression forecaster.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-baseline gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              ML Revenue &amp; Expense Forecast
            </h1>
            <span className="text-xs font-medium text-cyan-700 dark:text-cyan-400">
              Ordinary Least Squares (OLS) · 95% Confidence Band
            </span>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Multi-period regression projections trained on {monthlyRecords.length} historical monthly snapshots
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#060D24] border border-slate-200 dark:border-blue-500/25 rounded-full self-start sm:self-auto">
          {[3, 6, 12].map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => setHorizon(h)}
              className={`px-3.5 py-1 text-xs font-medium rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                horizon === h
                  ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-semibold shadow-sm shadow-cyan-500/30'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {h}-Month Horizon
            </button>
          ))}
        </div>
      </div>

      {/* Model Diagnostics KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-cyan-50 to-white dark:from-[#0A2547] dark:via-[#0A1838] dark:to-[#081228] backdrop-blur-md border border-cyan-200 dark:border-cyan-400/50 rounded-xl p-4 space-y-1.5 shadow-sm dark:shadow-[0_0_24px_rgba(34,211,238,0.12)]">
          <div className="text-xs text-slate-500 dark:text-slate-300">R² Goodness of Fit</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono-num">
            {forecast.revenueModel.rSquared.toFixed(3)}
          </div>
          <div className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
            {forecast.revenueModel.rSquared >= 0.85 ? 'Strong linear correlation' : 'Moderate variance fit'}
          </div>
        </div>

        <div className="bg-gradient-to-br from-indigo-50 to-white dark:from-[#191B45] dark:via-[#0F1738] dark:to-[#081228] backdrop-blur-md border border-indigo-200 dark:border-indigo-400/50 rounded-xl p-4 space-y-1.5 shadow-sm dark:shadow-[0_0_24px_rgba(99,102,241,0.12)]">
          <div className="text-xs text-slate-500 dark:text-slate-300">Monthly Revenue Velocity</div>
          <div className="text-2xl font-bold text-cyan-700 dark:text-cyan-300 font-mono-num">
            {forecast.revenueModel.slope >= 0 ? '+' : ''}
            {formatINR(forecast.revenueModel.slope)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
            Slope per fiscal period
          </div>
        </div>

        <div className="bg-gradient-to-br from-amber-50 to-white dark:from-[#292115] dark:via-[#121833] dark:to-[#081228] backdrop-blur-md border border-amber-200 dark:border-amber-400/50 rounded-xl p-4 space-y-1.5 shadow-sm dark:shadow-[0_0_24px_rgba(245,158,11,0.12)]">
          <div className="text-xs text-slate-500 dark:text-slate-300">{horizon}-Month Projected Revenue</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono-num">
            {formatINR(cumulativeRevenue)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
            Cumulative forecast gross
          </div>
        </div>

        <div className="bg-gradient-to-br from-emerald-50 to-white dark:from-[#0B2C2B] dark:via-[#0A1A32] dark:to-[#081228] backdrop-blur-md border border-emerald-200 dark:border-emerald-400/50 rounded-xl p-4 space-y-1.5 shadow-sm dark:shadow-[0_0_24px_rgba(16,185,129,0.12)]">
          <div className="text-xs text-slate-500 dark:text-slate-300">{horizon}-Month Projected Profit</div>
          <div
            className={`text-2xl font-bold font-mono-num ${
              cumulativeProfit >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-500'
            }`}
          >
            {formatINR(cumulativeProfit)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
            Avg MAPE {forecast.revenueModel.mape.toFixed(1)}%
          </div>
        </div>
      </div>

      {/* Main Forecast Trajectory */}
      <div className="bg-white dark:bg-[#0B1535]/85 backdrop-blur-md border border-slate-200 dark:border-blue-500/25 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div className="flex items-center gap-2.5">
            <TrendingUp className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Multi-Horizon Regression Curve &amp; Confidence Interval
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Solid lines represent recorded history; dashed extensions show projected trajectory
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
              Actual Revenue
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 border-t-2 border-dashed border-sky-400" />
              Forecast
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-2.5 rounded-sm bg-cyan-500/20 border border-cyan-500/40" />
              95% CI
            </span>
          </div>
        </div>

        <TrajectoryChart series={forecast.series} showConfidenceBand={true} height={330} />
      </div>

      {/* Forecast Breakdown Table */}
      <div className="bg-white dark:bg-[#0B1535]/85 backdrop-blur-md border border-slate-200 dark:border-blue-500/25 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-blue-500/20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">Projected Fiscal Schedule</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Period-by-period OLS revenue, cost, and net margin expectations
              </p>
            </div>
          </div>
          <span className="text-xs font-mono-num text-slate-500 dark:text-slate-400">
            Intercept: {formatINR(forecast.revenueModel.intercept)}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-blue-500/20 bg-slate-50/80 dark:bg-[#060E26]/90 text-[11px] font-semibold text-slate-500 dark:text-slate-400 tracking-wide">
                <th className="py-3 px-4">Forecast Period</th>
                <th className="py-3 px-4 text-right">Projected Revenue (₹)</th>
                <th className="py-3 px-4 text-right">Projected Expenses (₹)</th>
                <th className="py-3 px-4 text-right">Projected Net Profit (₹)</th>
                <th className="py-3 px-4 text-right">Est. Margin %</th>
                <th className="py-3 px-4 text-right">95% Confidence Range</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
              {futurePoints.map((pt) => {
                const margin = pt.predictedRevenue > 0 ? (pt.predictedProfit / pt.predictedRevenue) * 100 : 0;
                return (
                  <tr key={pt.period} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 font-mono-num font-semibold text-cyan-700 dark:text-cyan-300">
                      {pt.period}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-semibold text-slate-900 dark:text-white">
                      {formatINR(pt.predictedRevenue)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num text-amber-700 dark:text-amber-400 font-medium">
                      {formatINR(pt.predictedExpenses)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono-num font-semibold ${
                        pt.predictedProfit >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-500'
                      }`}
                    >
                      {formatINR(pt.predictedProfit)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num text-slate-700 dark:text-slate-300">
                      {margin.toFixed(1)}%
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num text-slate-500 dark:text-slate-400">
                      {formatINR(pt.lowerBound)} – {formatINR(pt.upperBound)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
