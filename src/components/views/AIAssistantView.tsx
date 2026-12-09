import React, { useMemo, useState } from 'react';
import { Bot, Loader2, Send, Sparkles, User as UserIcon } from 'lucide-react';
import { DashboardFilters, MonthlyRecord, SaleRecord } from '../../types/bi';
import { buildForecastSeries, computeDashboardAnalytics } from '../../lib/biEngine';

interface AIAssistantViewProps {
  monthlyRecords: MonthlyRecord[];
  sales: SaleRecord[];
  filters: DashboardFilters;
  initialPrompt?: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'error';
  text: string;
  reasoningDetails?: unknown;
}

const QUICK_PROMPTS = [
  'What is driving our current year-over-year revenue growth?',
  'Which product category and region should we prioritize next quarter?',
  'Analyze our OLS forecast and identify potential margin risks.',
  'Summarize our top 3 performing products and customer unit economics.',
];

export const AIAssistantView: React.FC<AIAssistantViewProps> = ({
  monthlyRecords,
  sales,
  filters,
  initialPrompt,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hello! I am your AI Decision Intelligence analyst. Ask me anything about your live revenue trends, product drivers, regional allocation, or OLS forecast.',
    },
  ]);
  const [input, setInput] = useState(initialPrompt || '');
  const [isSending, setIsSending] = useState(false);

  const analytics = useMemo(
    () => computeDashboardAnalytics(monthlyRecords, sales, filters),
    [monthlyRecords, sales, filters]
  );
  const forecast = useMemo(() => buildForecastSeries(monthlyRecords, 3), [monthlyRecords]);

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || isSending) return;

    const historyPayload = messages
      .filter((m) => m.id !== 'welcome' && (m.role === 'user' || m.role === 'assistant'))
      .map((m) =>
        m.role === 'assistant' && m.reasoningDetails !== undefined
          ? { role: m.role, content: m.text, reasoning_details: m.reasoningDetails }
          : { role: m.role, content: m.text }
      );

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text: trimmed };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsSending(true);

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          history: historyPayload,
          context: {
            activeFilters: filters,
            kpis: {
              totalRevenueINR: analytics.totalRevenue,
              totalExpensesINR: analytics.totalExpenses,
              netProfitINR: analytics.netProfit,
              totalTransactions: analytics.totalTransactions,
              avgOrderValueINR: Math.round(analytics.avgOrderValue),
              totalUnitsMoved: analytics.totalUnits,
              revenueYoYPct: Number(analytics.revenueYoY.toFixed(1)),
            },
            topProducts: analytics.topProducts,
            bottomProducts: analytics.bottomProducts,
            categories: analytics.categoryContribution,
            regions: analytics.regionAllocation,
            quarterlyPerformance: analytics.quarterlyPerformance,
            recentMonthlyTrend: monthlyRecords.slice(-6).map((m) => ({
              period: m.period,
              revenueINR: m.revenue,
              expensesINR: m.expenses,
              netProfitINR: m.revenue - m.expenses,
              customers: m.customers,
              unitsSold: m.productsSold,
            })),
            olsForecast: {
              rSquared: Number(forecast.revenueModel.rSquared.toFixed(3)),
              monthlyRevenueSlopeINR: Math.round(forecast.revenueModel.slope),
              nextPeriod: forecast.nextPeriod,
              nextPredictedRevenueINR: Math.round(forecast.nextPredictedRevenue),
            },
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'error',
            text: data?.error || 'Failed to reach AI Assistant service.',
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: data.answer,
            reasoningDetails: data.reasoning_details,
          },
        ]);
      }
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'error',
          text: error instanceof Error ? error.message : 'Network error contacting AI Assistant.',
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendQuestion(input);
  };

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <div>
        <div className="flex flex-wrap items-baseline gap-3">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            AI Executive Assistant
          </h1>
          <span className="text-xs font-medium text-cyan-700 dark:text-cyan-400">
            Grounded in Live Workspace Metrics · {filters.year} / {filters.category} / {filters.region}
          </span>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
          Ask natural-language questions about revenue, regional mix, product velocity, or forecasts
        </p>
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={isSending}
            onClick={() => sendQuestion(q)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white dark:bg-[#0B1535]/90 border border-slate-200 dark:border-blue-500/25 hover:border-cyan-400/60 text-xs text-slate-700 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-3 h-3 text-cyan-600 dark:text-cyan-400 shrink-0" />
            <span>{q}</span>
          </button>
        ))}
      </div>

      {/* Chat Thread */}
      <div className="bg-white dark:bg-[#0B1535]/85 backdrop-blur-md border border-slate-200 dark:border-blue-500/25 rounded-2xl flex flex-col h-[520px] overflow-hidden shadow-sm">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex items-start gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {m.role !== 'user' && (
                <span
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    m.role === 'error'
                      ? 'bg-rose-500/15 text-rose-500 border border-rose-500/30'
                      : 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border border-cyan-500/30'
                  }`}
                >
                  <Bot className="w-4 h-4" />
                </span>
              )}

              <div
                className={`max-w-[78%] rounded-xl px-4 py-3 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-medium'
                    : m.role === 'error'
                    ? 'bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-500/40 text-rose-700 dark:text-rose-200'
                    : 'bg-slate-50 dark:bg-[#060E26]/90 border border-slate-200 dark:border-blue-500/20 text-slate-800 dark:text-slate-200'
                }`}
              >
                {m.text}
              </div>

              {m.role === 'user' && (
                <span className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-[#060D24] border border-slate-300 dark:border-blue-500/25 flex items-center justify-center shrink-0 text-slate-700 dark:text-slate-300">
                  <UserIcon className="w-4 h-4" />
                </span>
              )}
            </div>
          ))}

          {isSending && (
            <div className="flex items-center gap-2 text-xs text-cyan-600 dark:text-cyan-400 pl-11">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Analyzing live metrics and generating executive brief...</span>
            </div>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="border-t border-slate-200 dark:border-blue-500/20 p-3.5 bg-slate-50/70 dark:bg-[#060D24]/90 flex items-center gap-2.5"
        >
          <input
            type="text"
            placeholder="Ask a question about revenue, products, regions, or forecasts..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isSending}
            className="flex-1 bg-white dark:bg-[#0B1535] border border-slate-200 dark:border-blue-500/25 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-400"
          />
          <button
            type="submit"
            disabled={isSending || !input.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:brightness-110 text-white text-sm font-medium transition-all cursor-pointer disabled:opacity-50 shrink-0"
          >
            <Send className="w-4 h-4" />
            Ask
          </button>
        </form>
      </div>
    </div>
  );
};
