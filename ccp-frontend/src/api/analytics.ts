import apiClient from './client';
import { AnalyticsSummary, ChannelAnalytics, ProviderAnalytics } from '@/types';

export type TimeRange = '24h' | '7d' | '30d';

export const analyticsApi = {
  getSummary: async (timeRange: TimeRange = '7d'): Promise<AnalyticsSummary> => {
    const { data } = await apiClient.get('/analytics/summary', { params: { timeRange } });
    return data.data;
  },

  getChannelStats: async (timeRange: TimeRange = '7d'): Promise<ChannelAnalytics[]> => {
    const { data } = await apiClient.get('/analytics/channels', { params: { timeRange } });
    return data.data?.channels || [];
  },

  getProviderStats: async (timeRange: TimeRange = '7d'): Promise<ProviderAnalytics[]> => {
    const { data } = await apiClient.get('/analytics/providers', { params: { timeRange } });
    return (data.data?.providers || []).map((p: any) => ({
      providerId: p.providerId,
      providerName: p.providerName,
      channel: p.channel,
      totalSent: p.totalSent ?? p.total ?? 0,
      successRate: p.successRate ?? 0,
      avgLatency: p.avgLatency ?? 0,
    }));
  },

  getMessageVolume: async (timeRange: TimeRange = '7d'): Promise<{ date: string; count: number }[]> => {
    const { data } = await apiClient.get('/analytics/volume', { params: { timeRange } });
    return data.data || [];
  },
};
