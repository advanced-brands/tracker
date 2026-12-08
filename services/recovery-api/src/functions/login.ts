import { app } from '@azure/functions';
import { loginSchema } from '../../../shared/index.js';
import { loadConfig } from '../services/config.js';
import { getServices } from '../services/registry.js';
import { withHttp } from '../middleware/httpHandler.js';
import { sessionCookie } from '../middleware/sessionCookie.js';
import { validateBody } from '../middleware/validateRequest.js';

app.http('login', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'auth/login',
  handler: (request, context) =>
    withHttp(request, context, async () => {
      const body = await validateBody(request, loginSchema);
      const session = await getServices().auth.login(body.email, body.password);
      return {
        status: 200,
        headers: {
          'Set-Cookie': sessionCookie(
            session.token,
            loadConfig().environment === 'Development',
          ),
        },
        jsonBody: { user: session.user },
      };
    }),
});
