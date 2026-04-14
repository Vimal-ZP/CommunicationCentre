import { Request, Response, NextFunction } from "express";
import {
  ChannelConfig,
  AppError,
  logger,
  AuthenticatedRequest,
  ApiResponse,
} from "@ccp/shared";

export async function listChannels(
  _req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const channels = await ChannelConfig.find().sort({ name: 1 });

    const response: ApiResponse = {
      success: true,
      data: channels,
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
}

export async function configureChannel(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tenantId = req.user?.tenantId;
    if (!tenantId) throw new AppError("Unauthorized", 401);

    const { name, displayName, isActive, description, icon } = req.body;

    if (!name) {
      throw new AppError("Channel name is required", 400);
    }

    const channel = await ChannelConfig.findOneAndUpdate(
      { name },
      {
        $set: {
          displayName: displayName || name,
          isActive: isActive !== undefined ? isActive : true,
          description,
          icon,
        },
      },
      { upsert: true, new: true, runValidators: true }
    );

    logger.info(`Channel configured: ${name}`, { tenantId });

    const response: ApiResponse = {
      success: true,
      data: channel,
      message: "Channel configured successfully",
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
}
