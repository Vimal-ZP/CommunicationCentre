import apiClient from './client';
import { Application, PaginatedResponse } from '@/types';

export interface CreateApplicationPayload {
  name: string;
  description: string;
  allowedChannels: string[];
}

export interface UpdateApplicationPayload extends Partial<CreateApplicationPayload> {
  status?: 'active' | 'inactive';
}

function transformPaginated(res: any): PaginatedResponse<Application> {
  return {
    data: res.data || [],
    total: res.pagination?.total || 0,
    page: res.pagination?.page || 1,
    pageSize: res.pagination?.limit || 20,
    totalPages: res.pagination?.totalPages || 0,
  };
}

export const applicationsApi = {
  list: async (params: { page?: number; pageSize?: number; search?: string } = {}): Promise<PaginatedResponse<Application>> => {
    const { data } = await apiClient.get('/applications', { params });
    return transformPaginated(data);
  },

  get: async (id: string): Promise<Application> => {
    const { data } = await apiClient.get(`/applications/${id}`);
    return data.data || data;
  },

  create: async (payload: CreateApplicationPayload): Promise<Application & { apiSecret: string }> => {
    const { data } = await apiClient.post('/applications', payload);
    return data.data || data;
  },

  update: async (id: string, payload: UpdateApplicationPayload): Promise<Application> => {
    const { data } = await apiClient.put(`/applications/${id}`, payload);
    return data.data || data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/applications/${id}`);
  },

  regenerateKey: async (id: string): Promise<{ apiKey: string; apiSecret: string }> => {
    const { data } = await apiClient.post(`/applications/${id}/regenerate-key`);
    return data.data || data;
  },
};
