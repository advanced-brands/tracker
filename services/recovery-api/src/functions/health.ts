import { app } from '@azure/functions';
import type { HealthResponse } from '../../../shared/index.js';
import { getServices } from '../services/registry.js';
import { getLogger } from '../logger.js';
import { withHttp } from '../middleware/httpHandler.js';

const logger = getLogger('health');

app.http('health', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'health',
  handler: (request, context) =>
    withHttp(request, context, async () => {
      let services: Record<string, boolean>;
      try {
        const registry = getServices();
        const [database, storage] = await Promise.all([
          registry.database.healthCheck().catch((error: unknown) => {
            logger.warn(
              {
                errorName: error instanceof Error ? error.name : 'UnknownError',
              },
              'Cosmos health check failed',
            );
            return false;
          }),
          registry.storage.healthCheck().catch((error: unknown) => {
            logger.warn(
              {
                errorName: error instanceof Error ? error.name : 'UnknownError',
              },
              'Blob health check failed',
            );
            return false;
          }),
        ]);
        services = { database, storage };
      } catch (error) {
        logger.error(
          { errorName: error instanceof Error ? error.name : 'UnknownError' },
          'Health services unavailable',
        );
        services = { database: false, storage: false };
      }

      const healthyCount = Object.values(services).filter(Boolean).length;
      const status: HealthResponse['status'] =
        healthyCount === 2
          ? 'healthy'
          : healthyCount === 0
            ? 'unhealthy'
            : 'degraded';
      return {
        status: status === 'unhealthy' ? 503 : 200,
        jsonBody: { status, services } satisfies HealthResponse,
      };
    }),
});
