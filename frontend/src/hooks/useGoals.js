import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';

/**
 * Fetch all goals for the authenticated user (bare array, no pagination).
 * @returns {import('@tanstack/react-query').UseQueryResult}
 */
export function useGoals() {
  return useQuery({
    queryKey: ['goals'],
    queryFn: async () => {
      const { data } = await api.get('/api/v1/goals');
      return data;
    },
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Create a new savings goal.
 * Invalidates the goals query cache on success.
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useCreateGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (goal) => {
      const { data } = await api.post('/api/v1/goals', goal);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
    },
  });
}

/**
 * Partially update an existing goal.
 * Invalidates the goals query cache on success.
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useUpdateGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }) => {
      const { data } = await api.patch(`/api/v1/goals/${id}`, updates);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
    },
  });
}

/**
 * Delete a goal by ID.
 * Invalidates the goals query cache on success.
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useDeleteGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id) => {
      await api.delete(`/api/v1/goals/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
    },
  });
}
