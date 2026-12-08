import { app } from '@azure/functions';
import { recoveryIdSchema } from '../../../shared/index.js';
import { requireUser, withHttp } from '../middleware/httpHandler.js';
import { validateBody } from '../middleware/validateRequest.js';
import {
  assertRecoveryIdOwner,
  createRecoveryId,
} from '../services/recoveryOperations.js';
import { getServices } from '../services/registry.js';
import { getLogger } from '../logger.js';

const logger = getLogger('operations');
app.http('issueRecoveryId', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'recovery-ids',
  handler: (request, context) =>
    withHttp(request, context, async () => {
      const user = await requireUser(request);
      const body = await validateBody(request, recoveryIdSchema);
      assertRecoveryIdOwner(body.ownerId, user.id);
      const recoveryId = createRecoveryId(user.id);
      await getServices().database.create('recoveryIds', recoveryId);
      logger.info({ operation: 'recovery-id.issued' }, 'Recovery ID issued');
      return {
        status: 201,
        jsonBody: { recoveryId: recoveryId.value, status: recoveryId.status },
      };
    }),
});
