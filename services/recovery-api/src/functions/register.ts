import { app } from '@azure/functions';
import { registerSchema } from '../../../shared/index.js';
import { getServices } from '../services/registry.js';
import { withHttp } from '../middleware/httpHandler.js';
import { validateBody } from '../middleware/validateRequest.js';

app.http('register', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'auth/register',
  handler: (request, context) =>
    withHttp(request, context, async () => {
      const body = await validateBody(request, registerSchema);
      const user = await getServices().auth.register(
        body.email,
        body.displayName,
        body.password,
      );
      return { status: 201, jsonBody: { user } };
    }),
});
