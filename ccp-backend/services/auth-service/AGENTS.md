# Auth Service — Agent Guide

## Purpose
Handles authentication (Azure AD / Entra ID), tenant management, and application registration with API key generation.

## Route Mount
Routes are mounted at `/api/v1` via `routes/index.ts` which registers `/auth`, `/tenants`, `/applications` sub-routers.

## Endpoints (all under `/api/v1`)
- `POST /auth/login` — Initiate Azure AD flow (dev mode: returns JWT directly)
- `POST /auth/callback` — Handle Azure AD callback
- `GET /auth/me` — Current user profile
- CRUD: `/tenants`, `/applications`
- `POST /applications/:id/regenerate-key` — Regenerate API credentials

## Key Logic
- Dev mode bypasses Azure AD when `AZURE_AD_TENANT_ID` is empty or a placeholder value
- The frontend sends dev tokens in `dev.{base64}.local` format — the auth middleware parses these directly (NOT via jwt.decode)
- Dev tenantId must be a valid MongoDB ObjectId (defaults to `000000000000000000000001`)
- API keys auto-generated using `generateApiKey()` from @ccp/shared
- Application creation enforces tenant's `maxApplications` limit
- Tenant deletion is soft-delete (status → inactive)
