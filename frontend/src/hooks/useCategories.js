import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';

/**
 * Fetch all categories for the authenticated user (bare array).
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
 * Create a new category.
 * Invalidates the categories query cache on success.
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (category) => {
      const { data } = await api.post('/api/v1/categories', category);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });
}

/**
 * Update an existing category by ID.
 * Invalidates the categories query cache on success.
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useUpdateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }) => {
      const { data } = await api.put(`/api/v1/categories/${id}`, updates);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });
}

/**
 * Delete a category by ID.
 * Invalidates the categories query cache on success.
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useDeleteCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id) => {
      await api.delete(`/api/v1/categories/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });
}
