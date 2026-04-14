import { Request, Response, NextFunction } from "express";
import {
  Template,
  TemplateVersion,
  AppError,
  logger,
  paginate,
  AuthenticatedRequest,
  ApiResponse,
  TemplateStatus,
  Channel,
} from "@ccp/shared";

function extractVariables(text: string): string[] {
  const regex = /\{\{(\w+(?:\.\w+)*)\}\}/g;
  const variables = new Set<string>();
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    variables.add(match[1]);
  }
  return Array.from(variables);
}

export async function createTemplate(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tenantId = req.user?.tenantId;
    const userId = req.user?.id;
    if (!tenantId || !userId) throw new AppError("Unauthorized", 401);

    const { name, description, channel, category, tags, subject, body, changelog } = req.body;

    if (!name || !channel || !body) {
      throw new AppError("name, channel, and body are required", 400);
    }
    if (!Object.values(Channel).includes(channel)) {
      throw new AppError("Invalid channel", 400);
    }

    const existing = await Template.findOne({ tenantId, name, channel });
    if (existing) {
      throw new AppError("A template with this name already exists for this channel", 409);
    }

    const template = await Template.create({
      tenantId,
      name,
      description: description || "",
      channel,
      category: category || "general",
      status: TemplateStatus.DRAFT,
      tags: tags || [],
      createdBy: userId,
      updatedBy: userId,
    });

    const variables = extractVariables(body + (subject || ""));

    const version = await TemplateVersion.create({
      templateId: template._id,
      version: 1,
      subject,
      body,
      variables,
      status: TemplateStatus.DRAFT,
      changelog: changelog || "Initial version",
      createdBy: userId,
    });

    template.activeVersionId = version._id;
    await template.save();

    logger.info(`Template created: ${template._id}`, { name, channel, tenantId });

    const response: ApiResponse = {
      success: true,
      data: { ...template.toObject(), currentVersion: version },
      message: "Template created successfully",
    };
    res.status(201).json(response);
  } catch (error) {
    next(error);
  }
}

export async function listTemplates(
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
    if (req.query.category) filter.category = req.query.category;
    if (req.query.search) {
      filter.name = { $regex: req.query.search, $options: "i" };
    }

    const [templates, total] = await Promise.all([
      Template.find(filter).sort(sort).skip(skip).limit(limit),
      Template.countDocuments(filter),
    ]);

    const response: ApiResponse = {
      success: true,
      data: templates,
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

export async function getTemplateById(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tenantId = req.user?.tenantId;
    if (!tenantId) throw new AppError("Unauthorized", 401);

    const template = await Template.findOne({
      _id: req.params.id,
      tenantId,
    });

    if (!template) {
      throw new AppError("Template not found", 404);
    }

    let activeVersion = null;
    if (template.activeVersionId) {
      activeVersion = await TemplateVersion.findById(template.activeVersionId);
    }

    const response: ApiResponse = {
      success: true,
      data: { ...template, activeVersion },
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
}

export async function updateTemplate(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tenantId = req.user?.tenantId;
    const userId = req.user?.id;
    if (!tenantId || !userId) throw new AppError("Unauthorized", 401);

    const template = await Template.findOne({
      _id: req.params.id,
      tenantId,
    });

    if (!template) {
      throw new AppError("Template not found", 404);
    }

    const { name, description, category, tags } = req.body;

    if (name !== undefined) {
      const existing = await Template.findOne({
        tenantId,
        name,
        channel: template.channel,
        _id: { $ne: template._id },
      });
      if (existing) {
        throw new AppError("A template with this name already exists for this channel", 409);
      }
      template.name = name;
    }

    if (description !== undefined) template.description = description;
    if (category !== undefined) template.category = category;
    if (tags !== undefined) template.tags = tags;
    template.updatedBy = userId;

    await template.save();

    logger.info(`Template updated: ${template._id}`, { tenantId });

    const response: ApiResponse = {
      success: true,
      data: template,
      message: "Template updated successfully",
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
}

export async function archiveTemplate(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tenantId = req.user?.tenantId;
    const userId = req.user?.id;
    if (!tenantId || !userId) throw new AppError("Unauthorized", 401);

    const template = await Template.findOne({
      _id: req.params.id,
      tenantId,
    });

    if (!template) {
      throw new AppError("Template not found", 404);
    }

    template.status = TemplateStatus.ARCHIVED;
    template.updatedBy = userId;
    await template.save();

    logger.info(`Template archived: ${template._id}`, { tenantId });

    const response: ApiResponse = {
      success: true,
      data: template,
      message: "Template archived successfully",
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
}

export async function createVersion(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tenantId = req.user?.tenantId;
    const userId = req.user?.id;
    if (!tenantId || !userId) throw new AppError("Unauthorized", 401);

    const template = await Template.findOne({
      _id: req.params.id,
      tenantId,
    });

    if (!template) {
      throw new AppError("Template not found", 404);
    }

    if (template.status === TemplateStatus.ARCHIVED) {
      throw new AppError("Cannot create versions for archived templates", 400);
    }

    const { subject, body, changelog } = req.body;

    if (!body) {
      throw new AppError("body is required", 400);
    }

    const latestVersion = await TemplateVersion.findOne({ templateId: template._id })
      .sort({ version: -1 })
;

    const nextVersion = latestVersion ? latestVersion.version + 1 : 1;

    const variables = extractVariables(body + (subject || ""));

    const version = await TemplateVersion.create({
      templateId: template._id,
      version: nextVersion,
      subject,
      body,
      variables,
      status: TemplateStatus.DRAFT,
      changelog: changelog || `Version ${nextVersion}`,
      createdBy: userId,
    });

    logger.info(`Template version created: v${nextVersion} for template ${template._id}`, {
      tenantId,
    });

    const response: ApiResponse = {
      success: true,
      data: version,
      message: `Version ${nextVersion} created successfully`,
    };
    res.status(201).json(response);
  } catch (error) {
    next(error);
  }
}

export async function listVersions(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tenantId = req.user?.tenantId;
    if (!tenantId) throw new AppError("Unauthorized", 401);

    const template = await Template.findOne({
      _id: req.params.id,
      tenantId,
    });

    if (!template) {
      throw new AppError("Template not found", 404);
    }

    const versions = await TemplateVersion.find({ templateId: template._id })
      .sort({ version: -1 })
;

    const response: ApiResponse = {
      success: true,
      data: versions,
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
}

export async function approveVersion(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tenantId = req.user?.tenantId;
    const userId = req.user?.id;
    if (!tenantId || !userId) throw new AppError("Unauthorized", 401);

    const template = await Template.findOne({
      _id: req.params.id,
      tenantId,
    });

    if (!template) {
      throw new AppError("Template not found", 404);
    }

    const { versionId } = req.body;
    if (!versionId) {
      throw new AppError("versionId is required", 400);
    }

    const version = await TemplateVersion.findOne({
      _id: versionId,
      templateId: template._id,
    });

    if (!version) {
      throw new AppError("Template version not found", 404);
    }

    if (version.status !== TemplateStatus.DRAFT && version.status !== TemplateStatus.REVIEW) {
      throw new AppError(
        `Cannot approve a version with status '${version.status}'. Only draft or review versions can be approved.`,
        400
      );
    }

    version.status = TemplateStatus.APPROVED;
    version.approvedBy = userId;
    version.approvedAt = new Date();
    await version.save();

    template.activeVersionId = version._id;
    template.status = TemplateStatus.ACTIVE;
    template.updatedBy = userId;
    await template.save();

    logger.info(`Template version approved: v${version.version} for template ${template._id}`, {
      tenantId,
      approvedBy: userId,
    });

    const response: ApiResponse = {
      success: true,
      data: { template, version },
      message: `Version ${version.version} approved and set as active`,
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
}

export async function activateTemplate(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tenantId = req.user?.tenantId;
    const userId = req.user?.id;
    if (!tenantId || !userId) throw new AppError("Unauthorized", 401);

    const template = await Template.findOne({
      _id: req.params.id,
      tenantId,
    });

    if (!template) {
      throw new AppError("Template not found", 404);
    }

    if (!template.activeVersionId) {
      throw new AppError("Template must have an approved version before activation", 400);
    }

    const activeVersion = await TemplateVersion.findById(template.activeVersionId);
    if (!activeVersion || activeVersion.status === TemplateStatus.DRAFT) {
      throw new AppError("The active version must be approved before the template can be activated", 400);
    }

    template.status = TemplateStatus.ACTIVE;
    template.updatedBy = userId;
    await template.save();

    logger.info(`Template activated: ${template._id}`, { tenantId });

    const response: ApiResponse = {
      success: true,
      data: template,
      message: "Template activated successfully",
    };
    res.json(response);
  } catch (error) {
    next(error);
  }
}
