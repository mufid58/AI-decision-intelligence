export type ViewTab =
  | 'dashboard'
  | 'data'
  | 'customers'
  | 'products'
  | 'forecast'
  | 'decisions'
  | 'simulator'
  | 'assistant'
  | 'reports';

export type RegionName = 'North' | 'East' | 'South' | 'West';

export interface UserProfile {
  ownerId: string;
  displayName: string;
  companyName: string;
  email: string;
}

export interface MonthlyRecord {
  id: string;
  ownerId: string;
  period: string;
  revenue: number;
  expenses: number;
  customers: number;
  productsSold: number;
  notes: string;
}

export interface SaleRecord {
  id: string;
  ownerId: string;
  date: string;
  period: string;
  productName: string;
  category: string;
  region?: RegionName;
  unitsSold: number;
  unitPrice: number;
  totalRevenue: number;
}

export interface ExpenseRecord {
  id: string;
  ownerId: string;
  date: string;
  period: string;
  category: string;
  description: string;
  amount: number;
}

export interface RegressionModel {
  slope: number;
  intercept: number;
  rSquared: number;
  residualStdError: number;
  mape: number;
}

export interface ForecastPoint {
  period: string;
  actualRevenue?: number;
  actualExpenses?: number;
  predictedRevenue: number;
  predictedExpenses: number;
  predictedProfit: number;
  lowerBound: number;
  upperBound: number;
  isForecast: boolean;
}

export interface ExpenseCategoryBreakdown {
  category: string;
  amount: number;
  percentage: number;
  color: string;
}

export interface DecisionRecommendation {
  id: string;
  title: string;
  severity: 'positive' | 'warning' | 'critical' | 'strategic';
  metricLabel: string;
  summary: string;
  actionItem: string;
}

export interface DashboardFilters {
  year: string; // 'All' | '2024' | '2025' | '2026'
  category: string; // 'All' | category
  region: string; // 'All' | 'North' | 'East' | 'South' | 'West'
}

export const FIELD_LIMITS = {
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  PERIOD_REGEX: /^\d{4}-(0[1-9]|1[0-2])$/,
  DATE_REGEX: /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/,
  MAX_ID_LEN: 128,
  MAX_NOTES_LEN: 200,
  MAX_PRODUCT_LEN: 120,
  MAX_CATEGORY_LEN: 60,
  MAX_REGION_LEN: 40,
  MAX_DESC_LEN: 200,
  MAX_NAME_LEN: 100,
  MAX_COMPANY_LEN: 120,
  MAX_EMAIL_LEN: 160,
  MAX_MONEY: 1000000000000,
  MAX_UNITS: 10000000,
  MAX_CUSTOMERS: 100000000,
} as const;
