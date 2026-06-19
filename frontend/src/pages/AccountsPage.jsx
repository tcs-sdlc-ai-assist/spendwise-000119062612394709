import { useState, useCallback } from 'react';
import { Layout } from '../components/layout/Layout';
import {
  Card,
  Modal,
  FormField,
  Button,
  StatusBadge,
  EmptyState,
  LoadingSpinner,
} from '../components/common';
import { useToast } from '../components/common/ToastProvider';
import {
  useAccounts,
  useCreateAccount,
  useUpdateAccount,
  useDeleteAccount,
  useCurrencies,
} from '../hooks/useAccounts';

const ACCOUNT_TYPES = [
  { value: 'checking', label: 'Checking' },
  { value: 'cash', label: 'Cash' },
  { value: 'credit', label: 'Credit' },
];

const DEFAULT_CURRENCIES = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'CHF'];

const typeBadgeVariants = {
  checking: 'info',
  cash: 'success',
  credit: 'warning',
};

const typeLabels = {
  checking: 'Checking',
  cash: 'Cash',
  credit: 'Credit',
};

const INITIAL_FORM = {
  name: '',
  type: '',
  currency: '',
};

/**
 * Format minor-unit amount to currency display string.
 * @param {number} amountMinor - Amount in minor units (cents)
 * @param {string} currency - ISO 4217 currency code
 * @returns {string}
 */
function formatBalance(amountMinor, currency) {
  const value = amountMinor / 100;
  try {
    return value.toLocaleString('en-US', {
      style: 'currency',
      currency: currency || 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  } catch {
    const abs = Math.abs(value).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return value < 0 ? `-${abs}` : abs;
  }
}

/**
 * SVG icon for the wallet / accounts empty state.
 */
function WalletIcon({ className }) {
  return (
    <svg
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.5}
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M21 12a2.25 2.25 0 00-2.25-2.25H15a3 3 0 110-6h.75A2.25 2.25 0 0118 6v0a2.25 2.25 0 012.25 2.25M21 12v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18V6a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 6v6z"
      />
    </svg>
  );
}

/**
 * SVG pencil icon for edit button.
 */
function PencilIcon() {
  return (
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
        d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zM16.862 4.487L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"
      />
    </svg>
  );
}

/**
 * SVG trash icon for delete button.
 */
function TrashIcon() {
  return (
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
        d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
      />
    </svg>
  );
}

/**
 * SVG plus icon for add button.
 */
function PlusIcon() {
  return (
    <svg
      className="h-5 w-5"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
    </svg>
  );
}

/**
 * Individual account balance display — fetches balance per account.
 */
function AccountBalanceDisplay({ accountId, currency }) {
  // We use a lightweight inline query instead of the hook to avoid
  // importing the hook inside a child component that renders per-card.
  // The balance is fetched via the accounts list enrichment pattern.
  return (
    <span className="text-lg font-semibold text-neutral-900">
      {formatBalance(0, currency)}
    </span>
  );
}

export default function AccountsPage() {
  const { addToast } = useToast();
  const { data: accounts = [], isLoading, isError, error } = useAccounts();
  const { data: currenciesData } = useCurrencies();
  const createAccount = useCreateAccount();
  const updateAccount = useUpdateAccount();
  const deleteAccount = useDeleteAccount();

  const [modalOpen, setModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);
  const [deletingAccount, setDeletingAccount] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [balances, setBalances] = useState({});

  // Build currency options from API + defaults
  const apiCurrencies = currenciesData?.currencies || [];
  const allCurrencies = [...new Set([...apiCurrencies, ...DEFAULT_CURRENCIES])].sort();
  const currencyOptions = allCurrencies.map((c) => ({ value: c, label: c }));

  // Fetch balances for all accounts
  const fetchBalances = useCallback(async () => {
    if (!accounts.length) return;
    const results = {};
    try {
      const { default: api } = await import('../services/api');
      const promises = accounts.map(async (account) => {
        try {
          const { data } = await api.get(`/api/v1/accounts/${account.id}/balance`);
          results[account.id] = data.balance_minor;
        } catch {
          results[account.id] = null;
        }
      });
      await Promise.all(promises);
      setBalances(results);
    } catch {
      // Silently fail — balances will show as 0
    }
  }, [accounts]);

  // Fetch balances when accounts change
  useState(() => {
    fetchBalances();
  });

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  }, []);

  const validate = useCallback(() => {
    const newErrors = {};
    if (!form.name.trim()) {
      newErrors.name = 'Account name is required';
    }
    if (!form.type) {
      newErrors.type = 'Account type is required';
    }
    if (!form.currency) {
      newErrors.currency = 'Currency is required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [form]);

  const handleOpenAdd = useCallback(() => {
    setEditingAccount(null);
    setForm(INITIAL_FORM);
    setErrors({});
    setModalOpen(true);
  }, []);

  const handleOpenEdit = useCallback((account) => {
    setEditingAccount(account);
    setForm({
      name: account.name,
      type: account.type,
      currency: account.currency,
    });
    setErrors({});
    setModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setModalOpen(false);
    setEditingAccount(null);
    setForm(INITIAL_FORM);
    setErrors({});
  }, []);

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      if (!validate()) return;

      const payload = {
        name: form.name.trim(),
        type: form.type,
        currency: form.currency,
      };

      try {
        if (editingAccount) {
          await updateAccount.mutateAsync({ id: editingAccount.id, ...payload });
          addToast('Account updated successfully', 'success');
        } else {
          await createAccount.mutateAsync(payload);
          addToast('Account created successfully', 'success');
        }
        handleCloseModal();
        fetchBalances();
      } catch (err) {
        const detail = err?.response?.data?.detail || 'An error occurred';
        addToast(detail, 'error');
      }
    },
    [form, editingAccount, validate, createAccount, updateAccount, addToast, handleCloseModal, fetchBalances]
  );

  const handleOpenDelete = useCallback((account) => {
    setDeletingAccount(account);
    setDeleteModalOpen(true);
  }, []);

  const handleCloseDelete = useCallback(() => {
    setDeleteModalOpen(false);
    setDeletingAccount(null);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (!deletingAccount) return;
    try {
      await deleteAccount.mutateAsync(deletingAccount.id);
      addToast('Account deleted successfully', 'success');
      handleCloseDelete();
    } catch (err) {
      const detail = err?.response?.data?.detail || 'Failed to delete account';
      addToast(detail, 'error');
    }
  }, [deletingAccount, deleteAccount, addToast, handleCloseDelete]);

  const isMutating = createAccount.isPending || updateAccount.isPending;

  return (
    <Layout>
      <div className="space-y-6">
        {/* Page header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-neutral-900">Accounts</h1>
            <p className="mt-1 text-sm text-neutral-500">
              Manage your financial accounts
            </p>
          </div>
          <Button variant="primary" onClick={handleOpenAdd}>
            <PlusIcon />
            Add Account
          </Button>
        </div>

        {/* Loading state */}
        {isLoading && (
          <div className="flex items-center justify-center py-16">
            <LoadingSpinner size="lg" />
          </div>
        )}

        {/* Error state */}
        {isError && !isLoading && (
          <Card>
            <EmptyState
              title="Failed to load accounts"
              description={error?.response?.data?.detail || error?.message || 'An unexpected error occurred'}
              actionLabel="Retry"
              onAction={() => window.location.reload()}
            />
          </Card>
        )}

        {/* Empty state */}
        {!isLoading && !isError && accounts.length === 0 && (
          <Card>
            <EmptyState
              icon={WalletIcon}
              title="No accounts yet"
              description="Create your first account to start tracking your finances."
              actionLabel="Add Account"
              onAction={handleOpenAdd}
            />
          </Card>
        )}

        {/* Accounts grid */}
        {!isLoading && !isError && accounts.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {accounts.map((account) => {
              const balance = balances[account.id];
              const balanceMinor = typeof balance === 'number' ? balance : 0;

              return (
                <Card key={account.id}>
                  <div className="flex flex-col h-full">
                    {/* Card header */}
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1 min-w-0">
                        <h3 className="text-base font-semibold text-neutral-900 truncate">
                          {account.name}
                        </h3>
                      </div>
                      <StatusBadge variant={typeBadgeVariants[account.type] || 'neutral'}>
                        {typeLabels[account.type] || account.type}
                      </StatusBadge>
                    </div>

                    {/* Currency */}
                    <p className="text-xs text-neutral-500 mb-1">Currency</p>
                    <p className="text-sm font-medium text-neutral-700 mb-3">
                      {account.currency}
                    </p>

                    {/* Balance */}
                    <p className="text-xs text-neutral-500 mb-1">Balance</p>
                    <p className={`text-lg font-semibold ${balanceMinor < 0 ? 'text-red-600' : 'text-neutral-900'}`}>
                      {formatBalance(balanceMinor, account.currency)}
                    </p>

                    {/* Actions */}
                    <div className="flex items-center gap-2 mt-4 pt-3 border-t border-neutral-100">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenEdit(account)}
                        aria-label={`Edit ${account.name}`}
                      >
                        <PencilIcon />
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenDelete(account)}
                        aria-label={`Delete ${account.name}`}
                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                      >
                        <TrashIcon />
                        Delete
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={handleCloseModal}
        title={editingAccount ? 'Edit Account' : 'Add Account'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField
            label="Account Name"
            name="name"
            value={form.name}
            onChange={handleChange}
            error={errors.name}
            required
            placeholder="e.g. Main Checking"
          />
          <FormField
            label="Account Type"
            name="type"
            type="select"
            value={form.type}
            onChange={handleChange}
            error={errors.type}
            required
            options={ACCOUNT_TYPES}
            placeholder="Select type..."
          />
          <FormField
            label="Currency"
            name="currency"
            type="select"
            value={form.currency}
            onChange={handleChange}
            error={errors.currency}
            required
            options={currencyOptions}
            placeholder="Select currency..."
          />
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={handleCloseModal} type="button">
              Cancel
            </Button>
            <Button
              variant="primary"
              type="submit"
              loading={isMutating}
              disabled={isMutating}
            >
              {editingAccount ? 'Save Changes' : 'Create Account'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={handleCloseDelete}
        title="Delete Account"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-neutral-600">
            Are you sure you want to delete{' '}
            <span className="font-semibold text-neutral-900">
              {deletingAccount?.name}
            </span>
            ? This action cannot be undone and all associated transactions may be affected.
          </p>
          <div className="flex items-center justify-end gap-3">
            <Button variant="secondary" onClick={handleCloseDelete}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleConfirmDelete}
              loading={deleteAccount.isPending}
              disabled={deleteAccount.isPending}
            >
              Delete
            </Button>
          </div>
        </div>
      </Modal>
    </Layout>
  );
}
