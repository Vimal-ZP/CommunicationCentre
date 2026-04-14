import {
  createServiceApp,
  connectDatabase,
  config,
  logger,
  errorHandler,
} from "@ccp/shared";
import { messageRoutes } from "./routes/message.routes";
import { providerRoutes } from "./routes/provider.routes";
import { channelRoutes } from "./routes/channel.routes";
import { analyticsRoutes } from "./routes/analytics.routes";
import { retryRoutes } from "./routes/retry.routes";

const app = createServiceApp("communication-service");

app.use("/api/v1/messages", messageRoutes);
app.use("/api/v1/providers", providerRoutes);
app.use("/api/v1/channels", channelRoutes);
app.use("/api/v1/analytics", analyticsRoutes);
app.use("/api/v1/retry-queue", retryRoutes);

app.use(errorHandler);

const PORT = config.ports.communicationService;

async function start() {
  await connectDatabase();
  app.listen(PORT, () => {
    logger.info(`Communication Service running on port ${PORT}`);
  });
}

start().catch((err) => {
  logger.error("Failed to start Communication Service:", { error: err });
  process.exit(1);
});
