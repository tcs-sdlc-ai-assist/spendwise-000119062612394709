import { useState, useCallback, useMemo } from 'react';
import PropTypes from 'prop-types';
import { Layout } from '../components/layout/Layout';
import {
  Card,
  Modal,
  FormField,
  Button,
  EmptyState,
  LoadingSpinner,
} from '../components/common';
import { useToast } from '../components/common/ToastProvider';
import { useGoals, useCreateGoal, useUpdateGoal, useDeleteGoal } from '../hooks/useGoals';

/* ─── SVG Icon Components ─── */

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
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="2" />
    </svg>
  );
}

TargetIcon.propTypes = {
  className: PropTypes.string,
};

function PencilIcon({ className }) {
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
        d="M16.862 4.487a2.1 2.1 0 113.003 2.94L8.5 18.793l-4 1 1-4L16.862 4.487z"
      />
    </svg>
  );
}

PencilIcon.propTypes = {
  className: PropTypes.string,
};

function TrashIcon({ className }) {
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
        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
      />
    </svg>
  );
}

TrashIcon.propTypes = {
  className: PropTypes.string,
};

function PlusIcon({ className }) {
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
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
    </svg>
  );
}

PlusIcon.propTypes = {
  className: PropTypes.string,
};

/* ─── Helpers ─── */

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
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return minor < 0 ? `-${formatted}` : formatted;
}

/**
 * Formats an ISO date string to a readable date.
 * @param {string} dateStr - YYYY-MM-DD
 * @returns {string}
 */
function formatDate(dateStr) {
  const date = new Date(dateStr + 'T00:00:00');
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Determines progress bar color based on goal status.
 * @param {object} goal
 * @returns {'green' | 'yellow' | 'red'}
 */
function getProgressStatus(goal) {
  const now = new Date();
  const deadline = new Date(goal.deadline + 'T00:00:00');

  if (deadline < now) {
    return 'red';
  }

  const pct = goal.target_minor > 0 ? goal.saved_minor / goal.target_minor : 0;
  const totalDuration = deadline.getTime() - new Date(goal.created_at).getTime();
  const elapsed = now.getTime() - new Date(goal.created_at).getTime();
  const expectedPct = totalDuration > 0 ? elapsed / totalDuration : 1;

  if (pct >= expectedPct * 0.8) {
    return 'green';
  }
  return 'yellow';
}

const progressBarColors = {
  green: 'bg-green-500',
  yellow: 'bg-yellow-500',
  red: 'bg-red-500',
};

const progressBgColors = {
  green: 'bg-green-100',
  yellow: 'bg-yellow-100',
  red: 'bg-red-100',
};

const INITIAL_FORM = {
  name: '',
  target_amount: '',
  deadline: '',
};

/* ─── GoalCard ─── */

function GoalCard({ goal, onEdit, onDelete }) {
  const pct = goal.target_minor > 0
    ? Math.min(Math.round((goal.saved_minor / goal.target_minor) * 100), 100)
    : 0;
  const status = getProgressStatus(goal);

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex-shrink-0 rounded-lg bg-primary-100 p-2 text-primary-600">
            <TargetIcon className="h-5 w-5" />
          </div>
          <h3 className="text-base font-semibold text-neutral-900 truncate">
            {goal.name}
          </h3>
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            type="button"
            onClick={() => onEdit(goal)}
            className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
            aria-label={`Edit goal ${goal.name}`}
          >
            <PencilIcon className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(goal)}
            className="rounded-lg p-1.5 text-neutral-400 hover:bg-red-100 hover:text-red-600 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
            aria-label={`Delete goal ${goal.name}`}
          >
            <TrashIcon className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <span className="text-sm font-medium text-neutral-700">
            {formatCurrency(goal.saved_minor)} / {formatCurrency(goal.target_minor)}
          </span>
          <span className="text-sm font-semibold text-neutral-900">{pct}%</span>
        </div>
        <div className={`w-full h-2.5 rounded-full ${progressBgColors[status]}`}>
          <div
            className={`h-2.5 rounded-full transition-all duration-300 ${progressBarColors[status]}`}
            style={{ width: `${pct}%` }}
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${goal.name} progress`}
          />
        </div>
      </div>

      {/* Deadline */}
      <div className="flex items-center gap-1.5 text-sm text-neutral-500">
        <svg
          className="h-4 w-4 flex-shrink-0"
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
            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
          />
        </svg>
        <span>Deadline: {formatDate(goal.deadline)}</span>
      </div>
    </Card>
  );
}

GoalCard.propTypes = {
  goal: PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    target_minor: PropTypes.number.isRequired,
    saved_minor: PropTypes.number.isRequired,
    deadline: PropTypes.string.isRequired,
    created_at: PropTypes.string.isRequired,
  }).isRequired,
  onEdit: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
};

/* ─── GoalFormModal ─── */

function GoalFormModal({ isOpen, onClose, onSubmit, initialData, isLoading }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const isEdit = Boolean(initialData);

  const resetForm = useCallback(() => {
    if (initialData) {
      setForm({
        name: initialData.name || '',
        target_amount: initialData.target_minor ? String(initialData.target_minor / 100) : '',
        deadline: initialData.deadline || '',
      });
    } else {
      setForm(INITIAL_FORM);
    }
    setErrors({});
  }, [initialData]);

  // Reset form when modal opens/closes or initialData changes
  useState(() => {
    resetForm();
  });

  // Sync form when initialData changes
  useMemo(() => {
    if (isOpen) {
      resetForm();
    }
  }, [isOpen, resetForm]);

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  }, []);

  const validate = useCallback(() => {
    const newErrors = {};
    if (!form.name.trim()) {
      newErrors.name = 'Goal name is required';
    }
    if (!form.target_amount || Number(form.target_amount) <= 0) {
      newErrors.target_amount = 'Target amount must be greater than 0';
    }
    if (!form.deadline) {
      newErrors.deadline = 'Deadline is required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [form]);

  const handleSubmit = useCallback(
    (e) => {
      e.preventDefault();
      if (!validate()) return;

      const payload = {
        name: form.name.trim(),
        target_minor: Math.round(Number(form.target_amount) * 100),
        deadline: form.deadline,
      };

      if (isEdit) {
        payload.id = initialData.id;
      }

      onSubmit(payload);
    },
    [form, validate, isEdit, initialData, onSubmit]
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Edit Goal' : 'Add Goal'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField
          label="Goal Name"
          name="name"
          value={form.name}
          onChange={handleChange}
          error={errors.name}
          required
          placeholder="e.g. Emergency Fund"
        />
        <FormField
          label="Target Amount ($)"
          name="target_amount"
          type="number"
          value={form.target_amount}
          onChange={handleChange}
          error={errors.target_amount}
          required
          placeholder="e.g. 5000"
          helpText="Enter the amount in dollars — it will be stored in cents"
        />
        <FormField
          label="Deadline"
          name="deadline"
          type="date"
          value={form.deadline}
          onChange={handleChange}
          error={errors.deadline}
          required
        />
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" loading={isLoading} disabled={isLoading}>
            {isEdit ? 'Save Changes' : 'Create Goal'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

GoalFormModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onSubmit: PropTypes.func.isRequired,
  initialData: PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    target_minor: PropTypes.number.isRequired,
    deadline: PropTypes.string.isRequired,
  }),
  isLoading: PropTypes.bool,
};

/* ─── GoalsPage ─── */

export default function GoalsPage() {
  const { data: goals, isLoading, isError, error } = useGoals();
  const createGoal = useCreateGoal();
  const updateGoal = useUpdateGoal();
  const deleteGoal = useDeleteGoal();
  const { addToast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [deleteConfirmGoal, setDeleteConfirmGoal] = useState(null);

  const handleOpenCreate = useCallback(() => {
    setEditingGoal(null);
    setModalOpen(true);
  }, []);

  const handleOpenEdit = useCallback((goal) => {
    setEditingGoal(goal);
    setModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setModalOpen(false);
    setEditingGoal(null);
  }, []);

  const handleSubmit = useCallback(
    (payload) => {
      if (editingGoal) {
        updateGoal.mutate(payload, {
          onSuccess: () => {
            addToast('Goal updated successfully', 'success');
            handleCloseModal();
          },
          onError: (err) => {
            const message = err?.response?.data?.detail || 'Failed to update goal';
            addToast(message, 'error');
          },
        });
      } else {
        createGoal.mutate(payload, {
          onSuccess: () => {
            addToast('Goal created successfully', 'success');
            handleCloseModal();
          },
          onError: (err) => {
            const message = err?.response?.data?.detail || 'Failed to create goal';
            addToast(message, 'error');
          },
        });
      }
    },
    [editingGoal, createGoal, updateGoal, addToast, handleCloseModal]
  );

  const handleDeleteClick = useCallback((goal) => {
    setDeleteConfirmGoal(goal);
  }, []);

  const handleConfirmDelete = useCallback(() => {
    if (!deleteConfirmGoal) return;
    deleteGoal.mutate(deleteConfirmGoal.id, {
      onSuccess: () => {
        addToast('Goal deleted successfully', 'success');
        setDeleteConfirmGoal(null);
      },
      onError: (err) => {
        const message = err?.response?.data?.detail || 'Failed to delete goal';
        addToast(message, 'error');
      },
    });
  }, [deleteConfirmGoal, deleteGoal, addToast]);

  const handleCancelDelete = useCallback(() => {
    setDeleteConfirmGoal(null);
  }, []);

  const isMutating = createGoal.isPending || updateGoal.isPending;

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-neutral-900">Savings Goals</h1>
            <p className="text-sm text-neutral-500 mt-1">
              Track your progress toward financial milestones
            </p>
          </div>
          <Button onClick={handleOpenCreate}>
            <PlusIcon className="h-4 w-4" />
            Add Goal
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
            <div className="text-center py-8">
              <p className="text-sm text-red-600" role="alert">
                {error?.response?.data?.detail || 'Failed to load goals. Please try again.'}
              </p>
            </div>
          </Card>
        )}

        {/* Empty state */}
        {!isLoading && !isError && goals && goals.length === 0 && (
          <EmptyState
            icon={TargetIcon}
            title="No goals yet"
            description="Create your first savings goal to start tracking your progress toward financial milestones."
            actionLabel="Add Goal"
            onAction={handleOpenCreate}
          />
        )}

        {/* Goals grid */}
        {!isLoading && !isError && goals && goals.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {goals.map((goal) => (
              <GoalCard
                key={goal.id}
                goal={goal}
                onEdit={handleOpenEdit}
                onDelete={handleDeleteClick}
              />
            ))}
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      <GoalFormModal
        isOpen={modalOpen}
        onClose={handleCloseModal}
        onSubmit={handleSubmit}
        initialData={editingGoal}
        isLoading={isMutating}
      />

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteConfirmGoal)}
        onClose={handleCancelDelete}
        title="Delete Goal"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-neutral-600">
            Are you sure you want to delete{' '}
            <span className="font-semibold text-neutral-900">
              {deleteConfirmGoal?.name}
            </span>
            ? This action cannot be undone.
          </p>
          <div className="flex items-center justify-end gap-3">
            <Button
              variant="secondary"
              onClick={handleCancelDelete}
              disabled={deleteGoal.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleConfirmDelete}
              loading={deleteGoal.isPending}
              disabled={deleteGoal.isPending}
            >
              Delete
            </Button>
          </div>
        </div>
      </Modal>
    </Layout>
  );
}
