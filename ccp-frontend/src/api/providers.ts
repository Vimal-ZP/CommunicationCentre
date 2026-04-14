import apiClient from './client';
import { Provider, PaginatedResponse } from '@/types';

export interface CreateProviderPayload {
  name: string;
  channel: string;
  type: string;
  config: Record<string, unknown>;
  priority?: number;
}

export interface UpdateProviderPayload extends Partial<CreateProviderPayload> {
  status?: 'active' | 'inactive';
}

function transformPaginated(res: any): PaginatedResponse<Provider> {
  return {
    data: res.data || [],
    total: res.pagination?.total || 0,
    page: res.pagination?.page || 1,
    pageSize: res.pagination?.limit || 20,
    totalPages: res.pagination?.totalPages || 0,
  };
}

export const providersApi = {
  list: async (params: { page?: number; pageSize?: number; channel?: string } = {}): Promise<PaginatedResponse<Provider>> => {
    const { data } = await apiClient.get('/providers', { params });
    return transformPaginated(data);
  },

  get: async (id: string): Promise<Provider> => {
    const { data } = await apiClient.get(`/providers/${id}`);
    return data.data || data;
  },

  create: async (payload: CreateProviderPayload): Promise<Provider> => {
    const { data } = await apiClient.post('/providers', payload);
    return data.data || data;
  },

  update: async (id: string, payload: UpdateProviderPayload): Promise<Provider> => {
    const { data } = await apiClient.put(`/providers/${id}`, payload);
    return data.data || data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/providers/${id}`);
  },
};
