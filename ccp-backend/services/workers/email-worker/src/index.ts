import {
  createServiceApp,
  applyErrorHandler,
  connectDatabase,
  createChannelWorker,
  config,
  logger,
  Channel,
} from '@ccp/shared';
import { processEmailJob } from './processor';

const app = createServiceApp('email-worker');

applyErrorHandler(app);

async function start() {
  await connectDatabase();

  const worker = createChannelWorker(Channel.EMAIL, processEmailJob, 5);

  logger.info('Email worker started, processing ccp:email queue', {
    concurrency: 5,
  });

  const port = config.ports.emailWorker;
  app.listen(port, () => {
    logger.info(`Email Worker health endpoint on port ${port}`);
  });

  process.on('SIGTERM', async () => {
    logger.info('SIGTERM received, closing email worker...');
    await worker.close();
    process.exit(0);
  });
}

start().catch((err) => {
  logger.error('Failed to start Email Worker:', { error: err.message });
  process.exit(1);
});
