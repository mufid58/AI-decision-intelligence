import React, { useMemo, useState } from 'react';
import { Download, FileJson, Printer } from 'lucide-react';
import { MonthlyRecord, SaleRecord } from '../../types/bi';
import { formatINR } from '../../lib/biEngine';

interface ReportsViewProps {
  monthlyRecords: MonthlyRecord[];
  sales: SaleRecord[];
  onExportCsv: () => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  monthlyRecords,
  sales,
  onExportCsv,
}) => {
  const [compareYearA, setCompareYearA] = useState('2025');
  const [compareYearB, setCompareYearB] = useState('2026');

  const summaryByYear = useMemo(() => {
    const calc = (yr: string) => {
      const rows = monthlyRecords.filter((m) => m.period.startsWith(yr));
      const rev = rows.reduce((s, r) => s + r.revenue, 0);
      const exp = rows.reduce((s, r) => s + r.expenses, 0);
      const profit = rev - exp;
      const units = rows.reduce((s, r) => s + r.productsSold, 0);
      const avgCust = rows.length > 0 ? Math.round(rows.reduce((s, r) => s + r.customers, 0) / rows.length) : 0;
      const margin = rev > 0 ? (profit / rev) * 100 : 0;
      return { months: rows.length, rev, exp, profit, units, avgCust, margin };
    };
    return { a: calc(compareYearA), b: calc(compareYearB) };
  }, [compareYearA, compareYearB, monthlyRecords]);

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify({ monthlyRecords, sales }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-decision-intelligence-report-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const rows = [
    { label: 'Total Revenue', valA: summaryByYear.a.rev, valB: summaryByYear.b.rev, format: 'inr' },
    { label: 'Operating Expenses', valA: summaryByYear.a.exp, valB: summaryByYear.b.exp, format: 'inr' },
    { label: 'Net Profit', valA: summaryByYear.a.profit, valB: summaryByYear.b.profit, format: 'inr' },
    { label: 'Profit Margin %', valA: summaryByYear.a.margin, valB: summaryByYear.b.margin, format: 'pct' },
    { label: 'Units Fulfilled', valA: summaryByYear.a.units, valB: summaryByYear.b.units, format: 'num' },
    { label: 'Avg Monthly Customers', valA: summaryByYear.a.avgCust, valB: summaryByYear.b.avgCust, format: 'num' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Executive Reports & YoY Comparison
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Side-by-side fiscal benchmarking and structured dataset exports
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:brightness-110 text-white text-xs font-semibold transition-all cursor-pointer shadow-md shadow-indigo-500/20"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-[#0B1535] border border-slate-200 dark:border-blue-500/25 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-slate-50 dark:hover:bg-[#0E1B44] transition-colors cursor-pointer"
          >
            <FileJson className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-[#0B1535] border border-slate-200 dark:border-blue-500/25 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-slate-50 dark:hover:bg-[#0E1B44] transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            Print Brief
          </button>
        </div>
      </div>

      {/* Year Comparison Matrix */}
      <div className="bg-white dark:bg-[#0B1535]/85 backdrop-blur-md border border-slate-200 dark:border-blue-500/25 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-blue-500/20 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Fiscal Year-over-Year Performance Matrix
          </h2>
          <div className="flex items-center gap-2 text-xs">
            <select
              value={compareYearA}
              onChange={(e) => setCompareYearA(e.target.value)}
              className="bg-slate-100 dark:bg-[#060D24] border border-slate-200 dark:border-blue-500/25 rounded-full px-3 py-1 font-mono-num text-slate-900 dark:text-white focus:outline-none focus:border-cyan-400"
            >
              <option value="2024">2024</option>
              <option value="2025">2025</option>
              <option value="2026">2026</option>
            </select>
            <span className="text-slate-400">vs.</span>
            <select
              value={compareYearB}
              onChange={(e) => setCompareYearB(e.target.value)}
              className="bg-slate-100 dark:bg-[#060D24] border border-slate-200 dark:border-blue-500/25 rounded-full px-3 py-1 font-mono-num text-slate-900 dark:text-white focus:outline-none focus:border-cyan-400"
            >
              <option value="2024">2024</option>
              <option value="2025">2025</option>
              <option value="2026">2026</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-blue-500/20 bg-slate-50 dark:bg-[#060E26]/90 text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Metric</th>
                <th className="py-3 px-4 text-right">FY {compareYearA} ({summaryByYear.a.months} mo)</th>
                <th className="py-3 px-4 text-right">FY {compareYearB} ({summaryByYear.b.months} mo)</th>
                <th className="py-3 px-4 text-right">Variance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {rows.map((r) => {
                const diff = r.valB - r.valA;
                const pct = r.valA > 0 ? (diff / r.valA) * 100 : 0;
                const fmt = (v: number) =>
                  r.format === 'inr'
                    ? formatINR(v)
                    : r.format === 'pct'
                    ? `${v.toFixed(1)}%`
                    : v.toLocaleString();
                return (
                  <tr key={r.label} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">{r.label}</td>
                    <td className="py-3 px-4 text-right font-mono-num text-slate-600 dark:text-slate-300">
                      {fmt(r.valA)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-semibold text-slate-900 dark:text-white">
                      {fmt(r.valB)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono-num font-semibold ${
                        diff >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                      }`}
                    >
                      {diff >= 0 ? '+' : ''}
                      {r.format === 'pct' ? `${diff.toFixed(1)} pts` : `${pct.toFixed(1)}%`}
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
