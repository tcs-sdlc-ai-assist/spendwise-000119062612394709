import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';

/**
 * Fetch paginated transactions with optional filters.
 * @param {number} page - Page number (≥ 1)
 * @param {number} pageSize - Items per page (1–100)
 * @param {object} filters - Optional filters: account_id, category_id, start_date, end_date, search
 * @returns {import('@tanstack/react-query').UseQueryResult}
 */
export function useTransactions(page = 1, pageSize = 20, filters = {}) {
  return useQuery({
    queryKey: ['transactions', page, pageSize, filters],
    queryFn: async () => {
      const params = { page, page_size: pageSize };
      if (filters.account_id) params.account_id = filters.account_id;
      if (filters.category_id) params.category_id = filters.category_id;
      if (filters.start_date) params.start_date = filters.start_date;
      if (filters.end_date) params.end_date = filters.end_date;
      if (filters.search) params.search = filters.search;
      const { data } = await api.get('/api/v1/transactions', { params });
      return data;
    },
    keepPreviousData: true,
  });
}

/**
 * Create a new transaction.
 * Invalidates the transactions query cache on success.
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useCreateTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (transaction) => {
      const { data } = await api.post('/api/v1/transactions', transaction);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
    },
  });
}

/**
 * Preview a CSV import — parse rows and detect duplicates.
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useImportPreview() {
  return useMutation({
    mutationFn: async (payload) => {
      const { data } = await api.post('/api/v1/imports/preview', payload);
      return data;
    },
  });
}

/**
 * Commit previewed transactions to the database.
 * Invalidates the transactions query cache on success.
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useImportCommit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload) => {
      const { data } = await api.post('/api/v1/imports/commit', payload);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
    },
  });
}

/**
 * Fetch all categories (bare array, no pagination).
 * @returns {import('@tanstack/react-query').UseQueryResult}
 */
export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data } = await api.get('/api/v1/categories');
      return data;
    },
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Fetch all accounts (bare array, no pagination).
 * @returns {import('@tanstack/react-query').UseQueryResult}
 */
export function useAccounts() {
  return useQuery({
    queryKey: ['accounts'],
    queryFn: async () => {
      const { data } = await api.get('/api/v1/accounts');
      return data;
    },
    staleTime: 5 * 60 * 1000,
  });
}
