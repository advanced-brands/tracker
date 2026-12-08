import { app } from '@azure/functions';
import { v4 as uuid } from 'uuid';
import { deviceIdParamsSchema, handoffSchema } from '../../../shared/index.js';
import { requireUser, withHttp } from '../middleware/httpHandler.js';
import { validateBody, validateParams } from '../middleware/validateRequest.js';
import {
  createRecoveryEvent,
  getOfficialServiceUrl,
  requireOwnedDevice,
} from '../services/recoveryOperations.js';
import { getServices } from '../services/registry.js';
import { getLogger } from '../logger.js';

interface HandoffRecord {
  id: string;
  ownerId: string;
  deviceId: string;
  platformAction: 'account-recovery' | 'find-device' | 'secure-device';
  consent: true;
  status: 'redirected';
  officialServiceUrl: string;
  createdAt: string;
}

const logger = getLogger('operations');

app.http('recordHandoff', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'devices/{deviceId}/handoffs',
  handler: (request, context) =>
    withHttp(request, context, async () => {
      const user = await requireUser(request);
      const { deviceId } = validateParams(
        { deviceId: request.params.deviceId },
        deviceIdParamsSchema,
      );
      const body = await validateBody(request, handoffSchema);
      const { database } = getServices();
      const device = await requireOwnedDevice(database, deviceId, user.id);
      const officialServiceUrl = getOfficialServiceUrl(
        device.platform,
        body.platformAction,
      );
      const handoff: HandoffRecord = {
        id: uuid(),
        ownerId: user.id,
        deviceId: device.id,
        platformAction: body.platformAction,
        consent: true,
        status: 'redirected',
        officialServiceUrl,
        createdAt: new Date().toISOString(),
      };
      const event = createRecoveryEvent(
        user.id,
        device.id,
        'official-recovery-handoff',
        'redirected',
      );
      await database.createMany<{ id: string; ownerId: string }>([
        { collection: 'handoffs', item: handoff },
        { collection: 'history', item: event },
      ]);
      logger.info(
        { operation: 'official-handoff.recorded' },
        'Official platform handoff recorded',
      );
      return {
        status: 201,
        jsonBody: {
          handoffId: handoff.id,
          status: handoff.status,
          officialServiceUrl,
        },
      };
    }),
});
