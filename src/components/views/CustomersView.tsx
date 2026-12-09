import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Search, TrendingUp, Users, Wallet } from 'lucide-react';
import { MonthlyRecord, ViewTab } from '../../types/bi';
import { formatINR } from '../../lib/biEngine';
import { Sparkline } from '../charts/Sparkline';

interface CustomersViewProps {
  monthlyRecords: MonthlyRecord[];
  onNavigate: (tab: ViewTab) => void;
}

export const CustomersView: React.FC<CustomersViewProps> = ({ monthlyRecords, onNavigate }) => {
  const [search, setSearch] = useState('');

  const latest = monthlyRecords[monthlyRecords.length - 1];
  const prev = monthlyRecords.length > 1 ? monthlyRecords[monthlyRecords.length - 2] : null;

  const activeCustomers = latest?.customers ?? 0;
  const prevCustomers = prev?.customers ?? 0;
  const custGrowth = prevCustomers > 0 ? ((activeCustomers - prevCustomers) / prevCustomers) * 100 : 0;

  const arpu = latest && latest.customers > 0 ? latest.revenue / latest.customers : 0;
  const prevArpu = prev && prev.customers > 0 ? prev.revenue / prev.customers : 0;
  const arpuDelta = prevArpu > 0 ? ((arpu - prevArpu) / prevArpu) * 100 : 0;

  const customerSpark = monthlyRecords.map((m) => m.customers);
  const arpuSpark = monthlyRecords.map((m) => (m.customers > 0 ? Math.round(m.revenue / m.customers) : 0));

  const cohorts = useMemo(() => {
    const total = Math.max(1, activeCustomers);
    return [
      { tier: 'Enterprise Tier', share: 28, accounts: Math.round(total * 0.28), ltv: arpu * 18, color: '#22D3EE' },
      { tier: 'Mid-Market Accounts', share: 44, accounts: Math.round(total * 0.44), ltv: arpu * 9, color: '#6366F1' },
      { tier: 'Growth & SMB', share: 28, accounts: Math.max(0, total - Math.round(total * 0.72)), ltv: arpu * 4, color: '#10B981' },
    ];
  }, [activeCustomers, arpu]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return monthlyRecords
      .slice()
      .reverse()
      .filter((r) => !q || r.period.includes(q) || r.notes.toLowerCase().includes(q));
  }, [monthlyRecords, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Customer Intelligence & Unit Economics
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Active account velocity, ARPU expansion, and tier segmentation
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('data')}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:brightness-110 text-white text-xs font-semibold transition-all cursor-pointer self-start sm:self-auto shadow-md shadow-cyan-500/20"
        >
          Update Customer Metrics
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-cyan-50 to-white dark:from-[#0A2547] dark:via-[#0A1838] dark:to-[#081228] backdrop-blur-md border border-cyan-200 dark:border-cyan-400/50 rounded-xl p-4 space-y-2 shadow-sm dark:shadow-[0_0_24px_rgba(34,211,238,0.12)]">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 dark:text-slate-300">Active Accounts ({latest?.period ?? '—'})</span>
            <span className="w-8 h-8 rounded-full bg-cyan-500/20 border border-cyan-400/50 flex items-center justify-center text-cyan-600 dark:text-cyan-300">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold font-mono-num text-slate-900 dark:text-white">
            {activeCustomers.toLocaleString()}
          </div>
          <div className="text-xs font-mono-num font-semibold text-emerald-600 dark:text-emerald-400">
            {custGrowth >= 0 ? '▲ +' : '▼ '}
            {custGrowth.toFixed(1)}% MoM growth
          </div>
          <Sparkline data={customerSpark} color="#22D3EE" />
        </div>

        <div className="bg-gradient-to-br from-emerald-50 to-white dark:from-[#0B2C2B] dark:via-[#0A1A32] dark:to-[#081228] backdrop-blur-md border border-emerald-200 dark:border-emerald-400/50 rounded-xl p-4 space-y-2 shadow-sm dark:shadow-[0_0_24px_rgba(16,185,129,0.12)]">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 dark:text-slate-300">Monthly ARPU</span>
            <span className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-emerald-600 dark:text-emerald-300">
              <Wallet className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold font-mono-num text-slate-900 dark:text-white">
            {formatINR(arpu)}
          </div>
          <div className="text-xs font-mono-num font-semibold text-emerald-600 dark:text-emerald-400">
            {arpuDelta >= 0 ? '▲ +' : '▼ '}
            {arpuDelta.toFixed(1)}% vs. prior month
          </div>
          <Sparkline data={arpuSpark} color="#10B981" />
        </div>

        <div className="bg-gradient-to-br from-indigo-50 to-white dark:from-[#191B45] dark:via-[#0F1738] dark:to-[#081228] backdrop-blur-md border border-indigo-200 dark:border-indigo-400/50 rounded-xl p-4 space-y-3 shadow-sm dark:shadow-[0_0_24px_rgba(99,102,241,0.12)]">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 dark:text-slate-300">Account Tier Mix</span>
            <span className="w-8 h-8 rounded-full bg-indigo-500/20 border border-indigo-400/50 flex items-center justify-center text-indigo-600 dark:text-indigo-300">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="space-y-2.5">
            {cohorts.map((c) => (
              <div key={c.tier} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-700 dark:text-slate-200 font-medium">{c.tier}</span>
                  <span className="font-mono-num text-slate-500 dark:text-slate-300">
                    {c.accounts} accts · {c.share}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-100 dark:bg-[#060D24] overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${c.share}%`, backgroundColor: c.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Period Customer Ledger */}
      <div className="bg-white dark:bg-[#0B1535]/85 backdrop-blur-md border border-slate-200 dark:border-blue-500/25 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-blue-500/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Periodic Customer Cohort Ledger
          </h2>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search period or notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-slate-50 dark:bg-[#060D24] border border-slate-200 dark:border-blue-500/25 rounded-full pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-blue-500/20 bg-slate-50 dark:bg-[#060E26]/90 text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Period</th>
                <th className="py-3 px-4 text-right">Active Customers</th>
                <th className="py-3 px-4 text-right">Revenue (₹)</th>
                <th className="py-3 px-4 text-right">ARPU (₹)</th>
                <th className="py-3 px-4 text-right">Units / Account</th>
                <th className="py-3 px-4">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {filteredRows.map((rec) => {
                const rowArpu = rec.customers > 0 ? rec.revenue / rec.customers : 0;
                const unitsPerAcct = rec.customers > 0 ? rec.productsSold / rec.customers : 0;
                return (
                  <tr key={rec.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                    <td className="py-3 px-4 font-mono-num font-semibold text-slate-900 dark:text-white">{rec.period}</td>
                    <td className="py-3 px-4 text-right font-mono-num text-cyan-700 dark:text-cyan-300 font-semibold">
                      {rec.customers.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num text-slate-800 dark:text-slate-200">
                      {formatINR(rec.revenue)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num text-emerald-700 dark:text-emerald-400 font-medium">
                      {formatINR(rowArpu)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num text-slate-600 dark:text-slate-300">
                      {unitsPerAcct.toFixed(1)}
                    </td>
                    <td className="py-3 px-4 text-slate-500 dark:text-slate-400">{rec.notes || '—'}</td>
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
