import { Request, Response, NextFunction } from "express";
import {
  Message,
  AppError,
  AuthenticatedRequest,
  ApiResponse,
  MessageStatus,
} from "@ccp/shared";
import mongoose from "mongoose";

function getTimeRange(query: Record<string, unknown>): string {
  return (query.timeRange as string) || (query.period as string) || "24h";
}

function getDateRange(period: string): Date {
  const now = new Date();
  switch (period) {
    case "24h":
      return new Date(now.getTime() - 24 * 60 * 60 * 1000);
    case "7d":
      return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    case "30d":
      return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    default:
      return new Date(now.getTime() - 24 * 60 * 60 * 1000);
  }
}

export async function getMessageSummary(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tenantId = req.user?.tenantId;
    if (!tenantId) throw new AppError("Unauthorized", 401);

    const period = getTimeRange(req.query as Record<string, unknown>);
    const since = getDateRange(period);

    const pipeline = [
      {
        $match: {
          tenantId: new mongoose.Types.ObjectId(tenantId),
          createdAt: { $gte: since },
        },
      },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ];

    const results = await Message.aggregate(pipeline);

    const summary: Record<string, number> = {
      total: 0,
      [MessageStatus.PENDING]: 0,
      [MessageStatus.QUEUED]: 0,
      [MessageStatus.PROCESSING]: 0,
      [MessageStatus.SENT]: 0,
      [MessageStatus.DELIVERED]: 0,
      [MessageStatus.FAILED]: 0,
      [MessageStatus.RETRY]: 0,
      [MessageStatus.DLQ]: 0,
    };

    for (const result of results) {
      summary[result._id] = result.count;
      summary.total += result.count;
    }

    const response: ApiResponse = {
      success: true,
      data: { period, since: since.toISOString(), summary },
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
}

export async function getChannelBreakdown(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tenantId = req.user?.tenantId;
    if (!tenantId) throw new AppError("Unauthorized", 401);

    const period = getTimeRange(req.query as Record<string, unknown>);
    const since = getDateRange(period);

    const pipeline = [
      {
        $match: {
          tenantId: new mongoose.Types.ObjectId(tenantId),
          createdAt: { $gte: since },
        },
      },
      {
        $group: {
          _id: { channel: "$channel", status: "$status" },
          count: { $sum: 1 },
        },
      },
      {
        $group: {
          _id: "$_id.channel",
          total: { $sum: "$count" },
          statuses: {
            $push: { status: "$_id.status", count: "$count" },
          },
        },
      },
      {
        $project: {
          _id: 0,
          channel: "$_id",
          total: 1,
          statuses: 1,
        },
      },
      { $sort: { total: -1 as const } },
    ];

    const channels = await Message.aggregate(pipeline);

    const response: ApiResponse = {
      success: true,
      data: { period, since: since.toISOString(), channels },
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
}

export async function getProviderPerformance(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tenantId = req.user?.tenantId;
    if (!tenantId) throw new AppError("Unauthorized", 401);

    const period = getTimeRange(req.query as Record<string, unknown>);
    const since = getDateRange(period);

    const pipeline = [
      {
        $match: {
          tenantId: new mongoose.Types.ObjectId(tenantId),
          createdAt: { $gte: since },
          providerId: { $exists: true, $ne: null },
        },
      },
      {
        $group: {
          _id: { providerId: "$providerId", status: "$status" },
          count: { $sum: 1 },
        },
      },
      {
        $group: {
          _id: "$_id.providerId",
          total: { $sum: "$count" },
          statuses: {
            $push: { status: "$_id.status", count: "$count" },
          },
        },
      },
      {
        $lookup: {
          from: "providers",
          localField: "_id",
          foreignField: "_id",
          as: "provider",
        },
      },
      { $unwind: { path: "$provider", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          providerId: "$_id",
          providerName: "$provider.name",
          channel: "$provider.channel",
          total: 1,
          statuses: 1,
          successRate: {
            $let: {
              vars: {
                sent: {
                  $reduce: {
                    input: {
                      $filter: {
                        input: "$statuses",
                        cond: {
                          $in: ["$$this.status", [MessageStatus.SENT, MessageStatus.DELIVERED]],
                        },
                      },
                    },
                    initialValue: 0,
                    in: { $add: ["$$value", "$$this.count"] },
                  },
                },
              },
              in: {
                $cond: {
                  if: { $eq: ["$total", 0] },
                  then: 0,
                  else: {
                    $multiply: [{ $divide: ["$$sent", "$total"] }, 100],
                  },
                },
              },
            },
          },
        },
      },
      { $sort: { total: -1 as const } },
    ];

    const providers = await Message.aggregate(pipeline);

    const response: ApiResponse = {
      success: true,
      data: { period, since: since.toISOString(), providers },
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
}

export async function getMessageVolume(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tenantId = req.user?.tenantId;
    if (!tenantId) throw new AppError("Unauthorized", 401);

    const period = getTimeRange(req.query as Record<string, unknown>);
    const since = getDateRange(period);

    const pipeline = [
      {
        $match: {
          tenantId: new mongoose.Types.ObjectId(tenantId),
          createdAt: { $gte: since },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
          },
          count: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          date: "$_id",
          count: 1,
        },
      },
      { $sort: { date: 1 as const } },
    ];

    const volume = await Message.aggregate(pipeline);

    const response: ApiResponse = {
      success: true,
      data: volume,
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
}
