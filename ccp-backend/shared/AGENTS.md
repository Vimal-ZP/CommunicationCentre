# Shared Package (@ccp/shared) — Agent Guide

## Purpose

Shared code consumed by all CCP microservices. Changes here affect ALL services — ts-node-dev restarts every service on save.

## Exports

- **Models**: Mongoose schemas for all 11 collections (Tenant, Application, Template, TemplateVersion, Message, MessageLog, Provider, RetryQueue, AuditLog, EventMapping, ChannelConfig)
- **Middleware**: errorHandler, AppError, authMiddleware, apiKeyMiddleware, requestLogger, rateLimiter, validateRequest
- **Config**: Centralized configuration from environment variables (with placeholder detection)
- **Utils**: logger (Winston), connectDatabase, createServiceApp, generateApiKey, renderTemplate, paginate
- **Types**: All TypeScript enums and interfaces (Channel, MessagePriority, MessageStatus, etc.)
- **Queue**: BullMQ helpers (createMessageQueue, addToQueue, createChannelWorker)

## Config — Placeholder Handling

The `env()` helper in `config/index.ts` strips known placeholder values (`your-tenant-id`, `your-client-id`, `your-client-secret`) and treats them as empty strings. This ensures dev-mode bypasses activate correctly even with .env.example-style placeholders.

## Auth Middleware — Dev Mode

When `NODE_ENV=development` and `azureAd.tenantId` is empty (or placeholder):
- Parses custom dev tokens in `dev.{base64-json}.local` format (sent by frontend DevAuthProvider)
- Falls back to `jwt.decode()` for standard JWT tokens
- Validates `tenantId` is a valid MongoDB ObjectId (24-char hex); defaults to `000000000000000000000001`
- Errors are always passed via `next(error)`, never re-thrown (Express 4 doesn't catch async rejections)

## Rules

- Never add service-specific logic here — only shared concerns
- All model changes require checking downstream impact in every service
- Keep types strict — avoid `any`
- Test template renderer changes with edge cases (nested vars, missing data)
- In async middleware, always use `next(error)` — never `throw` from catch blocks
