# Template Service — Agent Guide

## Purpose
Manages communication templates with versioning and approval workflow.

## Route Mount
Routes are mounted at `/api/v1/templates` (the gateway forwards the full path).

## Approval Workflow
Draft → Review → Approved → Active

## Key Logic
- Creating a template also creates version 1
- Variables extracted from `{{variable}}` patterns in subject + body
- Approving a version sets it as the template's activeVersionId
- Templates can be filtered by channel, status, and category

## Endpoints (all under `/api/v1/templates`)
- CRUD: `/` (list, create), `/:id` (get, update, delete)
- `POST /:id/versions` — Create new version (auto-increments)
- `GET /:id/versions` — List all versions
- `POST /:id/approve` — Approve latest version
- `POST /:id/activate` — Set template to active status
