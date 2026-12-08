import { app } from '@azure/functions';
import type { RecoveryEvent } from '../../../shared/index.js';
import { deviceIdParamsSchema } from '../../../shared/index.js';
import { requireUser, withHttp } from '../middleware/httpHandler.js';
import { validateParams } from '../middleware/validateRequest.js';
import { requireOwnedDevice } from '../services/recoveryOperations.js';
import { getServices } from '../services/registry.js';

app.http('getDeviceHistory', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'devices/{deviceId}/history',
  handler: (request, context) =>
    withHttp(request, context, async () => {
      const user = await requireUser(request);
      const { deviceId } = validateParams(
        { deviceId: request.params.deviceId },
        deviceIdParamsSchema,
      );
      const { database } = getServices();
      await requireOwnedDevice(database, deviceId, user.id);
      const allEvents = await database.findAll<RecoveryEvent>(
        'history',
        user.id,
      );
      const events = allEvents.filter((event) => event.deviceId === deviceId);
      return { status: 200, jsonBody: { events } };
    }),
});
