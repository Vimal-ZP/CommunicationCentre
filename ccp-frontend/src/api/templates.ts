import apiClient from './client';
import { Template, TemplateVersion, PaginatedResponse } from '@/types';

export interface CreateTemplatePayload {
  name: string;
  channel: string;
  category: string;
  content: string;
  variables: string[];
  metadata?: Record<string, unknown>;
}

export interface UpdateTemplatePayload extends Partial<CreateTemplatePayload> {}

export interface TemplateFilters {
  page?: number;
  pageSize?: number;
  search?: string;
  channel?: string;
  status?: string;
}

function transformPaginated(res: any): PaginatedResponse<Template> {
  return {
    data: res.data || [],
    total: res.pagination?.total || 0,
    page: res.pagination?.page || 1,
    pageSize: res.pagination?.limit || 20,
    totalPages: res.pagination?.totalPages || 0,
  };
}

export const templatesApi = {
  list: async (filters: TemplateFilters = {}): Promise<PaginatedResponse<Template>> => {
    const { data } = await apiClient.get('/templates', { params: filters });
    return transformPaginated(data);
  },

  get: async (id: string): Promise<Template> => {
    const { data } = await apiClient.get(`/templates/${id}`);
    return data.data || data;
  },

  create: async (payload: CreateTemplatePayload): Promise<Template> => {
    const { data } = await apiClient.post('/templates', payload);
    return data.data || data;
  },

  update: async (id: string, payload: UpdateTemplatePayload): Promise<Template> => {
    const { data } = await apiClient.put(`/templates/${id}`, payload);
    return data.data || data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/templates/${id}`);
  },

  getVersions: async (id: string): Promise<TemplateVersion[]> => {
    const { data } = await apiClient.get(`/templates/${id}/versions`);
    return data.data || data;
  },

  createVersion: async (id: string, payload: { content: string; variables: string[] }): Promise<TemplateVersion> => {
    const { data } = await apiClient.post(`/templates/${id}/versions`, payload);
    return data.data || data;
  },

  approveVersion: async (templateId: string, versionId: string): Promise<TemplateVersion> => {
    const { data } = await apiClient.post(`/templates/${templateId}/versions/${versionId}/approve`);
    return data.data || data;
  },
};
