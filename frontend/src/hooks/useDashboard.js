import { useQuery } from '@tanstack/react-query';
import api from '../services/api';

/**
 * Fetches dashboard summary data for a given month.
 * @param {string} month - Month in YYYY-MM format.
 * @returns {{ data: object|undefined, isLoading: boolean, error: Error|null, refetch: Function }}
 */
export function useDashboard(month) {
  return useQuery({
    queryKey: ['dashboard', month],
    queryFn: async () => {
      const params = {};
      if (month) {
        params.month = month;
      }
      const response = await api.get('/api/v1/dashboard/summary', { params });
      return response.data;
    },
    enabled: !!month,
  });
}
