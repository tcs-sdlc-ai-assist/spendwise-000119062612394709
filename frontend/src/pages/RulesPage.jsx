import { useState, useCallback, useMemo } from 'react';
import PropTypes from 'prop-types';
import { Layout } from '../components/layout/Layout';
import {
  Button,
  Card,
  Modal,
  FormField,
  Alert,
  EmptyState,
  DataTable,
  LoadingSpinner,
} from '../components/common';
import { useToast } from '../components/common/ToastProvider';
import {
  useRules,
  useCreateRule,
  useUpdateRule,
  useDeleteRule,
} from '../hooks/useRules';
import { useCategories } from '../hooks/useCategories';

const INITIAL_FORM = {
  match_field: 'merchant',
  pattern: '',
  category_id: '',
  priority: 1,
};

const MATCH_FIELD_OPTIONS = [
  { value: 'merchant', label: 'Merchant' },
  { value: 'description', label: 'Description' },
];

/**
 * SVG icon for the rules/filter concept.
 */
function FilterIcon({ className }) {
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
        d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
      />
    </svg>
  );
}

FilterIcon.propTypes = {
  className: PropTypes.string,
};

export default function RulesPage() {
  const { data: rules = [], isLoading, isError, error } = useRules();
  const { data: categories = [] } = useCategories();
  const createRule = useCreateRule();
  const updateRule = useUpdateRule();
  const deleteRule = useDeleteRule();
  const { addToast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState(null);
  const [deletingRule, setDeletingRule] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});

  const categoryMap = useMemo(() => {
    const map = {};
    categories.forEach((c) => {
      map[c.id] = c.name;
    });
    return map;
  }, [categories]);

  const categoryOptions = useMemo(
    () => categories.map((c) => ({ value: c.id, label: c.name })),
    [categories]
  );

  const sortedRules = useMemo(
    () => [...rules].sort((a, b) => b.priority - a.priority),
    [rules]
  );

  const handleFieldChange = useCallback((e) => {
    const { name, value, type } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'number' ? (value === '' ? '' : Number(value)) : value,
    }));
    setFormErrors((prev) => ({ ...prev, [name]: undefined }));
  }, []);

  const openAddModal = useCallback(() => {
    setEditingRule(null);
    setForm(INITIAL_FORM);
    setFormErrors({});
    setModalOpen(true);
  }, []);

  const openEditModal = useCallback((rule) => {
    setEditingRule(rule);
    setForm({
      match_field: rule.match_field,
      pattern: rule.pattern,
      category_id: rule.category_id,
      priority: rule.priority,
    });
    setFormErrors({});
    setModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setModalOpen(false);
    setEditingRule(null);
    setForm(INITIAL_FORM);
    setFormErrors({});
  }, []);

  const openDeleteModal = useCallback((rule) => {
    setDeletingRule(rule);
    setDeleteModalOpen(true);
  }, []);

  const closeDeleteModal = useCallback(() => {
    setDeleteModalOpen(false);
    setDeletingRule(null);
  }, []);

  const validate = useCallback(() => {
    const errors = {};
    if (!form.match_field) {
      errors.match_field = 'Match field is required';
    }
    if (!form.pattern.trim()) {
      errors.pattern = 'Pattern is required';
    }
    if (!form.category_id) {
      errors.category_id = 'Category is required';
    }
    if (form.priority === '' || form.priority < 0) {
      errors.priority = 'Priority must be a non-negative number';
    }
    return errors;
  }, [form]);

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      const errors = validate();
      if (Object.keys(errors).length > 0) {
        setFormErrors(errors);
        return;
      }

      const payload = {
        match_field: form.match_field,
        pattern: form.pattern.trim(),
        category_id: form.category_id,
        priority: Number(form.priority),
      };

      try {
        if (editingRule) {
          await updateRule.mutateAsync({ id: editingRule.id, ...payload });
          addToast('Rule updated successfully', 'success');
        } else {
          await createRule.mutateAsync(payload);
          addToast('Rule created successfully', 'success');
        }
        closeModal();
      } catch (err) {
        const detail =
          err?.response?.data?.detail || err?.message || 'An unexpected error occurred';
        setFormErrors({ _form: detail });
      }
    },
    [form, editingRule, validate, createRule, updateRule, addToast, closeModal]
  );

  const handleDelete = useCallback(async () => {
    if (!deletingRule) return;
    try {
      await deleteRule.mutateAsync(deletingRule.id);
      addToast('Rule deleted successfully', 'success');
      closeDeleteModal();
    } catch (err) {
      const detail =
        err?.response?.data?.detail || err?.message || 'An unexpected error occurred';
      addToast(detail, 'error');
      closeDeleteModal();
    }
  }, [deletingRule, deleteRule, addToast, closeDeleteModal]);

  const isMutating = createRule.isPending || updateRule.isPending;

  const columns = useMemo(
    () => [
      {
        key: 'priority',
        label: 'Priority',
        sortable: false,
        render: (val) => (
          <span className="inline-flex items-center justify-center rounded-full bg-primary-100 px-2.5 py-0.5 text-xs font-semibold text-primary-800">
            {val}
          </span>
        ),
      },
      {
        key: 'match_field',
        label: 'Match Field',
        sortable: false,
        render: (val) => (
          <span className="capitalize text-sm font-medium text-neutral-700">
            {val}
          </span>
        ),
      },
      {
        key: 'pattern',
        label: 'Pattern',
        sortable: false,
        render: (val) => (
          <code className="rounded bg-neutral-100 px-2 py-0.5 text-xs font-mono text-neutral-800">
            {val}
          </code>
        ),
      },
      {
        key: 'category_id',
        label: 'Category',
        sortable: false,
        render: (val) => categoryMap[val] || val,
      },
      {
        key: 'actions',
        label: 'Actions',
        sortable: false,
        render: (_val, row) => (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => openEditModal(row)}
              className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
              aria-label={`Edit rule for ${row.pattern}`}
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
                  d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => openDeleteModal(row)}
              className="rounded-lg p-1.5 text-neutral-400 hover:bg-red-50 hover:text-red-600 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
              aria-label={`Delete rule for ${row.pattern}`}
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
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            </button>
          </div>
        ),
      },
    ],
    [categoryMap, openEditModal, openDeleteModal]
  );

  if (isError) {
    return (
      <Layout>
        <div className="p-6">
          <Alert variant="error" title="Failed to load rules">
            {error?.response?.data?.detail || error?.message || 'An unexpected error occurred'}
          </Alert>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-neutral-900">
              Auto-Categorization Rules
            </h1>
            <p className="mt-1 text-sm text-neutral-500">
              Define rules to automatically categorize your transactions
            </p>
          </div>
          <Button variant="primary" onClick={openAddModal}>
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
            Add Rule
          </Button>
        </div>

        {/* Loading state */}
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        )}

        {/* Empty state */}
        {!isLoading && rules.length === 0 && (
          <EmptyState
            icon={FilterIcon}
            title="No rules yet"
            description="Create your first auto-categorization rule to automatically sort incoming transactions."
            actionLabel="Add Rule"
            onAction={openAddModal}
          />
        )}

        {/* Rules table */}
        {!isLoading && rules.length > 0 && (
          <Card className="p-0 overflow-hidden">
            <DataTable
              columns={columns}
              data={sortedRules}
              loading={false}
              emptyMessage="No rules found"
              total={sortedRules.length}
              page={1}
              pageSize={sortedRules.length}
            />
          </Card>
        )}

        {/* Add / Edit Modal */}
        <Modal
          isOpen={modalOpen}
          onClose={closeModal}
          title={editingRule ? 'Edit Rule' : 'Add Rule'}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            {formErrors._form && (
              <Alert variant="error">{formErrors._form}</Alert>
            )}

            <FormField
              label="Match Field"
              name="match_field"
              type="select"
              value={form.match_field}
              onChange={handleFieldChange}
              error={formErrors.match_field}
              required
              options={MATCH_FIELD_OPTIONS}
            />

            <FormField
              label="Pattern"
              name="pattern"
              value={form.pattern}
              onChange={handleFieldChange}
              error={formErrors.pattern}
              required
              placeholder="e.g. Starbucks"
              helpText="Text to match against the selected field"
            />

            <FormField
              label="Category"
              name="category_id"
              type="select"
              value={form.category_id}
              onChange={handleFieldChange}
              error={formErrors.category_id}
              required
              placeholder="Select a category"
              options={categoryOptions}
            />

            <FormField
              label="Priority"
              name="priority"
              type="number"
              value={form.priority}
              onChange={handleFieldChange}
              error={formErrors.priority}
              required
              placeholder="1"
              helpText="Higher priority rules are checked first"
            />

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button variant="secondary" onClick={closeModal}>
                Cancel
              </Button>
              <Button
                variant="primary"
                type="submit"
                loading={isMutating}
                disabled={isMutating}
              >
                {editingRule ? 'Save Changes' : 'Create Rule'}
              </Button>
            </div>
          </form>
        </Modal>

        {/* Delete Confirmation Modal */}
        <Modal
          isOpen={deleteModalOpen}
          onClose={closeDeleteModal}
          title="Delete Rule"
          size="sm"
        >
          <div className="space-y-4">
            <p className="text-sm text-neutral-600">
              Are you sure you want to delete the rule matching{' '}
              <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs font-mono text-neutral-800">
                {deletingRule?.pattern}
              </code>
              ? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-3">
              <Button variant="secondary" onClick={closeDeleteModal}>
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={handleDelete}
                loading={deleteRule.isPending}
                disabled={deleteRule.isPending}
              >
                Delete
              </Button>
            </div>
          </div>
        </Modal>
      </div>
    </Layout>
  );
}

RulesPage.propTypes = {};
