import { app } from '@azure/functions';
import { openApiDocument } from '../openapi.js';
import { withHttp } from '../middleware/httpHandler.js';

app.http('openapi', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'openapi.json',
  handler: (request, context) =>
    withHttp(request, context, async () => ({
      status: 200,
      jsonBody: openApiDocument,
    })),
});
