import apiClient from './client';
import { Channel } from '@/types';

export interface ConfigureChannelPayload {
  isActive: boolean;
  config?: Record<string, unknown>;
}

function transformChannel(raw: any): Channel {
  return {
    id: raw.id || raw._id,
    type: raw.type || raw.name,
    name: raw.displayName || raw.name,
    isActive: raw.isActive ?? true,
    providerCount: raw.providerCount ?? 0,
    config: raw.config || {},
  };
}

export const channelsApi = {
  list: async (): Promise<Channel[]> => {
    const { data } = await apiClient.get('/channels');
    const items = data.data || data;
    return Array.isArray(items) ? items.map(transformChannel) : [];
  },

  get: async (id: string): Promise<Channel> => {
    const { data } = await apiClient.get(`/channels/${id}`);
    return transformChannel(data.data || data);
  },

  configure: async (id: string, payload: ConfigureChannelPayload): Promise<Channel> => {
    const { data } = await apiClient.put(`/channels/${id}`, payload);
    return transformChannel(data.data || data);
  },
};
