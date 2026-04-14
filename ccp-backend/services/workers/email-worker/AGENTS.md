# Email Worker — Agent Guide

## Purpose
BullMQ worker consuming from the `ccp:email` queue. Processes email delivery jobs.

## Processing Flow
1. Fetch message from DB
2. Update status → PROCESSING
3. Resolve provider (specific or primary for tenant)
4. Send via provider adapter (Mock or SMTP)
5. Success → status: SENT, create MessageLog
6. Failure → status: FAILED, create MessageLog, create RetryQueue entry if retries remain

## Provider Adapters
- **MockEmailProvider**: 95% success, 100-500ms delay (dev)
- **SmtpEmailProvider**: Real SMTP via nodemailer (production)
- Factory: `getEmailProvider(config)` returns the appropriate adapter
