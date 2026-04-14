import { Request, Response, NextFunction } from "express";
import {
  Message,
  TemplateVersion,
  Template,
  Provider,
  MessageLog,
  AppError,
  logger,
  renderTemplate,
  paginate,
  createMessageQueue,
  addToQueue,
  AuthenticatedRequest,
  SendMessageRequest,
  MessageStatus,
  MessagePriority,
  MessageCategory,
  Channel,
  QueueJobData,
  ApiResponse,
} from "@ccp/shared";
import { Queue } from "bullmq";

const queueCache = new Map<Channel, Queue<QueueJobData>>();

function getQueue(channel: Channel): Queue<QueueJobData> {
  let queue = queueCache.get(channel);
  if (!queue) {
    queue = createMessageQueue(channel);
    queueCache.set(channel, queue);
  }
  return queue;
}

export async function sendMessage(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = req.body as SendMessageRequest;
    const tenantId = req.apiKey?.tenantId || body.tenantId;
    const applicationId = req.apiKey?.applicationId || body.applicationId;

    if (!tenantId || !applicationId) {
      throw new AppError("tenantId and applicationId are required", 400);
    }
    if (!body.channel || !Object.values(Channel).includes(body.channel)) {
      throw new AppError("Valid channel is required", 400);
    }
    if (!body.recipient?.to) {
      throw new AppError("recipient.to is required", 400);
    }

    let content: { subject?: string; body: string; metadata?: Record<string, unknown> };

    if (body.templateId) {
      const template = await Template.findById(body.templateId);
      if (!template) {
        throw new AppError("Template not found", 404);
      }
      if (!template.activeVersionId) {
        throw new AppError("Template has no active version", 400);
      }

      const version = await TemplateVersion.findById(template.activeVersionId);
      if (!version) {
        throw new AppError("Active template version not found", 404);
      }

      const renderedBody = renderTemplate(version.body, body.data || {});
      const renderedSubject = version.subject
        ? renderTemplate(version.subject, body.data || {})
        : undefined;

      content = {
        subject: renderedSubject,
        body: renderedBody,
        metadata: body.metadata,
      };
    } else if (req.body.content?.body) {
      content = {
        subject: req.body.content.subject,
        body: req.body.content.body,
        metadata: body.metadata,
      };
    } else {
      throw new AppError("Either templateId or content.body is required", 400);
    }

    const provider = await Provider.findOne({
      tenantId,
      channel: body.channel,
      isPrimary: true,
      status: "active",
    });

    const message = await Message.create({
      tenantId,
      applicationId,
      channel: body.channel,
      priority: body.priority || MessagePriority.MEDIUM,
      category: body.category || MessageCategory.TRANSACTIONAL,
      status: MessageStatus.PENDING,
      templateId: body.templateId,
      templateVersionId: body.templateId
        ? (await Template.findById(body.templateId))?.activeVersionId
        : undefined,
      recipient: body.recipient,
      content,
      providerId: provider?._id,
      scheduledAt: body.scheduledAt ? new Date(body.scheduledAt) : undefined,
      retryCount: 0,
      maxRetries: 3,
    });

    const jobData: QueueJobData = {
      messageId: message._id.toString(),
      tenantId: tenantId.toString(),
      channel: body.channel,
      priority: body.priority || MessagePriority.MEDIUM,
      recipient: body.recipient,
      content,
      providerId: provider?._id?.toString(),
      retryCount: 0,
      maxRetries: 3,
    };

    const queue = getQueue(body.channel);
    await addToQueue(queue, jobData);

    message.status = MessageStatus.QUEUED;
    await message.save();

    await MessageLog.create({
      messageId: message._id,
      providerId: provider?._id,
      channel: body.channel,
      status: MessageStatus.QUEUED,
    });

    logger.info(`Message queued: ${message._id}`, {
      channel: body.channel,
      tenantId,
    });

    const response: ApiResponse = {
      success: true,
      data: { messageId: message._id },
      message: "Message queued successfully",
    };
    res.status(201).json(response);
  } catch (error) {
    next(error);
  }
}

export async function sendBulkMessages(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const {
      tenantId: bodyTenantId,
      applicationId: bodyAppId,
      channel,
      templateId,
      recipients,
      data,
      priority,
      category,
      metadata,
    } = req.body;

    const tenantId = req.apiKey?.tenantId || bodyTenantId;
    const applicationId = req.apiKey?.applicationId || bodyAppId;

    if (!tenantId || !applicationId) {
      throw new AppError("tenantId and applicationId are required", 400);
    }
    if (!channel || !Object.values(Channel).includes(channel)) {
      throw new AppError("Valid channel is required", 400);
    }
    if (!Array.isArray(recipients) || recipients.length === 0) {
      throw new AppError("recipients array is required and cannot be empty", 400);
    }

    let renderedBody: string;
    let renderedSubject: string | undefined;
    let activeVersionId: string | undefined;

    if (templateId) {
      const template = await Template.findById(templateId);
      if (!template || !template.activeVersionId) {
        throw new AppError("Template not found or has no active version", 400);
      }
      const version = await TemplateVersion.findById(template.activeVersionId);
      if (!version) {
        throw new AppError("Active template version not found", 404);
      }
      renderedBody = version.body;
      renderedSubject = version.subject;
      activeVersionId = template.activeVersionId.toString();
    } else if (req.body.content?.body) {
      renderedBody = req.body.content.body;
      renderedSubject = req.body.content.subject;
    } else {
      throw new AppError("Either templateId or content.body is required", 400);
    }

    const provider = await Provider.findOne({
      tenantId,
      channel,
      isPrimary: true,
      status: "active",
    });

    const queue = getQueue(channel);
    const messageIds: string[] = [];

    for (const recipient of recipients) {
      const recipientData = { ...data, recipient };
      const personalBody = renderTemplate(renderedBody, recipientData);
      const personalSubject = renderedSubject
        ? renderTemplate(renderedSubject, recipientData)
        : undefined;

      const content = {
        subject: personalSubject,
        body: personalBody,
        metadata,
      };

      const message = await Message.create({
        tenantId,
        applicationId,
        channel,
        priority: priority || MessagePriority.MEDIUM,
        category: category || MessageCategory.TRANSACTIONAL,
        status: MessageStatus.PENDING,
        templateId,
        templateVersionId: activeVersionId,
        recipient,
        content,
        providerId: provider?._id,
        retryCount: 0,
        maxRetries: 3,
      });

      const jobData: QueueJobData = {
        messageId: message._id.toString(),
        tenantId: tenantId.toString(),
        channel,
        priority: priority || MessagePriority.MEDIUM,
        recipient,
        content,
        providerId: provider?._id?.toString(),
        retryCount: 0,
        maxRetries: 3,
      };

      await addToQueue(queue, jobData);
      message.status = MessageStatus.QUEUED;
      await message.save();

      messageIds.push(message._id.toString());
    }

    logger.info(`Bulk messages queued: ${messageIds.length}`, { channel, tenantId });

    const response: ApiResponse = {
      success: true,
      data: { messageIds, count: messageIds.length },
      message: `${messageIds.length} messages queued successfully`,
    };
    res.status(201).json(response);
  } catch (error) {
    next(error);
  }
}

export async function scheduleMessage(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { scheduledAt } = req.body;
    if (!scheduledAt) {
      throw new AppError("scheduledAt is required", 400);
    }

    const scheduledDate = new Date(scheduledAt);
    if (scheduledDate <= new Date()) {
      throw new AppError("scheduledAt must be in the future", 400);
    }

    req.body.scheduledAt = scheduledAt;
    return sendMessage(req, res, next);
  } catch (error) {
    next(error);
  }
}

export async function listMessages(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tenantId = req.user?.tenantId;
    if (!tenantId) {
      throw new AppError("Unauthorized", 401);
    }

    const { page, limit, skip, sort } = paginate(req.query);
    const filter: Record<string, unknown> = { tenantId };

    if (req.query.status) filter.status = req.query.status;
    if (req.query.channel) filter.channel = req.query.channel;
    if (req.query.category) filter.category = req.query.category;
    if (req.query.applicationId) filter.applicationId = req.query.applicationId;
    if (req.query.from || req.query.to) {
      filter.createdAt = {};
      if (req.query.from) (filter.createdAt as Record<string, unknown>).$gte = new Date(req.query.from as string);
      if (req.query.to) (filter.createdAt as Record<string, unknown>).$lte = new Date(req.query.to as string);
    }

    const [messages, total] = await Promise.all([
      Message.find(filter).sort(sort).skip(skip).limit(limit),
      Message.countDocuments(filter),
    ]);

    const response: ApiResponse = {
      success: true,
      data: messages,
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

export async function getMessageById(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tenantId = req.user?.tenantId;
    if (!tenantId) {
      throw new AppError("Unauthorized", 401);
    }

    const message = await Message.findOne({
      _id: req.params.id,
      tenantId,
    });

    if (!message) {
      throw new AppError("Message not found", 404);
    }

    const logs = await MessageLog.find({ messageId: message._id })
      .sort({ createdAt: -1 })
;

    const response: ApiResponse = {
      success: true,
      data: { ...message, logs },
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
}
