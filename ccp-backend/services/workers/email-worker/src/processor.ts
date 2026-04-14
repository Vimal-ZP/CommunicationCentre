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
import { getEmailProvider } from './providers/email-provider';

export async function processEmailJob(job: Job<QueueJobData>): Promise<void> {
  const { messageId, tenantId, content, recipient } = job.data;
  const startTime = Date.now();

  logger.info('Processing email job', { jobId: job.id, messageId });

  const message = await Message.findById(messageId);
  if (!message) {
    logger.error('Message not found, skipping job', { messageId });
    return;
  }

  await Message.findByIdAndUpdate(messageId, {
    $set: { status: MessageStatus.PROCESSING },
  });

  try {
    let provider;
    if (job.data.providerId) {
      provider = await Provider.findById(job.data.providerId);
    }
    if (!provider) {
      provider = await Provider.findOne({
        tenantId,
        channel: Channel.EMAIL,
        isPrimary: true,
        status: 'active',
      });
    }

    const emailProvider = getEmailProvider(provider?.config || {});

    const result = await emailProvider.send({
      to: recipient.to,
      name: recipient.name,
      cc: recipient.cc,
      bcc: recipient.bcc,
      subject: content.subject || '(No Subject)',
      body: content.body,
    });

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
        providerId: provider?._id,
        channel: Channel.EMAIL,
        status: 'sent',
        providerResponse: result.response,
        latencyMs,
      });

      logger.info('Email sent successfully', {
        messageId,
        externalId: result.externalId,
        latencyMs,
      });
    } else {
      throw new Error(result.error || 'Provider returned failure');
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
      channel: Channel.EMAIL,
      status: 'failed',
      errorMessage: err.message,
      latencyMs,
    });

    const currentRetry = job.data.retryCount || 0;
    const maxRetries = job.data.maxRetries || 3;

    if (currentRetry < maxRetries) {
      const backoffMs = Math.min(
        1000 * Math.pow(2, currentRetry),
        5 * 60 * 1000,
      );

      await RetryQueue.create({
        messageId,
        tenantId,
        channel: Channel.EMAIL,
        retryCount: currentRetry + 1,
        maxRetries,
        nextRetryAt: new Date(Date.now() + backoffMs),
        lastError: err.message,
        status: 'pending',
      });

      await Message.findByIdAndUpdate(messageId, {
        $set: {
          status: MessageStatus.RETRY,
          retryCount: currentRetry + 1,
        },
      });

      logger.warn('Email failed, scheduled for retry', {
        messageId,
        retryCount: currentRetry + 1,
        maxRetries,
        nextRetryMs: backoffMs,
      });
    } else {
      await Message.findByIdAndUpdate(messageId, {
        $set: { status: MessageStatus.DLQ },
      });

      logger.error('Email permanently failed after max retries', {
        messageId,
        retryCount: currentRetry,
        error: err.message,
        latencyMs,
      });
    }
  }
}
