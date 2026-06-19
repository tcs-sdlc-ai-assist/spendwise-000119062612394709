import { useState, useCallback } from 'react';
import PropTypes from 'prop-types';
import { Layout } from '../components/layout/Layout';
import {
  Alert,
  EmptyState,
  LoadingSpinner,
} from '../components/common';
import { useAlerts } from '../hooks/useAlerts';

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
 * Format minor-unit amount to currency display string.
 * @param {number} amountMinor - Amount in minor units (cents)
 * @returns {string}
 */
function formatCurrency(amountMinor) {
  const dollars = Math.abs(amountMinor) / 100;
  const formatted = dollars.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return amountMinor < 0 ? `-$${formatted}` : `$${formatted}`;
}

/**
 * Map API alert type to Alert component variant.
 * @param {string} type - "warning" or "exceeded"
 * @returns {string}
 */
const alertTypeVariants = {
  warning: 'warning',
  exceeded: 'error',
};

/**
 * Map API alert type to human-readable label.
 * @param {string} type - "warning" or "exceeded"
 * @returns {string}
 */
const alertTypeLabels = {
  warning: 'Approaching Limit',
  exceeded: 'Over Budget',
};

/** SVG icon for the empty-state bell. */
function BellIcon({ className }) {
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
        d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0"
      />
    </svg>
  );
}

BellIcon.propTypes = {
  className: PropTypes.string,
};

export default function AlertsPage() {
  const [month, setMonth] = useState(getCurrentMonth());

  const { data: alerts, isLoading, isError, error } = useAlerts(month);

  const handleMonthChange = useCallback((e) => {
    setMonth(e.target.value);
  }, []);

  const alertsList = Array.isArray(alerts) ? alerts : [];

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-neutral-900">Budget Alerts</h1>
            <p className="text-sm text-neutral-500 mt-1">
              Notifications for budgets nearing or exceeding their limits
            </p>
          </div>
          <div className="flex items-center gap-3">
            <label htmlFor="alert-month" className="sr-only">
              Select month
            </label>
            <input
              id="alert-month"
              type="month"
              value={month}
              onChange={handleMonthChange}
              className="rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>
        </div>

        {/* Loading state */}
        {isLoading && (
          <div className="flex justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        )}

        {/* Error state */}
        {isError && (
          <Alert variant="error" title="Failed to load alerts">
            {error?.response?.data?.detail || error?.message || 'An unexpected error occurred.'}
          </Alert>
        )}

        {/* Empty state */}
        {!isLoading && !isError && alertsList.length === 0 && (
          <EmptyState
            icon={BellIcon}
            title="No alerts"
            description="All your budgets are on track this month. Great job!"
          />
        )}

        {/* Alert list */}
        {!isLoading && !isError && alertsList.length > 0 && (
          <div className="space-y-4">
            {alertsList.map((alertItem) => {
              const variant = alertTypeVariants[alertItem.type] || 'info';
              const typeLabel = alertTypeLabels[alertItem.type] || alertItem.type;

              return (
                <Alert
                  key={alertItem.id}
                  variant={variant}
                  title={`${alertItem.category_name} — ${typeLabel}`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 mt-1">
                    <span className="text-sm">
                      Spent{' '}
                      <span className="font-semibold">
                        {formatCurrency(alertItem.spent_minor)}
                      </span>{' '}
                      of{' '}
                      <span className="font-semibold">
                        {formatCurrency(alertItem.limit_minor)}
                      </span>{' '}
                      budget
                    </span>
                    <span className="text-xs text-neutral-500 sm:ml-2">
                      ({alertItem.progress_pct.toFixed(1)}% used)
                    </span>
                  </div>
                  {alertItem.message && (
                    <p className="text-xs text-neutral-600 mt-1">{alertItem.message}</p>
                  )}
                </Alert>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}
