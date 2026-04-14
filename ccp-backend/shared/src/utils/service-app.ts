import express, { Express } from "express";
import helmet from "helmet";
import cors from "cors";
import { config } from "../config";
import { errorHandler } from "../middleware/error-handler";
import { requestLogger } from "../middleware/request-logger";

export function createServiceApp(serviceName: string): Express {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: config.frontendUrl,
      credentials: true,
    })
  );
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ extended: true }));
  app.use(requestLogger);

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", service: serviceName, timestamp: new Date().toISOString() });
  });

  return app;
}

export function applyErrorHandler(app: Express): void {
  app.use(errorHandler);
}
