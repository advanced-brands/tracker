import { app } from '@azure/functions';
import { v4 as uuid } from 'uuid';
import {
  ownershipCheckSchema,
  deviceIdParamsSchema,
} from '../../../shared/index.js';
import { requireUser, withHttp } from '../middleware/httpHandler.js';
import { validateBody, validateParams } from '../middleware/validateRequest.js';
import {
  createRecoveryEvent,
  getOfficialServiceUrl,
  requireOwnedDevice,
} from '../services/recoveryOperations.js';
import { getServices } from '../services/registry.js';
import { getLogger } from '../logger.js';

interface OwnershipCheckRecord {
  id: string;
  ownerId: string;
  deviceId: string;
  method: 'device-possession' | 'official-account-recovery';
  status: 'started';
  officialServiceUrl: string;
  createdAt: string;
}

const logger = getLogger('operations');

app.http('startOwnershipCheck', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'devices/{deviceId}/ownership-checks',
  handler: (request, context) =>
    withHttp(request, context, async () => {
      const user = await requireUser(request);
      const { deviceId } = validateParams(
        { deviceId: request.params.deviceId },
        deviceIdParamsSchema,
      );
      const body = await validateBody(request, ownershipCheckSchema);
      const { database } = getServices();
      const device = await requireOwnedDevice(database, deviceId, user.id);
      const action =
        body.method === 'official-account-recovery'
          ? 'account-recovery'
          : 'find-device';
      const officialServiceUrl = getOfficialServiceUrl(device.platform, action);
      const check: OwnershipCheckRecord = {
        id: uuid(),
        ownerId: user.id,
        deviceId: device.id,
        method: body.method,
        status: 'started',
        officialServiceUrl,
        createdAt: new Date().toISOString(),
      };
      const event = createRecoveryEvent(
        user.id,
        device.id,
        'ownership-verification',
        'started',
      );
      await database.createMany<{ id: string; ownerId: string }>([
        { collection: 'ownershipChecks', item: check },
        { collection: 'history', item: event },
      ]);
      logger.info(
        { operation: 'ownership-check.started' },
        'Official ownership check started',
      );
      return {
        status: 200,
        jsonBody: {
          checkId: check.id,
          status: check.status,
          officialServiceUrl,
        },
      };
    }),
});
