import apiClient from './client';
import { Message, MessageLog, PaginatedResponse } from '@/types';

export interface SendMessagePayload {
  recipient: string;
  channel: string;
  templateId?: string;
  content?: string;
  variables?: Record<string, string>;
  priority?: string;
  metadata?: Record<string, unknown>;
}

export interface BulkSendPayload {
  recipients: string[];
  channel: string;
  templateId: string;
  variables?: Record<string, string>;
  priority?: string;
}

export interface MessageFilters {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  channel?: string;
  priority?: string;
  startDate?: string;
  endDate?: string;
}

function transformPaginated(res: any): PaginatedResponse<Message> {
  return {
    data: res.data || [],
    total: res.pagination?.total || 0,
    page: res.pagination?.page || 1,
    pageSize: res.pagination?.limit || 20,
    totalPages: res.pagination?.totalPages || 0,
  };
}

export const messagesApi = {
  list: async (filters: MessageFilters = {}): Promise<PaginatedResponse<Message>> => {
    const { data } = await apiClient.get('/messages', { params: filters });
    return transformPaginated(data);
  },

  get: async (id: string): Promise<Message> => {
    const { data } = await apiClient.get(`/messages/${id}`);
    return data.data || data;
  },

  send: async (payload: SendMessagePayload): Promise<Message> => {
    const { data } = await apiClient.post('/messages/send', payload);
    return data.data || data;
  },

  bulkSend: async (payload: BulkSendPayload): Promise<{ batchId: string; count: number }> => {
    const { data } = await apiClient.post('/messages/bulk', payload);
    return data.data || data;
  },

  getLogs: async (id: string): Promise<MessageLog[]> => {
    const { data } = await apiClient.get(`/messages/${id}/logs`);
    return data.data || data;
  },

  retry: async (id: string): Promise<Message> => {
    const { data } = await apiClient.post(`/messages/${id}/retry`);
    return data.data || data;
  },
};
