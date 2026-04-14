import { Request, Response, NextFunction } from 'express';
import {
  Application,
  Tenant,
  AppError,
  paginate,
  generateApiKey,
  generateApiSecret,
  PaginationQuery,
  ApiResponse,
  AuthenticatedRequest,
} from '@ccp/shared';

export class ApplicationController {
  static async create(req: Request & AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { tenantId, name, description, allowedChannels, webhookUrl, rateLimitPerMinute } = req.body;

      if (!tenantId || !name) {
        throw new AppError('Tenant ID and name are required', 400);
      }

      const tenant = await Tenant.findById(tenantId);
      if (!tenant) {
        throw new AppError('Tenant not found', 404);
      }

      const appCount = await Application.countDocuments({ tenantId, isActive: true });
      if (appCount >= tenant.settings.maxApplications) {
        throw new AppError(
          `Maximum application limit (${tenant.settings.maxApplications}) reached for this tenant`,
          400
        );
      }

      const application = await Application.create({
        tenantId,
        name,
        description: description || '',
        apiKey: generateApiKey(),
        apiSecret: generateApiSecret(),
        allowedChannels: allowedChannels || ['email'],
        webhookUrl,
        rateLimitPerMinute: rateLimitPerMinute || 100,
        createdBy: req.user?.id || 'system',
      });

      const response: ApiResponse = {
        success: true,
        data: application,
        message: 'Application created successfully',
      };

      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  }

  static async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query: PaginationQuery = {
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 20,
        sortBy: (req.query.sortBy as string) || 'createdAt',
        sortOrder: (req.query.sortOrder as 'asc' | 'desc') || 'desc',
      };

      const { page, limit, skip, sort } = paginate(query);

      const filter: Record<string, unknown> = {};
      if (req.query.tenantId) {
        filter.tenantId = req.query.tenantId;
      }
      if (req.query.isActive !== undefined) {
        filter.isActive = req.query.isActive === 'true';
      }
      if (req.query.search) {
        filter.name = { $regex: req.query.search, $options: 'i' };
      }

      const [applications, total] = await Promise.all([
        Application.find(filter)
          .sort(sort)
          .skip(skip)
          .limit(limit)
          .select('-apiSecret')
          .populate('tenantId', 'name slug')
,
        Application.countDocuments(filter),
      ]);

      const response: ApiResponse = {
        success: true,
        data: applications,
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

  static async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const application = await Application.findById(req.params.id)
        .select('-apiSecret')
        .populate('tenantId', 'name slug')
;

      if (!application) {
        throw new AppError('Application not found', 404);
      }

      res.json({
        success: true,
        data: application,
      });
    } catch (error) {
      next(error);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { name, description, allowedChannels, webhookUrl, rateLimitPerMinute } = req.body;

      const updateData: Record<string, unknown> = {};
      if (name !== undefined) updateData.name = name;
      if (description !== undefined) updateData.description = description;
      if (allowedChannels !== undefined) updateData.allowedChannels = allowedChannels;
      if (webhookUrl !== undefined) updateData.webhookUrl = webhookUrl;
      if (rateLimitPerMinute !== undefined) updateData.rateLimitPerMinute = rateLimitPerMinute;

      const application = await Application.findByIdAndUpdate(
        req.params.id,
        { $set: updateData },
        { new: true, runValidators: true }
      )
        .select('-apiSecret')
;

      if (!application) {
        throw new AppError('Application not found', 404);
      }

      res.json({
        success: true,
        data: application,
        message: 'Application updated successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  static async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const application = await Application.findByIdAndUpdate(
        req.params.id,
        { $set: { isActive: false } },
        { new: true }
      )
        .select('-apiSecret')
;

      if (!application) {
        throw new AppError('Application not found', 404);
      }

      res.json({
        success: true,
        data: application,
        message: 'Application deactivated successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  static async regenerateKey(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const application = await Application.findById(req.params.id);

      if (!application) {
        throw new AppError('Application not found', 404);
      }

      application.apiKey = generateApiKey();
      application.apiSecret = generateApiSecret();
      await application.save();

      res.json({
        success: true,
        data: {
          id: application._id,
          apiKey: application.apiKey,
          apiSecret: application.apiSecret,
        },
        message: 'API key and secret regenerated successfully. Store the secret securely — it will not be shown again.',
      });
    } catch (error) {
      next(error);
    }
  }
}
