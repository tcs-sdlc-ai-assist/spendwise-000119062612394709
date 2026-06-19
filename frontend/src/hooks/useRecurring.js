import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';

/**
 * Fetch all recurring transactions (bare array, no pagination).
 * @returns {import('@tanstack/react-query').UseQueryResult}
 */
export function useRecurring() {
  return useQuery({
    queryKey: ['recurring'],
    queryFn: async () => {
      const { data } = await api.get('/api/v1/recurring');
      return data;
    },
  });
}

/**
 * Confirm a detected recurring transaction.
 * Invalidates the recurring query cache on success.
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useConfirmRecurring() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (transactionId) => {
      const { data } = await api.post(`/api/v1/recurring/${transactionId}/confirm`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recurring'] });
    },
  });
}
