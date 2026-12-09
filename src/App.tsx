import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bell,
  Bot,
  Box,
  BrainCircuit,
  Database,
  LayoutDashboard,
  LineChart,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Search,
  Sliders,
  Sparkles,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useBusinessData } from './hooks/useBusinessData';
import {
  buildForecastSeries,
  computeExpenseBreakdown,
  generateDecisionRecommendations,
  getBestSellingProduct,
} from './lib/biEngine';
import { DashboardFilters, ViewTab } from './types/bi';
import { DashboardView } from './components/views/DashboardView';
import { DataManagementView } from './components/views/DataManagementView';
import { CustomersView } from './components/views/CustomersView';
import { ProductsView } from './components/views/ProductsView';
import { ForecastView } from './components/views/ForecastView';
import { DecisionSupportView } from './components/views/DecisionSupportView';
import { AIAssistantView } from './components/views/AIAssistantView';
import { ReportsView } from './components/views/ReportsView';

const NAV_ITEMS: { id: ViewTab; label: string; icon: typeof LayoutDashboard; keywords: string }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, keywords: 'overview kpi charts revenue' },
  { id: 'data', label: 'Data Management', icon: Database, keywords: 'ingest csv records upload sales expenses' },
  { id: 'customers', label: 'Customers', icon: Users, keywords: 'arpu cohorts retention accounts' },
  { id: 'products', label: 'Products', icon: Box, keywords: 'sku drivers catalog category units' },
  { id: 'forecast', label: 'ML Forecast', icon: LineChart, keywords: 'ols regression prediction confidence' },
  { id: 'decisions', label: 'Decision Support', icon: Sparkles, keywords: 'insights recommendations alerts' },
  { id: 'simulator', label: 'What-If Simulator', icon: Sliders, keywords: 'sliders sensitivity pricing volume' },
  { id: 'assistant', label: 'AI Assistant', icon: Bot, keywords: 'chat gemini natural language ask' },
  { id: 'reports', label: 'Reports & Comparison', icon: BarChart3, keywords: 'yoy export json csv print' },
];

export default function App() {
  const {
    user,
    isLoadingData,
    isMutating,
    profile,
    monthlyRecords,
    sales,
    expenses,
    toast,
    showToast,
    handleSignIn,
    handleSignOut,
    saveMonthlyRecord,
    addSaleRecord,
    addExpenseRecord,
    deleteRecord,
    seedBenchmarkData,
    ingestCsvRows,
  } = useBusinessData();

  const [activeTab, setActiveTab] = useState<ViewTab>('dashboard');
  const [dataFocus, setDataFocus] = useState<'record' | 'sale' | 'csv' | null>(null);
  const [filters, setFilters] = useState<DashboardFilters>({
    year: 'All',
    category: 'All',
    region: 'All',
  });

  const [isDark, setIsDark] = useState<boolean>(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [alertsOpen, setAlertsOpen] = useState<boolean>(false);
  const [commandOpen, setCommandOpen] = useState<boolean>(false);
  const [commandQuery, setCommandQuery] = useState<string>('');
  const [assistantPrompt, setAssistantPrompt] = useState<string>('');
  const [assistantPromptKey, setAssistantPromptKey] = useState<number>(0);

  const commandInputRef = useRef<HTMLInputElement>(null);
  const alertsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen(true);
        setTimeout(() => commandInputRef.current?.focus(), 20);
      } else if (e.key === 'Escape') {
        setCommandOpen(false);
        setAlertsOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!alertsOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      if (alertsRef.current && !alertsRef.current.contains(e.target as Node)) {
        setAlertsOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [alertsOpen]);

  const activeRecord = monthlyRecords[monthlyRecords.length - 1] ?? null;
  const prevRecord = monthlyRecords.length > 1 ? monthlyRecords[monthlyRecords.length - 2] : null;

  const forecast = useMemo(() => buildForecastSeries(monthlyRecords, 6), [monthlyRecords]);

  const expenseBreakdown = useMemo(
    () => computeExpenseBreakdown(expenses, activeRecord?.period ?? ''),
    [expenses, activeRecord]
  );

  const bestProduct = useMemo(
    () => getBestSellingProduct(sales, activeRecord?.period ?? ''),
    [sales, activeRecord]
  );

  const recommendations = useMemo(
    () =>
      generateDecisionRecommendations(
        activeRecord,
        prevRecord,
        forecast.revenueModel,
        bestProduct,
        expenseBreakdown
      ),
    [activeRecord, bestProduct, expenseBreakdown, forecast.revenueModel, prevRecord]
  );

  const alertItems = useMemo(() => {
    return recommendations.map((rec) => ({
      id: rec.id,
      title: rec.title,
      detail: rec.summary,
      metric: rec.metricLabel,
      severity: rec.severity,
      targetTab: (rec.id.includes('velocity') ? 'forecast' : 'decisions') as ViewTab,
    }));
  }, [recommendations]);

  const handleNavigate = (tab: ViewTab, focusSection?: 'record' | 'sale' | 'csv') => {
    setActiveTab(tab);
    setDataFocus(focusSection ?? null);
    setMobileMenuOpen(false);
    setAlertsOpen(false);
    setCommandOpen(false);
  };

  const handleAskAssistant = (promptText: string) => {
    setAssistantPrompt(promptText.trim());
    setAssistantPromptKey((k) => k + 1);
    setCommandQuery('');
    handleNavigate('assistant');
  };

  const handleExportCsv = () => {
    if (monthlyRecords.length === 0) {
      showToast('info', 'No monthly records available to export yet.');
      return;
    }
    const header = 'period,revenue,expenses,netProfit,customers,productsSold,notes';
    const lines = monthlyRecords.map((r) => {
      const safeNotes = `"${(r.notes || '').replace(/"/g, '""')}"`;
      return `${r.period},${r.revenue},${r.expenses},${r.revenue - r.expenses},${r.customers},${r.productsSold},${safeNotes}`;
    });
    const csvContent = [header, ...lines].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-decision-intelligence-monthly-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('success', `Exported ${monthlyRecords.length} monthly records to CSV.`);
  };

  const handleExportReport = () => {
    handleExportCsv();
    handleNavigate('reports');
  };

  const filteredCommands = useMemo(() => {
    const q = commandQuery.trim().toLowerCase();
    if (!q) return NAV_ITEMS;
    return NAV_ITEMS.filter(
      (item) => item.label.toLowerCase().includes(q) || item.keywords.includes(q)
    );
  }, [commandQuery]);

  const userInitials = useMemo(() => {
    const name = profile.displayName || 'EA';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }, [profile.displayName]);

  const SidebarInner = (
    <div className="h-full flex flex-col justify-between gap-4">
      <nav className="space-y-1" aria-label="Sidebar navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-[13px] font-medium transition-all cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-gradient-to-r from-blue-600 via-blue-500 to-cyan-500 text-white shadow-[0_0_20px_rgba(37,99,235,0.45)] border border-cyan-300/40'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50 border border-transparent'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isActive ? 'text-white' : 'text-slate-500 dark:text-slate-400'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom AI Assistant Card */}
      <div className="rounded-2xl p-4 bg-gradient-to-br from-slate-100 to-indigo-50 dark:from-[#0C173A] dark:to-[#0A112D] border border-slate-200 dark:border-indigo-400/35 space-y-3 shadow-sm dark:shadow-[0_0_24px_rgba(99,102,241,0.12)]">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500/25 to-cyan-500/20 border border-indigo-400/40 flex items-center justify-center text-indigo-600 dark:text-cyan-300 shrink-0">
            <Bot className="w-4 h-4" />
          </span>
          <span className="text-xs font-bold text-slate-900 dark:text-white">AI Assistant</span>
        </div>
        <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
          Ask questions about your business data in natural language.
        </p>
        <button
          type="button"
          onClick={() => handleNavigate('assistant')}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 hover:brightness-110 text-white text-xs font-semibold transition-all cursor-pointer shadow-md shadow-indigo-500/30"
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>Chat Now</span>
          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F7FA] dark:bg-[#04091B] text-slate-900 dark:text-slate-100 flex flex-col dark:bg-[radial-gradient(ellipse_at_bottom_left,rgba(56,189,248,0.12),transparent_45%),radial-gradient(ellipse_at_top_right,rgba(99,102,241,0.12),transparent_45%)]">
      {/* Full-Width Top Header Bar matching reference */}
      <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 border-b border-slate-200 dark:border-blue-500/20 bg-white/90 dark:bg-[#050C24]/90 backdrop-blur-md flex items-center justify-between gap-4">
        {/* Left: Brand Logo & Title */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className="flex items-center gap-3 text-left cursor-pointer group"
          >
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-blue-500 to-cyan-400 flex items-center justify-center text-white shadow-[0_0_20px_rgba(59,130,246,0.45)] shrink-0">
              <BrainCircuit className="w-5 h-5" />
            </span>
            <div className="leading-tight">
              <div className="text-base sm:text-lg font-bold tracking-tight whitespace-nowrap">
                <span className="text-slate-900 dark:text-white">AI </span>
                <span className="text-cyan-600 dark:text-cyan-400">Decision</span>
                <span className="text-slate-900 dark:text-white"> Intelligence</span>
              </div>
              <div className="hidden sm:block text-[11px] text-slate-500 dark:text-slate-400">
                AI-Powered Business Decision &amp; Analytics Platform
              </div>
            </div>
          </button>
        </div>

        {/* Center: Global Command Search Bar */}
        <div className="flex-1 max-w-xl hidden md:flex">
          <button
            type="button"
            onClick={() => {
              setCommandOpen(true);
              setTimeout(() => commandInputRef.current?.focus(), 20);
            }}
            className="w-full flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-[#0B1535]/90 border border-slate-200 dark:border-blue-500/25 hover:border-cyan-500/50 text-left transition-colors cursor-pointer group"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Search className="w-4 h-4 text-slate-400 group-hover:text-cyan-400 shrink-0" />
              <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 truncate">
                Ask or search insights, reports, products...
              </span>
            </span>
            <kbd className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-[#060D24] border border-slate-200 dark:border-slate-700 text-[10px] font-mono-num text-slate-500 dark:text-slate-400 shrink-0">
              Ctrl + K
            </kbd>
          </button>
        </div>

        {/* Right: Utility Actions & Account */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setCommandOpen(true);
              setTimeout(() => commandInputRef.current?.focus(), 20);
            }}
            aria-label="Search or ask AI"
            className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-xl bg-slate-100 dark:bg-[#0B1535] border border-slate-200 dark:border-blue-500/25 text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => handleNavigate('assistant')}
            title="Open AI Executive Assistant"
            aria-label="Open AI Executive Assistant"
            className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-xl bg-slate-100 dark:bg-[#0B1535] border border-slate-200 dark:border-blue-500/25 hover:border-cyan-400/50 text-cyan-600 dark:text-cyan-400 transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
          </button>

          {/* Alerts Popover */}
          <div className="relative" ref={alertsRef}>
            <button
              type="button"
              onClick={() => setAlertsOpen((o) => !o)}
              title="Business Intelligence Alerts"
              aria-label="Business Intelligence Alerts"
              className="relative inline-flex items-center justify-center w-9 h-9 rounded-xl bg-slate-100 dark:bg-[#0B1535] border border-slate-200 dark:border-blue-500/25 hover:border-cyan-400/50 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {alertItems.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold font-mono-num flex items-center justify-center">
                  {alertItems.length}
                </span>
              )}
            </button>

            {alertsOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white dark:bg-[#0A132C] border border-slate-200 dark:border-cyan-500/35 shadow-2xl p-4 space-y-3 z-40">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">
                    Executive Intelligence Alerts
                  </span>
                  <span className="text-[11px] font-mono-num text-cyan-600 dark:text-cyan-400">
                    {activeRecord?.period ?? 'Live'}
                  </span>
                </div>
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {alertItems.map((al) => (
                    <button
                      key={al.id}
                      type="button"
                      onClick={() => handleNavigate(al.targetTab)}
                      className="w-full text-left p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 hover:bg-cyan-500/10 border border-slate-200 dark:border-slate-800 hover:border-cyan-500/40 transition-colors cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white truncate">
                          <AlertTriangle
                            className={`w-3.5 h-3.5 shrink-0 ${
                              al.severity === 'critical' || al.severity === 'warning'
                                ? 'text-amber-500'
                                : 'text-cyan-500'
                            }`}
                          />
                          {al.title}
                        </span>
                        <span className="text-[11px] font-mono-num text-cyan-700 dark:text-cyan-400 shrink-0">
                          {al.metric}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">
                        {al.detail}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Dark / Light Theme Toggle */}
          <button
            type="button"
            onClick={() => setIsDark((d) => !d)}
            title={isDark ? 'Switch to Light Mode' : 'Switch to Midnight Navy Mode'}
            aria-label="Toggle color theme"
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-slate-100 dark:bg-[#0B1535] border border-slate-200 dark:border-blue-500/25 hover:border-cyan-400/50 text-slate-700 dark:text-cyan-300 transition-colors cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Auth / Profile Control */}
          {user ? (
            <div className="flex items-center gap-2 pl-1.5 border-l border-slate-200 dark:border-slate-800">
              <span className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-600 to-cyan-500 text-white text-xs font-bold flex items-center justify-center shrink-0">
                {userInitials}
              </span>
              <div className="hidden xl:block text-left leading-tight">
                <div className="text-xs font-semibold text-slate-900 dark:text-white truncate max-w-[120px]">
                  {profile.displayName}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[120px]">
                  {profile.companyName}
                </div>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                aria-label="Sign out"
                title="Sign out"
                className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleSignIn}
              title="Connect Google Workspace to persist data in Firestore"
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#0B1535] border border-slate-200 dark:border-cyan-400/35 hover:border-cyan-400 text-slate-800 dark:text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-600 to-cyan-500 text-white text-[10px] font-bold flex items-center justify-center">
                {userInitials}
              </span>
              <span className="hidden sm:inline">Sign In</span>
              <LogIn className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            </button>
          )}
        </div>
      </header>

      {/* Main 2-Column Body: Left Sidebar + Rounded Glassmorphic Viewport */}
      <div className="flex-1 flex max-w-[1600px] w-full mx-auto px-3 sm:px-5 py-4 gap-4">
        {/* Desktop Sidebar Rail */}
        <aside className="hidden lg:block w-56 xl:w-60 shrink-0 sticky top-20 h-[calc(100vh-6rem)]">
          {SidebarInner}
        </aside>

        {/* Mobile Slide-Over Sidebar */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative w-64 max-w-[82vw] h-full z-10 bg-white dark:bg-[#050C24] border-r border-slate-200 dark:border-blue-500/25 p-4 flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  AI Decision Intelligence
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">{SidebarInner}</div>
            </aside>
          </div>
        )}

        {/* Right Main Content Glass Frame */}
        <main className="flex-1 min-w-0 flex flex-col rounded-2xl border border-slate-200 dark:border-blue-500/25 bg-white/70 dark:bg-[#071029]/75 backdrop-blur-md p-3.5 sm:p-4 shadow-sm dark:shadow-[0_0_40px_rgba(37,99,235,0.12)]">
          <div className="flex-1">
            {activeTab === 'dashboard' && (
              <DashboardView
                monthlyRecords={monthlyRecords}
                sales={sales}
                expenses={expenses}
                filters={filters}
                onChangeFilters={setFilters}
                isLoadingData={isLoadingData}
                isMutating={isMutating}
                onNavigate={handleNavigate}
                onSeedDemo={seedBenchmarkData}
                onExportReport={handleExportReport}
              />
            )}

            {activeTab === 'data' && (
              <DataManagementView
                monthlyRecords={monthlyRecords}
                sales={sales}
                expenses={expenses}
                isMutating={isMutating}
                initialFocus={dataFocus}
                onSaveMonthly={saveMonthlyRecord}
                onAddSale={addSaleRecord}
                onAddExpense={addExpenseRecord}
                onDeleteRecord={deleteRecord}
                onIngestCsv={ingestCsvRows}
                onResetBenchmark={seedBenchmarkData}
              />
            )}

            {activeTab === 'customers' && (
              <CustomersView monthlyRecords={monthlyRecords} onNavigate={(tab) => handleNavigate(tab)} />
            )}

            {activeTab === 'products' && (
              <ProductsView sales={sales} onNavigate={(tab) => handleNavigate(tab)} />
            )}

            {activeTab === 'forecast' && <ForecastView monthlyRecords={monthlyRecords} />}

            {activeTab === 'decisions' && (
              <DecisionSupportView
                activeRecord={activeRecord}
                recommendations={recommendations}
                mode="decisions"
              />
            )}

            {activeTab === 'simulator' && (
              <DecisionSupportView
                activeRecord={activeRecord}
                recommendations={recommendations}
                mode="simulator"
              />
            )}

            {activeTab === 'assistant' && (
              <AIAssistantView
                key={assistantPromptKey}
                monthlyRecords={monthlyRecords}
                sales={sales}
                filters={filters}
                initialPrompt={assistantPrompt}
              />
            )}

            {activeTab === 'reports' && (
              <ReportsView
                monthlyRecords={monthlyRecords}
                sales={sales}
                onExportCsv={handleExportCsv}
              />
            )}
          </div>
        </main>
      </div>

      {/* Command Palette Modal (Ctrl+K) */}
      {commandOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-start justify-center pt-20 px-4"
          onClick={() => setCommandOpen(false)}
        >
          <div
            className="w-full max-w-xl bg-white dark:bg-[#0A132C] border border-slate-200 dark:border-cyan-500/35 rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
              <Search className="w-4 h-4 text-cyan-500 shrink-0" />
              <input
                ref={commandInputRef}
                type="text"
                placeholder="Jump to a view, toggle theme, or ask AI a question..."
                value={commandQuery}
                onChange={(e) => setCommandQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && commandQuery.trim()) {
                    if (filteredCommands.length === 1) {
                      handleNavigate(filteredCommands[0].id);
                      setCommandQuery('');
                    } else {
                      handleAskAssistant(commandQuery);
                    }
                  }
                }}
                className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setCommandOpen(false)}
                className="text-xs text-slate-400 hover:text-slate-900 dark:hover:text-white px-2 py-1 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
              >
                ESC
              </button>
            </div>

            <div className="p-2 max-h-80 overflow-y-auto space-y-1">
              {commandQuery.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => handleAskAssistant(commandQuery)}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-left transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 text-xs font-semibold text-cyan-700 dark:text-cyan-300">
                    <Bot className="w-4 h-4 shrink-0" />
                    Ask AI Assistant: &ldquo;{commandQuery.trim()}&rdquo;
                  </span>
                  <span className="text-[11px] font-mono-num text-cyan-600 dark:text-cyan-400">Enter ↵</span>
                </button>
              )}

              {filteredCommands.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      handleNavigate(item.id);
                      setCommandQuery('');
                    }}
                    className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/70 text-left transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5 text-xs font-medium text-slate-800 dark:text-slate-200">
                      <Icon className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
                      {item.label}
                    </span>
                    <span className="text-[11px] text-slate-400">Navigate</span>
                  </button>
                );
              })}

              <div className="border-t border-slate-100 dark:border-slate-800 mt-1 pt-1 flex flex-wrap gap-2 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsDark((d) => !d);
                    setCommandOpen(false);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  Switch to {isDark ? 'Light' : 'Midnight Navy'} Theme
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFilters({ year: 'All', category: 'All', region: 'All' });
                    setCommandOpen(false);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  Reset Dashboard Filters
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast Feedback Banner */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl border text-xs font-medium shadow-lg backdrop-blur-md transition-all ${
            toast.type === 'error'
              ? 'bg-rose-50 dark:bg-rose-950/90 border-rose-200 dark:border-rose-500/40 text-rose-800 dark:text-rose-200'
              : toast.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/90 border-emerald-200 dark:border-emerald-500/40 text-emerald-800 dark:text-emerald-200'
              : 'bg-white dark:bg-[#0A132C] border-slate-200 dark:border-cyan-500/30 text-slate-800 dark:text-slate-200'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
