import {
  createServiceApp,
  applyErrorHandler,
  connectDatabase,
  config,
  logger,
} from '@ccp/shared';
import { eventRoutes } from './routes/event.routes';

const app = createServiceApp('event-processor');

app.use('/api/v1/events', eventRoutes);

applyErrorHandler(app);

async function start() {
  await connectDatabase();

  const port = config.ports.eventProcessor;
  app.listen(port, () => {
    logger.info(`Event Processor running on port ${port}`);
  });
}

start().catch((err) => {
  logger.error('Failed to start Event Processor:', { error: err.message });
  process.exit(1);
});
