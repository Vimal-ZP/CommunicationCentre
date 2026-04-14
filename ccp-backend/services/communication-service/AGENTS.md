# Communication Service — Agent Guide

## Purpose
Core service for sending messages, managing providers/channels, analytics, and retry queue.

## Route Mounts
All routes are mounted at `/api/v1/{resource}` (the gateway forwards the full path):
- `/api/v1/messages` → message routes
- `/api/v1/providers` → provider routes
- `/api/v1/channels` → channel routes
- `/api/v1/analytics` → analytics routes (summary, channels, providers, volume)
- `/api/v1/retry-queue` → retry queue routes

## Message Send Flow
1. Validate request (apiKeyMiddleware)
2. Resolve template if templateId provided → render with data
3. Create Message document (status: PENDING)
4. Find primary provider for channel
5. Add to BullMQ queue → status: QUEUED
6. Return message ID

## Key Modules
- **Messages**: send, bulk, schedule, list, get
- **Providers**: CRUD, primary provider management
- **Channels**: list, configure
- **Analytics**: MongoDB aggregation (summary, per-channel, per-provider, volume by date)
- **Retry**: list retry queue items, manual retry (mounted at `/api/v1/retry-queue`)

## Analytics Endpoints
- `GET /summary` — Message counts by status
- `GET /channels` — Per-channel breakdown with status counts
- `GET /providers` — Per-provider performance with success rates
- `GET /volume` — Daily message volume time series

All analytics endpoints accept `timeRange` (or `period`) query param: `24h`, `7d`, `30d`.

## Rules
- Queue instances are cached in a Map to avoid re-creation
- Analytics uses aggregation pipelines — test with representative data
- Provider primary status: creating a new primary auto-demotes existing ones
