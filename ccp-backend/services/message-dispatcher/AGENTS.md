# Message Dispatcher — Agent Guide

## Purpose
Cron-based scheduler that handles scheduled messages, retries, stuck message recovery, and cleanup.

## Cron Jobs
1. **Every 1 min**: Process scheduled messages (scheduledAt <= now)
2. **Every 1 min**: Process retry queue items (nextRetryAt <= now)
3. **Every 5 min**: Recover stuck messages (processing > 10 min)
4. **Every 1 hour**: Clean up old retry/completed items (> 7 days)

## Endpoints
- `GET /status` — Queue counts per channel
- `POST /drain/:channel` — Emergency queue drain
