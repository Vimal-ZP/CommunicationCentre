import { Request, Response, NextFunction } from 'express';
import {
  EventMapping,
  Template,
  TemplateVersion,
  Message,
  AppError,
  renderTemplate,
  createMessageQueue,
  addToQueue,
  paginate,
  logger,
  Channel,
  MessageStatus,
  MessagePriority,
  MessageCategory,
  PublishEventRequest,
  AuthenticatedRequest,
  QueueJobData,
  ApiResponse,
  PaginationQuery,
} from '@ccp/shared';
import { Queue } from '@ccp/shared';

const queueCache = new Map<Channel, Queue<QueueJobData>>();

function getQueue(channel: Channel): Queue<QueueJobData> {
  if (!queueCache.has(channel)) {
    queueCache.set(channel, createMessageQueue(channel));
  }
  return queueCache.get(channel)!;
}

export async function publishEvent(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { tenantId, applicationId, eventName, payload, recipient } =
      req.body as PublishEventRequest;

    const resolvedTenantId = tenantId || req.apiKey?.tenantId;
    const resolvedAppId = applicationId || req.apiKey?.applicationId;

    if (!resolvedTenantId || !resolvedAppId) {
      throw new AppError('tenantId and applicationId are required', 400);
    }

    if (!eventName) {
      throw new AppError('eventName is required', 400);
    }

    if (!recipient?.to) {
      throw new AppError('recipient.to is required', 400);
    }

    const eventMappings = await EventMapping.find({
      tenantId: resolvedTenantId,
      eventName,
      isActive: true,
    });

    if (!eventMappings.length) {
      throw new AppError(`No active mappings found for event: ${eventName}`, 404);
    }

    const createdMessageIds: string[] = [];
    const errors: Array<{ channel: string; error: string }> = [];

    for (const mapping of eventMappings) {
      for (const entry of mapping.mappings) {
        try {
          const template = await Template.findById(entry.templateId);
          if (!template) {
            errors.push({ channel: entry.channel, error: `Template ${entry.templateId} not found` });
            continue;
          }

          const versionId = template.activeVersionId;
          if (!versionId) {
            errors.push({ channel: entry.channel, error: `Template ${template.name} has no active version` });
            continue;
          }

          const templateVersion = await TemplateVersion.findById(versionId);
          if (!templateVersion) {
            errors.push({ channel: entry.channel, error: `Template version not found for ${template.name}` });
            continue;
          }

          const renderedBody = renderTemplate(templateVersion.body, payload || {});
          const renderedSubject = templateVersion.subject
            ? renderTemplate(templateVersion.subject, payload || {})
            : undefined;

          const message = await Message.create({
            tenantId: resolvedTenantId,
            applicationId: resolvedAppId,
            channel: entry.channel,
            priority: (entry.priority as MessagePriority) || MessagePriority.MEDIUM,
            category: MessageCategory.TRANSACTIONAL,
            status: MessageStatus.QUEUED,
            templateId: template._id,
            templateVersionId: templateVersion._id,
            recipient,
            content: {
              subject: renderedSubject,
              body: renderedBody,
            },
            eventName,
            retryCount: 0,
            maxRetries: 3,
          });

          const jobData: QueueJobData = {
            messageId: message._id.toString(),
            tenantId: resolvedTenantId,
            channel: entry.channel as Channel,
            priority: (entry.priority as MessagePriority) || MessagePriority.MEDIUM,
            recipient,
            content: {
              subject: renderedSubject,
              body: renderedBody,
            },
            retryCount: 0,
            maxRetries: 3,
          };

          const queue = getQueue(entry.channel as Channel);
          await addToQueue(queue, jobData);

          createdMessageIds.push(message._id.toString());

          logger.info('Event published to channel', {
            eventName,
            channel: entry.channel,
            messageId: message._id.toString(),
          });
        } catch (err: any) {
          logger.error('Failed to process mapping entry', {
            eventName,
            channel: entry.channel,
            error: err.message,
          });
          errors.push({ channel: entry.channel, error: err.message });
        }
      }
    }

    const response: ApiResponse = {
      success: true,
      data: {
        messageIds: createdMessageIds,
        totalDispatched: createdMessageIds.length,
        errors: errors.length > 0 ? errors : undefined,
      },
      message: `Event '${eventName}' processed: ${createdMessageIds.length} message(s) queued`,
    };

    res.status(201).json(response);
  } catch (error) {
    next(error);
  }
}

export async function createMapping(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { tenantId, eventName, description, mappings } = req.body;

    const resolvedTenantId = tenantId || req.user?.tenantId;
    if (!resolvedTenantId) {
      throw new AppError('tenantId is required', 400);
    }

    if (!eventName) {
      throw new AppError('eventName is required', 400);
    }

    if (!mappings || !Array.isArray(mappings) || mappings.length === 0) {
      throw new AppError('At least one channel mapping is required', 400);
    }

    const eventMapping = await EventMapping.create({
      tenantId: resolvedTenantId,
      eventName,
      description: description || '',
      mappings,
      createdBy: req.user?.id || 'system',
    });

    logger.info('Event mapping created', { eventName, id: eventMapping._id });

    const response: ApiResponse = {
      success: true,
      data: eventMapping,
      message: 'Event mapping created successfully',
    };

    res.status(201).json(response);
  } catch (error) {
    next(error);
  }
}

export async function listMappings(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const tenantId = (req.query.tenantId as string) || req.user?.tenantId;
    const { page, limit, skip, sort } = paginate(req.query as PaginationQuery);

    const filter: Record<string, unknown> = {};
    if (tenantId) filter.tenantId = tenantId;
    if (req.query.eventName) filter.eventName = { $regex: req.query.eventName, $options: 'i' };
    if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';

    const [mappings, total] = await Promise.all([
      EventMapping.find(filter).sort(sort).skip(skip).limit(limit),
      EventMapping.countDocuments(filter),
    ]);

    const response: ApiResponse = {
      success: true,
      data: mappings,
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

export async function getMapping(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const mapping = await EventMapping.findById(req.params.id)
      .populate('mappings.templateId', 'name channel status')
;

    if (!mapping) {
      throw new AppError('Event mapping not found', 404);
    }

    const response: ApiResponse = {
      success: true,
      data: mapping,
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

export async function updateMapping(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { eventName, description, mappings, isActive } = req.body;

    const updateData: Record<string, unknown> = {};
    if (eventName !== undefined) updateData.eventName = eventName;
    if (description !== undefined) updateData.description = description;
    if (mappings !== undefined) updateData.mappings = mappings;
    if (isActive !== undefined) updateData.isActive = isActive;

    const mapping = await EventMapping.findByIdAndUpdate(
      req.params.id,
      { $set: updateData },
      { new: true, runValidators: true },
    );

    if (!mapping) {
      throw new AppError('Event mapping not found', 404);
    }

    logger.info('Event mapping updated', { id: mapping._id });

    const response: ApiResponse = {
      success: true,
      data: mapping,
      message: 'Event mapping updated successfully',
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

export async function deactivateMapping(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const mapping = await EventMapping.findByIdAndUpdate(
      req.params.id,
      { $set: { isActive: false } },
      { new: true },
    );

    if (!mapping) {
      throw new AppError('Event mapping not found', 404);
    }

    logger.info('Event mapping deactivated', { id: mapping._id });

    const response: ApiResponse = {
      success: true,
      data: mapping,
      message: 'Event mapping deactivated successfully',
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}
