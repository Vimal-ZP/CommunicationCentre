import { Request, Response, NextFunction } from "express";
import {
  RetryQueue,
  Message,
  AppError,
  logger,
  paginate,
  createMessageQueue,
  addToQueue,
  AuthenticatedRequest,
  ApiResponse,
  MessageStatus,
  Channel,
  QueueJobData,
} from "@ccp/shared";

export async function listRetryItems(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tenantId = req.user?.tenantId;
    if (!tenantId) throw new AppError("Unauthorized", 401);

    const { page, limit, skip, sort } = paginate(req.query);
    const filter: Record<string, unknown> = { tenantId };

    if (req.query.status) filter.status = req.query.status;
    if (req.query.channel) filter.channel = req.query.channel;

    const [items, total] = await Promise.all([
      RetryQueue.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit),
      RetryQueue.countDocuments(filter),
    ]);

    const response: ApiResponse = {
      success: true,
      data: items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
}

export async function retryMessage(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tenantId = req.user?.tenantId;
    if (!tenantId) throw new AppError("Unauthorized", 401);

    const retryItem = await RetryQueue.findOne({
      _id: req.params.id,
      tenantId,
    });

    if (!retryItem) {
      throw new AppError("Retry queue item not found", 404);
    }

    if (retryItem.status === "exhausted") {
      throw new AppError("Maximum retries exhausted for this message", 400);
    }

    const message = await Message.findById(retryItem.messageId);
    if (!message) {
      throw new AppError("Original message not found", 404);
    }

    const channel = retryItem.channel as Channel;
    const queue = createMessageQueue(channel);

    const jobData: QueueJobData = {
      messageId: message._id.toString(),
      tenantId: tenantId.toString(),
      channel,
      priority: message.priority,
      recipient: message.recipient,
      content: message.content,
      providerId: message.providerId?.toString(),
      retryCount: retryItem.retryCount + 1,
      maxRetries: retryItem.maxRetries,
    };

    await addToQueue(queue, jobData);

    retryItem.status = "retrying";
    retryItem.retryCount += 1;
    retryItem.nextRetryAt = new Date();
    await retryItem.save();

    message.status = MessageStatus.RETRY;
    message.retryCount += 1;
    await message.save();

    logger.info(`Manual retry initiated for message: ${message._id}`, { tenantId });

    const response: ApiResponse = {
      success: true,
      data: retryItem,
      message: "Message retry initiated",
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
}
