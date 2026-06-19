import { useQuery } from '@tanstack/react-query';
import api from '../services/api';

/**
 * Fetch budget alerts for a given month.
 * @param {string} month - Alert month in YYYY-MM format
 * @returns {import('@tanstack/react-query').UseQueryResult}
 */
export function useAlerts(month) {
  return useQuery({
    queryKey: ['alerts', month],
    queryFn: async () => {
      const params = { month };
      const { data } = await api.get('/api/v1/alerts', { params });
      return data;
    },
    enabled: !!month,
  });
}
