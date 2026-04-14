import {
  createServiceApp,
  applyErrorHandler,
  connectDatabase,
  createChannelWorker,
  config,
  logger,
  Channel,
} from '@ccp/shared';
import { processPushJob } from './processor';

const app = createServiceApp('push-worker');

applyErrorHandler(app);

async function start() {
  await connectDatabase();

  const worker = createChannelWorker(Channel.PUSH, processPushJob, 5);

  logger.info('Push worker started, processing ccp:push queue', {
    concurrency: 5,
  });

  const port = config.ports.pushWorker;
  app.listen(port, () => {
    logger.info(`Push Worker health endpoint on port ${port}`);
  });

  process.on('SIGTERM', async () => {
    logger.info('SIGTERM received, closing Push worker...');
    await worker.close();
    process.exit(0);
  });
}

start().catch((err) => {
  logger.error('Failed to start Push Worker:', { error: err.message });
  process.exit(1);
});
