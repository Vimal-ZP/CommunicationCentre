import { Queue, Worker, Job, QueueEvents } from "bullmq";
import { config } from "../config";
import { logger } from "../utils/logger";
import { Channel, MessagePriority, QueueJobData } from "../types";

const connection = {
  host: config.redis.host,
  port: config.redis.port,
};

const PRIORITY_MAP: Record<MessagePriority, number> = {
  [MessagePriority.CRITICAL]: 1,
  [MessagePriority.HIGH]: 2,
  [MessagePriority.MEDIUM]: 3,
  [MessagePriority.LOW]: 4,
};

export function createMessageQueue(channel: Channel): Queue<QueueJobData> {
  const queue = new Queue<QueueJobData>(`ccp:${channel}`, {
    connection,
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: "custom" },
      removeOnComplete: { count: 1000 },
      removeOnFail: { count: 5000 },
    },
  });

  logger.info(`Message queue created: ccp:${channel}`);
  return queue;
}

export function createChannelWorker(
  channel: Channel,
  processor: (job: Job<QueueJobData>) => Promise<void>,
  concurrency = 5
): Worker<QueueJobData> {
  const worker = new Worker<QueueJobData>(`ccp:${channel}`, processor, {
    connection,
    concurrency,
    limiter: { max: 100, duration: 60000 },
  });

  worker.on("completed", (job) => {
    logger.info(`Job completed: ${job.id} on channel ${channel}`);
  });

  worker.on("failed", (job, err) => {
    logger.error(`Job failed: ${job?.id} on channel ${channel}`, { error: err.message });
  });

  worker.on("error", (err) => {
    logger.error(`Worker error on channel ${channel}:`, { error: err.message });
  });

  return worker;
}

export async function addToQueue(
  queue: Queue<QueueJobData>,
  data: QueueJobData
): Promise<string> {
  const job = await queue.add(`msg:${data.messageId}`, data, {
    priority: PRIORITY_MAP[data.priority] || 3,
    delay: 0,
  });
  return job.id!;
}

export function createQueueEvents(channel: Channel): QueueEvents {
  return new QueueEvents(`ccp:${channel}`, { connection });
}

export { Queue, Worker, Job, QueueEvents } from "bullmq";
