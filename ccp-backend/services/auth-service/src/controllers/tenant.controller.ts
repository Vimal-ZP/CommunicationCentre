import { Request, Response, NextFunction } from 'express';
import { Tenant, AppError, paginate, PaginationQuery, TenantStatus, ApiResponse } from '@ccp/shared';

export class TenantController {
  static async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { name, slug, contactEmail, settings } = req.body;

      if (!name || !slug) {
        throw new AppError('Name and slug are required', 400);
      }

      const existing = await Tenant.findOne({ slug });
      if (existing) {
        throw new AppError('A tenant with this slug already exists', 409);
      }

      const tenant = await Tenant.create({
        name,
        slug,
        contactEmail,
        settings: settings || {},
      });

      const response: ApiResponse = {
        success: true,
        data: tenant,
        message: 'Tenant created successfully',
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
        limit: parseInt((req.query.limit || req.query.pageSize) as string) || 20,
        sortBy: (req.query.sortBy as string) || 'createdAt',
        sortOrder: (req.query.sortOrder as 'asc' | 'desc') || 'desc',
      };

      const { page, limit, skip, sort } = paginate(query);

      const filter: Record<string, unknown> = {};
      if (req.query.status) {
        filter.status = req.query.status;
      }
      if (req.query.search) {
        filter.name = { $regex: req.query.search, $options: 'i' };
      }

      const [tenants, total] = await Promise.all([
        Tenant.find(filter).sort(sort).skip(skip).limit(limit),
        Tenant.countDocuments(filter),
      ]);

      const response: ApiResponse = {
        success: true,
        data: tenants,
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
      const tenant = await Tenant.findById(req.params.id);

      if (!tenant) {
        throw new AppError('Tenant not found', 404);
      }

      res.json({
        success: true,
        data: tenant,
      });
    } catch (error) {
      next(error);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { name, contactEmail, settings, status } = req.body;

      const updateData: Record<string, unknown> = {};
      if (name !== undefined) updateData.name = name;
      if (contactEmail !== undefined) updateData.contactEmail = contactEmail;
      if (settings !== undefined) updateData.settings = settings;
      if (status !== undefined) {
        if (!Object.values(TenantStatus).includes(status)) {
          throw new AppError(`Invalid status. Must be one of: ${Object.values(TenantStatus).join(', ')}`, 400);
        }
        updateData.status = status;
      }

      const tenant = await Tenant.findByIdAndUpdate(
        req.params.id,
        { $set: updateData },
        { new: true, runValidators: true }
      );

      if (!tenant) {
        throw new AppError('Tenant not found', 404);
      }

      res.json({
        success: true,
        data: tenant,
        message: 'Tenant updated successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  static async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const tenant = await Tenant.findByIdAndUpdate(
        req.params.id,
        { $set: { status: TenantStatus.INACTIVE } },
        { new: true }
      );

      if (!tenant) {
        throw new AppError('Tenant not found', 404);
      }

      res.json({
        success: true,
        data: tenant,
        message: 'Tenant deactivated successfully',
      });
    } catch (error) {
      next(error);
    }
  }
}
