import {
  createServiceApp,
  applyErrorHandler,
  connectDatabase,
  createChannelWorker,
  config,
  logger,
  Channel,
} from '@ccp/shared';
import { processSmsJob } from './processor';

const app = createServiceApp('sms-worker');

applyErrorHandler(app);

async function start() {
  await connectDatabase();

  const worker = createChannelWorker(Channel.SMS, processSmsJob, 5);

  logger.info('SMS worker started, processing ccp:sms queue', {
    concurrency: 5,
  });

  const port = config.ports.smsWorker;
  app.listen(port, () => {
    logger.info(`SMS Worker health endpoint on port ${port}`);
  });

  process.on('SIGTERM', async () => {
    logger.info('SIGTERM received, closing SMS worker...');
    await worker.close();
    process.exit(0);
  });
}

start().catch((err) => {
  logger.error('Failed to start SMS Worker:', { error: err.message });
  process.exit(1);
});
