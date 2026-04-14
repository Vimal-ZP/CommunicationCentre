import { Request, Response, NextFunction } from "express";
import { config } from "../config";
import { AppError } from "./error-handler";

const requestCounts = new Map<string, { count: number; resetAt: number }>();

export function rateLimiter(req: Request, _res: Response, next: NextFunction): void {
  const key = req.ip || req.headers["x-forwarded-for"]?.toString() || "unknown";
  const now = Date.now();
  const record = requestCounts.get(key);

  if (!record || now > record.resetAt) {
    requestCounts.set(key, { count: 1, resetAt: now + config.rateLimit.windowMs });
    return next();
  }

  record.count++;
  if (record.count > config.rateLimit.maxRequests) {
    return next(new AppError("Rate limit exceeded", 429));
  }

  next();
}
