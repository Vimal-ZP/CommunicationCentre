import apiClient from './client';
import { RetryItem, PaginatedResponse } from '@/types';

export interface RetryFilters {
  page?: number;
  pageSize?: number;
  status?: string;
}

function transformPaginated(res: any): PaginatedResponse<RetryItem> {
  return {
    data: res.data || [],
    total: res.pagination?.total || 0,
    page: res.pagination?.page || 1,
    pageSize: res.pagination?.limit || 20,
    totalPages: res.pagination?.totalPages || 0,
  };
}

export const retryApi = {
  list: async (filters: RetryFilters = {}): Promise<PaginatedResponse<RetryItem>> => {
    const { data } = await apiClient.get('/retry-queue', { params: filters });
    return transformPaginated(data);
  },

  manualRetry: async (id: string): Promise<RetryItem> => {
    const { data } = await apiClient.post(`/retry-queue/${id}/retry`);
    return data.data || data;
  },

  bulkRetry: async (ids: string[]): Promise<{ retriedCount: number }> => {
    const { data } = await apiClient.post('/retry-queue/bulk-retry', { ids });
    return data.data || data;
  },
};
