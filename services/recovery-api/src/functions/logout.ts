import { app } from '@azure/functions';
import { withHttp } from '../middleware/httpHandler.js';
import { loadConfig } from '../services/config.js';
import { clearedSessionCookie } from '../middleware/sessionCookie.js';

app.http('logout', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'auth/logout',
  handler: (request, context) =>
    withHttp(request, context, async () => ({
      status: 204,
      headers: {
        'Set-Cookie': clearedSessionCookie(
          loadConfig().environment === 'Development',
        ),
      },
    })),
});
