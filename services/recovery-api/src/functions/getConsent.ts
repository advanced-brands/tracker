import { app } from '@azure/functions';
import type { ConsentPreferences } from '../../../shared/index.js';
import { requireUser, withHttp } from '../middleware/httpHandler.js';
import { getServices } from '../services/registry.js';

app.http('getConsent', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'account/consent',
  handler: (request, context) =>
    withHttp(request, context, async () => {
      const user = await requireUser(request);
      const stored = await getServices().database.findById<
        ConsentPreferences & { id: string }
      >('consent', user.id, user.id);
      const consent: ConsentPreferences = stored
        ? {
            ownerId: user.id,
            recoveryNotifications: stored.recoveryNotifications,
            locationRequests: false,
            updatedAt: stored.updatedAt,
          }
        : {
            ownerId: user.id,
            recoveryNotifications: true,
            locationRequests: false,
            updatedAt: new Date().toISOString(),
          };
      return { status: 200, jsonBody: { consent } };
    }),
});
