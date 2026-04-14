import { Request, Response, NextFunction } from "express";
import {
  Provider,
  AppError,
  logger,
  paginate,
  AuthenticatedRequest,
  ApiResponse,
  ProviderStatus,
  Channel,
} from "@ccp/shared";

export async function createProvider(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tenantId = req.user?.tenantId;
    if (!tenantId) throw new AppError("Unauthorized", 401);

    const { name, channel, type, config: providerConfig, isPrimary, rateLimitPerMinute, priority } = req.body;

    if (!name || !channel || !type || !providerConfig) {
      throw new AppError("name, channel, type, and config are required", 400);
    }
    if (!Object.values(Channel).includes(channel)) {
      throw new AppError("Invalid channel", 400);
    }

    if (isPrimary) {
      await Provider.updateMany(
        { tenantId, channel, isPrimary: true },
        { isPrimary: false }
      );
    }

    const provider = await Provider.create({
      tenantId,
      name,
      channel,
      type,
      status: ProviderStatus.ACTIVE,
      isPrimary: isPrimary || false,
      config: providerConfig,
      rateLimitPerMinute: rateLimitPerMinute || 1000,
      priority: priority || 0,
    });

    logger.info(`Provider created: ${provider._id}`, { name, channel, tenantId });

    const response: ApiResponse = {
      success: true,
      data: provider,
      message: "Provider created successfully",
    };
    res.status(201).json(response);
  } catch (error) {
    next(error);
  }
}

export async function listProviders(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tenantId = req.user?.tenantId;
    if (!tenantId) throw new AppError("Unauthorized", 401);

    const { page, limit, skip, sort } = paginate(req.query);
    const filter: Record<string, unknown> = { tenantId };

    if (req.query.channel) filter.channel = req.query.channel;
    if (req.query.status) filter.status = req.query.status;

    const [providers, total] = await Promise.all([
      Provider.find(filter).sort(sort).skip(skip).limit(limit),
      Provider.countDocuments(filter),
    ]);

    const response: ApiResponse = {
      success: true,
      data: providers,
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

export async function getProviderById(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tenantId = req.user?.tenantId;
    if (!tenantId) throw new AppError("Unauthorized", 401);

    const provider = await Provider.findOne({
      _id: req.params.id,
      tenantId,
    });

    if (!provider) {
      throw new AppError("Provider not found", 404);
    }

    const response: ApiResponse = {
      success: true,
      data: provider,
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
}

export async function updateProvider(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tenantId = req.user?.tenantId;
    if (!tenantId) throw new AppError("Unauthorized", 401);

    const { name, config: providerConfig, isPrimary, rateLimitPerMinute, priority, status } = req.body;

    const provider = await Provider.findOne({
      _id: req.params.id,
      tenantId,
    });

    if (!provider) {
      throw new AppError("Provider not found", 404);
    }

    if (isPrimary && !provider.isPrimary) {
      await Provider.updateMany(
        { tenantId, channel: provider.channel, isPrimary: true },
        { isPrimary: false }
      );
    }

    if (name !== undefined) provider.name = name;
    if (providerConfig !== undefined) provider.config = providerConfig;
    if (isPrimary !== undefined) provider.isPrimary = isPrimary;
    if (rateLimitPerMinute !== undefined) provider.rateLimitPerMinute = rateLimitPerMinute;
    if (priority !== undefined) provider.priority = priority;
    if (status !== undefined) provider.status = status;

    await provider.save();

    logger.info(`Provider updated: ${provider._id}`, { tenantId });

    const response: ApiResponse = {
      success: true,
      data: provider,
      message: "Provider updated successfully",
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
}

export async function deactivateProvider(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tenantId = req.user?.tenantId;
    if (!tenantId) throw new AppError("Unauthorized", 401);

    const provider = await Provider.findOne({
      _id: req.params.id,
      tenantId,
    });

    if (!provider) {
      throw new AppError("Provider not found", 404);
    }

    provider.status = ProviderStatus.INACTIVE;
    provider.isPrimary = false;
    await provider.save();

    logger.info(`Provider deactivated: ${provider._id}`, { tenantId });

    const response: ApiResponse = {
      success: true,
      data: provider,
      message: "Provider deactivated successfully",
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
}
