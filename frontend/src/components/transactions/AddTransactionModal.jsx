import { useState } from 'react';
import PropTypes from 'prop-types';
import { Modal, FormField, Button, Alert } from '../common';
import { useCreateTransaction, useCategories, useAccounts } from '../../hooks/useTransactions';

const INITIAL_FORM = {
  amount: '',
  date: new Date().toISOString().slice(0, 10),
  category_id: '',
  account_id: '',
  merchant: '',
  note: '',
};

export function AddTransactionModal({ isOpen, onClose }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});

  const createTransaction = useCreateTransaction();
  const { data: categories = [], isLoading: categoriesLoading } = useCategories();
  const { data: accounts = [], isLoading: accountsLoading } = useAccounts();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!form.amount || isNaN(Number(form.amount))) {
      newErrors.amount = 'A valid amount is required';
    }
    if (!form.date) {
      newErrors.date = 'Date is required';
    }
    if (!form.account_id) {
      newErrors.account_id = 'Account is required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const amountMinor = Math.round(Number(form.amount) * 100);
    const selectedAccount = accounts.find((a) => a.id === form.account_id);

    const payload = {
      account_id: form.account_id,
      date: form.date,
      amount_minor: amountMinor,
      currency: selectedAccount?.currency || 'USD',
    };

    if (form.category_id) {
      payload.category_id = form.category_id;
    }
    if (form.merchant.trim()) {
      payload.merchant = form.merchant.trim();
    }
    if (form.note.trim()) {
      payload.note = form.note.trim();
    }

    try {
      await createTransaction.mutateAsync(payload);
      setForm(INITIAL_FORM);
      setErrors({});
      onClose();
    } catch (err) {
      const detail = err?.response?.data?.detail || 'Failed to create transaction';
      setErrors((prev) => ({ ...prev, _form: detail }));
    }
  };

  const handleClose = () => {
    setForm(INITIAL_FORM);
    setErrors({});
    createTransaction.reset();
    onClose();
  };

  const categoryOptions = categories.map((c) => ({
    value: c.id,
    label: c.name,
  }));

  const accountOptions = accounts.map((a) => ({
    value: a.id,
    label: `${a.name} (${a.type})`,
  }));

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Add Transaction" size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        {errors._form && (
          <Alert variant="error" title="Error">
            {errors._form}
          </Alert>
        )}

        <FormField
          label="Amount"
          name="amount"
          type="number"
          value={form.amount}
          onChange={handleChange}
          error={errors.amount}
          required
          placeholder="0.00"
          helpText="Positive for income, negative for expense"
        />

        <FormField
          label="Date"
          name="date"
          type="date"
          value={form.date}
          onChange={handleChange}
          error={errors.date}
          required
        />

        <FormField
          label="Account"
          name="account_id"
          type="select"
          value={form.account_id}
          onChange={handleChange}
          error={errors.account_id}
          required
          placeholder={accountsLoading ? 'Loading accounts...' : 'Select account'}
          options={accountOptions}
        />

        <FormField
          label="Category"
          name="category_id"
          type="select"
          value={form.category_id}
          onChange={handleChange}
          placeholder={categoriesLoading ? 'Loading categories...' : 'Select category'}
          options={categoryOptions}
        />

        <FormField
          label="Merchant"
          name="merchant"
          type="text"
          value={form.merchant}
          onChange={handleChange}
          placeholder="e.g. Starbucks"
        />

        <FormField
          label="Note"
          name="note"
          type="textarea"
          value={form.note}
          onChange={handleChange}
          placeholder="Optional note"
          rows={3}
        />

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={createTransaction.isPending}
            disabled={createTransaction.isPending}
          >
            Add Transaction
          </Button>
        </div>
      </form>
    </Modal>
  );
}

AddTransactionModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
};
