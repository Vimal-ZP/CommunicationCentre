import {
  createServiceApp,
  connectDatabase,
  config,
  logger,
  errorHandler,
} from "@ccp/shared";
import { templateRoutes } from "./routes/template.routes";

const app = createServiceApp("template-service");

app.use("/api/v1/templates", templateRoutes);

app.use(errorHandler);

const PORT = config.ports.templateService;

async function start() {
  await connectDatabase();
  app.listen(PORT, () => {
    logger.info(`Template Service running on port ${PORT}`);
  });
}

start().catch((err) => {
  logger.error("Failed to start Template Service:", { error: err });
  process.exit(1);
});
