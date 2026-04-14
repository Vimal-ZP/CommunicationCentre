import mongoose, { Types } from "mongoose";
import { config, connectDatabase, logger } from "@ccp/shared";
import {
  Tenant,
  Application,
  Template,
  TemplateVersion,
  Message,
  MessageLog,
  Provider,
  ChannelConfig,
  EventMapping,
} from "@ccp/shared";
import {
  Channel,
  MessagePriority,
  MessageStatus,
  MessageCategory,
  TemplateStatus,
  ProviderStatus,
  TenantStatus,
} from "@ccp/shared";
import crypto from "crypto";

const DEV_TENANT_ID = new Types.ObjectId("000000000000000000000001");
const DEV_USER = "dev-user-001";

function oid(num: number) {
  return new Types.ObjectId(num.toString(16).padStart(24, "0"));
}

function randomDate(daysBack: number): Date {
  const now = Date.now();
  return new Date(now - Math.random() * daysBack * 24 * 60 * 60 * 1000);
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

async function seed() {
  await connectDatabase();
  logger.info("Connected to MongoDB — starting seed...");

  // ── Clear existing data ──
  await Promise.all([
    Tenant.deleteMany({}),
    Application.deleteMany({}),
    Template.deleteMany({}),
    TemplateVersion.deleteMany({}),
    Message.deleteMany({}),
    MessageLog.deleteMany({}),
    Provider.deleteMany({}),
    ChannelConfig.deleteMany({}),
    EventMapping.deleteMany({}),
  ]);
  logger.info("Cleared all collections");

  // ── 1. Tenants ──
  const tenants = await Tenant.insertMany([
    {
      _id: DEV_TENANT_ID,
      name: "Acme Corp",
      slug: "acme-corp",
      status: TenantStatus.ACTIVE,
      settings: {
        maxApplications: 10,
        maxMessagesPerDay: 100000,
        retryPolicy: { maxRetries: 3, intervals: [60, 300, 1800] },
      },
      contactEmail: "admin@acme.com",
    },
    {
      _id: oid(2),
      name: "Globex Inc",
      slug: "globex-inc",
      status: TenantStatus.ACTIVE,
      settings: {
        maxApplications: 5,
        maxMessagesPerDay: 50000,
        retryPolicy: { maxRetries: 3, intervals: [60, 300, 1800] },
      },
      contactEmail: "ops@globex.io",
    },
    {
      _id: oid(3),
      name: "Initech Labs",
      slug: "initech-labs",
      status: TenantStatus.INACTIVE,
      settings: {
        maxApplications: 3,
        maxMessagesPerDay: 10000,
        retryPolicy: { maxRetries: 2, intervals: [120, 600] },
      },
      contactEmail: "dev@initech.co",
    },
  ]);
  logger.info(`Seeded ${tenants.length} tenants`);

  // ── 2. Channel Configs ──
  const channelConfigs = await ChannelConfig.insertMany([
    { name: "email", displayName: "Email", isActive: true, description: "Send messages via SMTP email", icon: "email" },
    { name: "sms", displayName: "SMS", isActive: true, description: "Send text messages via SMS gateway", icon: "sms" },
    { name: "push", displayName: "Push Notification", isActive: true, description: "Send mobile push notifications", icon: "push" },
    { name: "in-app", displayName: "In-App", isActive: false, description: "In-app notification center", icon: "in_app" },
    { name: "slack", displayName: "Slack", isActive: false, description: "Send messages to Slack channels", icon: "slack" },
    { name: "webhook", displayName: "Webhook", isActive: true, description: "Deliver via HTTP webhook", icon: "webhook" },
  ]);
  logger.info(`Seeded ${channelConfigs.length} channel configs`);

  // ── 3. Applications ──
  const apps = await Application.insertMany([
    {
      _id: oid(101),
      tenantId: DEV_TENANT_ID,
      name: "Acme Web App",
      description: "Main customer-facing web application",
      apiKey: `ccp_${crypto.randomBytes(16).toString("hex")}`,
      apiSecret: crypto.randomBytes(32).toString("hex"),
      isActive: true,
      rateLimitPerMinute: 200,
      allowedChannels: ["email", "sms", "push"],
      createdBy: DEV_USER,
    },
    {
      _id: oid(102),
      tenantId: DEV_TENANT_ID,
      name: "Acme Mobile App",
      description: "iOS and Android mobile application",
      apiKey: `ccp_${crypto.randomBytes(16).toString("hex")}`,
      apiSecret: crypto.randomBytes(32).toString("hex"),
      isActive: true,
      rateLimitPerMinute: 150,
      allowedChannels: ["email", "push"],
      createdBy: DEV_USER,
    },
    {
      _id: oid(103),
      tenantId: oid(2),
      name: "Globex Platform",
      description: "Globex internal notification platform",
      apiKey: `ccp_${crypto.randomBytes(16).toString("hex")}`,
      apiSecret: crypto.randomBytes(32).toString("hex"),
      isActive: true,
      rateLimitPerMinute: 100,
      allowedChannels: ["email", "sms"],
      createdBy: DEV_USER,
    },
  ]);
  logger.info(`Seeded ${apps.length} applications`);

  // ── 4. Providers ──
  const providers = await Provider.insertMany([
    {
      _id: oid(201),
      tenantId: DEV_TENANT_ID,
      name: "SendGrid",
      channel: Channel.EMAIL,
      type: "smtp",
      status: ProviderStatus.ACTIVE,
      isPrimary: true,
      config: { host: "smtp.sendgrid.net", port: 587, apiKey: "SG.mock-key" },
      rateLimitPerMinute: 1000,
      priority: 1,
      successRate: 98.5,
      avgLatencyMs: 230,
    },
    {
      _id: oid(202),
      tenantId: DEV_TENANT_ID,
      name: "AWS SES",
      channel: Channel.EMAIL,
      type: "smtp",
      status: ProviderStatus.ACTIVE,
      isPrimary: false,
      config: { host: "email-smtp.us-east-1.amazonaws.com", port: 587, region: "us-east-1" },
      rateLimitPerMinute: 500,
      priority: 2,
      successRate: 99.1,
      avgLatencyMs: 180,
    },
    {
      _id: oid(203),
      tenantId: DEV_TENANT_ID,
      name: "Twilio SMS",
      channel: Channel.SMS,
      type: "api",
      status: ProviderStatus.ACTIVE,
      isPrimary: true,
      config: { accountSid: "AC_mock", authToken: "mock-token", fromNumber: "+15551234567" },
      rateLimitPerMinute: 300,
      priority: 1,
      successRate: 96.2,
      avgLatencyMs: 450,
    },
    {
      _id: oid(204),
      tenantId: DEV_TENANT_ID,
      name: "Firebase FCM",
      channel: Channel.PUSH,
      type: "api",
      status: ProviderStatus.ACTIVE,
      isPrimary: true,
      config: { projectId: "acme-firebase", serviceAccountKey: "mock-key" },
      rateLimitPerMinute: 2000,
      priority: 1,
      successRate: 94.8,
      avgLatencyMs: 120,
    },
    {
      _id: oid(205),
      tenantId: oid(2),
      name: "Mailgun",
      channel: Channel.EMAIL,
      type: "api",
      status: ProviderStatus.ACTIVE,
      isPrimary: true,
      config: { domain: "mg.globex.io", apiKey: "key-mock" },
      rateLimitPerMinute: 800,
      priority: 1,
      successRate: 97.3,
      avgLatencyMs: 260,
    },
  ]);
  logger.info(`Seeded ${providers.length} providers`);

  // ── 5. Templates + Versions ──
  const templateDefs = [
    {
      _id: oid(301),
      name: "Welcome Email",
      description: "Sent to new users upon registration",
      channel: Channel.EMAIL,
      category: "onboarding",
      status: TemplateStatus.ACTIVE,
      tags: ["welcome", "onboarding"],
      subject: "Welcome to {{companyName}}, {{userName}}!",
      body: "<h1>Welcome, {{userName}}!</h1><p>Thank you for joining {{companyName}}. Your account has been created successfully.</p><p>Get started by visiting your <a href='{{dashboardUrl}}'>dashboard</a>.</p>",
      variables: ["companyName", "userName", "dashboardUrl"],
    },
    {
      _id: oid(302),
      name: "Password Reset",
      description: "Password reset link for user accounts",
      channel: Channel.EMAIL,
      category: "security",
      status: TemplateStatus.ACTIVE,
      tags: ["security", "password"],
      subject: "Reset your password — {{companyName}}",
      body: "<h2>Password Reset Request</h2><p>Hi {{userName}},</p><p>Click the link below to reset your password:</p><a href='{{resetUrl}}'>Reset Password</a><p>This link expires in {{expiryMinutes}} minutes.</p>",
      variables: ["companyName", "userName", "resetUrl", "expiryMinutes"],
    },
    {
      _id: oid(303),
      name: "Order Confirmation",
      description: "Sent when a customer places an order",
      channel: Channel.EMAIL,
      category: "transactional",
      status: TemplateStatus.ACTIVE,
      tags: ["order", "transactional"],
      subject: "Order #{{orderId}} Confirmed",
      body: "<h2>Order Confirmed!</h2><p>Hi {{userName}},</p><p>Your order <strong>#{{orderId}}</strong> totaling <strong>{{orderTotal}}</strong> has been confirmed.</p><p>Estimated delivery: {{deliveryDate}}</p>",
      variables: ["userName", "orderId", "orderTotal", "deliveryDate"],
    },
    {
      _id: oid(304),
      name: "OTP Verification",
      description: "SMS one-time password for 2FA",
      channel: Channel.SMS,
      category: "security",
      status: TemplateStatus.ACTIVE,
      tags: ["otp", "security", "sms"],
      subject: "",
      body: "Your {{companyName}} verification code is: {{otpCode}}. Valid for {{expiryMinutes}} minutes. Do not share this code.",
      variables: ["companyName", "otpCode", "expiryMinutes"],
    },
    {
      _id: oid(305),
      name: "Shipping Update",
      description: "Push notification for shipping status changes",
      channel: Channel.PUSH,
      category: "transactional",
      status: TemplateStatus.DRAFT,
      tags: ["shipping", "push"],
      subject: "Shipping Update for Order #{{orderId}}",
      body: "Your order #{{orderId}} is now {{shippingStatus}}. Track at: {{trackingUrl}}",
      variables: ["orderId", "shippingStatus", "trackingUrl"],
    },
    {
      _id: oid(306),
      name: "Weekly Digest",
      description: "Weekly summary email for users",
      channel: Channel.EMAIL,
      category: "marketing",
      status: TemplateStatus.ACTIVE,
      tags: ["marketing", "digest"],
      subject: "Your Weekly Summary — {{companyName}}",
      body: "<h2>Hey {{userName}}, here's your weekly summary</h2><p>Messages sent: {{messageCount}}</p><p>Active templates: {{templateCount}}</p><p>Delivery rate: {{deliveryRate}}%</p>",
      variables: ["companyName", "userName", "messageCount", "templateCount", "deliveryRate"],
    },
  ];

  const createdTemplates = [];
  const createdVersions = [];

  for (const def of templateDefs) {
    const template = await Template.create({
      _id: def._id,
      tenantId: DEV_TENANT_ID,
      name: def.name,
      description: def.description,
      channel: def.channel,
      category: def.category,
      status: def.status,
      tags: def.tags,
      createdBy: DEV_USER,
      updatedBy: DEV_USER,
    });

    const version = await TemplateVersion.create({
      templateId: template._id,
      version: 1,
      subject: def.subject || undefined,
      body: def.body,
      variables: def.variables,
      status: def.status === TemplateStatus.ACTIVE ? TemplateStatus.APPROVED : TemplateStatus.DRAFT,
      approvedBy: def.status === TemplateStatus.ACTIVE ? DEV_USER : undefined,
      approvedAt: def.status === TemplateStatus.ACTIVE ? new Date() : undefined,
      changelog: "Initial version",
      createdBy: DEV_USER,
    });

    template.activeVersionId = version._id as Types.ObjectId;
    await template.save();

    createdTemplates.push(template);
    createdVersions.push(version);
  }
  logger.info(`Seeded ${createdTemplates.length} templates with versions`);

  // ── 6. Event Mappings ──
  const eventMappings = await EventMapping.insertMany([
    {
      tenantId: DEV_TENANT_ID,
      eventName: "UserRegistered",
      description: "Triggered when a new user signs up",
      isActive: true,
      mappings: [
        { channel: Channel.EMAIL, templateId: oid(301), priority: "high" },
      ],
      createdBy: DEV_USER,
    },
    {
      tenantId: DEV_TENANT_ID,
      eventName: "PasswordResetRequested",
      description: "Triggered when user requests password reset",
      isActive: true,
      mappings: [
        { channel: Channel.EMAIL, templateId: oid(302), priority: "critical" },
      ],
      createdBy: DEV_USER,
    },
    {
      tenantId: DEV_TENANT_ID,
      eventName: "OrderPlaced",
      description: "Triggered when a customer places an order",
      isActive: true,
      mappings: [
        { channel: Channel.EMAIL, templateId: oid(303), priority: "high" },
        { channel: Channel.PUSH, templateId: oid(305), priority: "medium" },
      ],
      createdBy: DEV_USER,
    },
    {
      tenantId: DEV_TENANT_ID,
      eventName: "OTPRequested",
      description: "Triggered when 2FA OTP is needed",
      isActive: true,
      mappings: [
        { channel: Channel.SMS, templateId: oid(304), priority: "critical" },
      ],
      createdBy: DEV_USER,
    },
  ]);
  logger.info(`Seeded ${eventMappings.length} event mappings`);

  // ── 7. Messages (spread over last 7 days) ──
  const statuses = [
    MessageStatus.DELIVERED,
    MessageStatus.DELIVERED,
    MessageStatus.DELIVERED,
    MessageStatus.DELIVERED,
    MessageStatus.SENT,
    MessageStatus.SENT,
    MessageStatus.FAILED,
    MessageStatus.PENDING,
    MessageStatus.QUEUED,
    MessageStatus.RETRY,
  ];
  const channels = [Channel.EMAIL, Channel.EMAIL, Channel.EMAIL, Channel.SMS, Channel.PUSH];
  const priorities = [MessagePriority.MEDIUM, MessagePriority.HIGH, MessagePriority.LOW, MessagePriority.CRITICAL];
  const categories = [MessageCategory.TRANSACTIONAL, MessageCategory.SYSTEM_ALERT, MessageCategory.MARKETING, MessageCategory.USER_ACTIVITY];

  const recipients = [
    { to: "alice@example.com", name: "Alice Johnson" },
    { to: "bob@example.com", name: "Bob Smith" },
    { to: "charlie@example.com", name: "Charlie Brown" },
    { to: "diana@example.com", name: "Diana Prince" },
    { to: "eve@example.com", name: "Eve Williams" },
    { to: "+15559876543", name: "Frank Miller" },
    { to: "+15551112222", name: "Grace Lee" },
    { to: "henry@example.com", name: "Henry Davis" },
    { to: "iris@example.com", name: "Iris Chen" },
    { to: "jack@example.com", name: "Jack Wilson" },
  ];

  const messageDocs = [];
  for (let i = 0; i < 75; i++) {
    const status = pick(statuses);
    const channel = pick(channels);
    const createdAt = randomDate(7);
    const providerId = channel === Channel.EMAIL
      ? pick([oid(201), oid(202)])
      : channel === Channel.SMS
        ? oid(203)
        : oid(204);

    const msg: Record<string, unknown> = {
      tenantId: DEV_TENANT_ID,
      applicationId: pick([oid(101), oid(102)]),
      channel,
      priority: pick(priorities),
      category: pick(categories),
      status,
      recipient: pick(recipients),
      content: {
        subject: channel === Channel.EMAIL ? "Notification from Acme Corp" : undefined,
        body: `This is a sample ${channel} message #${i + 1}`,
      },
      providerId,
      retryCount: status === MessageStatus.RETRY ? Math.floor(Math.random() * 3) + 1 : 0,
      maxRetries: 3,
      createdAt,
      updatedAt: createdAt,
    };

    if (status === MessageStatus.SENT || status === MessageStatus.DELIVERED) {
      msg.sentAt = new Date(createdAt.getTime() + Math.random() * 5000);
    }
    if (status === MessageStatus.DELIVERED) {
      msg.deliveredAt = new Date((msg.sentAt as Date).getTime() + Math.random() * 10000);
    }
    if (status === MessageStatus.FAILED) {
      msg.failedAt = new Date(createdAt.getTime() + Math.random() * 3000);
      msg.errorMessage = pick([
        "Connection timeout to provider",
        "Invalid recipient address",
        "Rate limit exceeded",
        "Provider returned 503",
      ]);
    }

    messageDocs.push(msg);
  }

  const messages = await Message.insertMany(messageDocs);
  logger.info(`Seeded ${messages.length} messages`);

  // ── 8. Message Logs ──
  const logDocs = [];
  for (const msg of messages) {
    logDocs.push({
      messageId: msg._id,
      providerId: msg.providerId,
      channel: msg.channel,
      status: msg.status,
      latencyMs: Math.floor(Math.random() * 500) + 50,
      errorMessage: msg.status === MessageStatus.FAILED ? msg.errorMessage : undefined,
      createdAt: msg.updatedAt,
    });
  }
  const logs = await MessageLog.insertMany(logDocs);
  logger.info(`Seeded ${logs.length} message logs`);

  // ── 9. Retry Queue (from failed messages) ──
  const failedMsgs = messages.filter((m) => m.status === MessageStatus.FAILED || m.status === MessageStatus.RETRY);
  const retryDocs = failedMsgs.slice(0, 8).map((msg) => ({
    messageId: msg._id,
    tenantId: DEV_TENANT_ID,
    channel: msg.channel,
    retryCount: msg.retryCount || 1,
    maxRetries: 3,
    nextRetryAt: new Date(Date.now() + Math.random() * 3600000),
    lastError: msg.errorMessage || "Delivery failed",
    status: msg.retryCount >= 3 ? "exhausted" as const : "pending" as const,
  }));

  if (retryDocs.length > 0) {
    const { default: RetryQueueModel } = await import("@ccp/shared").then((m) => ({ default: m.RetryQueue }));
    const retries = await RetryQueueModel.insertMany(retryDocs);
    logger.info(`Seeded ${retries.length} retry queue items`);
  }

  // ── Summary ──
  logger.info("Seed complete!", {
    tenants: tenants.length,
    channelConfigs: channelConfigs.length,
    applications: apps.length,
    providers: providers.length,
    templates: createdTemplates.length,
    templateVersions: createdVersions.length,
    eventMappings: eventMappings.length,
    messages: messages.length,
    messageLogs: logs.length,
    retryQueueItems: retryDocs.length,
  });

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  logger.error("Seed failed:", { error: err.message, stack: err.stack });
  process.exit(1);
});
