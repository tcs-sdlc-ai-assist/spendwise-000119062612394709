import { useCallback } from 'react';
import PropTypes from 'prop-types';
import { Layout } from '../components/layout/Layout';
import { DataTable, StatusBadge, Button, EmptyState, LoadingSpinner } from '../components/common';
import { useRecurring, useConfirmRecurring } from '../hooks/useRecurring';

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
 * Derive a display status from the API's confirmed boolean.
 * @param {boolean} confirmed
 * @returns {'detected' | 'confirmed' | 'ignored'}
 */
function deriveStatus(confirmed) {
  if (confirmed === true) return 'confirmed';
  return 'detected';
}

/** Map display status to StatusBadge variant. */
const statusVariants = {
  detected: 'info',
  confirmed: 'success',
  ignored: 'neutral',
};

/** Map display status to human-readable label. */
const statusLabels = {
  detected: 'Detected',
  confirmed: 'Confirmed',
  ignored: 'Ignored',
};

/** Capitalize first letter of a frequency string. */
function formatFrequency(frequency) {
  if (!frequency) return '—';
  return frequency.charAt(0).toUpperCase() + frequency.slice(1);
}

/** SVG icon for the empty state. */
function RecurringIcon({ className }) {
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
        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
      />
    </svg>
  );
}

RecurringIcon.propTypes = {
  className: PropTypes.string,
};

export default function RecurringPage() {
  const { data: recurring = [], isLoading, isError, error } = useRecurring();
  const confirmMutation = useConfirmRecurring();

  const handleConfirm = useCallback(
    (transactionId) => {
      confirmMutation.mutate(transactionId);
    },
    [confirmMutation]
  );

  const columns = [
    {
      key: 'merchant',
      label: 'Merchant',
    },
    {
      key: 'amount_minor',
      label: 'Amount',
      render: (value) => (
        <span className="font-medium text-neutral-900">{formatCurrency(value)}</span>
      ),
    },
    {
      key: 'frequency',
      label: 'Interval',
      render: (value) => formatFrequency(value),
    },
    {
      key: 'next_expected_date',
      label: 'Next Expected',
    },
    {
      key: 'status',
      label: 'Status',
      render: (_value, row) => {
        const status = deriveStatus(row.confirmed);
        return (
          <StatusBadge variant={statusVariants[status] || 'neutral'}>
            {statusLabels[status] || status}
          </StatusBadge>
        );
      },
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (_value, row) => {
        const status = deriveStatus(row.confirmed);
        if (status !== 'detected') return null;
        return (
          <Button
            variant="primary"
            size="sm"
            loading={confirmMutation.isPending && confirmMutation.variables === row.transaction_id}
            disabled={confirmMutation.isPending}
            onClick={() => handleConfirm(row.transaction_id)}
          >
            Confirm
          </Button>
        );
      },
    },
  ];

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center py-24">
          <LoadingSpinner size="lg" />
        </div>
      </Layout>
    );
  }

  if (isError) {
    return (
      <Layout>
        <div className="px-4 py-8 sm:px-6 lg:px-8">
          <EmptyState
            icon={RecurringIcon}
            title="Failed to load recurring transactions"
            description={error?.response?.data?.detail || error?.message || 'An unexpected error occurred.'}
            actionLabel="Retry"
            onAction={() => window.location.reload()}
          />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-neutral-900">Recurring Transactions</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Automatically detected recurring payments. Confirm to track them.
          </p>
        </div>

        {recurring.length === 0 ? (
          <EmptyState
            icon={RecurringIcon}
            title="No recurring transactions"
            description="Recurring transactions will appear here once they are detected from your spending patterns."
          />
        ) : (
          <DataTable
            columns={columns}
            data={recurring}
            total={recurring.length}
            page={1}
            pageSize={recurring.length}
            emptyMessage="No recurring transactions found"
          />
        )}
      </div>
    </Layout>
  );
}
