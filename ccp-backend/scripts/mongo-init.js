db = db.getSiblingDB("ccp_dev");

db.createCollection("tenants");
db.createCollection("applications");
db.createCollection("templates");
db.createCollection("template_versions");
db.createCollection("messages");
db.createCollection("message_logs");
db.createCollection("providers");
db.createCollection("retry_queue");
db.createCollection("audit_logs");
db.createCollection("event_mappings");
db.createCollection("channels");

db.tenants.createIndex({ slug: 1 }, { unique: true });
db.applications.createIndex({ tenantId: 1, name: 1 }, { unique: true });
db.applications.createIndex({ apiKey: 1 }, { unique: true });
db.templates.createIndex({ tenantId: 1, name: 1, channel: 1 });
db.template_versions.createIndex({ templateId: 1, version: -1 });
db.messages.createIndex({ tenantId: 1, createdAt: -1 });
db.messages.createIndex({ status: 1, priority: 1 });
db.messages.createIndex({ applicationId: 1, createdAt: -1 });
db.message_logs.createIndex({ messageId: 1 });
db.message_logs.createIndex({ createdAt: -1 });
db.providers.createIndex({ tenantId: 1, channel: 1 });
db.retry_queue.createIndex({ nextRetryAt: 1, status: 1 });
db.audit_logs.createIndex({ tenantId: 1, createdAt: -1 });
db.event_mappings.createIndex({ tenantId: 1, eventName: 1 });

db.tenants.insertOne({
  name: "Default Tenant",
  slug: "default",
  status: "active",
  settings: {
    maxApplications: 10,
    maxMessagesPerDay: 100000,
    retryPolicy: { maxRetries: 3, intervals: [60, 300, 1800] },
  },
  createdAt: new Date(),
  updatedAt: new Date(),
});

db.channels.insertMany([
  { name: "email", displayName: "Email", isActive: true, createdAt: new Date() },
  { name: "sms", displayName: "SMS", isActive: true, createdAt: new Date() },
  { name: "push", displayName: "Push Notification", isActive: true, createdAt: new Date() },
  { name: "in-app", displayName: "In-App Notification", isActive: true, createdAt: new Date() },
  { name: "slack", displayName: "Slack", isActive: false, createdAt: new Date() },
  { name: "teams", displayName: "Microsoft Teams", isActive: false, createdAt: new Date() },
  { name: "webhook", displayName: "Webhook", isActive: true, createdAt: new Date() },
]);

print("CCP database initialized successfully");
