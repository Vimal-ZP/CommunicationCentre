import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import jwksRsa from "jwks-rsa";
import { config } from "../config";
import { Application } from "../models/application.model";
import { AppError } from "./error-handler";
import { logger } from "../utils";
import { AuthenticatedRequest } from "../types";

const jwksClient = jwksRsa({
  jwksUri: `https://login.microsoftonline.com/${config.azureAd.tenantId}/discovery/v2.0/keys`,
  cache: true,
  cacheMaxAge: 86400000,
  rateLimit: true,
});

function getSigningKey(header: jwt.JwtHeader): Promise<string> {
  return new Promise((resolve, reject) => {
    jwksClient.getSigningKey(header.kid, (err, key) => {
      if (err) return reject(err);
      resolve(key!.getPublicKey());
    });
  });
}

/**
 * Validates Azure AD JWT tokens for admin portal access.
 * Falls back to a simple token check in development mode for easier testing.
 */
export async function authMiddleware(
  req: Request & AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      throw new AppError("Missing or invalid authorization header", 401);
    }

    const token = authHeader.split(" ")[1];

    if (config.nodeEnv === "development" && !config.azureAd.tenantId) {
      let decoded: Record<string, unknown> | null = null;

      if (token.startsWith("dev.") && token.endsWith(".local")) {
        try {
          const payload = token.slice(4, -6);
          decoded = JSON.parse(Buffer.from(payload, "base64").toString());
        } catch { /* not a valid dev token */ }
      } else {
        decoded = jwt.decode(token) as Record<string, unknown> | null;
      }

      if (decoded) {
        const DEV_TENANT_ID = "000000000000000000000001";
        const rawTenantId = decoded.tenantId as string;
        const tenantId = rawTenantId && /^[a-f\d]{24}$/i.test(rawTenantId) ? rawTenantId : DEV_TENANT_ID;
        req.user = {
          id: (decoded.sub as string) || "dev-user",
          email: (decoded.email as string) || "dev@localhost",
          name: (decoded.name as string) || "Dev User",
          roles: (decoded.roles as any) || ["admin"],
          tenantId,
        };
        return next();
      }
    }

    const decoded = jwt.decode(token, { complete: true });
    if (!decoded) throw new AppError("Invalid token", 401);

    const signingKey = await getSigningKey(decoded.header);

    const verified = jwt.verify(token, signingKey, {
      audience: config.azureAd.clientId,
      issuer: config.azureAd.issuer,
    }) as Record<string, unknown>;

    req.user = {
      id: verified.oid as string,
      email: (verified.preferred_username as string) || (verified.email as string),
      name: verified.name as string,
      roles: (verified.roles as any) || ["viewer"],
      tenantId: (verified.tenantId as string) || "default",
    };

    next();
  } catch (error) {
    if (error instanceof AppError) return next(error);
    logger.error("Auth middleware error:", { error });
    next(new AppError("Authentication failed", 401));
  }
}

/**
 * Validates API keys for application-to-platform integration.
 */
export async function apiKeyMiddleware(
  req: Request & AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const apiKey = req.headers["x-api-key"] as string;
    if (!apiKey) {
      throw new AppError("Missing API key", 401);
    }

    const application = await Application.findOne({ apiKey, isActive: true }).lean();
    if (!application) {
      throw new AppError("Invalid or inactive API key", 401);
    }

    req.apiKey = {
      applicationId: application._id.toString(),
      tenantId: application.tenantId.toString(),
    };

    next();
  } catch (error) {
    next(error instanceof AppError ? error : new AppError("API key authentication failed", 401));
  }
}
