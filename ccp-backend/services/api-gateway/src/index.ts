import { createServiceApp, applyErrorHandler, config, rateLimiter, logger } from '@ccp/shared';
import { createProxyMiddleware } from 'http-proxy-middleware';

const app = createServiceApp('api-gateway');

app.use(rateLimiter);

function createProxy(target: string, pathFilter: string[]) {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    pathFilter,
    on: {
      proxyReq: (proxyReq, req) => {
        logger.debug(`Proxying ${req.method} ${req.url} → ${target}`);
        // Re-stream body consumed by express.json()
        if ((req as any).body && Object.keys((req as any).body).length > 0) {
          const body = JSON.stringify((req as any).body);
          proxyReq.setHeader('Content-Type', 'application/json');
          proxyReq.setHeader('Content-Length', Buffer.byteLength(body));
          proxyReq.write(body);
        }
      },
      error: (err, _req, res) => {
        logger.error('Proxy error:', { error: err.message, target });
        if ('writeHead' in res && typeof res.writeHead === 'function') {
          (res as any).status(502).json({
            success: false,
            error: 'Service unavailable',
          });
        }
      },
    },
  });
}

const AUTH_SERVICE = `http://localhost:${config.ports.authService}`;
const COMMUNICATION_SERVICE = `http://localhost:${config.ports.communicationService}`;
const TEMPLATE_SERVICE = `http://localhost:${config.ports.templateService}`;
const EVENT_PROCESSOR = `http://localhost:${config.ports.eventProcessor}`;

app.use(createProxy(AUTH_SERVICE, ['/api/v1/auth', '/api/v1/tenants', '/api/v1/applications']));
app.use(createProxy(COMMUNICATION_SERVICE, ['/api/v1/communications', '/api/v1/messages', '/api/v1/providers', '/api/v1/channels', '/api/v1/analytics', '/api/v1/retry-queue']));
app.use(createProxy(TEMPLATE_SERVICE, ['/api/v1/templates']));
app.use(createProxy(EVENT_PROCESSOR, ['/api/v1/events']));

applyErrorHandler(app);

const port = config.ports.apiGateway;
app.listen(port, () => {
  logger.info(`API Gateway running on port ${port}`);
  logger.info('Proxy routes configured:', {
    auth: AUTH_SERVICE,
    communication: COMMUNICATION_SERVICE,
    template: TEMPLATE_SERVICE,
    event: EVENT_PROCESSOR,
  });
});
