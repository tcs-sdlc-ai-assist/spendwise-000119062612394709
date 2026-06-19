import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';

/**
 * Fetch all auto-categorization rules for the authenticated user (bare array).
 * @returns {import('@tanstack/react-query').UseQueryResult}
 */
export function useRules() {
  return useQuery({
    queryKey: ['rules'],
    queryFn: async () => {
      const { data } = await api.get('/api/v1/rules');
      return data;
    },
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Create a new auto-categorization rule.
 * Invalidates the rules query cache on success.
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useCreateRule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (rule) => {
      const { data } = await api.post('/api/v1/rules', rule);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rules'] });
    },
  });
}

/**
 * Update an existing rule by ID.
 * Invalidates the rules query cache on success.
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useUpdateRule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }) => {
      const { data } = await api.put(`/api/v1/rules/${id}`, updates);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rules'] });
    },
  });
}

/**
 * Delete a rule by ID.
 * Invalidates the rules query cache on success.
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useDeleteRule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id) => {
      await api.delete(`/api/v1/rules/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rules'] });
    },
  });
}
