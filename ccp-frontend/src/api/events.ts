import apiClient from './client';
import { EventMapping, PaginatedResponse, ChannelTemplateMapping } from '@/types';

export interface CreateEventMappingPayload {
  eventName: string;
  description: string;
  channelMappings: ChannelTemplateMapping[];
  isActive?: boolean;
}

export interface UpdateEventMappingPayload extends Partial<CreateEventMappingPayload> {}

export interface PublishEventPayload {
  eventName: string;
  recipient: string;
  variables: Record<string, string>;
  metadata?: Record<string, unknown>;
}

function transformMapping(raw: any): EventMapping {
  return {
    ...raw,
    channelMappings: (raw.mappings || raw.channelMappings || []).map((m: any) => ({
      channel: m.channel,
      templateId: m.templateId,
      templateName: m.templateName,
    })),
  };
}

function transformPaginated(res: any): PaginatedResponse<EventMapping> {
  return {
    data: (res.data || []).map(transformMapping),
    total: res.pagination?.total || 0,
    page: res.pagination?.page || 1,
    pageSize: res.pagination?.limit || 20,
    totalPages: res.pagination?.totalPages || 0,
  };
}

export const eventsApi = {
  listMappings: async (params: { page?: number; pageSize?: number; search?: string } = {}): Promise<PaginatedResponse<EventMapping>> => {
    const { data } = await apiClient.get('/events/mappings', { params });
    return transformPaginated(data);
  },

  getMapping: async (id: string): Promise<EventMapping> => {
    const { data } = await apiClient.get(`/events/mappings/${id}`);
    return transformMapping(data.data || data);
  },

  createMapping: async (payload: CreateEventMappingPayload): Promise<EventMapping> => {
    const { data } = await apiClient.post('/events/mappings', payload);
    return transformMapping(data.data || data);
  },

  updateMapping: async (id: string, payload: UpdateEventMappingPayload): Promise<EventMapping> => {
    const { data } = await apiClient.put(`/events/mappings/${id}`, payload);
    return transformMapping(data.data || data);
  },

  deleteMapping: async (id: string): Promise<void> => {
    await apiClient.delete(`/events/mappings/${id}`);
  },

  publish: async (payload: PublishEventPayload): Promise<{ messageIds: string[] }> => {
    const { data } = await apiClient.post('/events/publish', payload);
    return data.data || data;
  },
};
