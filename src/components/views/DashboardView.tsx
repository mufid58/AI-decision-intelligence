import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Box,
  Calendar,
  Coins,
  FileText,
  Info,
  Maximize2,
  MessageSquare,
  PieChart,
  RefreshCw,
  ShoppingCart,
  Sliders,
  Sparkles,
  Tag,
  Target,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import {
  DashboardFilters,
  ExpenseRecord,
  MonthlyRecord,
  SaleRecord,
  ViewTab,
} from '../../types/bi';
import { computeDashboardAnalytics, formatCompactINR, formatINR } from '../../lib/biEngine';
import { Sparkline } from '../charts/Sparkline';
import { YoYTrendChart } from '../charts/YoYTrendChart';
import { CategoryDonutChart } from '../charts/CategoryDonutChart';
import { QuarterlyBarChart } from '../charts/QuarterlyBarChart';
import { GeographicAllocationMap } from '../charts/GeographicAllocationMap';

interface DashboardViewProps {
  monthlyRecords: MonthlyRecord[];
  sales: SaleRecord[];
  expenses: ExpenseRecord[];
  filters: DashboardFilters;
  onChangeFilters: (next: DashboardFilters) => void;
  isLoadingData: boolean;
  isMutating: boolean;
  onNavigate: (tab: ViewTab, focusSection?: 'record' | 'sale' | 'csv') => void;
  onSeedDemo: () => void;
  onExportReport: () => void;
}

const YEARS = ['All', '2025', '2026'];
const CATEGORIES = ['All', 'Software', 'Infrastructure', 'Services', 'Compliance', 'Hardware'];
const REGIONS = ['All', 'East', 'North', 'South', 'West'];

export const DashboardView: React.FC<DashboardViewProps> = ({
  monthlyRecords,
  sales,
  filters,
  onChangeFilters,
  isLoadingData,
  isMutating,
  onNavigate,
  onSeedDemo,
  onExportReport,
}) => {
  const [driverMode, setDriverMode] = useState<'top' | 'bottom'>('top');
  const [expandedPanel, setExpandedPanel] = useState<'category' | 'products' | 'geo' | 'summary' | null>(null);

  const analytics = useMemo(
    () => computeDashboardAnalytics(monthlyRecords, sales, filters),
    [monthlyRecords, sales, filters]
  );

  const hasActiveFilter =
    filters.year !== 'All' || filters.category !== 'All' || filters.region !== 'All';

  if (isLoadingData) {
    return (
      <div className="space-y-3.5 animate-pulse">
        <div className="h-12 rounded-xl bg-white dark:bg-[#0B1535]/80 border border-slate-200 dark:border-blue-500/20" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-white dark:bg-[#0B1535]/80 border border-slate-200 dark:border-blue-500/20" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          <div className="lg:col-span-5 h-72 rounded-xl bg-white dark:bg-[#0B1535]/80 border border-slate-200 dark:border-blue-500/20" />
          <div className="lg:col-span-4 h-72 rounded-xl bg-white dark:bg-[#0B1535]/80 border border-slate-200 dark:border-blue-500/20" />
          <div className="lg:col-span-3 h-72 rounded-xl bg-white dark:bg-[#0B1535]/80 border border-slate-200 dark:border-blue-500/20" />
        </div>
      </div>
    );
  }

  const displayedDrivers = driverMode === 'top' ? analytics.topProducts : analytics.bottomProducts;
  const maxDriverRev = Math.max(1, ...displayedDrivers.map((d) => d.revenue));

  return (
    <div className="space-y-3.5">
      {/* Row 0: Single-Line Unified Capsule Filter Strip (Year + Category + Region) */}
      <div className="bg-white/95 dark:bg-[#0B1535]/90 backdrop-blur-md border border-slate-200 dark:border-blue-500/25 rounded-xl px-3 py-2 flex flex-wrap xl:flex-nowrap items-center justify-between gap-2">
        <div className="flex flex-wrap xl:flex-nowrap items-center gap-2.5 min-w-0">
          {/* Year Capsule */}
          <div className="flex items-center gap-1.5 shrink-0">
            <Calendar className="w-3.5 h-3.5 text-slate-400 dark:text-slate-300 shrink-0" />
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-300">Year:</span>
            <div className="flex items-center p-0.5 rounded-full bg-slate-100 dark:bg-[#060D24] border border-slate-200 dark:border-blue-500/25">
              {YEARS.map((y) => (
                <button
                  key={y}
                  type="button"
                  onClick={() => onChangeFilters({ ...filters, year: y })}
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono-num transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    filters.year === y
                      ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-semibold shadow-sm shadow-cyan-500/30'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {y}
                </button>
              ))}
            </div>
          </div>

          {/* Category Capsule */}
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-300 shrink-0">Category:</span>
            <div className="flex items-center flex-wrap p-0.5 rounded-full bg-slate-100 dark:bg-[#060D24] border border-slate-200 dark:border-blue-500/25">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => onChangeFilters({ ...filters, category: c })}
                  className={`px-2 py-0.5 rounded-full text-[11px] transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    filters.category === c
                      ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-semibold shadow-sm shadow-cyan-500/30'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Region Capsule */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-300">Region:</span>
            <div className="flex items-center p-0.5 rounded-full bg-slate-100 dark:bg-[#060D24] border border-slate-200 dark:border-blue-500/25">
              {REGIONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => onChangeFilters({ ...filters, region: r })}
                  className={`px-2 py-0.5 rounded-full text-[11px] transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    filters.region === r
                      ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-semibold shadow-sm shadow-cyan-500/30'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => onChangeFilters({ year: 'All', category: 'All', region: 'All' })}
              className="px-2 py-1 rounded-full text-[11px] font-medium text-cyan-700 dark:text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 hover:bg-cyan-500/20 transition-colors cursor-pointer whitespace-nowrap"
            >
              Reset
            </button>
          )}
          <button
            type="button"
            onClick={onSeedDemo}
            disabled={isMutating}
            title="Reset workspace to benchmark dataset"
            aria-label="Reset workspace to benchmark dataset"
            className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-100 dark:bg-[#060D24] hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-blue-500/25 text-cyan-600 dark:text-cyan-400 transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isMutating ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Row 1: 4 Jewel-Toned Glowing KPI Sparkline Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {/* Card 1: Total Revenue (Emerald Wash) */}
        <button
          type="button"
          onClick={() => onNavigate('reports')}
          className="text-left group bg-gradient-to-br from-emerald-50 to-white dark:from-[#0B2C2B] dark:via-[#0A1A32] dark:to-[#081228] backdrop-blur-md border border-emerald-200 dark:border-emerald-400/50 hover:border-emerald-400 rounded-xl px-3.5 py-3 flex items-center justify-between gap-2.5 transition-all cursor-pointer shadow-sm dark:shadow-[0_0_24px_rgba(16,185,129,0.14)]"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-emerald-600 dark:text-emerald-300 shrink-0 shadow-[0_0_16px_rgba(16,185,129,0.28)]">
              <Coins className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate">
                Total Revenue ({filters.year === 'All' ? 'YTD' : filters.year})
              </div>
              <div className="text-xl font-bold text-slate-900 dark:text-white font-mono-num tracking-tight">
                {formatCompactINR(analytics.totalRevenue)}
              </div>
              <div
                className={`text-[11px] font-mono-num font-semibold ${
                  analytics.revenueYoY >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                }`}
              >
                {analytics.revenueYoY >= 0 ? '▲ +' : '▼ '}
                {analytics.revenueYoY.toFixed(1)}% YoY
              </div>
            </div>
          </div>
          <div className="w-20 shrink-0">
            <Sparkline data={analytics.revenueSpark} color="#10B981" />
          </div>
        </button>

        {/* Card 2: Total Transactions (Ocean Cyan Wash) */}
        <button
          type="button"
          onClick={() => onNavigate('data')}
          className="text-left group bg-gradient-to-br from-cyan-50 to-white dark:from-[#0A2547] dark:via-[#0A1838] dark:to-[#081228] backdrop-blur-md border border-cyan-200 dark:border-cyan-400/50 hover:border-cyan-400 rounded-xl px-3.5 py-3 flex items-center justify-between gap-2.5 transition-all cursor-pointer shadow-sm dark:shadow-[0_0_24px_rgba(34,211,238,0.14)]"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-full bg-cyan-500/20 border border-cyan-400/50 flex items-center justify-center text-cyan-600 dark:text-cyan-300 shrink-0 shadow-[0_0_16px_rgba(34,211,238,0.28)]">
              <ShoppingCart className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate">
                Total Transactions (YTD)
              </div>
              <div className="text-xl font-bold text-slate-900 dark:text-white font-mono-num tracking-tight">
                {analytics.totalTransactions.toLocaleString()}
              </div>
              <div
                className={`text-[11px] font-mono-num font-semibold ${
                  analytics.transactionsYoY >= 0 ? 'text-cyan-600 dark:text-cyan-400' : 'text-rose-500'
                }`}
              >
                {analytics.transactionsYoY >= 0 ? '▲ +' : '▼ '}
                {analytics.transactionsYoY.toFixed(1)}% YoY
              </div>
            </div>
          </div>
          <div className="w-20 shrink-0">
            <Sparkline data={analytics.txSpark} color="#22D3EE" />
          </div>
        </button>

        {/* Card 3: Average Order Value (Warm Gold/Amber Wash) */}
        <button
          type="button"
          onClick={() => onNavigate('customers')}
          className="text-left group bg-gradient-to-br from-amber-50 to-white dark:from-[#292115] dark:via-[#121833] dark:to-[#081228] backdrop-blur-md border border-amber-200 dark:border-amber-400/50 hover:border-amber-400 rounded-xl px-3.5 py-3 flex items-center justify-between gap-2.5 transition-all cursor-pointer shadow-sm dark:shadow-[0_0_24px_rgba(245,158,11,0.14)]"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-full bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-600 dark:text-amber-300 shrink-0 shadow-[0_0_16px_rgba(245,158,11,0.28)]">
              <Tag className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate">
                Average Order Value (YTD)
              </div>
              <div className="text-xl font-bold text-slate-900 dark:text-white font-mono-num tracking-tight">
                {formatCompactINR(analytics.avgOrderValue)}
              </div>
              <div
                className={`text-[11px] font-mono-num font-semibold ${
                  analytics.aovYoY >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                }`}
              >
                {analytics.aovYoY >= 0 ? '▲ +' : '▼ '}
                {analytics.aovYoY.toFixed(1)}% YoY
              </div>
            </div>
          </div>
          <div className="w-20 shrink-0">
            <Sparkline data={analytics.aovSpark} color="#F59E0B" />
          </div>
        </button>

        {/* Card 4: Total Units Moved (Magenta/Plum Wash) */}
        <button
          type="button"
          onClick={() => onNavigate('products')}
          className="text-left group bg-gradient-to-br from-pink-50 to-white dark:from-[#2C1438] dark:via-[#141636] dark:to-[#081228] backdrop-blur-md border border-pink-200 dark:border-pink-400/50 hover:border-pink-400 rounded-xl px-3.5 py-3 flex items-center justify-between gap-2.5 transition-all cursor-pointer shadow-sm dark:shadow-[0_0_24px_rgba(236,72,153,0.14)]"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-full bg-pink-500/20 border border-pink-400/50 flex items-center justify-center text-pink-600 dark:text-pink-300 shrink-0 shadow-[0_0_16px_rgba(236,72,153,0.28)]">
              <Box className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate">
                Total Units Moved (YTD)
              </div>
              <div className="text-xl font-bold text-slate-900 dark:text-white font-mono-num tracking-tight">
                {analytics.totalUnits.toLocaleString()}
              </div>
              <div
                className={`text-[11px] font-mono-num font-semibold ${
                  analytics.unitsYoY >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                }`}
              >
                {analytics.unitsYoY >= 0 ? '▲ +' : '▼ '}
                {analytics.unitsYoY.toFixed(1)}% YoY
              </div>
            </div>
          </div>
          <div className="w-20 shrink-0">
            <Sparkline data={analytics.unitsSpark} color="#EC4899" />
          </div>
        </button>
      </div>

      {/* Row 2: Monthly Trend + Category Contribution + Top/Bottom 5 Product Drivers */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.3fr_1.05fr_0.95fr] gap-3.5 items-stretch">
        <div className="bg-white dark:bg-[#0B1535]/85 backdrop-blur-md border border-slate-200 dark:border-blue-500/25 rounded-xl p-4">
          <YoYTrendChart
            data={analytics.monthlyComparison}
            activeYearLabel={filters.year === 'All' ? '2026' : filters.year}
            yoyPct={analytics.revenueYoY}
          />
        </div>

        <div className="bg-white dark:bg-[#0B1535]/85 backdrop-blur-md border border-slate-200 dark:border-blue-500/25 rounded-xl p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PieChart className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Revenue Contribution by Category
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setExpandedPanel('category')}
              aria-label="Expand category chart"
              className="p-1 rounded-md text-slate-400 hover:text-cyan-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
          <CategoryDonutChart
            items={analytics.categoryContribution}
            selectedCategory={filters.category}
            onSelectCategory={(cat) => onChangeFilters({ ...filters, category: cat })}
          />
        </div>

        <div className="bg-white dark:bg-[#0B1535]/85 backdrop-blur-md border border-slate-200 dark:border-blue-500/25 rounded-xl p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Trophy className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                Top / Bottom 5 Product Drivers
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setExpandedPanel('products')}
              aria-label="Expand product drivers"
              className="p-1 rounded-md text-slate-400 hover:text-cyan-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#060D24] border border-slate-200 dark:border-blue-500/20">
            <button
              type="button"
              onClick={() => setDriverMode('top')}
              className={`inline-flex items-center justify-center gap-1 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                driverMode === 'top'
                  ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ArrowUp className="w-3 h-3 text-emerald-400" />
              Top 5 Performers
            </button>
            <button
              type="button"
              onClick={() => setDriverMode('bottom')}
              className={`inline-flex items-center justify-center gap-1 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                driverMode === 'bottom'
                  ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ArrowDown className="w-3 h-3 text-rose-400" />
              Bottom 5 Performers
            </button>
          </div>

          <div className="space-y-2.5 flex-1 flex flex-col justify-center">
            {displayedDrivers.length === 0 ? (
              <div className="text-xs text-slate-500 dark:text-slate-400 text-center py-6">
                No product transactions match current filters.
              </div>
            ) : (
              displayedDrivers.map((prod) => {
                const widthPct = Math.max(10, (prod.revenue / maxDriverRev) * 100);
                return (
                  <button
                    key={prod.productName}
                    type="button"
                    onClick={() => onNavigate('products')}
                    className="w-full text-left group space-y-1 cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-700 dark:text-slate-200 font-medium truncate pr-2 group-hover:text-cyan-600 dark:group-hover:text-cyan-300 transition-colors">
                        {prod.productName}
                      </span>
                      <span className="font-mono-num font-semibold text-slate-900 dark:text-white shrink-0">
                        {formatCompactINR(prod.revenue)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-[#060D24] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-600 via-cyan-500 to-sky-300 transition-all duration-300 shadow-[0_0_10px_rgba(34,211,238,0.4)]"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Row 3: Quarterly Bars + Geographic Allocation + Executive Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-[0.9fr_1.05fr_1.15fr] gap-3.5 items-stretch">
        <div className="bg-white dark:bg-[#0B1535]/85 backdrop-blur-md border border-slate-200 dark:border-blue-500/25 rounded-xl p-4">
          <QuarterlyBarChart data={analytics.quarterlyPerformance} />
        </div>

        <div className="bg-white dark:bg-[#0B1535]/85 backdrop-blur-md border border-slate-200 dark:border-blue-500/25 rounded-xl p-4">
          <GeographicAllocationMap
            regions={analytics.regionAllocation}
            selectedRegion={filters.region}
            onSelectRegion={(reg) => onChangeFilters({ ...filters, region: reg })}
            onExpand={() => setExpandedPanel('geo')}
          />
        </div>

        <div className="bg-white dark:bg-[#0B1535]/85 backdrop-blur-md border border-slate-200 dark:border-blue-500/25 rounded-xl p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Executive Intelligence Summary
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setExpandedPanel('summary')}
              aria-label="View methodology notes"
              className="p-1 rounded-md text-slate-400 hover:text-cyan-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Info className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2 flex-1 flex flex-col justify-center">
            {analytics.executiveBullets.map((bullet, i) => {
              const IconComp = i === 0 ? TrendingUp : i === 1 ? Sparkles : Target;
              const iconBg =
                i === 0
                  ? 'text-emerald-500 bg-emerald-500/15 border-emerald-500/30'
                  : i === 1
                  ? 'text-cyan-400 bg-cyan-500/15 border-cyan-500/30'
                  : 'text-violet-400 bg-violet-500/15 border-violet-500/30';
              return (
                <div
                  key={i}
                  className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 dark:bg-[#060E26]/85 border border-slate-200 dark:border-blue-500/20 text-xs text-slate-700 dark:text-slate-200 leading-relaxed"
                >
                  <span className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${iconBg}`}>
                    <IconComp className="w-3.5 h-3.5" />
                  </span>
                  <span>{bullet}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Row 4: Full-Width Bottom AI Quick Actions Bar (Exact Screenshot Layout) */}
      <div className="bg-white/95 dark:bg-[#0B1535]/90 backdrop-blur-md border border-slate-200 dark:border-blue-500/25 rounded-xl px-4 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-center gap-3 shrink-0">
          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600/30 to-cyan-500/20 border border-indigo-400/40 flex items-center justify-center text-cyan-600 dark:text-cyan-300">
            <Sparkles className="w-4 h-4" />
          </span>
          <div className="leading-tight">
            <div className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
              AI Quick Actions
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Get instant insights and take actions
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 flex-1 lg:max-w-4xl">
          <button
            type="button"
            onClick={onExportReport}
            className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-gradient-to-r from-violet-600/90 to-indigo-600/90 hover:brightness-110 border border-violet-400/40 text-white text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shadow-md shadow-indigo-500/20"
          >
            <FileText className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Generate Report</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('simulator')}
            className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-gradient-to-r from-teal-600/90 to-emerald-600/90 hover:brightness-110 border border-emerald-400/40 text-white text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shadow-md shadow-emerald-500/20"
          >
            <Sliders className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Run What-If Simulation</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('forecast')}
            className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-gradient-to-r from-blue-600/90 to-cyan-500/90 hover:brightness-110 border border-cyan-400/40 text-white text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shadow-md shadow-cyan-500/20"
          >
            <TrendingUp className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Forecast Next Quarter</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('assistant')}
            className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600/90 to-purple-600/90 hover:brightness-110 border border-purple-400/40 text-white text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shadow-md shadow-purple-500/20"
          >
            <MessageSquare className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Open AI Assistant</span>
          </button>
        </div>
      </div>

      {/* Interactive Expand Modal */}
      {expandedPanel && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setExpandedPanel(null)}
        >
          <div
            className="max-w-xl w-full bg-white dark:bg-[#0A132C] border border-slate-200 dark:border-cyan-500/35 rounded-2xl p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                {expandedPanel === 'category'
                  ? 'Revenue Contribution by Category'
                  : expandedPanel === 'products'
                  ? 'Full Product Performance Drivers'
                  : expandedPanel === 'geo'
                  ? 'Regional Revenue Allocation Breakdown'
                  : 'Executive Intelligence Summary Details'}
              </h3>
              <button
                type="button"
                onClick={() => setExpandedPanel(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {expandedPanel === 'category' && (
              <CategoryDonutChart
                items={analytics.categoryContribution}
                selectedCategory={filters.category}
                onSelectCategory={(cat) => onChangeFilters({ ...filters, category: cat })}
              />
            )}

            {expandedPanel === 'products' && (
              <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
                {analytics.topProducts.map((p, idx) => (
                  <div
                    key={p.productName}
                    className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800"
                  >
                    <div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">
                        {idx + 1}. {p.productName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {p.category} · {p.units.toLocaleString()} units
                      </div>
                    </div>
                    <div className="text-sm font-bold font-mono-num text-cyan-700 dark:text-cyan-300">
                      {formatINR(p.revenue)}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {expandedPanel === 'geo' && (
              <div className="space-y-4">
                <GeographicAllocationMap
                  regions={analytics.regionAllocation}
                  selectedRegion={filters.region}
                  onSelectRegion={(reg) => onChangeFilters({ ...filters, region: reg })}
                />
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  {analytics.regionAllocation.map((r) => (
                    <div
                      key={r.region}
                      className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 flex items-center justify-between"
                    >
                      <span className="font-semibold text-slate-900 dark:text-white">{r.region}</span>
                      <span className="font-mono-num text-cyan-700 dark:text-cyan-300">
                        {formatINR(r.revenue)} ({r.percentage.toFixed(1)}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {expandedPanel === 'summary' && (
              <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <p>
                  All KPIs, YoY comparisons, category slices, and regional allocations dynamically recalculate from your stored monthly and itemized sales records based on the active Year, Category, and Region filters.
                </p>
                <div className="space-y-2">
                  {analytics.executiveBullets.map((b, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800"
                    >
                      {b}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
