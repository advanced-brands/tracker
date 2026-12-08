import { app } from '@azure/functions';
import { v4 as uuid } from 'uuid';
import type { Device } from '../../../shared/index.js';
import { enrollDeviceSchema } from '../../../shared/index.js';
import { requireUser, withHttp } from '../middleware/httpHandler.js';
import { validateBody } from '../middleware/validateRequest.js';
import {
  createRecoveryEvent,
  createRecoveryId,
} from '../services/recoveryOperations.js';
import { getServices } from '../services/registry.js';
import { getLogger } from '../logger.js';

const logger = getLogger('operations');
app.http('enrollDevice', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'devices',
  handler: (request, context) =>
    withHttp(request, context, async () => {
      const user = await requireUser(request);
      const body = await validateBody(request, enrollDeviceSchema);
      const recoveryId = createRecoveryId(user.id);
      const now = new Date().toISOString();
      const device: Device = {
        id: uuid(),
        ownerId: user.id,
        nickname: body.nickname,
        platform: body.platform,
        deviceType: body.deviceType,
        ...(body.reference === undefined ? {} : { reference: body.reference }),
        recoveryId: recoveryId.value,
        status: 'verification-pending',
        createdAt: now,
        updatedAt: now,
      };
      const event = createRecoveryEvent(
        user.id,
        device.id,
        'device-enrolled',
        'completed',
      );
      await getServices().database.createMany<{ id: string; ownerId: string }>([
        { collection: 'recoveryIds', item: recoveryId },
        { collection: 'devices', item: device },
        { collection: 'history', item: event },
      ]);
      logger.info({ operation: 'device.enrolled' }, 'Owner device enrolled');
      return {
        status: 201,
        jsonBody: { device, recoveryId: recoveryId.value },
      };
    }),
});
