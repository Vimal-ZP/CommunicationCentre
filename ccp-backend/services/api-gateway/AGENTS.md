# API Gateway — Agent Guide

## Purpose
Reverse proxy that routes all `/api/v1/*` requests to the appropriate microservice. No business logic here.

## Proxy Approach
Uses `http-proxy-middleware` with `pathFilter` (NOT Express mount paths). This preserves the full request URL when proxying — services receive the complete `/api/v1/*` path and must mount routes accordingly.

## Routing Map
- `/api/v1/auth|tenants|applications` → auth-service (port 3001)
- `/api/v1/communications|messages|providers|channels|analytics|retry-queue` → communication-service (port 3002)
- `/api/v1/templates` → template-service (port 3003)
- `/api/v1/events` → event-processor (port 3004)

## Rules
- Only add proxy routes, NEVER add business logic
- Rate limiting is applied here before proxying
- Use `pathFilter` arrays per target — do NOT use Express `app.use(path, proxy)` as it strips the mount path
- When adding a new service, add its proxy route and update docker-compose if needed
- All backend services must mount routes at `/api/v1/{resource}` since the full path is forwarded
