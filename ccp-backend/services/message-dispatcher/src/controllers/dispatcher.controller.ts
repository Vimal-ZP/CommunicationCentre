import { Request, Response, NextFunction } from 'express';
import {
  createMessageQueue,
  AppError,
  logger,
  Channel,
  AuthenticatedRequest,
  ApiResponse,
  QueueJobData,
} from '@ccp/shared';
import { Queue } from '@ccp/shared';

const CHANNELS = Object.values(Channel);

const queueCache = new Map<Channel, Queue<QueueJobData>>();

function getQueue(channel: Channel): Queue<QueueJobData> {
  if (!queueCache.has(channel)) {
    queueCache.set(channel, createMessageQueue(channel));
  }
  return queueCache.get(channel)!;
}

export async function getQueueStatus(
  _req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const statuses: Record<string, unknown> = {};

    for (const channel of CHANNELS) {
      try {
        const queue = getQueue(channel);
        const [waiting, active, completed, failed, delayed] = await Promise.all([
          queue.getWaitingCount(),
          queue.getActiveCount(),
          queue.getCompletedCount(),
          queue.getFailedCount(),
          queue.getDelayedCount(),
        ]);

        statuses[channel] = { waiting, active, completed, failed, delayed };
      } catch {
        statuses[channel] = { error: 'Unable to connect to queue' };
      }
    }

    const response: ApiResponse = {
      success: true,
      data: {
        queues: statuses,
        timestamp: new Date().toISOString(),
      },
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

export async function drainChannel(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { channel } = req.params;

    if (!CHANNELS.includes(channel as Channel)) {
      throw new AppError(`Invalid channel: ${channel}. Valid channels: ${CHANNELS.join(', ')}`, 400);
    }

    const queue = getQueue(channel as Channel);

    const waitingBefore = await queue.getWaitingCount();
    const delayedBefore = await queue.getDelayedCount();

    await queue.drain();

    logger.warn('Channel queue drained', {
      channel,
      drainedBy: req.user?.email || 'unknown',
      waitingBefore,
      delayedBefore,
    });

    const response: ApiResponse = {
      success: true,
      data: {
        channel,
        drained: {
          waiting: waitingBefore,
          delayed: delayedBefore,
        },
      },
      message: `Queue ccp:${channel} drained successfully`,
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}
