import { useState, useMemo } from 'react';
import PropTypes from 'prop-types';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from 'recharts';
import { Layout } from '../components/layout/Layout';
import { Card, LoadingSpinner, Alert, EmptyState, Button } from '../components/common';
import { useDashboard } from '../hooks/useDashboard';

/**
 * Returns the current month in YYYY-MM format.
 * @returns {string}
 */
function getCurrentMonth() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

/**
 * Formats a minor-unit (cents) amount to a dollar string.
 * @param {number} minor
 * @returns {string}
 */
function formatCurrency(minor) {
  const dollars = Math.abs(minor) / 100;
  const formatted = dollars.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
  return minor < 0 ? `-${formatted}` : formatted;
}

/* ─── SVG Icon Components ─── */

function DollarIcon({ className }) {
  return (
    <svg
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  );
}

DollarIcon.propTypes = { className: PropTypes.string };

function WalletIcon({ className }) {
  return (
    <svg
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M21 12V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2h14a2 2 0 002-2v-5zm-5 0a1 1 0 100 2 1 1 0 000-2z"
      />
    </svg>
  );
}

WalletIcon.propTypes = { className: PropTypes.string };

function TargetIcon({ className }) {
  return (
    <svg
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
      />
    </svg>
  );
}

TargetIcon.propTypes = { className: PropTypes.string };

function BankIcon({ className }) {
  return (
    <svg
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11m16-11v11M8 14v4m4-4v4m4-4v4"
      />
    </svg>
  );
}

BankIcon.propTypes = { className: PropTypes.string };

function TrendUpIcon({ className }) {
  return (
    <svg
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
      />
    </svg>
  );
}

TrendUpIcon.propTypes = { className: PropTypes.string };

function TrendDownIcon({ className }) {
  return (
    <svg
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M13 17h8m0 0v-8m0 8l-8-8-4 4-6-6"
      />
    </svg>
  );
}

TrendDownIcon.propTypes = { className: PropTypes.string };

function ChartBarIcon({ className }) {
  return (
    <svg
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
      />
    </svg>
  );
}

ChartBarIcon.propTypes = { className: PropTypes.string };

/* ─── KPI Stat Card ─── */

const kpiIconBg = {
  primary: 'bg-primary-100 text-primary-600',
  secondary: 'bg-secondary-100 text-secondary-600',
  success: 'bg-success-light text-success',
  warning: 'bg-warning-light text-warning',
};

function KpiCard({ icon: Icon, label, value, trend, trendLabel, color }) {
  const isPositive = trend != null && trend >= 0;

  return (
    <Card>
      <div className="flex items-start justify-between">
        <div className={`rounded-lg p-3 ${kpiIconBg[color] || kpiIconBg.primary}`}>
          <Icon className="h-6 w-6" />
        </div>
        {trend != null && (
          <div
            className={`flex items-center gap-1 text-sm font-medium ${
              isPositive ? 'text-success' : 'text-error'
            }`}
          >
            {isPositive ? (
              <TrendUpIcon className="h-4 w-4" />
            ) : (
              <TrendDownIcon className="h-4 w-4" />
            )}
            <span>{Math.abs(trend)}%</span>
          </div>
        )}
      </div>
      <div className="mt-4">
        <p className="text-2xl font-bold text-neutral-900">{value}</p>
        <p className="text-sm text-neutral-500 mt-1">{label}</p>
        {trendLabel && (
          <p className="text-xs text-neutral-400 mt-0.5">{trendLabel}</p>
        )}
      </div>
    </Card>
  );
}

KpiCard.propTypes = {
  icon: PropTypes.elementType.isRequired,
  label: PropTypes.string.isRequired,
  value: PropTypes.string.isRequired,
  trend: PropTypes.number,
  trendLabel: PropTypes.string,
  color: PropTypes.oneOf(['primary', 'secondary', 'success', 'warning']),
};

/* ─── Custom Tooltip for Charts ─── */

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) {
    return null;
  }

  return (
    <div className="rounded-lg bg-white p-3 shadow-card-hover border border-neutral-200">
      <p className="text-sm font-medium text-neutral-700 mb-1">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="text-sm text-neutral-600">
          {entry.name}: {formatCurrency(entry.value)}
        </p>
      ))}
    </div>
  );
}

ChartTooltip.propTypes = {
  active: PropTypes.bool,
  payload: PropTypes.arrayOf(PropTypes.object),
  label: PropTypes.string,
};

/* ─── Bar chart colors ─── */

const CATEGORY_COLORS = [
  '#2563eb', // primary-600
  '#0d9488', // secondary-600
  '#d97706', // warning
  '#dc2626', // error
  '#16a34a', // success
  '#7c3aed', // violet-600
  '#db2777', // pink-600
  '#ea580c', // orange-600
];

/* ─── Loading Skeleton ─── */

function SkeletonCards() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {[0, 1, 2, 3].map((i) => (
        <Card key={i}>
          <div className="animate-pulse">
            <div className="h-12 w-12 rounded-lg bg-neutral-200" />
            <div className="mt-4 h-8 w-24 rounded bg-neutral-200" />
            <div className="mt-2 h-4 w-20 rounded bg-neutral-200" />
          </div>
        </Card>
      ))}
    </div>
  );
}

/* ─── Main Dashboard Page ─── */

export default function DashboardPage() {
  const [month, setMonth] = useState(getCurrentMonth);
  const { data, isLoading, error, refetch } = useDashboard(month);

  const totalSpent = useMemo(() => {
    if (!data?.spend_by_category?.length) return 0;
    return data.spend_by_category.reduce((sum, cat) => sum + Math.abs(cat.total_minor), 0);
  }, [data]);

  const monthOverMonthTrend = useMemo(() => {
    if (!data?.month_over_month || data.month_over_month.length < 2) return null;
    const sorted = [...data.month_over_month].sort((a, b) => a.month.localeCompare(b.month));
    const current = sorted[sorted.length - 1];
    const previous = sorted[sorted.length - 2];
    if (!previous || previous.total_minor === 0) return null;
    const change = ((Math.abs(current.total_minor) - Math.abs(previous.total_minor)) / Math.abs(previous.total_minor)) * 100;
    return Math.round(change * 10) / 10;
  }, [data]);

  const categoryChartData = useMemo(() => {
    if (!data?.spend_by_category?.length) return [];
    return data.spend_by_category.map((cat) => ({
      name: cat.category_name,
      amount: Math.abs(cat.total_minor),
    }));
  }, [data]);

  const trendChartData = useMemo(() => {
    if (!data?.month_over_month?.length) return [];
    return [...data.month_over_month]
      .sort((a, b) => a.month.localeCompare(b.month))
      .map((entry) => ({
        month: entry.month,
        total: Math.abs(entry.total_minor),
      }));
  }, [data]);

  const hasData =
    data &&
    ((data.spend_by_category && data.spend_by_category.length > 0) ||
      (data.month_over_month && data.month_over_month.length > 0));

  const categoryCount = data?.spend_by_category?.length ?? 0;

  return (
    <Layout>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-neutral-900">Dashboard</h1>
            <p className="text-sm text-neutral-500 mt-1">
              Your financial overview at a glance
            </p>
          </div>
          <div>
            <label htmlFor="month-selector" className="sr-only">
              Select month
            </label>
            <input
              id="month-selector"
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm text-neutral-700 shadow-sm transition-colors focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
            />
          </div>
        </div>

        {/* Error State */}
        {error && (
          <Alert variant="error" title="Failed to load dashboard">
            <p className="mb-2">
              {error.response?.data?.detail || error.message || 'An unexpected error occurred.'}
            </p>
            <Button variant="secondary" size="sm" onClick={() => refetch()}>
              Retry
            </Button>
          </Alert>
        )}

        {/* Loading State */}
        {isLoading && (
          <div>
            <SkeletonCards />
            <div className="mt-6 flex items-center justify-center py-12">
              <LoadingSpinner size="lg" />
            </div>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !error && !hasData && (
          <EmptyState
            icon={ChartBarIcon}
            title="No data for this month"
            description="There are no transactions or spending data available for the selected month. Try selecting a different month."
          />
        )}

        {/* Data State */}
        {!isLoading && !error && hasData && (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <KpiCard
                icon={DollarIcon}
                label="Total Spent"
                value={formatCurrency(totalSpent)}
                trend={monthOverMonthTrend}
                trendLabel="vs last month"
                color="primary"
              />
              <KpiCard
                icon={WalletIcon}
                label="Budget Remaining"
                value="—"
                trendLabel="No budget set"
                color="secondary"
              />
              <KpiCard
                icon={TargetIcon}
                label="Active Goals"
                value="—"
                trendLabel="Set goals to track"
                color="success"
              />
              <KpiCard
                icon={BankIcon}
                label="Accounts"
                value="—"
                trendLabel="Link accounts to track"
                color="warning"
              />
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Spend by Category */}
              <Card>
                <h2 className="text-lg font-semibold text-neutral-900 mb-4">
                  Spend by Category
                </h2>
                {categoryChartData.length > 0 ? (
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={categoryChartData}
                        margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                        <XAxis
                          dataKey="name"
                          tick={{ fontSize: 12, fill: '#737373' }}
                          tickLine={false}
                          axisLine={{ stroke: '#d4d4d4' }}
                        />
                        <YAxis
                          tick={{ fontSize: 12, fill: '#737373' }}
                          tickLine={false}
                          axisLine={{ stroke: '#d4d4d4' }}
                          tickFormatter={(val) => formatCurrency(val)}
                        />
                        <Tooltip content={<ChartTooltip />} />
                        <Bar
                          dataKey="amount"
                          name="Spending"
                          radius={[6, 6, 0, 0]}
                          fill="#2563eb"
                        >
                          {categoryChartData.map((_, index) => (
                            <rect
                              key={`color-${index}`}
                              fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="text-sm text-neutral-500 py-8 text-center">
                    No category data available.
                  </p>
                )}
              </Card>

              {/* Month-over-Month Trend */}
              <Card>
                <h2 className="text-lg font-semibold text-neutral-900 mb-4">
                  Month-over-Month Trend
                </h2>
                {trendChartData.length > 0 ? (
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={trendChartData}
                        margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                        <XAxis
                          dataKey="month"
                          tick={{ fontSize: 12, fill: '#737373' }}
                          tickLine={false}
                          axisLine={{ stroke: '#d4d4d4' }}
                        />
                        <YAxis
                          tick={{ fontSize: 12, fill: '#737373' }}
                          tickLine={false}
                          axisLine={{ stroke: '#d4d4d4' }}
                          tickFormatter={(val) => formatCurrency(val)}
                        />
                        <Tooltip content={<ChartTooltip />} />
                        <Line
                          type="monotone"
                          dataKey="total"
                          name="Total Spending"
                          stroke="#0d9488"
                          strokeWidth={2}
                          dot={{ r: 4, fill: '#0d9488', strokeWidth: 2, stroke: '#fff' }}
                          activeDot={{ r: 6, fill: '#0d9488', strokeWidth: 2, stroke: '#fff' }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="text-sm text-neutral-500 py-8 text-center">
                    No trend data available.
                  </p>
                )}
              </Card>
            </div>

            {/* Category Summary */}
            {categoryChartData.length > 0 && (
              <Card>
                <h2 className="text-lg font-semibold text-neutral-900 mb-4">
                  Category Breakdown
                </h2>
                <div className="space-y-3">
                  {data.spend_by_category.map((cat, index) => {
                    const percentage =
                      totalSpent > 0
                        ? Math.round((Math.abs(cat.total_minor) / totalSpent) * 100)
                        : 0;
                    return (
                      <div key={cat.category_id} className="flex items-center gap-3">
                        <div
                          className="h-3 w-3 rounded-full flex-shrink-0"
                          style={{
                            backgroundColor:
                              CATEGORY_COLORS[index % CATEGORY_COLORS.length],
                          }}
                          aria-hidden="true"
                        />
                        <span className="text-sm text-neutral-700 flex-1 min-w-0 truncate">
                          {cat.category_name}
                        </span>
                        <span className="text-sm font-medium text-neutral-900 tabular-nums">
                          {formatCurrency(Math.abs(cat.total_minor))}
                        </span>
                        <span className="text-xs text-neutral-400 w-10 text-right tabular-nums">
                          {percentage}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              </Card>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
