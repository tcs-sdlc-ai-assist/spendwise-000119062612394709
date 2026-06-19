import { useState, useCallback } from 'react';
import PropTypes from 'prop-types';
import { Layout } from '../components/layout/Layout';
import {
  Card,
  Modal,
  FormField,
  Button,
  StatusBadge,
  EmptyState,
  LoadingSpinner,
  Alert,
} from '../components/common';
import { useToast } from '../components/common';
import { useBudgets, useCreateBudget } from '../hooks/useBudgets';
import { useAlerts } from '../hooks/useAlerts';
import { useCategories } from '../hooks/useTransactions';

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
 * Determine progress bar color class based on progress percentage.
 * @param {number} pct - Progress percentage (0–100+)
 * @returns {string}
 */
function getProgressColor(pct) {
  if (pct >= 100) return 'bg-red-500';
  if (pct >= 80) return 'bg-yellow-500';
  return 'bg-green-500';
}

/**
 * Determine alert badge variant and label for a budget.
 * @param {number} pct - Progress percentage
 * @returns {{ variant: string, label: string } | null}
 */
function getAlertBadge(pct) {
  if (pct >= 100) return { variant: 'error', label: 'Over Budget' };
  if (pct >= 80) return { variant: 'warning', label: 'Approaching' };
  return null;
}

/** SVG icon for the empty-state wallet. */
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
        d="M21 12a2.25 2.25 0 00-2.25-2.25H15a3 3 0 110-6h.75A2.25 2.25 0 0118 6v0a2.25 2.25 0 012.25 2.25M21 12v6.75A2.25 2.25 0 0118.75 21H5.25A2.25 2.25 0 013 18.75V5.25A2.25 2.25 0 015.25 3h13.5A2.25 2.25 0 0121 5.25v6.75z"
      />
    </svg>
  );
}

WalletIcon.propTypes = {
  className: PropTypes.string,
};

export default function BudgetsPage() {
  const [month, setMonth] = useState(getCurrentMonth());
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    category_id: '',
    month: getCurrentMonth(),
    limit_amount: '',
  });
  const [formErrors, setFormErrors] = useState({});

  const { data, isLoading, isError, error } = useBudgets(month);
  const { data: alertsData } = useAlerts(month);
  const { data: categories = [] } = useCategories();
  const createBudget = useCreateBudget();
  const { addToast } = useToast();

  const budgets = data?.items || [];

  /** Map alert types by budget_id for quick lookup. */
  const alertsByBudget = {};
  if (Array.isArray(alertsData)) {
    alertsData.forEach((alert) => {
      alertsByBudget[alert.budget_id] = alert;
    });
  }

  const expenseCategories = categories
    .filter((c) => c.type === 'expense')
    .map((c) => ({ value: c.id, label: c.name }));

  const handleMonthChange = useCallback((e) => {
    setMonth(e.target.value);
  }, []);

  const handleFormChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setFormErrors((prev) => ({ ...prev, [name]: '' }));
  }, []);

  const handleOpenModal = useCallback(() => {
    setFormData({
      category_id: '',
      month: month,
      limit_amount: '',
    });
    setFormErrors({});
    setModalOpen(true);
  }, [month]);

  const handleCloseModal = useCallback(() => {
    setModalOpen(false);
  }, []);

  const validateForm = useCallback(() => {
    const errors = {};
    if (!formData.category_id) {
      errors.category_id = 'Category is required';
    }
    if (!formData.month) {
      errors.month = 'Month is required';
    }
    if (!formData.limit_amount || Number(formData.limit_amount) <= 0) {
      errors.limit_amount = 'Limit must be greater than 0';
    }
    return errors;
  }, [formData]);

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      const errors = validateForm();
      if (Object.keys(errors).length > 0) {
        setFormErrors(errors);
        return;
      }

      try {
        await createBudget.mutateAsync({
          category_id: formData.category_id,
          month: formData.month,
          limit_minor: Math.round(Number(formData.limit_amount) * 100),
        });
        addToast({ variant: 'success', title: 'Budget created successfully' });
        setModalOpen(false);
      } catch (err) {
        const detail = err?.response?.data?.detail || 'Failed to create budget';
        addToast({ variant: 'error', title: detail });
      }
    },
    [formData, validateForm, createBudget, addToast]
  );

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-neutral-900">Budgets</h1>
            <p className="text-sm text-neutral-500 mt-1">
              Track your spending against monthly budgets
            </p>
          </div>
          <div className="flex items-center gap-3">
            <label htmlFor="budget-month" className="sr-only">
              Select month
            </label>
            <input
              id="budget-month"
              type="month"
              value={month}
              onChange={handleMonthChange}
              className="rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
            <Button variant="primary" onClick={handleOpenModal}>
              <svg
                className="h-4 w-4 mr-1"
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
                  d="M12 4.5v15m7.5-7.5h-15"
                />
              </svg>
              Add Budget
            </Button>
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
          <Alert variant="error" title="Failed to load budgets">
            {error?.response?.data?.detail || error?.message || 'An unexpected error occurred.'}
          </Alert>
        )}

        {/* Empty state */}
        {!isLoading && !isError && budgets.length === 0 && (
          <EmptyState
            icon={WalletIcon}
            title="No budgets yet"
            description="Create your first budget to start tracking spending by category."
            actionLabel="Add Budget"
            onAction={handleOpenModal}
          />
        )}

        {/* Budget cards */}
        {!isLoading && !isError && budgets.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {budgets.map((budget) => {
              const badge = getAlertBadge(budget.progress_pct);
              const progressWidth = Math.min(budget.progress_pct, 100);

              return (
                <Card key={budget.id}>
                  <div className="space-y-3">
                    {/* Category name + badge */}
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-neutral-900">
                        {budget.category_name}
                      </h3>
                      {badge && (
                        <StatusBadge variant={badge.variant}>
                          {badge.label}
                        </StatusBadge>
                      )}
                    </div>

                    {/* Amounts */}
                    <div className="flex items-baseline justify-between">
                      <span className="text-lg font-bold text-neutral-900">
                        {formatCurrency(budget.spent_minor)}
                      </span>
                      <span className="text-sm text-neutral-500">
                        of {formatCurrency(budget.limit_minor)}
                      </span>
                    </div>

                    {/* Progress bar */}
                    <div className="w-full bg-neutral-200 rounded-full h-2.5 overflow-hidden">
                      <div
                        className={`h-2.5 rounded-full transition-all duration-300 ${getProgressColor(budget.progress_pct)}`}
                        style={{ width: `${progressWidth}%` }}
                        role="progressbar"
                        aria-valuenow={Math.round(budget.progress_pct)}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`${budget.category_name} budget progress`}
                      />
                    </div>

                    {/* Percentage */}
                    <p className="text-xs text-neutral-500 text-right">
                      {budget.progress_pct.toFixed(1)}% used
                    </p>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* Add Budget Modal */}
        <Modal isOpen={modalOpen} onClose={handleCloseModal} title="Add Budget">
          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField
              label="Category"
              name="category_id"
              type="select"
              value={formData.category_id}
              onChange={handleFormChange}
              options={expenseCategories}
              placeholder="Select a category"
              required
              error={formErrors.category_id}
            />
            <FormField
              label="Month"
              name="month"
              type="month"
              value={formData.month}
              onChange={handleFormChange}
              required
              error={formErrors.month}
            />
            <FormField
              label="Budget Limit ($)"
              name="limit_amount"
              type="number"
              value={formData.limit_amount}
              onChange={handleFormChange}
              placeholder="e.g. 500.00"
              required
              error={formErrors.limit_amount}
              helpText="Enter the amount in dollars"
            />
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="secondary" onClick={handleCloseModal}>
                Cancel
              </Button>
              <Button
                variant="primary"
                type="submit"
                loading={createBudget.isPending}
                disabled={createBudget.isPending}
              >
                Create Budget
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </Layout>
  );
}
