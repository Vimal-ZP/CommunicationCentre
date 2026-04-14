export enum Channel {
  EMAIL = "email",
  SMS = "sms",
  PUSH = "push",
  IN_APP = "in-app",
  SLACK = "slack",
  TEAMS = "teams",
  WEBHOOK = "webhook",
}

export enum MessagePriority {
  CRITICAL = "critical",
  HIGH = "high",
  MEDIUM = "medium",
  LOW = "low",
}

export enum MessageStatus {
  PENDING = "pending",
  QUEUED = "queued",
  PROCESSING = "processing",
  SENT = "sent",
  DELIVERED = "delivered",
  FAILED = "failed",
  RETRY = "retry",
  DLQ = "dlq",
}

export enum MessageCategory {
  TRANSACTIONAL = "transactional",
  SYSTEM_ALERT = "system_alert",
  MARKETING = "marketing",
  USER_ACTIVITY = "user_activity",
}

export enum TemplateStatus {
  DRAFT = "draft",
  REVIEW = "review",
  APPROVED = "approved",
  ACTIVE = "active",
  ARCHIVED = "archived",
}

export enum UserRole {
  ADMIN = "admin",
  DEVELOPER = "developer",
  TEMPLATE_MANAGER = "template_manager",
  VIEWER = "viewer",
}

export enum TenantStatus {
  ACTIVE = "active",
  SUSPENDED = "suspended",
  INACTIVE = "inactive",
}

export enum ProviderStatus {
  ACTIVE = "active",
  INACTIVE = "inactive",
  DEGRADED = "degraded",
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface QueueJobData {
  messageId: string;
  tenantId: string;
  channel: Channel;
  priority: MessagePriority;
  recipient: MessageRecipient;
  content: {
    subject?: string;
    body: string;
    metadata?: Record<string, unknown>;
  };
  providerId?: string;
  retryCount: number;
  maxRetries: number;
}

export interface MessageRecipient {
  to: string;
  name?: string;
  cc?: string[];
  bcc?: string[];
}

export interface SendMessageRequest {
  tenantId: string;
  applicationId: string;
  channel: Channel;
  templateId?: string;
  recipient: MessageRecipient;
  data?: Record<string, unknown>;
  priority?: MessagePriority;
  category?: MessageCategory;
  scheduledAt?: string;
  metadata?: Record<string, unknown>;
}

export interface PublishEventRequest {
  tenantId: string;
  applicationId: string;
  eventName: string;
  payload: Record<string, unknown>;
  recipient: MessageRecipient;
}

export interface AuthenticatedRequest {
  user?: {
    id: string;
    email: string;
    name: string;
    roles: UserRole[];
    tenantId: string;
  };
  apiKey?: {
    applicationId: string;
    tenantId: string;
  };
}
