import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';

/**
 * Fetch all accounts for the authenticated user (bare array).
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

/**
 * Create a new account.
 * Invalidates the accounts query cache on success.
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useCreateAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (account) => {
      const { data } = await api.post('/api/v1/accounts', account);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
    },
  });
}

/**
 * Partially update an existing account.
 * Invalidates the accounts query cache on success.
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useUpdateAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }) => {
      const { data } = await api.patch(`/api/v1/accounts/${id}`, updates);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
    },
  });
}

/**
 * Delete an account.
 * Invalidates the accounts query cache on success.
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useDeleteAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id) => {
      await api.delete(`/api/v1/accounts/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
    },
  });
}

/**
 * Fetch the computed balance for a specific account.
 * @param {string|null} accountId - UUID of the account
 * @returns {import('@tanstack/react-query').UseQueryResult}
 */
export function useAccountBalance(accountId) {
  return useQuery({
    queryKey: ['account-balance', accountId],
    queryFn: async () => {
      const { data } = await api.get(`/api/v1/accounts/${accountId}/balance`);
      return data;
    },
    enabled: !!accountId,
  });
}

/**
 * Fetch all distinct currencies in use across the user's accounts.
 * @returns {import('@tanstack/react-query').UseQueryResult}
 */
export function useCurrencies() {
  return useQuery({
    queryKey: ['currencies'],
    queryFn: async () => {
      const { data } = await api.get('/api/v1/accounts/currencies');
      return data;
    },
    staleTime: 10 * 60 * 1000,
  });
}
