import { Job } from '@ccp/shared';
import {
  Message,
  MessageLog,
  RetryQueue,
  logger,
  Channel,
  MessageStatus,
  QueueJobData,
} from '@ccp/shared';

interface PushResult {
  success: boolean;
  externalId?: string;
  error?: string;
}

async function mockSendPush(
  deviceToken: string,
  title: string,
  body: string,
): Promise<PushResult> {
  const delay = 30 + Math.random() * 200;
  await new Promise((resolve) => setTimeout(resolve, delay));

  const success = Math.random() < 0.95;

  if (success) {
    const externalId = `push-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    logger.debug('Mock push notification sent', {
      deviceToken,
      title,
      bodyLength: body.length,
      externalId,
    });
    return { success: true, externalId };
  }

  return { success: false, error: 'Simulated push notification delivery failure' };
}

export async function processPushJob(job: Job<QueueJobData>): Promise<void> {
  const { messageId, tenantId, content, recipient } = job.data;
  const startTime = Date.now();

  logger.info('Processing push notification job', { jobId: job.id, messageId });

  const message = await Message.findById(messageId);
  if (!message) {
    logger.error('Message not found, skipping job', { messageId });
    return;
  }

  await Message.findByIdAndUpdate(messageId, {
    $set: { status: MessageStatus.PROCESSING },
  });

  try {
    const result = await mockSendPush(
      recipient.to,
      content.subject || 'Notification',
      content.body,
    );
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
        channel: Channel.PUSH,
        status: 'sent',
        providerResponse: { provider: 'mock-push', externalId: result.externalId },
        latencyMs,
      });

      logger.info('Push notification sent successfully', {
        messageId,
        externalId: result.externalId,
        latencyMs,
      });
    } else {
      throw new Error(result.error || 'Push provider returned failure');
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
      channel: Channel.PUSH,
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
        channel: Channel.PUSH,
        retryCount: currentRetry + 1,
        maxRetries,
        nextRetryAt: new Date(Date.now() + backoffMs),
        lastError: err.message,
        status: 'pending',
      });

      await Message.findByIdAndUpdate(messageId, {
        $set: { status: MessageStatus.RETRY, retryCount: currentRetry + 1 },
      });

      logger.warn('Push notification failed, scheduled for retry', {
        messageId,
        retryCount: currentRetry + 1,
        maxRetries,
      });
    } else {
      await Message.findByIdAndUpdate(messageId, {
        $set: { status: MessageStatus.DLQ },
      });

      logger.error('Push notification permanently failed after max retries', {
        messageId,
        error: err.message,
        latencyMs,
      });
    }
  }
}
