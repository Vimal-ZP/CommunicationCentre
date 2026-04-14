export interface User {
  id: string;
  email: string;
  name: string;
  roles: string[];
  tenantId: string;
}

export interface Template {
  id: string;
  name: string;
  channel: ChannelType;
  status: TemplateStatus;
  category: string;
  content: string;
  variables: string[];
  metadata: Record<string, unknown>;
  currentVersion: number;
  tenantId: string;
  createdAt: string;
  updatedAt: string;
}

export interface TemplateVersion {
  id: string;
  templateId: string;
  version: number;
  content: string;
  variables: string[];
  status: TemplateStatus;
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
}

export interface Application {
  id: string;
  name: string;
  description: string;
  apiKey: string;
  apiSecret?: string;
  allowedChannels: ChannelType[];
  status: 'active' | 'inactive';
  tenantId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: string;
  recipient: string;
  channel: ChannelType;
  templateId?: string;
  content: string;
  status: MessageStatus;
  priority: Priority;
  metadata: Record<string, unknown>;
  applicationId: string;
  tenantId: string;
  createdAt: string;
  updatedAt: string;
}

export interface MessageLog {
  id: string;
  messageId: string;
  status: MessageStatus;
  providerId: string;
  providerResponse?: string;
  timestamp: string;
}

export interface Provider {
  id: string;
  name: string;
  channel: ChannelType;
  type: string;
  status: 'active' | 'inactive';
  config: Record<string, unknown>;
  priority: number;
  successRate: number;
  tenantId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Channel {
  id: string;
  type: ChannelType;
  name: string;
  isActive: boolean;
  providerCount: number;
  config: Record<string, unknown>;
}

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  status: 'active' | 'inactive';
  config: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface EventMapping {
  id: string;
  eventName: string;
  description: string;
  channelMappings: ChannelTemplateMapping[];
  isActive: boolean;
  tenantId: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChannelTemplateMapping {
  channel: ChannelType;
  templateId: string;
  templateName?: string;
}

export interface RetryItem {
  id: string;
  messageId: string;
  recipient: string;
  channel: ChannelType;
  retryCount: number;
  maxRetries: number;
  nextRetryAt: string;
  status: 'pending' | 'retrying' | 'exhausted';
  lastError: string;
  createdAt: string;
}

export interface Role {
  id: string;
  name: string;
  description: string;
  permissions: string[];
}

export interface AnalyticsSummary {
  totalMessages24h: number;
  deliveryRate: number;
  activeTemplates: number;
  activeProviders: number;
  messagesOverTime: { date: string; count: number }[];
  channelDistribution: { channel: string; count: number }[];
  recentMessages: Message[];
}

export interface ChannelAnalytics {
  channel: string;
  sent: number;
  delivered: number;
  failed: number;
  pending: number;
}

export interface ProviderAnalytics {
  providerId: string;
  providerName: string;
  channel: string;
  totalSent: number;
  successRate: number;
  avgLatency: number;
}

export type ChannelType = 'email' | 'sms' | 'push' | 'whatsapp' | 'in_app' | 'webhook';
export type TemplateStatus = 'draft' | 'in_review' | 'approved' | 'rejected' | 'archived';
export type MessageStatus = 'queued' | 'processing' | 'sent' | 'delivered' | 'failed' | 'bounced';
export type Priority = 'low' | 'normal' | 'high' | 'critical';

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ApiError {
  message: string;
  code: string;
  details?: Record<string, unknown>;
}
