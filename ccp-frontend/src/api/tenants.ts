import apiClient from './client';
import { Tenant, PaginatedResponse } from '@/types';

export interface CreateTenantPayload {
  name: string;
  slug: string;
  config?: Record<string, unknown>;
}

export interface UpdateTenantPayload extends Partial<CreateTenantPayload> {
  status?: 'active' | 'inactive';
}

// Transform backend response to frontend format
interface BackendPaginatedResponse {
  success: boolean;
  data: Tenant[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

function transformPaginatedResponse(response: BackendPaginatedResponse): PaginatedResponse<Tenant> {
  return {
    data: response.data,
    total: response.pagination.total,
    page: response.pagination.page,
    pageSize: response.pagination.limit,
    totalPages: response.pagination.totalPages,
  };
}

export const tenantsApi = {
  list: async (params: { page?: number; pageSize?: number; search?: string } = {}): Promise<PaginatedResponse<Tenant>> => {
    const { data } = await apiClient.get<BackendPaginatedResponse>('/tenants', { params });
    return transformPaginatedResponse(data);
  },

  get: async (id: string): Promise<Tenant> => {
    const { data } = await apiClient.get<{ success: boolean; data: Tenant }>(`/tenants/${id}`);
    return data.data;
  },

  create: async (payload: CreateTenantPayload): Promise<Tenant> => {
    const { data } = await apiClient.post<{ success: boolean; data: Tenant }>('/tenants', payload);
    return data.data;
  },

  update: async (id: string, payload: UpdateTenantPayload): Promise<Tenant> => {
    const { data } = await apiClient.put<{ success: boolean; data: Tenant }>(`/tenants/${id}`, payload);
    return data.data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/tenants/${id}`);
  },
};
