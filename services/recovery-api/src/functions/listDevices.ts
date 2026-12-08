import { app } from '@azure/functions';
import type { Device } from '../../../shared/index.js';
import { requireUser, withHttp } from '../middleware/httpHandler.js';
import { getServices } from '../services/registry.js';

app.http('listDevices', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'devices',
  handler: (request, context) =>
    withHttp(request, context, async () => {
      const user = await requireUser(request);
      const devices = await getServices().database.findAll<Device>(
        'devices',
        user.id,
      );
      return { status: 200, jsonBody: { devices } };
    }),
});
