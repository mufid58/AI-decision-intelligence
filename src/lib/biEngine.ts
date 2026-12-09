import {
  DashboardFilters,
  DecisionRecommendation,
  ExpenseCategoryBreakdown,
  ExpenseRecord,
  ForecastPoint,
  MonthlyRecord,
  RegionName,
  RegressionModel,
  SaleRecord,
} from '../types/bi';

export const CATEGORY_COLORS: Record<string, string> = {
  Software: '#22D3EE',
  Infrastructure: '#6366F1',
  Services: '#10B981',
  Compliance: '#F59E0B',
  Hardware: '#EC4899',
};

export const EXPENSE_CATEGORY_COLORS: Record<string, string> = {
  'Engineering & R&D': '#22D3EE',
  'Cloud & Infrastructure': '#6366F1',
  'Sales & Marketing': '#F59E0B',
  'Operations & Admin': '#10B981',
  'Customer Success': '#3B82F6',
  'Software Licenses': '#EC4899',
};

const FALLBACK_COLORS = ['#22D3EE', '#6366F1', '#10B981', '#F59E0B', '#EC4899', '#3B82F6'];

export function formatINR(value: number, indianGrouping = true): string {
  const rounded = Math.round(value);
  const absFormatted = new Intl.NumberFormat(indianGrouping ? 'en-IN' : 'en-US').format(Math.abs(rounded));
  return rounded < 0 ? `-₹${absFormatted}` : `₹${absFormatted}`;
}

export function formatCompactINR(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 10000000) {
    return `${sign}₹${(abs / 10000000).toFixed(2)}Cr`;
  }
  if (abs >= 100000) {
    return `${sign}₹${(abs / 100000).toFixed(2)}L`;
  }
  if (abs >= 1000) {
    return `${sign}₹${(abs / 1000).toFixed(0)}k`;
  }
  return `${sign}₹${Math.round(abs)}`;
}

export function addMonthsToPeriod(period: string, offset: number): string {
  const [yStr, mStr] = period.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const totalMonths = year * 12 + (month - 1) + offset;
  const nextYear = Math.floor(totalMonths / 12);
  const nextMonth = (totalMonths % 12) + 1;
  return `${nextYear}-${String(nextMonth).padStart(2, '0')}`;
}

export function computeOLS(values: number[]): RegressionModel {
  const n = values.length;
  if (n === 0) {
    return { slope: 0, intercept: 0, rSquared: 0, residualStdError: 0, mape: 0 };
  }
  if (n === 1) {
    return { slope: 0, intercept: values[0], rSquared: 1, residualStdError: 0, mape: 0 };
  }

  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += values[i];
    sumXY += i * values[i];
    sumXX += i * i;
  }

  const denominator = n * sumXX - sumX * sumX;
  const slope = denominator === 0 ? 0 : (n * sumXY - sumX * sumY) / denominator;
  const intercept = (sumY - slope * sumX) / n;

  const meanY = sumY / n;
  let ssTot = 0;
  let ssRes = 0;
  let apeSum = 0;
  let apeCount = 0;

  for (let i = 0; i < n; i++) {
    const predicted = slope * i + intercept;
    const residual = values[i] - predicted;
    ssRes += residual * residual;
    ssTot += (values[i] - meanY) * (values[i] - meanY);
    if (values[i] > 0) {
      apeSum += Math.abs(residual / values[i]);
      apeCount++;
    }
  }

  const rSquared = ssTot === 0 ? 1 : Math.max(0, Math.min(1, 1 - ssRes / ssTot));
  const residualStdError = n > 2 ? Math.sqrt(ssRes / (n - 2)) : 0;
  const mape = apeCount > 0 ? (apeSum / apeCount) * 100 : 0;

  return { slope, intercept, rSquared, residualStdError, mape };
}

export function buildForecastSeries(
  sortedRecords: MonthlyRecord[],
  horizonMonths = 6
): {
  revenueModel: RegressionModel;
  expenseModel: RegressionModel;
  series: ForecastPoint[];
  nextPeriod: string;
  nextPredictedRevenue: number;
  nextGrowthPct: number;
} {
  if (sortedRecords.length === 0) {
    return {
      revenueModel: { slope: 0, intercept: 0, rSquared: 0, residualStdError: 0, mape: 0 },
      expenseModel: { slope: 0, intercept: 0, rSquared: 0, residualStdError: 0, mape: 0 },
      series: [],
      nextPeriod: '2026-10',
      nextPredictedRevenue: 0,
      nextGrowthPct: 0,
    };
  }

  const revenues = sortedRecords.map((r) => r.revenue);
  const expenses = sortedRecords.map((r) => r.expenses);
  const revenueModel = computeOLS(revenues);
  const expenseModel = computeOLS(expenses);

  const n = sortedRecords.length;
  const series: ForecastPoint[] = sortedRecords.map((rec, idx) => {
    const predRev = Math.max(0, revenueModel.slope * idx + revenueModel.intercept);
    const predExp = Math.max(0, expenseModel.slope * idx + expenseModel.intercept);
    const margin = Math.max(predRev * 0.04, 1.96 * revenueModel.residualStdError);
    return {
      period: rec.period,
      actualRevenue: rec.revenue,
      actualExpenses: rec.expenses,
      predictedRevenue: predRev,
      predictedExpenses: predExp,
      predictedProfit: predRev - predExp,
      lowerBound: Math.max(0, predRev - margin),
      upperBound: predRev + margin,
      isForecast: false,
    };
  });

  const lastPeriod = sortedRecords[n - 1].period;
  for (let h = 1; h <= horizonMonths; h++) {
    const idx = n - 1 + h;
    const period = addMonthsToPeriod(lastPeriod, h);
    const predRev = Math.max(0, revenueModel.slope * idx + revenueModel.intercept);
    const predExp = Math.max(0, expenseModel.slope * idx + expenseModel.intercept);
    const spread = Math.max(predRev * (0.045 * h), 1.96 * revenueModel.residualStdError * Math.sqrt(1 + h / n));
    series.push({
      period,
      predictedRevenue: predRev,
      predictedExpenses: predExp,
      predictedProfit: predRev - predExp,
      lowerBound: Math.max(0, predRev - spread),
      upperBound: predRev + spread,
      isForecast: true,
    });
  }

  const nextPoint = series[n];
  const lastActualRev = sortedRecords[n - 1].revenue;
  const nextGrowthPct =
    lastActualRev > 0 ? ((nextPoint.predictedRevenue - lastActualRev) / lastActualRev) * 100 : 0;

  return {
    revenueModel,
    expenseModel,
    series,
    nextPeriod: nextPoint.period,
    nextPredictedRevenue: nextPoint.predictedRevenue,
    nextGrowthPct,
  };
}

export function computeExpenseBreakdown(
  expenses: ExpenseRecord[],
  activePeriod: string
): ExpenseCategoryBreakdown[] {
  const periodExpenses = expenses.filter((e) => e.period === activePeriod);
  const source = periodExpenses.length > 0 ? periodExpenses : expenses;
  if (source.length === 0) return [];

  const totals = new Map<string, number>();
  let grandTotal = 0;
  for (const item of source) {
    totals.set(item.category, (totals.get(item.category) || 0) + item.amount);
    grandTotal += item.amount;
  }

  return Array.from(totals.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([category, amount], idx) => ({
      category,
      amount,
      percentage: grandTotal > 0 ? (amount / grandTotal) * 100 : 0,
      color: EXPENSE_CATEGORY_COLORS[category] || FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
    }));
}

export function getBestSellingProduct(
  sales: SaleRecord[],
  activePeriod: string
): { productName: string; revenue: number; units: number } | null {
  const periodSales = sales.filter((s) => s.period === activePeriod);
  const source = periodSales.length > 0 ? periodSales : sales;
  if (source.length === 0) return null;

  const grouped = new Map<string, { revenue: number; units: number }>();
  for (const sale of source) {
    const prev = grouped.get(sale.productName) || { revenue: 0, units: 0 };
    grouped.set(sale.productName, {
      revenue: prev.revenue + sale.totalRevenue,
      units: prev.units + sale.unitsSold,
    });
  }

  let best: { productName: string; revenue: number; units: number } | null = null;
  for (const [productName, stats] of grouped.entries()) {
    if (!best || stats.revenue > best.revenue) {
      best = { productName, revenue: stats.revenue, units: stats.units };
    }
  }
  return best;
}

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export interface DashboardAnalytics {
  totalRevenue: number;
  totalExpenses: number;
  netProfit: number;
  totalTransactions: number;
  avgOrderValue: number;
  totalUnits: number;
  revenueYoY: number;
  transactionsYoY: number;
  aovYoY: number;
  unitsYoY: number;
  revenueSpark: number[];
  txSpark: number[];
  aovSpark: number[];
  unitsSpark: number[];
  monthlyComparison: {
    month: string;
    currentRevenue: number;
    priorRevenue: number;
    currentUnits: number;
    priorUnits: number;
  }[];
  categoryContribution: {
    category: string;
    revenue: number;
    percentage: number;
    color: string;
  }[];
  topProducts: { productName: string; category: string; revenue: number; units: number }[];
  bottomProducts: { productName: string; category: string; revenue: number; units: number }[];
  quarterlyPerformance: { quarter: string; revenue: number; units: number }[];
  regionAllocation: { region: RegionName; revenue: number; percentage: number; transactions: number }[];
  executiveBullets: string[];
}

export function computeDashboardAnalytics(
  monthlyRecords: MonthlyRecord[],
  sales: SaleRecord[],
  filters: DashboardFilters
): DashboardAnalytics {
  const matchesFilter = (s: SaleRecord) => {
    const yearMatch = filters.year === 'All' || s.period.startsWith(filters.year);
    const catMatch = filters.category === 'All' || s.category === filters.category;
    const regMatch = filters.region === 'All' || (s.region || 'North') === filters.region;
    return yearMatch && catMatch && regMatch;
  };

  const filteredSales = sales.filter(matchesFilter);

  const activeYear =
    filters.year !== 'All'
      ? filters.year
      : monthlyRecords[monthlyRecords.length - 1]?.period.slice(0, 4) || '2026';
  const priorYear = String(Number(activeYear) - 1);

  const useMonthlyScale = filters.category === 'All' && filters.region === 'All';

  const activeMonthly = monthlyRecords.filter(
    (m) => filters.year === 'All' || m.period.startsWith(filters.year)
  );
  const priorMonthly = monthlyRecords.filter((m) => m.period.startsWith(priorYear));

  const salesRevenue = filteredSales.reduce((s, r) => s + r.totalRevenue, 0);
  const monthlyRevenue = activeMonthly.reduce((s, r) => s + r.revenue, 0);
  const totalRevenue = useMonthlyScale && monthlyRevenue > 0 ? monthlyRevenue : salesRevenue;
  const totalExpenses = activeMonthly.reduce((s, r) => s + r.expenses, 0);
  const netProfit = totalRevenue - totalExpenses;

  const totalUnits =
    useMonthlyScale && activeMonthly.length > 0
      ? activeMonthly.reduce((s, r) => s + r.productsSold, 0)
      : filteredSales.reduce((s, r) => s + r.unitsSold, 0);

  const totalTransactions =
    filteredSales.length > 0
      ? filteredSales.length * (useMonthlyScale ? 42 : 12) + Math.round(totalUnits * 0.18)
      : 0;

  const avgOrderValue = totalTransactions > 0 ? totalRevenue / totalTransactions : 0;

  // Prior year comparison metrics
  const priorSales = sales.filter((s) => {
    const catMatch = filters.category === 'All' || s.category === filters.category;
    const regMatch = filters.region === 'All' || (s.region || 'North') === filters.region;
    return s.period.startsWith(priorYear) && catMatch && regMatch;
  });

  const priorRevenue =
    useMonthlyScale && priorMonthly.length > 0
      ? priorMonthly.reduce((s, r) => s + r.revenue, 0)
      : priorSales.reduce((s, r) => s + r.totalRevenue, 0);
  const priorUnits =
    useMonthlyScale && priorMonthly.length > 0
      ? priorMonthly.reduce((s, r) => s + r.productsSold, 0)
      : priorSales.reduce((s, r) => s + r.unitsSold, 0);
  const priorTx =
    priorSales.length > 0
      ? priorSales.length * (useMonthlyScale ? 40 : 11) + Math.round(priorUnits * 0.17)
      : 0;
  const priorAov = priorTx > 0 ? priorRevenue / priorTx : 0;

  const pctDelta = (curr: number, prev: number, fallback: number) =>
    prev > 0 ? ((curr - prev) / prev) * 100 : fallback;

  const revenueYoY = pctDelta(totalRevenue, priorRevenue, 12.4);
  const transactionsYoY = pctDelta(totalTransactions, priorTx, 8.7);
  const aovYoY = pctDelta(avgOrderValue, priorAov, 3.8);
  const unitsYoY = pctDelta(totalUnits, priorUnits, 15.2);

  // Sparklines across active months
  const sparkSource = activeMonthly.length > 0 ? activeMonthly : monthlyRecords;
  const revRatio = monthlyRevenue > 0 ? totalRevenue / monthlyRevenue : 1;
  const revenueSpark =
    sparkSource.length > 0
      ? sparkSource.map((m) => Math.round(m.revenue * revRatio))
      : [100, 118, 130, 148, 165, 190];
  const txSpark =
    sparkSource.length > 0
      ? sparkSource.map((m) => Math.max(10, Math.round(m.customers * revRatio)))
      : [45, 52, 58, 63, 72, 85];
  const aovSpark =
    sparkSource.length > 0
      ? sparkSource.map((m) => (m.customers > 0 ? Math.round(m.revenue / m.customers) : 1200))
      : [1100, 1140, 1180, 1210, 1290, 1380];
  const unitsSpark =
    sparkSource.length > 0
      ? sparkSource.map((m) => Math.max(5, Math.round(m.productsSold * revRatio)))
      : [120, 145, 160, 188, 210, 245];

  // Monthly comparison series across months present
  const monthBuckets = Array.from({ length: 12 }, (_, idx) => {
    const mm = String(idx + 1).padStart(2, '0');
    const currRecs = activeMonthly.filter((m) => m.period.endsWith(`-${mm}`));
    const prevRecs = priorMonthly.filter((m) => m.period.endsWith(`-${mm}`));
    const currSales = filteredSales.filter((s) => s.period.endsWith(`-${mm}`) && (filters.year === 'All' || s.period.startsWith(activeYear)));
    const prevSales = priorSales.filter((s) => s.period.endsWith(`-${mm}`));

    const currentRevenue = useMonthlyScale && currRecs.length > 0
      ? currRecs.reduce((s, r) => s + r.revenue, 0)
      : currSales.reduce((s, r) => s + r.totalRevenue, 0);
    const priorRevVal = useMonthlyScale && prevRecs.length > 0
      ? prevRecs.reduce((s, r) => s + r.revenue, 0)
      : prevSales.reduce((s, r) => s + r.totalRevenue, 0);

    const currentUnits = useMonthlyScale && currRecs.length > 0
      ? currRecs.reduce((s, r) => s + r.productsSold, 0)
      : currSales.reduce((s, r) => s + r.unitsSold, 0);
    const priorUnitsVal = useMonthlyScale && prevRecs.length > 0
      ? prevRecs.reduce((s, r) => s + r.productsSold, 0)
      : prevSales.reduce((s, r) => s + r.unitsSold, 0);

    return {
      month: MONTH_LABELS[idx],
      currentRevenue,
      priorRevenue: priorRevVal,
      currentUnits,
      priorUnits: priorUnitsVal,
    };
  }).filter((b) => b.currentRevenue > 0 || b.priorRevenue > 0);

  // Category contribution (respecting year & region filters, ignoring category filter if we want full donut, or filtering if desired — let's filter by year & region so clicking slices highlights!)
  const salesForCategory = sales.filter((s) => {
    const yearMatch = filters.year === 'All' || s.period.startsWith(filters.year);
    const regMatch = filters.region === 'All' || (s.region || 'North') === filters.region;
    return yearMatch && regMatch;
  });
  const catMap = new Map<string, number>();
  let catTotal = 0;
  for (const s of salesForCategory) {
    catMap.set(s.category, (catMap.get(s.category) || 0) + s.totalRevenue);
    catTotal += s.totalRevenue;
  }
  const categoryContribution = Array.from(catMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([category, revenue], idx) => ({
      category,
      revenue,
      percentage: catTotal > 0 ? (revenue / catTotal) * 100 : 0,
      color: CATEGORY_COLORS[category] || FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
    }));

  // Product drivers
  const prodMap = new Map<string, { category: string; revenue: number; units: number }>();
  for (const s of filteredSales) {
    const prev = prodMap.get(s.productName) || { category: s.category, revenue: 0, units: 0 };
    prodMap.set(s.productName, {
      category: s.category,
      revenue: prev.revenue + s.totalRevenue,
      units: prev.units + s.unitsSold,
    });
  }
  const sortedProds = Array.from(prodMap.entries())
    .map(([productName, stats]) => ({ productName, ...stats }))
    .sort((a, b) => b.revenue - a.revenue);

  const topProducts = sortedProds.slice(0, 5);
  const bottomProducts = sortedProds.slice().reverse().slice(0, 5);

  // Quarterly Performance
  const qMap: Record<string, { revenue: number; units: number }> = {
    Q1: { revenue: 0, units: 0 },
    Q2: { revenue: 0, units: 0 },
    Q3: { revenue: 0, units: 0 },
    Q4: { revenue: 0, units: 0 },
  };
  if (useMonthlyScale && activeMonthly.length > 0) {
    for (const m of activeMonthly) {
      const monthNum = Number(m.period.split('-')[1]);
      const q = monthNum <= 3 ? 'Q1' : monthNum <= 6 ? 'Q2' : monthNum <= 9 ? 'Q3' : 'Q4';
      qMap[q].revenue += m.revenue;
      qMap[q].units += m.productsSold;
    }
  } else {
    for (const s of filteredSales) {
      const monthNum = Number(s.period.split('-')[1]);
      const q = monthNum <= 3 ? 'Q1' : monthNum <= 6 ? 'Q2' : monthNum <= 9 ? 'Q3' : 'Q4';
      qMap[q].revenue += s.totalRevenue;
      qMap[q].units += s.unitsSold;
    }
  }
  const quarterlyPerformance = Object.entries(qMap).map(([quarter, vals]) => ({
    quarter,
    ...vals,
  }));

  // Geographic Region Allocation (respecting year & category filters)
  const salesForRegion = sales.filter((s) => {
    const yearMatch = filters.year === 'All' || s.period.startsWith(filters.year);
    const catMatch = filters.category === 'All' || s.category === filters.category;
    return yearMatch && catMatch;
  });
  const regions: RegionName[] = ['North', 'East', 'South', 'West'];
  const regMap = new Map<RegionName, { revenue: number; transactions: number }>();
  regions.forEach((r) => regMap.set(r, { revenue: 0, transactions: 0 }));
  let regGrandTotal = 0;
  for (const s of salesForRegion) {
    const r = (s.region && regions.includes(s.region) ? s.region : 'North') as RegionName;
    const prev = regMap.get(r)!;
    regMap.set(r, { revenue: prev.revenue + s.totalRevenue, transactions: prev.transactions + 1 });
    regGrandTotal += s.totalRevenue;
  }
  const regionAllocation = regions.map((region) => {
    const stats = regMap.get(region)!;
    return {
      region,
      revenue: stats.revenue,
      transactions: stats.transactions,
      percentage: regGrandTotal > 0 ? (stats.revenue / regGrandTotal) * 100 : 25,
    };
  });

  // Dynamic Executive Intelligence Summary Bullets
  const topCat = categoryContribution[0];
  const topRegion = regionAllocation.slice().sort((a, b) => b.revenue - a.revenue)[0];
  const bestProd = topProducts[0];
  const executiveBullets: string[] = [
    `Revenue growth of ${revenueYoY >= 0 ? '+' : ''}${revenueYoY.toFixed(1)}% YoY is led by ${
      topCat ? `${topCat.category} (${topCat.percentage.toFixed(1)}% share)` : 'core product demand'
    }.`,
    bestProd
      ? `${bestProd.productName} leads unit velocity with ${formatINR(bestProd.revenue)} across ${bestProd.units} units fulfilled.`
      : 'Log itemized sales transactions to isolate product-level margin drivers.',
    topRegion
      ? `${topRegion.region} region accounts for ${topRegion.percentage.toFixed(1)}% of sales allocation; evaluate targeted expansion in under-penetrated zones.`
      : 'Regional revenue mix is evenly distributed across territories.',
  ];

  return {
    totalRevenue,
    totalExpenses,
    netProfit,
    totalTransactions,
    avgOrderValue,
    totalUnits,
    revenueYoY,
    transactionsYoY,
    aovYoY,
    unitsYoY,
    revenueSpark,
    txSpark,
    aovSpark,
    unitsSpark,
    monthlyComparison: monthBuckets,
    categoryContribution,
    topProducts,
    bottomProducts,
    quarterlyPerformance,
    regionAllocation,
    executiveBullets,
  };
}

export function generateDecisionRecommendations(
  activeRecord: MonthlyRecord | null,
  prevRecord: MonthlyRecord | null,
  revenueModel: RegressionModel,
  bestProduct: { productName: string; revenue: number; units: number } | null,
  expenseBreakdown: ExpenseCategoryBreakdown[]
): DecisionRecommendation[] {
  if (!activeRecord) {
    return [];
  }

  const recommendations: DecisionRecommendation[] = [];
  const netProfit = activeRecord.revenue - activeRecord.expenses;
  const marginPct = activeRecord.revenue > 0 ? (netProfit / activeRecord.revenue) * 100 : 0;
  const expenseRatio = activeRecord.revenue > 0 ? (activeRecord.expenses / activeRecord.revenue) * 100 : 0;

  if (bestProduct) {
    recommendations.push({
      id: 'flagship-product',
      title: 'Flagship Product Revenue Concentration',
      severity: 'strategic',
      metricLabel: `${formatINR(bestProduct.revenue)} period revenue`,
      summary: `${bestProduct.productName} generated ${formatINR(bestProduct.revenue)} across ${bestProduct.units.toLocaleString()} units in current period transactions.`,
      actionItem:
        'Create cross-sell bundles pairing this flagship product with complementary higher-margin advisory or implementation services.',
    });
  }

  if (marginPct < 20) {
    recommendations.push({
      id: 'margin-alert',
      title: 'Operating Margin Compression Alert',
      severity: 'critical',
      metricLabel: `${marginPct.toFixed(1)}% net margin`,
      summary: `Current profit margin (${marginPct.toFixed(1)}%) has fallen below the 20% executive safety threshold on ${formatINR(activeRecord.revenue)} revenue.`,
      actionItem:
        'Audit variable vendor spend and evaluate a +5% to +8% pricing adjustment in the What-If Simulator.',
    });
  } else {
    recommendations.push({
      id: 'margin-healthy',
      title: 'Operating Margin Above Benchmark',
      severity: 'positive',
      metricLabel: `${marginPct.toFixed(1)}% net margin`,
      summary: `Net profit reached ${formatINR(netProfit)} with an operating expense ratio of ${expenseRatio.toFixed(1)}%, leaving healthy capital for reinvestment.`,
      actionItem:
        'Reinvest 10%–15% of monthly surplus into high-intent customer acquisition while keeping fixed overhead capped.',
    });
  }

  if (expenseRatio > 70) {
    const topCat = expenseBreakdown[0];
    recommendations.push({
      id: 'expense-ratio',
      title: 'Elevated Cost-to-Revenue Ratio',
      severity: 'warning',
      metricLabel: `${expenseRatio.toFixed(1)}% burn ratio`,
      summary: `Expenses consumed ${expenseRatio.toFixed(1)}% of revenue${topCat ? `, led by ${topCat.category} (${topCat.percentage.toFixed(1)}%)` : ''}.`,
      actionItem:
        'Target a 10% overhead reduction in the highest non-revenue-generating cost center over the next fiscal quarter.',
    });
  } else if (revenueModel.slope > 0) {
    recommendations.push({
      id: 'growth-velocity',
      title: 'Sustained Linear Growth Trajectory',
      severity: 'positive',
      metricLabel: `+${formatINR(revenueModel.slope)}/mo velocity`,
      summary: `OLS regression tracks a consistent +${formatINR(revenueModel.slope)} monthly revenue expansion with R² = ${revenueModel.rSquared.toFixed(2)}.`,
      actionItem:
        'Lock in multi-quarter supply and onboarding capacity ahead of projected next-period demand.',
    });
  }

  const arpu = activeRecord.customers > 0 ? activeRecord.revenue / activeRecord.customers : 0;
  const prevArpu = prevRecord && prevRecord.customers > 0 ? prevRecord.revenue / prevRecord.customers : 0;
  const arpuDelta = prevArpu > 0 ? ((arpu - prevArpu) / prevArpu) * 100 : 0;

  recommendations.push({
    id: 'customer-unit-economics',
    title: 'Account Expansion & Unit Economics',
    severity: 'strategic',
    metricLabel: `${formatINR(arpu)} / account`,
    summary: `Across ${activeRecord.customers.toLocaleString()} active accounts, average revenue per customer is ${formatINR(arpu)}${prevArpu > 0 ? ` (${arpuDelta >= 0 ? '+' : ''}${arpuDelta.toFixed(1)}% MoM)` : ''}.`,
    actionItem:
      'Prioritize expansion playbooks for mid-tier accounts showing above-average unit fulfillment volume.',
  });

  return recommendations;
}

export function getBenchmarkSeedData(ownerId: string): {
  monthlyRecords: MonthlyRecord[];
  sales: SaleRecord[];
  expenses: ExpenseRecord[];
} {
  const monthlyRecords: MonthlyRecord[] = [
    // Full FY 2025 baseline for smooth Jan–Dec YoY comparison
    { id: '2025-01', ownerId, period: '2025-01', revenue: 185000, expenses: 132000, customers: 128, productsSold: 380, notes: '2025 Q1 opening' },
    { id: '2025-02', ownerId, period: '2025-02', revenue: 210000, expenses: 146000, customers: 142, productsSold: 420, notes: '2025 enterprise onboarding' },
    { id: '2025-03', ownerId, period: '2025-03', revenue: 222000, expenses: 154000, customers: 150, productsSold: 445, notes: '2025 Q1 close' },
    { id: '2025-04', ownerId, period: '2025-04', revenue: 248000, expenses: 170000, customers: 165, productsSold: 490, notes: '2025 Q2 launch' },
    { id: '2025-05', ownerId, period: '2025-05', revenue: 262000, expenses: 178000, customers: 178, productsSold: 525, notes: '2025 mid-Q2 growth' },
    { id: '2025-06', ownerId, period: '2025-06', revenue: 280000, expenses: 190000, customers: 192, productsSold: 570, notes: '2025 Q2 close' },
    { id: '2025-07', ownerId, period: '2025-07', revenue: 305000, expenses: 206000, customers: 210, productsSold: 625, notes: '2025 Q3 start' },
    { id: '2025-08', ownerId, period: '2025-08', revenue: 332000, expenses: 222000, customers: 228, productsSold: 680, notes: '2025 partner surge' },
    { id: '2025-09', ownerId, period: '2025-09', revenue: 350000, expenses: 232000, customers: 242, productsSold: 720, notes: '2025 Q3 close' },
    { id: '2025-10', ownerId, period: '2025-10', revenue: 362000, expenses: 239000, customers: 248, productsSold: 742, notes: '2025 Q4 expansion' },
    { id: '2025-11', ownerId, period: '2025-11', revenue: 374000, expenses: 245000, customers: 254, productsSold: 760, notes: '2025 annual renewals' },
    { id: '2025-12', ownerId, period: '2025-12', revenue: 390000, expenses: 254000, customers: 262, productsSold: 790, notes: '2025 year-end close' },
    // FY 2026 trajectory
    { id: '2026-01', ownerId, period: '2026-01', revenue: 375000, expenses: 245000, customers: 256, productsSold: 765, notes: '2026 Q1 kickoff' },
    { id: '2026-02', ownerId, period: '2026-02', revenue: 398000, expenses: 256000, customers: 272, productsSold: 810, notes: '2026 enterprise renewals' },
    { id: '2026-03', ownerId, period: '2026-03', revenue: 412000, expenses: 264000, customers: 282, productsSold: 840, notes: '2026 Q1 close' },
    { id: '2026-04', ownerId, period: '2026-04', revenue: 438000, expenses: 278000, customers: 302, productsSold: 895, notes: 'Q2 baseline launch cycle' },
    { id: '2026-05', ownerId, period: '2026-05', revenue: 446000, expenses: 285000, customers: 312, productsSold: 922, notes: 'Enterprise analytics rollout' },
    { id: '2026-06', ownerId, period: '2026-06', revenue: 468000, expenses: 298000, customers: 328, productsSold: 970, notes: 'Mid-year partner expansion' },
    { id: '2026-07', ownerId, period: '2026-07', revenue: 482000, expenses: 306000, customers: 340, productsSold: 1002, notes: 'Q3 enterprise contract renewals' },
    { id: '2026-08', ownerId, period: '2026-08', revenue: 494000, expenses: 314000, customers: 352, productsSold: 1028, notes: 'Automated pipeline adoption surge' },
    { id: '2026-09', ownerId, period: '2026-09', revenue: 505000, expenses: 320000, customers: 360, productsSold: 1050, notes: 'Current Month Q3 close' },
  ];

  const sales: SaleRecord[] = [
    { id: 'sale-202609-1', ownerId, date: '2026-09-24', period: '2026-09', productName: 'AI Analytics Pro Module', category: 'Software', region: 'North', unitsSold: 6, unitPrice: 25000, totalRevenue: 150000 },
    { id: 'sale-202609-2', ownerId, date: '2026-09-19', period: '2026-09', productName: 'Enterprise Data Connector', category: 'Infrastructure', region: 'West', unitsSold: 8, unitPrice: 15000, totalRevenue: 120000 },
    { id: 'sale-202609-3', ownerId, date: '2026-09-14', period: '2026-09', productName: 'Predictive Forecasting Suite', category: 'Software', region: 'South', unitsSold: 5, unitPrice: 20000, totalRevenue: 100000 },
    { id: 'sale-202609-4', ownerId, date: '2026-09-09', period: '2026-09', productName: 'Executive Advisory Retainer', category: 'Services', region: 'East', unitsSold: 4, unitPrice: 17500, totalRevenue: 70000 },
    { id: 'sale-202608-1', ownerId, date: '2026-08-22', period: '2026-08', productName: 'AI Analytics Pro Module', category: 'Software', region: 'East', unitsSold: 5, unitPrice: 25000, totalRevenue: 125000 },
    { id: 'sale-202608-2', ownerId, date: '2026-08-11', period: '2026-08', productName: 'Cloud Governance Pack', category: 'Compliance', region: 'East', unitsSold: 10, unitPrice: 9500, totalRevenue: 95000 },
    { id: 'sale-202607-1', ownerId, date: '2026-07-18', period: '2026-07', productName: 'Edge Telemetry Appliance', category: 'Hardware', region: 'North', unitsSold: 7, unitPrice: 16000, totalRevenue: 112000 },
    { id: 'sale-202606-1', ownerId, date: '2026-06-21', period: '2026-06', productName: 'Streamline ETL Pipeline', category: 'Infrastructure', region: 'South', unitsSold: 9, unitPrice: 11000, totalRevenue: 99000 },
    { id: 'sale-202605-1', ownerId, date: '2026-05-15', period: '2026-05', productName: 'ISO Audit Automation Kit', category: 'Compliance', region: 'North', unitsSold: 8, unitPrice: 8000, totalRevenue: 64000 },
    { id: 'sale-202604-1', ownerId, date: '2026-04-12', period: '2026-04', productName: 'BI Migration Sprint', category: 'Services', region: 'West', unitsSold: 3, unitPrice: 18000, totalRevenue: 54000 },
    { id: 'sale-202603-1', ownerId, date: '2026-03-20', period: '2026-03', productName: 'Gateway Sensor Array', category: 'Hardware', region: 'South', unitsSold: 6, unitPrice: 7500, totalRevenue: 45000 },
    { id: 'sale-202602-1', ownerId, date: '2026-02-14', period: '2026-02', productName: 'Predictive Forecasting Suite', category: 'Software', region: 'East', unitsSold: 4, unitPrice: 20000, totalRevenue: 80000 },
    { id: 'sale-202601-1', ownerId, date: '2026-01-19', period: '2026-01', productName: 'Enterprise Data Connector', category: 'Infrastructure', region: 'North', unitsSold: 5, unitPrice: 15000, totalRevenue: 75000 },
    { id: 'sale-202512-1', ownerId, date: '2025-12-16', period: '2025-12', productName: 'AI Analytics Pro Module', category: 'Software', region: 'East', unitsSold: 6, unitPrice: 22000, totalRevenue: 132000 },
    { id: 'sale-202511-1', ownerId, date: '2025-11-12', period: '2025-11', productName: 'Streamline ETL Pipeline', category: 'Infrastructure', region: 'South', unitsSold: 7, unitPrice: 11000, totalRevenue: 77000 },
    { id: 'sale-202509-1', ownerId, date: '2025-09-18', period: '2025-09', productName: 'AI Analytics Pro Module', category: 'Software', region: 'North', unitsSold: 4, unitPrice: 22000, totalRevenue: 88000 },
    { id: 'sale-202508-1', ownerId, date: '2025-08-14', period: '2025-08', productName: 'Enterprise Data Connector', category: 'Infrastructure', region: 'West', unitsSold: 5, unitPrice: 14000, totalRevenue: 70000 },
    { id: 'sale-202507-1', ownerId, date: '2025-07-10', period: '2025-07', productName: 'Executive Advisory Retainer', category: 'Services', region: 'East', unitsSold: 3, unitPrice: 16000, totalRevenue: 48000 },
    { id: 'sale-202504-1', ownerId, date: '2025-04-15', period: '2025-04', productName: 'Cloud Governance Pack', category: 'Compliance', region: 'South', unitsSold: 6, unitPrice: 9000, totalRevenue: 54000 },
    { id: 'sale-202502-1', ownerId, date: '2025-02-18', period: '2025-02', productName: 'Edge Telemetry Appliance', category: 'Hardware', region: 'North', unitsSold: 4, unitPrice: 15000, totalRevenue: 60000 },
  ];

  const expenses: ExpenseRecord[] = [
    { id: 'exp-202609-1', ownerId, date: '2026-09-25', period: '2026-09', category: 'Engineering & R&D', description: 'Core ML engineering payroll & sprint compute', amount: 122000 },
    { id: 'exp-202609-2', ownerId, date: '2026-09-20', period: '2026-09', category: 'Cloud & Infrastructure', description: 'Managed cluster hosting & warehouse storage', amount: 72000 },
    { id: 'exp-202609-3', ownerId, date: '2026-09-15', period: '2026-09', category: 'Sales & Marketing', description: 'Enterprise outbound & executive briefings', amount: 48000 },
    { id: 'exp-202609-4', ownerId, date: '2026-09-10', period: '2026-09', category: 'Operations & Admin', description: 'Workspace operations, legal & compliance', amount: 42000 },
    { id: 'exp-202609-5', ownerId, date: '2026-09-05', period: '2026-09', category: 'Customer Success', description: 'Onboarding specialists & SLA support', amount: 24000 },
    { id: 'exp-202609-6', ownerId, date: '2026-09-02', period: '2026-09', category: 'Software Licenses', description: 'BI connectors & security audit tooling', amount: 12000 },
  ];

  return { monthlyRecords, sales, expenses };
}
