import { app } from '@azure/functions';
import { requireUser, withHttp } from '../middleware/httpHandler.js';

app.http('me', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'auth/me',
  handler: (request, context) =>
    withHttp(request, context, async () => ({
      status: 200,
      jsonBody: { user: await requireUser(request) },
    })),
});
