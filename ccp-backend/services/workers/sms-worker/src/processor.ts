import { Job } from '@ccp/shared';
import {
  Message,
  MessageLog,
  Provider,
  RetryQueue,
  logger,
  Channel,
  MessageStatus,
  QueueJobData,
} from '@ccp/shared';

interface SmsResult {
  success: boolean;
  externalId?: string;
  error?: string;
}

async function mockSendSms(to: string, body: string): Promise<SmsResult> {
  const delay = 50 + Math.random() * 250;
  await new Promise((resolve) => setTimeout(resolve, delay));

  const success = Math.random() < 0.95;

  if (success) {
    const externalId = `sms-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    logger.debug('Mock SMS sent', { to, bodyLength: body.length, externalId });
    return { success: true, externalId };
  }

  return { success: false, error: 'Simulated SMS delivery failure' };
}

export async function processSmsJob(job: Job<QueueJobData>): Promise<void> {
  const { messageId, tenantId, content, recipient } = job.data;
  const startTime = Date.now();

  logger.info('Processing SMS job', { jobId: job.id, messageId });

  const message = await Message.findById(messageId);
  if (!message) {
    logger.error('Message not found, skipping job', { messageId });
    return;
  }

  await Message.findByIdAndUpdate(messageId, {
    $set: { status: MessageStatus.PROCESSING },
  });

  try {
    const result = await mockSendSms(recipient.to, content.body);
    const latencyMs = Date.now() - startTime;

    if (result.success) {
      await Message.findByIdAndUpdate(messageId, {
        $set: {
          status: MessageStatus.SENT,
          sentAt: new Date(),
          externalId: result.externalId,
        },
      });

      await MessageLog.create({
        messageId,
        channel: Channel.SMS,
        status: 'sent',
        providerResponse: { provider: 'mock-sms', externalId: result.externalId },
        latencyMs,
      });

      logger.info('SMS sent successfully', { messageId, externalId: result.externalId, latencyMs });
    } else {
      throw new Error(result.error || 'SMS provider returned failure');
    }
  } catch (err: any) {
    const latencyMs = Date.now() - startTime;

    await Message.findByIdAndUpdate(messageId, {
      $set: {
        status: MessageStatus.FAILED,
        failedAt: new Date(),
        errorMessage: err.message,
      },
    });

    await MessageLog.create({
      messageId,
      channel: Channel.SMS,
      status: 'failed',
      errorMessage: err.message,
      latencyMs,
    });

    const currentRetry = job.data.retryCount || 0;
    const maxRetries = job.data.maxRetries || 3;

    if (currentRetry < maxRetries) {
      const backoffMs = Math.min(1000 * Math.pow(2, currentRetry), 5 * 60 * 1000);

      await RetryQueue.create({
        messageId,
        tenantId,
        channel: Channel.SMS,
        retryCount: currentRetry + 1,
        maxRetries,
        nextRetryAt: new Date(Date.now() + backoffMs),
        lastError: err.message,
        status: 'pending',
      });

      await Message.findByIdAndUpdate(messageId, {
        $set: { status: MessageStatus.RETRY, retryCount: currentRetry + 1 },
      });

      logger.warn('SMS failed, scheduled for retry', {
        messageId,
        retryCount: currentRetry + 1,
        maxRetries,
      });
    } else {
      await Message.findByIdAndUpdate(messageId, {
        $set: { status: MessageStatus.DLQ },
      });

      logger.error('SMS permanently failed after max retries', {
        messageId,
        error: err.message,
        latencyMs,
      });
    }
  }
}
