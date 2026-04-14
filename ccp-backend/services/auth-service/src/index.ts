import { createServiceApp, applyErrorHandler, connectDatabase, config, logger } from '@ccp/shared';
import routes from './routes';

async function bootstrap() {
  const app = createServiceApp('auth-service');

  await connectDatabase();

  app.use('/api/v1', routes);

  applyErrorHandler(app);

  const port = config.ports.authService;
  app.listen(port, () => {
    logger.info(`Auth Service running on port ${port}`);
  });
}

bootstrap().catch((err) => {
  logger.error('Failed to start Auth Service:', { error: err });
  process.exit(1);
});
