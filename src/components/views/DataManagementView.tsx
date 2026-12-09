import React, { useMemo, useRef, useState } from 'react';
import {
  CalendarPlus,
  Check,
  Download,
  FileSpreadsheet,
  Receipt,
  RefreshCw,
  Save,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { ExpenseRecord, FIELD_LIMITS, MonthlyRecord, RegionName, SaleRecord } from '../../types/bi';
import { formatINR } from '../../lib/biEngine';

interface DataManagementViewProps {
  monthlyRecords: MonthlyRecord[];
  sales: SaleRecord[];
  expenses: ExpenseRecord[];
  isMutating: boolean;
  initialFocus?: 'record' | 'sale' | 'csv' | null;
  onSaveMonthly: (input: {
    period: string;
    revenue: number;
    expenses: number;
    customers: number;
    productsSold: number;
    notes: string;
  }) => Promise<boolean>;
  onAddSale: (input: {
    date: string;
    productName: string;
    category: string;
    region?: RegionName;
    unitsSold: number;
    unitPrice: number;
  }) => Promise<boolean>;
  onAddExpense: (input: {
    date: string;
    category: string;
    description: string;
    amount: number;
  }) => Promise<boolean>;
  onDeleteRecord: (collection: 'monthlyRecords' | 'sales' | 'expenses', id: string) => Promise<void>;
  onIngestCsv: (category: 'monthly' | 'sales' | 'expenses', csvText: string) => Promise<number>;
  onResetBenchmark: () => Promise<void>;
}

const SAMPLE_MONTHLY_CSV = `period,revenue,expenses,customers,productsSold,notes
2026-10,545000,342000,388,1130,Q4 opening enterprise expansion
2026-11,590000,365000,415,1215,Year-end strategic renewals`;

export const DataManagementView: React.FC<DataManagementViewProps> = ({
  monthlyRecords,
  sales,
  expenses,
  isMutating,
  initialFocus,
  onSaveMonthly,
  onAddSale,
  onAddExpense,
  onDeleteRecord,
  onIngestCsv,
  onResetBenchmark,
}) => {
  const [period, setPeriod] = useState('2026-10');
  const [revenue, setRevenue] = useState('540000');
  const [expTotal, setExpTotal] = useState('338000');
  const [customers, setCustomers] = useState('385');
  const [productsSold, setProductsSold] = useState('1120');
  const [notes, setNotes] = useState('');

  const [txMode, setTxMode] = useState<'sale' | 'expense'>('sale');
  const [saleDate, setSaleDate] = useState('2026-09-28');
  const [productName, setProductName] = useState('');
  const [saleCategory, setSaleCategory] = useState('Software');
  const [saleRegion, setSaleRegion] = useState<RegionName>('North');
  const [unitsSold, setUnitsSold] = useState('1');
  const [unitPrice, setUnitPrice] = useState('25000');

  const [expDate, setExpDate] = useState('2026-09-28');
  const [expCategory, setExpCategory] = useState('Cloud & Infrastructure');
  const [expDesc, setExpDesc] = useState('');
  const [expAmount, setExpAmount] = useState('18000');

  const [csvTarget, setCsvTarget] = useState<'monthly' | 'sales' | 'expenses'>('monthly');
  const [csvFileName, setCsvFileName] = useState<string | null>(null);
  const [csvText, setCsvText] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTable, setActiveTable] = useState<'monthly' | 'sales' | 'expenses'>('monthly');
  const [searchQuery, setSearchQuery] = useState('');

  const handleSaveMonthlySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onSaveMonthly({
      period,
      revenue: Number(revenue),
      expenses: Number(expTotal),
      customers: Number(customers),
      productsSold: Number(productsSold),
      notes,
    });
    if (ok) {
      setNotes('');
    }
  };

  const handleAddTxSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (txMode === 'sale') {
      const ok = await onAddSale({
        date: saleDate,
        productName,
        category: saleCategory,
        region: saleRegion,
        unitsSold: Number(unitsSold),
        unitPrice: Number(unitPrice),
      });
      if (ok) {
        setProductName('');
      }
    } else {
      const ok = await onAddExpense({
        date: expDate,
        category: expCategory,
        description: expDesc,
        amount: Number(expAmount),
      });
      if (ok) {
        setExpDesc('');
      }
    }
  };

  const handleFileLoad = async (file: File) => {
    const text = await file.text();
    setCsvFileName(file.name);
    setCsvText(text);
  };

  const handleParseCsv = async () => {
    const payload = csvText.trim() ? csvText : SAMPLE_MONTHLY_CSV;
    const count = await onIngestCsv(csvTarget, payload);
    if (count > 0) {
      setCsvFileName(null);
      setCsvText('');
    }
  };

  const handleDownloadSample = () => {
    const blob = new Blob([SAMPLE_MONTHLY_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'business_demo.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredMonthly = useMemo(
    () =>
      monthlyRecords
        .slice()
        .reverse()
        .filter((r) => !q || r.period.toLowerCase().includes(q) || r.notes.toLowerCase().includes(q)),
    [monthlyRecords, q]
  );

  const filteredSales = useMemo(
    () =>
      sales.filter(
        (s) =>
          !q ||
          s.productName.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q) ||
          (s.region || '').toLowerCase().includes(q) ||
          s.date.includes(q)
      ),
    [sales, q]
  );

  const filteredExpenses = useMemo(
    () =>
      expenses.filter(
        (ex) =>
          !q ||
          ex.category.toLowerCase().includes(q) ||
          ex.description.toLowerCase().includes(q) ||
          ex.date.includes(q)
      ),
    [expenses, q]
  );

  const inputClass =
    'w-full bg-slate-50 dark:bg-[#060D24] border border-slate-200 dark:border-blue-500/25 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 focus:bg-white dark:focus:bg-[#081230]';

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-baseline gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Business Data Management
            </h1>
            <span className="text-xs font-medium text-cyan-700 dark:text-cyan-400">
              Data Pipeline · Validation Active
            </span>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Ingest periodic summaries, upload CSV datasets, and inspect business records
          </p>
        </div>

        <button
          type="button"
          onClick={onResetBenchmark}
          disabled={isMutating}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-[#0B1535] hover:bg-slate-50 dark:hover:bg-[#0E1B44] border border-slate-200 dark:border-blue-500/30 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 ${isMutating ? 'animate-spin' : ''}`} />
          Reset Benchmark Demo Data
        </button>
      </div>

      {/* 3-Column Ingestion Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        {/* Card 1: New Periodic Record */}
        <form
          onSubmit={handleSaveMonthlySubmit}
          className={`bg-white dark:bg-[#0B1535]/85 backdrop-blur-md border rounded-xl p-5 flex flex-col justify-between gap-4 ${
            initialFocus === 'record'
              ? 'border-cyan-400 ring-1 ring-cyan-400/30'
              : 'border-slate-200 dark:border-blue-500/25'
          }`}
        >
          <div className="space-y-3.5">
            <div className="flex items-start gap-2.5">
              <CalendarPlus className="w-4 h-4 text-cyan-600 dark:text-cyan-400 mt-0.5 shrink-0" />
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">New Periodic Record</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Input aggregated monthly performance</p>
              </div>
            </div>

            <div>
              <label htmlFor="monthly-period" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Period (YYYY-MM)
              </label>
              <input
                id="monthly-period"
                type="month"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                required
                className={`${inputClass} font-mono-num`}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="monthly-revenue" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Revenue (₹)
                </label>
                <input
                  id="monthly-revenue"
                  type="number"
                  min={0}
                  max={FIELD_LIMITS.MAX_MONEY}
                  value={revenue}
                  onChange={(e) => setRevenue(e.target.value)}
                  required
                  className={`${inputClass} font-mono-num`}
                />
              </div>
              <div>
                <label htmlFor="monthly-expenses" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Expenses (₹)
                </label>
                <input
                  id="monthly-expenses"
                  type="number"
                  min={0}
                  max={FIELD_LIMITS.MAX_MONEY}
                  value={expTotal}
                  onChange={(e) => setExpTotal(e.target.value)}
                  required
                  className={`${inputClass} font-mono-num`}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="monthly-customers" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Customers
                </label>
                <input
                  id="monthly-customers"
                  type="number"
                  min={0}
                  max={FIELD_LIMITS.MAX_CUSTOMERS}
                  value={customers}
                  onChange={(e) => setCustomers(e.target.value)}
                  required
                  className={`${inputClass} font-mono-num`}
                />
              </div>
              <div>
                <label htmlFor="monthly-products" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Products Sold
                </label>
                <input
                  id="monthly-products"
                  type="number"
                  min={0}
                  max={FIELD_LIMITS.MAX_UNITS}
                  value={productsSold}
                  onChange={(e) => setProductsSold(e.target.value)}
                  required
                  className={`${inputClass} font-mono-num`}
                />
              </div>
            </div>

            <div>
              <label htmlFor="monthly-notes" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Period Notes
              </label>
              <input
                id="monthly-notes"
                type="text"
                maxLength={FIELD_LIMITS.MAX_NOTES_LEN}
                placeholder="e.g. Q4 Enterprise Surge"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isMutating}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-500 hover:brightness-110 text-white text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 shadow-sm shadow-cyan-500/20"
          >
            <Save className="w-4 h-4" />
            Save Business Record
          </button>
        </form>

        {/* Card 2: Add Detailed Sale / Expense */}
        <form
          onSubmit={handleAddTxSubmit}
          className={`bg-white dark:bg-[#0B1535]/85 backdrop-blur-md border rounded-xl p-5 flex flex-col justify-between gap-4 ${
            initialFocus === 'sale'
              ? 'border-emerald-400 ring-1 ring-emerald-400/30'
              : 'border-slate-200 dark:border-blue-500/25'
          }`}
        >
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-start gap-2.5">
                <Receipt className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    {txMode === 'sale' ? 'Add Detailed Sale' : 'Add Expense Entry'}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {txMode === 'sale' ? 'Log itemized product sales' : 'Log categorized operating costs'}
                  </p>
                </div>
              </div>

              <div className="flex items-center p-0.5 bg-slate-100 dark:bg-[#060D24] border border-slate-200 dark:border-blue-500/25 rounded-full shrink-0">
                <button
                  type="button"
                  onClick={() => setTxMode('sale')}
                  className={`px-3 py-1 text-xs font-medium rounded-full transition-all cursor-pointer ${
                    txMode === 'sale'
                      ? 'bg-gradient-to-r from-teal-600 to-emerald-500 text-white font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Sale
                </button>
                <button
                  type="button"
                  onClick={() => setTxMode('expense')}
                  className={`px-3 py-1 text-xs font-medium rounded-full transition-all cursor-pointer ${
                    txMode === 'expense'
                      ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Expense
                </button>
              </div>
            </div>

            {txMode === 'sale' ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="sale-date" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Date
                    </label>
                    <input
                      id="sale-date"
                      type="date"
                      value={saleDate}
                      onChange={(e) => setSaleDate(e.target.value)}
                      required
                      className={`${inputClass} font-mono-num`}
                    />
                  </div>
                  <div>
                    <label htmlFor="sale-region" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Region
                    </label>
                    <select
                      id="sale-region"
                      value={saleRegion}
                      onChange={(e) => setSaleRegion(e.target.value as RegionName)}
                      className={inputClass}
                    >
                      <option value="North">North</option>
                      <option value="East">East</option>
                      <option value="South">South</option>
                      <option value="West">West</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="sale-product" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Product Name
                  </label>
                  <input
                    id="sale-product"
                    type="text"
                    maxLength={FIELD_LIMITS.MAX_PRODUCT_LEN}
                    placeholder="e.g. AI Analytics Pro Module"
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    required
                    className={inputClass}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="sale-category" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Category
                    </label>
                    <select
                      id="sale-category"
                      value={saleCategory}
                      onChange={(e) => setSaleCategory(e.target.value)}
                      className={inputClass}
                    >
                      <option value="Software">Software</option>
                      <option value="Infrastructure">Infrastructure</option>
                      <option value="Services">Services</option>
                      <option value="Compliance">Compliance</option>
                      <option value="Hardware">Hardware</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="sale-units" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Units Sold
                    </label>
                    <input
                      id="sale-units"
                      type="number"
                      min={1}
                      max={FIELD_LIMITS.MAX_UNITS}
                      value={unitsSold}
                      onChange={(e) => setUnitsSold(e.target.value)}
                      required
                      className={`${inputClass} font-mono-num`}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="sale-price" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Unit Price (₹)
                  </label>
                  <input
                    id="sale-price"
                    type="number"
                    min={0}
                    max={FIELD_LIMITS.MAX_MONEY}
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(e.target.value)}
                    required
                    className={`${inputClass} font-mono-num`}
                  />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label htmlFor="exp-date" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Date
                  </label>
                  <input
                    id="exp-date"
                    type="date"
                    value={expDate}
                    onChange={(e) => setExpDate(e.target.value)}
                    required
                    className={`${inputClass} font-mono-num`}
                  />
                </div>

                <div>
                  <label htmlFor="exp-category" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Cost Category
                  </label>
                  <select
                    id="exp-category"
                    value={expCategory}
                    onChange={(e) => setExpCategory(e.target.value)}
                    className={inputClass}
                  >
                    <option value="Engineering & R&D">Engineering &amp; R&amp;D</option>
                    <option value="Cloud & Infrastructure">Cloud &amp; Infrastructure</option>
                    <option value="Sales & Marketing">Sales &amp; Marketing</option>
                    <option value="Operations & Admin">Operations &amp; Admin</option>
                    <option value="Customer Success">Customer Success</option>
                    <option value="Software Licenses">Software Licenses</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="exp-desc" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Description
                  </label>
                  <input
                    id="exp-desc"
                    type="text"
                    maxLength={FIELD_LIMITS.MAX_DESC_LEN}
                    placeholder="e.g. Managed cluster expansion"
                    value={expDesc}
                    onChange={(e) => setExpDesc(e.target.value)}
                    required
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="exp-amount" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Amount (₹)
                  </label>
                  <input
                    id="exp-amount"
                    type="number"
                    min={0}
                    max={FIELD_LIMITS.MAX_MONEY}
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    required
                    className={`${inputClass} font-mono-num`}
                  />
                </div>
              </>
            )}
          </div>

          <button
            type="submit"
            disabled={isMutating}
            className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-white text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 shadow-md ${
              txMode === 'sale'
                ? 'bg-gradient-to-r from-teal-600 to-emerald-500 hover:brightness-110 shadow-emerald-500/20'
                : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 shadow-amber-500/20'
            }`}
          >
            <Check className="w-4 h-4" />
            {txMode === 'sale' ? 'Log Sale Transaction' : 'Log Expense Entry'}
          </button>
        </form>

        {/* Card 3: CSV Dataset Ingestion */}
        <div
          className={`bg-white dark:bg-[#0B1535]/85 backdrop-blur-md border rounded-xl p-5 flex flex-col justify-between gap-4 ${
            initialFocus === 'csv'
              ? 'border-indigo-400 ring-1 ring-indigo-400/30'
              : 'border-slate-200 dark:border-blue-500/25'
          }`}
        >
          <div className="space-y-3.5">
            <div className="flex items-start gap-2.5">
              <FileSpreadsheet className="w-4 h-4 text-indigo-600 dark:text-indigo-400 mt-0.5 shrink-0" />
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">CSV Dataset Ingestion</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Bulk import records or transaction history</p>
              </div>
            </div>

            <div>
              <label htmlFor="csv-target" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Target Data Category
              </label>
              <select
                id="csv-target"
                value={csvTarget}
                onChange={(e) => setCsvTarget(e.target.value as 'monthly' | 'sales' | 'expenses')}
                className={inputClass}
              >
                <option value="monthly">Monthly Business Records (Period, Revenue, Expenses)</option>
                <option value="sales">Itemized Sales (Date, Product, Category, Units, Price, Region)</option>
                <option value="expenses">Categorized Expenses (Date, Category, Description, Amount)</option>
              </select>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) handleFileLoad(file);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`border border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
                isDragging
                  ? 'border-cyan-400 bg-cyan-500/10'
                  : 'border-slate-300 dark:border-blue-500/30 hover:border-cyan-400 bg-slate-50/70 dark:bg-[#060D24]/80'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileLoad(file);
                }}
              />
              <Upload className="w-7 h-7 text-cyan-600 dark:text-cyan-400 mx-auto mb-2" />
              <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                {csvFileName ? csvFileName : 'Drop CSV file here or click to browse'}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {csvText ? `${csvText.split(/\r?\n/).length - 1} data rows staged` : 'Supports UTF-8 CSV with header row'}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={handleParseCsv}
              disabled={isMutating}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:brightness-110 text-white text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 shadow-md shadow-indigo-500/20"
            >
              <Upload className="w-4 h-4" />
              {csvText ? 'Parse & Ingest CSV' : 'Ingest Sample CSV Rows'}
            </button>

            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1">
              <span>Demo template:</span>
              <button
                type="button"
                onClick={handleDownloadSample}
                className="inline-flex items-center gap-1 text-cyan-600 dark:text-cyan-400 hover:underline font-mono-num font-medium cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                business_demo.csv
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Stored Business Data Records Table */}
      <div className="bg-white dark:bg-[#0B1535]/85 backdrop-blur-md border border-slate-200 dark:border-blue-500/25 rounded-xl overflow-hidden">
        <div className="p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-200 dark:border-blue-500/20">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Stored Business Data Records</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Query, verify and manage raw recorded entries</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Filter records..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-slate-50 dark:bg-[#060D24] border border-slate-200 dark:border-blue-500/25 rounded-full pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-500 w-44 sm:w-56"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#060D24] border border-slate-200 dark:border-blue-500/25 rounded-full">
              <button
                type="button"
                onClick={() => setActiveTable('monthly')}
                className={`px-3 py-1 text-xs font-medium rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTable === 'monthly'
                    ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-semibold shadow-sm shadow-cyan-500/30'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Monthly Records ({monthlyRecords.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTable('sales')}
                className={`px-3 py-1 text-xs font-medium rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTable === 'sales'
                    ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-semibold shadow-sm shadow-cyan-500/30'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Sales ({sales.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTable('expenses')}
                className={`px-3 py-1 text-xs font-medium rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTable === 'expenses'
                    ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-semibold shadow-sm shadow-cyan-500/30'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Expenses ({expenses.length})
              </button>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          {activeTable === 'monthly' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-blue-500/20 bg-slate-50/80 dark:bg-[#060E26]/90 text-[11px] font-semibold text-slate-500 dark:text-slate-400 tracking-wide">
                  <th className="py-3 px-4">Period</th>
                  <th className="py-3 px-4 text-right">Revenue (₹)</th>
                  <th className="py-3 px-4 text-right">Expenses (₹)</th>
                  <th className="py-3 px-4 text-right">Net Profit (₹)</th>
                  <th className="py-3 px-4 text-right">Margin %</th>
                  <th className="py-3 px-4 text-right">Customers</th>
                  <th className="py-3 px-4 text-right">Products</th>
                  <th className="py-3 px-4">Notes</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
                {filteredMonthly.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-500 dark:text-slate-400">
                      No monthly records match your filter.
                    </td>
                  </tr>
                ) : (
                  filteredMonthly.map((rec) => {
                    const net = rec.revenue - rec.expenses;
                    const margin = rec.revenue > 0 ? (net / rec.revenue) * 100 : 0;
                    return (
                      <tr key={rec.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                        <td className="py-3 px-4 font-mono-num font-semibold text-slate-900 dark:text-white">{rec.period}</td>
                        <td className="py-3 px-4 text-right font-mono-num text-slate-800 dark:text-slate-200">
                          {formatINR(rec.revenue)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num text-amber-700 dark:text-amber-400 font-medium">
                          {formatINR(rec.expenses)}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-mono-num font-semibold ${
                            net >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-500'
                          }`}
                        >
                          {formatINR(net)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num text-slate-700 dark:text-slate-300">
                          {margin.toFixed(1)}%
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num text-slate-600 dark:text-slate-300">
                          {rec.customers.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num text-slate-600 dark:text-slate-300">
                          {rec.productsSold.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-slate-500 dark:text-slate-400 max-w-[200px] truncate">
                          {rec.notes || '—'}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => onDeleteRecord('monthlyRecords', rec.id)}
                            aria-label={`Delete ${rec.period} record`}
                            className="p-1.5 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}

          {activeTable === 'sales' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-blue-500/20 bg-slate-50/80 dark:bg-[#060E26]/90 text-[11px] font-semibold text-slate-500 dark:text-slate-400 tracking-wide">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Product Name</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Region</th>
                  <th className="py-3 px-4 text-right">Units</th>
                  <th className="py-3 px-4 text-right">Unit Price (₹)</th>
                  <th className="py-3 px-4 text-right">Total Revenue (₹)</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
                {filteredSales.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-500 dark:text-slate-400">
                      No sale transactions match your filter.
                    </td>
                  </tr>
                ) : (
                  filteredSales.map((sale) => (
                    <tr key={sale.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4 font-mono-num text-slate-600 dark:text-slate-300">{sale.date}</td>
                      <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">{sale.productName}</td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{sale.category}</td>
                      <td className="py-3 px-4 text-cyan-700 dark:text-cyan-300 font-medium">{sale.region || 'North'}</td>
                      <td className="py-3 px-4 text-right font-mono-num text-slate-700 dark:text-slate-300">
                        {sale.unitsSold.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-slate-600 dark:text-slate-300">
                        {formatINR(sale.unitPrice)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num font-semibold text-emerald-700 dark:text-emerald-400">
                        {formatINR(sale.totalRevenue)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteRecord('sales', sale.id)}
                          aria-label={`Delete sale ${sale.productName}`}
                          className="p-1.5 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {activeTable === 'expenses' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-blue-500/20 bg-slate-50/80 dark:bg-[#060E26]/90 text-[11px] font-semibold text-slate-500 dark:text-slate-400 tracking-wide">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4 text-right">Amount (₹)</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
                {filteredExpenses.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500 dark:text-slate-400">
                      No expense records match your filter.
                    </td>
                  </tr>
                ) : (
                  filteredExpenses.map((exp) => (
                    <tr key={exp.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4 font-mono-num text-slate-600 dark:text-slate-300">{exp.date}</td>
                      <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">{exp.category}</td>
                      <td className="py-3 px-4 text-slate-500 dark:text-slate-400">{exp.description || '—'}</td>
                      <td className="py-3 px-4 text-right font-mono-num font-semibold text-amber-700 dark:text-amber-400">
                        {formatINR(exp.amount)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteRecord('expenses', exp.id)}
                          aria-label={`Delete expense ${exp.category}`}
                          className="p-1.5 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
