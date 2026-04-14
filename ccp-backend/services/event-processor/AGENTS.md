# Event Processor — Agent Guide

## Purpose
Maps application events (e.g., OrderCreated, UserRegistered) to templates and channels, then dispatches messages.

## Route Mount
Routes are mounted at `/api/v1/events` (the gateway forwards the full path).

## Publish Flow
1. Receive event (tenantId, eventName, payload, recipient)
2. Look up EventMapping for tenant + event
3. For each channel mapping: fetch template → render → create Message → queue

## Endpoints (all under `/api/v1/events`)
- `POST /publish` — Process an event (apiKeyMiddleware)
- CRUD: `/mappings` — Event-to-template-channel mappings (authMiddleware)
