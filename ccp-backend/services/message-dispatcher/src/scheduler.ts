import cron from 'node-cron';
import {
  Message,
  RetryQueue,
  createMessageQueue,
  addToQueue,
  logger,
  Channel,
  MessageStatus,
  MessagePriority,
  QueueJobData,
} from '@ccp/shared';
import { Queue } from '@ccp/shared';

const tasks: cron.ScheduledTask[] = [];

const queueCache = new Map<Channel, Queue<QueueJobData>>();

function getQueue(channel: Channel): Queue<QueueJobData> {
  if (!queueCache.has(channel)) {
    queueCache.set(channel, createMessageQueue(channel));
  }
  return queueCache.get(channel)!;
}

async function processScheduledMessages(): Promise<void> {
  try {
    const now = new Date();
    const dueMessages = await Message.find({
      scheduledAt: { $lte: now },
      status: MessageStatus.PENDING,
    }).limit(100);

    if (dueMessages.length === 0) return;

    logger.info(`Found ${dueMessages.length} scheduled message(s) due for delivery`);

    for (const message of dueMessages) {
      try {
        await Message.findByIdAndUpdate(message._id, {
          $set: { status: MessageStatus.QUEUED },
        });

        const jobData: QueueJobData = {
          messageId: message._id.toString(),
          tenantId: message.tenantId.toString(),
          channel: message.channel as Channel,
          priority: message.priority || MessagePriority.MEDIUM,
          recipient: message.recipient,
          content: message.content,
          providerId: message.providerId?.toString(),
          retryCount: message.retryCount,
          maxRetries: message.maxRetries,
        };

        const queue = getQueue(message.channel as Channel);
        await addToQueue(queue, jobData);

        logger.info('Scheduled message queued', { messageId: message._id.toString() });
      } catch (err: any) {
        logger.error('Failed to queue scheduled message', {
          messageId: message._id.toString(),
          error: err.message,
        });
      }
    }
  } catch (err: any) {
    logger.error('Error processing scheduled messages', { error: err.message });
  }
}

async function processRetryQueue(): Promise<void> {
  try {
    const now = new Date();
    const retryItems = await RetryQueue.find({
      nextRetryAt: { $lte: now },
      status: 'pending',
    }).limit(100);

    if (retryItems.length === 0) return;

    logger.info(`Found ${retryItems.length} retry item(s) to process`);

    for (const item of retryItems) {
      try {
        await RetryQueue.findByIdAndUpdate(item._id, {
          $set: { status: 'retrying' },
        });

        const message = await Message.findById(item.messageId);
        if (!message) {
          await RetryQueue.findByIdAndUpdate(item._id, {
            $set: { status: 'exhausted', lastError: 'Original message not found' },
          });
          continue;
        }

        if (item.retryCount >= item.maxRetries) {
          await RetryQueue.findByIdAndUpdate(item._id, {
            $set: { status: 'exhausted' },
          });
          await Message.findByIdAndUpdate(item.messageId, {
            $set: { status: MessageStatus.DLQ },
          });
          logger.warn('Retry exhausted, moved to DLQ', {
            messageId: item.messageId.toString(),
            retryCount: item.retryCount,
          });
          continue;
        }

        await Message.findByIdAndUpdate(item.messageId, {
          $set: {
            status: MessageStatus.QUEUED,
            retryCount: item.retryCount,
          },
        });

        const jobData: QueueJobData = {
          messageId: item.messageId.toString(),
          tenantId: item.tenantId.toString(),
          channel: item.channel as Channel,
          priority: message.priority || MessagePriority.MEDIUM,
          recipient: message.recipient,
          content: message.content,
          providerId: message.providerId?.toString(),
          retryCount: item.retryCount,
          maxRetries: item.maxRetries,
        };

        const queue = getQueue(item.channel as Channel);
        await addToQueue(queue, jobData);

        await RetryQueue.findByIdAndUpdate(item._id, {
          $set: { status: 'resolved' },
        });

        logger.info('Retry message re-queued', {
          messageId: item.messageId.toString(),
          retryCount: item.retryCount,
        });
      } catch (err: any) {
        await RetryQueue.findByIdAndUpdate(item._id, {
          $set: { status: 'pending', lastError: err.message },
        });
        logger.error('Failed to process retry item', {
          retryId: item._id.toString(),
          error: err.message,
        });
      }
    }
  } catch (err: any) {
    logger.error('Error processing retry queue', { error: err.message });
  }
}

async function recoverStuckMessages(): Promise<void> {
  try {
    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);

    const stuckMessages = await Message.find({
      status: MessageStatus.PROCESSING,
      updatedAt: { $lte: tenMinutesAgo },
    }).limit(50);

    if (stuckMessages.length === 0) return;

    logger.warn(`Found ${stuckMessages.length} stuck message(s) in processing state`);

    for (const message of stuckMessages) {
      try {
        const backoffMs = Math.min(
          1000 * Math.pow(2, message.retryCount),
          5 * 60 * 1000,
        );

        await RetryQueue.create({
          messageId: message._id,
          tenantId: message.tenantId,
          channel: message.channel,
          retryCount: message.retryCount + 1,
          maxRetries: message.maxRetries,
          nextRetryAt: new Date(Date.now() + backoffMs),
          lastError: 'Stuck in processing state - recovered by scheduler',
          status: 'pending',
        });

        await Message.findByIdAndUpdate(message._id, {
          $set: {
            status: MessageStatus.RETRY,
            retryCount: message.retryCount + 1,
          },
        });

        logger.info('Stuck message moved to retry queue', {
          messageId: message._id.toString(),
          retryCount: message.retryCount + 1,
        });
      } catch (err: any) {
        logger.error('Failed to recover stuck message', {
          messageId: message._id.toString(),
          error: err.message,
        });
      }
    }
  } catch (err: any) {
    logger.error('Error recovering stuck messages', { error: err.message });
  }
}

async function cleanupCompletedRetries(): Promise<void> {
  try {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const result = await RetryQueue.deleteMany({
      status: { $in: ['resolved', 'exhausted'] },
      updatedAt: { $lte: sevenDaysAgo },
    });

    if (result.deletedCount > 0) {
      logger.info(`Cleaned up ${result.deletedCount} completed retry queue item(s)`);
    }
  } catch (err: any) {
    logger.error('Error cleaning up retry queue', { error: err.message });
  }
}

export function startScheduler(): void {
  const scheduledMsgTask = cron.schedule('* * * * *', async () => {
    logger.debug('Running scheduled messages check');
    await processScheduledMessages();
  });
  tasks.push(scheduledMsgTask);

  const retryTask = cron.schedule('* * * * *', async () => {
    logger.debug('Running retry queue check');
    await processRetryQueue();
  });
  tasks.push(retryTask);

  const stuckTask = cron.schedule('*/5 * * * *', async () => {
    logger.debug('Running stuck messages recovery');
    await recoverStuckMessages();
  });
  tasks.push(stuckTask);

  const cleanupTask = cron.schedule('0 * * * *', async () => {
    logger.debug('Running retry queue cleanup');
    await cleanupCompletedRetries();
  });
  tasks.push(cleanupTask);

  logger.info('Scheduler started with 4 cron jobs', {
    scheduledMessages: 'every minute',
    retryQueue: 'every minute',
    stuckRecovery: 'every 5 minutes',
    cleanup: 'every hour',
  });
}

export function stopScheduler(): void {
  for (const task of tasks) {
    task.stop();
  }
  tasks.length = 0;
  logger.info('Scheduler stopped');
}
