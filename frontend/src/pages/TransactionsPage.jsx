import { useState, useCallback } from 'react';
import PropTypes from 'prop-types';
import { DataTable, SearchBar, Button, EmptyState, LoadingSpinner } from '../components/common';
import { useTransactions, useCategories, useAccounts } from '../hooks/useTransactions';
import { AddTransactionModal } from '../components/transactions/AddTransactionModal';
import { ImportCSVModal } from '../components/transactions/ImportCSVModal';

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

export default function TransactionsPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);

  const filters = {};
  if (search) filters.search = search;

  const { data, isLoading, isError, error } = useTransactions(page, pageSize, filters);
  const { data: categories = [] } = useCategories();
  const { data: accounts = [] } = useAccounts();

  const categoryMap = {};
  categories.forEach((c) => {
    categoryMap[c.id] = c.name;
  });

  const accountMap = {};
  accounts.forEach((a) => {
    accountMap[a.id] = a.name;
  });

  const transactions = data?.items || [];
  const total = data?.total || 0;

  const handlePageChange = useCallback((newPage) => {
    setPage(newPage);
  }, []);

  const handlePageSizeChange = useCallback((newSize) => {
    setPageSize(newSize);
    setPage(1);
  }, []);

  const handleSearchChange = useCallback((value) => {
    setSearch(value);
    setPage(1);
  }, []);

  const columns = [
    {
      key: 'date',
      label: 'Date',
      sortable: false,
      render: (val) => {
        if (!val) return '—';
        const d = new Date(val + 'T00:00:00');
        return d.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        });
      },
    },
    {
      key: 'merchant',
      label: 'Merchant',
      sortable: false,
      render: (val) => val || '—',
    },
    {
      key: 'amount_minor',
      label: 'Amount',
      sortable: false,
      render: (val) => {
        const isNegative = val < 0;
        return (
          <span
            className={
              isNegative ? 'font-medium text-red-600' : 'font-medium text-green-600'
            }
          >
            {formatCurrency(val)}
          </span>
        );
      },
    },
    {
      key: 'category_id',
      label: 'Category',
      sortable: false,
      render: (val) => {
        if (!val) return <span className="text-neutral-400">Uncategorized</span>;
        return categoryMap[val] || val;
      },
    },
    {
      key: 'account_id',
      label: 'Account',
      sortable: false,
      render: (val) => accountMap[val] || val,
    },
  ];

  if (isError) {
    return (
      <div className="p-6">
        <EmptyState
          title="Failed to load transactions"
          description={error?.response?.data?.detail || error?.message || 'An unexpected error occurred'}
          actionLabel="Retry"
          onAction={() => window.location.reload()}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Transactions</h1>
          <p className="mt-1 text-sm text-neutral-500">
            View and manage your financial transactions
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="secondary"
            onClick={() => setImportModalOpen(true)}
          >
            <svg
              className="h-4 w-4"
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
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10"
              />
            </svg>
            Import CSV
          </Button>
          <Button
            variant="primary"
            onClick={() => setAddModalOpen(true)}
          >
            <svg
              className="h-4 w-4"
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
                d="M12 4v16m8-8H4"
              />
            </svg>
            Add Transaction
          </Button>
        </div>
      </div>

      {/* Search */}
      <SearchBar
        value={search}
        onChange={handleSearchChange}
        placeholder="Search transactions..."
        className="max-w-md"
      />

      {/* Loading state */}
      {isLoading && transactions.length === 0 && (
        <div className="flex items-center justify-center py-12">
          <LoadingSpinner size="lg" />
        </div>
      )}

      {/* Table */}
      {(!isLoading || transactions.length > 0) && (
        <DataTable
          columns={columns}
          data={transactions}
          loading={isLoading}
          emptyMessage={
            search
              ? 'No transactions match your search'
              : 'No transactions yet. Add your first transaction to get started.'
          }
          page={page}
          pageSize={pageSize}
          total={total}
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
        />
      )}

      {/* Modals */}
      <AddTransactionModal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
      />
      <ImportCSVModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
      />
    </div>
  );
}

TransactionsPage.propTypes = {};
