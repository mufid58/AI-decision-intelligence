import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Box, Plus, Search } from 'lucide-react';
import { SaleRecord, ViewTab } from '../../types/bi';
import { CATEGORY_COLORS, formatINR } from '../../lib/biEngine';

interface ProductsViewProps {
  sales: SaleRecord[];
  onNavigate: (tab: ViewTab) => void;
}

export const ProductsView: React.FC<ProductsViewProps> = ({ sales, onNavigate }) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'revenue' | 'units'>('revenue');

  const aggregated = useMemo(() => {
    const filtered = sales.filter((s) => categoryFilter === 'All' || s.category === categoryFilter);
    const map = new Map<
      string,
      { productName: string; category: string; units: number; revenue: number; transactions: number; regions: Set<string> }
    >();

    for (const s of filtered) {
      const prev = map.get(s.productName) || {
        productName: s.productName,
        category: s.category,
        units: 0,
        revenue: 0,
        transactions: 0,
        regions: new Set<string>(),
      };
      prev.units += s.unitsSold;
      prev.revenue += s.totalRevenue;
      prev.transactions += 1;
      prev.regions.add(s.region || 'North');
      map.set(s.productName, prev);
    }

    const q = search.trim().toLowerCase();
    return Array.from(map.values())
      .filter((p) => !q || p.productName.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
      .sort((a, b) => (sortBy === 'revenue' ? b.revenue - a.revenue : b.units - a.units));
  }, [categoryFilter, sales, search, sortBy]);

  const totalRev = aggregated.reduce((s, p) => s + p.revenue, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Product Catalog & Revenue Drivers
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            SKU-level unit economics, regional reach, and revenue share
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('data')}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:brightness-110 text-white text-xs font-semibold transition-all cursor-pointer self-start sm:self-auto shadow-md shadow-cyan-500/20"
        >
          <Plus className="w-3.5 h-3.5" />
          Log Product Sale
        </button>
      </div>

      {/* Interactive Filter & Sort Bar */}
      <div className="bg-white dark:bg-[#0B1535]/85 backdrop-blur-md border border-slate-200 dark:border-blue-500/25 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-0.5 rounded-full bg-slate-100 dark:bg-[#060D24] border border-slate-200 dark:border-blue-500/25">
          {['All', 'Software', 'Infrastructure', 'Services', 'Compliance', 'Hardware'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-semibold shadow-sm shadow-cyan-500/30'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-slate-50 dark:bg-[#060D24] border border-slate-200 dark:border-blue-500/25 rounded-full pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
            />
          </div>

          <button
            type="button"
            onClick={() => setSortBy((s) => (s === 'revenue' ? 'units' : 'revenue'))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-[#060D24] border border-slate-200 dark:border-blue-500/25 hover:border-cyan-400/50 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            Sort: {sortBy === 'revenue' ? 'Revenue' : 'Units'}
          </button>
        </div>
      </div>

      {/* Product Table */}
      <div className="bg-white dark:bg-[#0B1535]/85 backdrop-blur-md border border-slate-200 dark:border-blue-500/25 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-blue-500/20 bg-slate-50 dark:bg-[#060E26]/90 text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Product Name</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Territories</th>
                <th className="py-3 px-4 text-right">Units Sold</th>
                <th className="py-3 px-4 text-right">Avg Unit Price (₹)</th>
                <th className="py-3 px-4 text-right">Total Revenue (₹)</th>
                <th className="py-3 px-4 w-44">Revenue Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {aggregated.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500 dark:text-slate-400">
                    <Box className="w-6 h-6 mx-auto mb-2 opacity-60" />
                    No products match your filter criteria.
                  </td>
                </tr>
              ) : (
                aggregated.map((p) => {
                  const share = totalRev > 0 ? (p.revenue / totalRev) * 100 : 0;
                  const avgPrice = p.units > 0 ? p.revenue / p.units : 0;
                  const catColor = CATEGORY_COLORS[p.category] || '#22D3EE';
                  return (
                    <tr key={p.productName} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                      <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                        {p.productName}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: catColor }} />
                          {p.category}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-500 dark:text-slate-400">
                        {Array.from(p.regions).join(', ')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-slate-800 dark:text-slate-200">
                        {p.units.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-slate-600 dark:text-slate-300">
                        {formatINR(avgPrice)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num font-semibold text-emerald-700 dark:text-emerald-400">
                        {formatINR(p.revenue)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-400"
                              style={{ width: `${Math.max(4, share)}%` }}
                            />
                          </div>
                          <span className="font-mono-num text-[11px] text-slate-600 dark:text-slate-300 w-10 text-right">
                            {share.toFixed(1)}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
