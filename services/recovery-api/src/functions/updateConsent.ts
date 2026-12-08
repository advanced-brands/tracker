import { app } from '@azure/functions';
import { consentSchema } from '../../../shared/index.js';
import type { ConsentPreferences } from '../../../shared/index.js';
import { requireUser, withHttp } from '../middleware/httpHandler.js';
import { validateBody } from '../middleware/validateRequest.js';
import { getServices } from '../services/registry.js';
import { getLogger } from '../logger.js';

const logger = getLogger('operations');
app.http('updateConsent', {
  methods: ['PATCH'],
  authLevel: 'anonymous',
  route: 'account/consent',
  handler: (request, context) =>
    withHttp(request, context, async () => {
      const user = await requireUser(request);
      const body = await validateBody(request, consentSchema);
      const consent: ConsentPreferences = {
        ownerId: user.id,
        recoveryNotifications: body.recoveryNotifications,
        locationRequests: false,
        updatedAt: new Date().toISOString(),
      };
      const storedConsent = { ...consent, id: user.id };
      const { database } = getServices();
      const existing = await database.findById<
        ConsentPreferences & { id: string }
      >('consent', user.id, user.id);
      if (existing) {
        await database.update('consent', storedConsent);
      } else {
        await database.create('consent', storedConsent);
      }
      logger.info(
        { operation: 'consent.updated' },
        'Owner consent preferences updated',
      );
      return { status: 200, jsonBody: { consent } };
    }),
});
