import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';

/**
 * Fetch budgets for a given month with spending progress.
 * @param {string} month - Budget month in YYYY-MM format
 * @returns {import('@tanstack/react-query').UseQueryResult}
 */
export function useBudgets(month) {
  return useQuery({
    queryKey: ['budgets', month],
    queryFn: async () => {
      const params = { month, page: 1, page_size: 100 };
      const { data } = await api.get('/api/v1/budgets', { params });
      return data;
    },
    enabled: !!month,
    keepPreviousData: true,
  });
}

/**
 * Create or update (upsert) a budget for a category and month.
 * Invalidates the budgets query cache on success.
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useCreateBudget() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (budget) => {
      const { data } = await api.post('/api/v1/budgets', budget);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
    },
  });
}
