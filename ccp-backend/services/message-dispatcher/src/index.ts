import {
  createServiceApp,
  applyErrorHandler,
  connectDatabase,
  config,
  logger,
} from '@ccp/shared';
import { dispatcherRoutes } from './routes/dispatcher.routes';
import { startScheduler, stopScheduler } from './scheduler';

const app = createServiceApp('message-dispatcher');

app.use('/dispatcher', dispatcherRoutes);

applyErrorHandler(app);

async function start() {
  await connectDatabase();

  startScheduler();

  const port = config.ports.messageDispatcher;
  app.listen(port, () => {
    logger.info(`Message Dispatcher running on port ${port}`);
  });
}

process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down scheduler...');
  stopScheduler();
  process.exit(0);
});

start().catch((err) => {
  logger.error('Failed to start Message Dispatcher:', { error: err.message });
  process.exit(1);
});
