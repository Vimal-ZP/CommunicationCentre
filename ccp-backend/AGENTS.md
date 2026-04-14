# CCP Backend — Agent Guide

## Architecture Overview

This is the **Communication Centre Platform (CCP)** backend — a true microservices architecture built with Express.js, TypeScript, MongoDB, and BullMQ (Redis).

## Project Structure

```
ccp-backend/
├── shared/                    # @ccp/shared — Models, middleware, config, types, queue utilities
├── services/
│   ├── api-gateway/           # Port 3000 — Reverse proxy routing to all services
│   ├── auth-service/          # Port 3001 — Azure AD auth, tenants, applications, RBAC
│   ├── communication-service/ # Port 3002 — Message sending, providers, channels, analytics, retry
│   ├── template-service/      # Port 3003 — Template CRUD, versioning, approval workflow
│   ├── event-processor/       # Port 3004 — Event-to-template mapping and dispatching
│   ├── message-dispatcher/    # Port 3005 — Cron-based scheduler for retries, scheduled messages
│   └── workers/
│       ├── email-worker/      # Port 3010 — BullMQ worker for email channel
│       ├── sms-worker/        # Port 3011 — BullMQ worker for SMS channel
│       └── push-worker/       # Port 3012 — BullMQ worker for push channel
├── docker-compose.yml         # MongoDB + Redis + admin UIs
└── scripts/mongo-init.js      # Database initialization
```

## Key Conventions

- All services import from `@ccp/shared` (npm workspace)
- Every service uses `createServiceApp(name)` for consistent Express setup
- Each service mounts routes at `/api/v1/{resource}` (gateway forwards full paths via `pathFilter`)
- Auth: `authMiddleware` for admin portal JWT, `apiKeyMiddleware` for app integration
- Dev mode: activated when Azure AD env vars are placeholders — uses custom `dev.{base64}.local` tokens
- API response format: `{ success: boolean, data?, error?, pagination? }`
- In async handlers, always use `next(error)` — never re-throw errors from catch blocks
- Message queue: BullMQ with Redis, queue names `ccp:{channel}`
- Priority queues: critical(1), high(2), medium(3), low(4)

## Database

MongoDB with collections: tenants, applications, templates, template_versions, messages, message_logs, providers, retry_queue, audit_logs, event_mappings, channels.

## Running Locally

```bash
docker-compose up -d    # Start MongoDB + Redis
npm install             # Install all workspace dependencies
npm run dev             # Start all services concurrently
```
