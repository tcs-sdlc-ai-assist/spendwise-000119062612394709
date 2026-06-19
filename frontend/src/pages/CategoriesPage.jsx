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
  LoadingSpinner,
} from '../components/common';
import { useToast } from '../components/common/ToastProvider';
import {
  useCategories,
  useCreateCategory,
  useUpdateCategory,
  useDeleteCategory,
} from '../hooks/useCategories';

const INITIAL_FORM = {
  name: '',
  parent_id: '',
  type: 'expense',
};

/**
 * Build a tree of categories grouped by type, with parent/child hierarchy.
 * @param {Array} categories - Flat array of category objects
 * @param {string} type - 'expense' or 'income'
 * @returns {Array} Ordered list of { category, depth } entries
 */
function buildHierarchy(categories, type) {
  const filtered = categories.filter((c) => c.type === type);
  const roots = filtered.filter((c) => !c.parent_id);
  const childrenMap = {};

  filtered.forEach((c) => {
    if (c.parent_id) {
      if (!childrenMap[c.parent_id]) {
        childrenMap[c.parent_id] = [];
      }
      childrenMap[c.parent_id].push(c);
    }
  });

  const result = [];

  function walk(node, depth) {
    result.push({ category: node, depth });
    const children = childrenMap[node.id] || [];
    children
      .sort((a, b) => a.name.localeCompare(b.name))
      .forEach((child) => walk(child, depth + 1));
  }

  roots
    .sort((a, b) => a.name.localeCompare(b.name))
    .forEach((root) => walk(root, 0));

  return result;
}

/**
 * SVG icon for the folder/category concept.
 */
function FolderIcon({ className }) {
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
        d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
      />
    </svg>
  );
}

FolderIcon.propTypes = {
  className: PropTypes.string,
};

export default function CategoriesPage() {
  const { data: categories = [], isLoading, isError, error } = useCategories();
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const deleteCategory = useDeleteCategory();
  const { addToast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [deletingCategory, setDeletingCategory] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});

  const expenseHierarchy = useMemo(
    () => buildHierarchy(categories, 'expense'),
    [categories]
  );
  const incomeHierarchy = useMemo(
    () => buildHierarchy(categories, 'income'),
    [categories]
  );

  /**
   * Build parent options for the select dropdown, filtered by current type.
   * Excludes the category being edited (cannot be its own parent).
   */
  const parentOptions = useMemo(() => {
    const filtered = categories.filter(
      (c) => c.type === form.type && (!editingCategory || c.id !== editingCategory.id)
    );
    return filtered.map((c) => ({ value: c.id, label: c.name }));
  }, [categories, form.type, editingCategory]);

  const handleFieldChange = useCallback((e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFormErrors((prev) => ({ ...prev, [name]: undefined }));
  }, []);

  const openAddModal = useCallback(() => {
    setEditingCategory(null);
    setForm(INITIAL_FORM);
    setFormErrors({});
    setModalOpen(true);
  }, []);

  const openEditModal = useCallback((category) => {
    setEditingCategory(category);
    setForm({
      name: category.name,
      parent_id: category.parent_id || '',
      type: category.type,
    });
    setFormErrors({});
    setModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setModalOpen(false);
    setEditingCategory(null);
    setForm(INITIAL_FORM);
    setFormErrors({});
  }, []);

  const openDeleteModal = useCallback((category) => {
    setDeletingCategory(category);
    setDeleteModalOpen(true);
  }, []);

  const closeDeleteModal = useCallback(() => {
    setDeleteModalOpen(false);
    setDeletingCategory(null);
  }, []);

  const validate = useCallback(() => {
    const errors = {};
    if (!form.name.trim()) {
      errors.name = 'Name is required';
    }
    if (!form.type) {
      errors.type = 'Type is required';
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
        name: form.name.trim(),
        type: form.type,
      };
      if (form.parent_id) {
        payload.parent_id = form.parent_id;
      }

      try {
        if (editingCategory) {
          await updateCategory.mutateAsync({ id: editingCategory.id, ...payload });
          addToast('Category updated successfully', 'success');
        } else {
          await createCategory.mutateAsync(payload);
          addToast('Category created successfully', 'success');
        }
        closeModal();
      } catch (err) {
        const detail =
          err?.response?.data?.detail || err?.message || 'An unexpected error occurred';
        setFormErrors({ _form: detail });
      }
    },
    [form, editingCategory, validate, createCategory, updateCategory, addToast, closeModal]
  );

  const handleDelete = useCallback(async () => {
    if (!deletingCategory) return;
    try {
      await deleteCategory.mutateAsync(deletingCategory.id);
      addToast('Category deleted successfully', 'success');
      closeDeleteModal();
    } catch (err) {
      const detail =
        err?.response?.data?.detail || err?.message || 'An unexpected error occurred';
      addToast(detail, 'error');
      closeDeleteModal();
    }
  }, [deletingCategory, deleteCategory, addToast, closeDeleteModal]);

  const isMutating =
    createCategory.isPending || updateCategory.isPending;

  if (isError) {
    return (
      <Layout>
        <div className="p-6">
          <Alert variant="error" title="Failed to load categories">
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
            <h1 className="text-2xl font-bold text-neutral-900">Categories</h1>
            <p className="mt-1 text-sm text-neutral-500">
              Organize your transactions with expense and income categories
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
            Add Category
          </Button>
        </div>

        {/* Loading state */}
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        )}

        {/* Empty state */}
        {!isLoading && categories.length === 0 && (
          <EmptyState
            icon={FolderIcon}
            title="No categories yet"
            description="Create your first category to start organizing your transactions."
            actionLabel="Add Category"
            onAction={openAddModal}
          />
        )}

        {/* Category groups */}
        {!isLoading && categories.length > 0 && (
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Expense categories */}
            <Card>
              <div className="mb-4 flex items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800" role="status">
                  Expense
                </span>
                <span className="text-sm text-neutral-500">
                  {expenseHierarchy.length} {expenseHierarchy.length === 1 ? 'category' : 'categories'}
                </span>
              </div>
              {expenseHierarchy.length === 0 ? (
                <p className="text-sm text-neutral-400 py-4 text-center">
                  No expense categories
                </p>
              ) : (
                <ul className="divide-y divide-neutral-100">
                  {expenseHierarchy.map(({ category, depth }) => (
                    <li
                      key={category.id}
                      className="flex items-center justify-between py-2.5 hover:bg-neutral-50 rounded-lg px-2 transition-colors"
                      style={{ paddingLeft: `${depth * 24 + 8}px` }}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {depth > 0 && (
                          <svg
                            className="h-4 w-4 flex-shrink-0 text-neutral-300"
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
                              d="M9 5l7 7-7 7"
                            />
                          </svg>
                        )}
                        <span className="text-sm font-medium text-neutral-800 truncate">
                          {category.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditModal(category)}
                          className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
                          aria-label={`Edit ${category.name}`}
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
                          onClick={() => openDeleteModal(category)}
                          className="rounded-lg p-1.5 text-neutral-400 hover:bg-red-50 hover:text-red-600 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
                          aria-label={`Delete ${category.name}`}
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
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            {/* Income categories */}
            <Card>
              <div className="mb-4 flex items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800" role="status">
                  Income
                </span>
                <span className="text-sm text-neutral-500">
                  {incomeHierarchy.length} {incomeHierarchy.length === 1 ? 'category' : 'categories'}
                </span>
              </div>
              {incomeHierarchy.length === 0 ? (
                <p className="text-sm text-neutral-400 py-4 text-center">
                  No income categories
                </p>
              ) : (
                <ul className="divide-y divide-neutral-100">
                  {incomeHierarchy.map(({ category, depth }) => (
                    <li
                      key={category.id}
                      className="flex items-center justify-between py-2.5 hover:bg-neutral-50 rounded-lg px-2 transition-colors"
                      style={{ paddingLeft: `${depth * 24 + 8}px` }}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {depth > 0 && (
                          <svg
                            className="h-4 w-4 flex-shrink-0 text-neutral-300"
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
                              d="M9 5l7 7-7 7"
                            />
                          </svg>
                        )}
                        <span className="text-sm font-medium text-neutral-800 truncate">
                          {category.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditModal(category)}
                          className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
                          aria-label={`Edit ${category.name}`}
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
                          onClick={() => openDeleteModal(category)}
                          className="rounded-lg p-1.5 text-neutral-400 hover:bg-red-50 hover:text-red-600 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
                          aria-label={`Delete ${category.name}`}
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
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        )}

        {/* Add / Edit Modal */}
        <Modal
          isOpen={modalOpen}
          onClose={closeModal}
          title={editingCategory ? 'Edit Category' : 'Add Category'}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            {formErrors._form && (
              <Alert variant="error">{formErrors._form}</Alert>
            )}

            <FormField
              label="Name"
              name="name"
              value={form.name}
              onChange={handleFieldChange}
              error={formErrors.name}
              required
              placeholder="e.g. Groceries"
            />

            <FormField
              label="Type"
              name="type"
              type="select"
              value={form.type}
              onChange={handleFieldChange}
              error={formErrors.type}
              required
              options={[
                { value: 'expense', label: 'Expense' },
                { value: 'income', label: 'Income' },
              ]}
            />

            <FormField
              label="Parent Category"
              name="parent_id"
              type="select"
              value={form.parent_id}
              onChange={handleFieldChange}
              placeholder="None (top-level)"
              options={parentOptions}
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
                {editingCategory ? 'Save Changes' : 'Create Category'}
              </Button>
            </div>
          </form>
        </Modal>

        {/* Delete Confirmation Modal */}
        <Modal
          isOpen={deleteModalOpen}
          onClose={closeDeleteModal}
          title="Delete Category"
          size="sm"
        >
          <div className="space-y-4">
            <p className="text-sm text-neutral-600">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-neutral-900">
                {deletingCategory?.name}
              </span>
              ? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-3">
              <Button variant="secondary" onClick={closeDeleteModal}>
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={handleDelete}
                loading={deleteCategory.isPending}
                disabled={deleteCategory.isPending}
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

CategoriesPage.propTypes = {};
