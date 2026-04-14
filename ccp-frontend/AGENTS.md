# CCP Frontend — Agent Guide

## Architecture Overview

React 18 + TypeScript admin portal for the Communication Centre Platform. Built with Vite, Material UI v5, React Query, Redux Toolkit.

## Project Structure

```
ccp-frontend/src/
├── api/          # Axios API service files (one per resource)
├── auth/         # Auth providers (DevAuthProvider, authMode detection)
├── components/   # Reusable UI components (DataTable, StatsCard, StatusBadge, etc.)
├── config/       # MSAL auth config, MUI theme
├── hooks/        # useAuth (MSAL + Redux), useApi (React Query wrappers)
├── layouts/      # MainLayout (sidebar + AppBar + content area)
├── pages/        # One page per route (13 pages total)
├── store/        # Redux store + slices (auth, theme)
└── types/        # TypeScript interfaces for all entities
```

## Key Patterns

- **API calls**: All via `src/api/client.ts` Axios instance, auto-injects auth token
- **Data fetching**: React Query (`useQuery`/`useMutation`) via `src/hooks/useApi.ts`
- **Forms**: React Hook Form + Zod validation
- **Auth**: Azure AD via MSAL, with dev-mode fallback (DevAuthProvider)
- **Theme**: Light/dark mode via Redux slice, MUI ThemeProvider
- **Tables**: Reusable DataTable component wrapping MUI Table with pagination/sorting/search

## API Response Unwrapping

The backend returns `{ success, data, pagination? }` wrappers. All frontend API files must unwrap:
- **Paginated endpoints**: Use `transformPaginated(data)` to map `{ data, pagination: { page, limit, total, totalPages } }` → `PaginatedResponse<T>` (`{ data, page, pageSize, total, totalPages }`)
- **Single-item endpoints**: Return `data.data` (unwrap the nested `data` property)
- Already-correct reference: `src/api/tenants.ts` has `transformPaginatedResponse()`

## Dev Auth Mode

When `VITE_AZURE_CLIENT_ID` is unset or a placeholder, the app runs in dev mode:
- `src/auth/authMode.ts` detects this and sets `isDevMode = true`
- `src/auth/DevAuthProvider.tsx` provides login without Azure AD
- Dev tokens use format `dev.{base64-json}.local` (NOT valid JWTs)
- Dev tenantId must be a valid MongoDB ObjectId (`000000000000000000000001`)

## Pages

Dashboard, Templates, TemplateDetail, Applications, Messages, MessageDetail, Providers, Channels, Analytics, Tenants, EventMappings, RetryQueue, RBAC

## API Proxy

Vite proxies `/api` to `http://localhost:3000` (API Gateway).

## Running

```bash
npm install && npm run dev  # Starts on http://localhost:5173
```
