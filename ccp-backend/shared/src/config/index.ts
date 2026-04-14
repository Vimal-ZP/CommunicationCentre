import dotenv from "dotenv";
import path from "path";

// Walk up from shared/src/config/ to find the backend root .env
const backendRoot = path.resolve(__dirname, "../../..");
dotenv.config({ path: path.join(backendRoot, ".env") });
// Also try CWD for when running from backend root directly
dotenv.config();

const PLACEHOLDERS = ["your-tenant-id", "your-client-id", "your-client-secret"];

function env(key: string, fallback = ""): string {
  const val = process.env[key] || fallback;
  return PLACEHOLDERS.includes(val) ? "" : val;
}

export const config = {
  nodeEnv: process.env.NODE_ENV || "development",
  logLevel: process.env.LOG_LEVEL || "debug",

  mongodb: {
    uri: process.env.MONGODB_URI || "mongodb://localhost:27017/ccp_dev",
  },

  redis: {
    host: process.env.REDIS_HOST || "localhost",
    port: parseInt(process.env.REDIS_PORT || "6379", 10),
  },

  azureAd: {
    tenantId: env("AZURE_AD_TENANT_ID"),
    clientId: env("AZURE_AD_CLIENT_ID"),
    clientSecret: env("AZURE_AD_CLIENT_SECRET"),
    issuer:
      env("AZURE_AD_ISSUER") ||
      `https://login.microsoftonline.com/${env("AZURE_AD_TENANT_ID") || "common"}/v2.0`,
  },

  ports: {
    apiGateway: parseInt(process.env.API_GATEWAY_PORT || "3000", 10),
    authService: parseInt(process.env.AUTH_SERVICE_PORT || "3001", 10),
    communicationService: parseInt(process.env.COMMUNICATION_SERVICE_PORT || "3002", 10),
    templateService: parseInt(process.env.TEMPLATE_SERVICE_PORT || "3003", 10),
    eventProcessor: parseInt(process.env.EVENT_PROCESSOR_PORT || "3004", 10),
    messageDispatcher: parseInt(process.env.MESSAGE_DISPATCHER_PORT || "3005", 10),
    emailWorker: parseInt(process.env.EMAIL_WORKER_PORT || "3010", 10),
    smsWorker: parseInt(process.env.SMS_WORKER_PORT || "3011", 10),
    pushWorker: parseInt(process.env.PUSH_WORKER_PORT || "3012", 10),
  },

  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || "60000", 10),
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || "100", 10),
  },

  frontendUrl: process.env.FRONTEND_URL || "http://localhost:5173",
};
