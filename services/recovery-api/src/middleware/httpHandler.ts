import type {
  HttpRequest,
  HttpResponseInit,
  InvocationContext,
} from '@azure/functions';
import type { PublicUser } from '../../../shared/index.js';
import { getServices } from '../services/registry.js';
import { handleError } from '../errors/errorHandler.js';
import { UnauthorizedError } from '../errors/errorTypes.js';
import { getLogger } from '../logger.js';

const logger = getLogger('http');

export async function withHttp(
  request: HttpRequest,
  context: InvocationContext,
  operation: () => Promise<HttpResponseInit>,
): Promise<HttpResponseInit> {
  const startedAt = Date.now();
  let response: HttpResponseInit;
  try {
    response = await operation();
  } catch (error) {
    response = handleError(error, context);
  }
  const status = response.status ?? 200;
  const path = new URL(request.url).pathname;
  logger.info(
    {
      method: request.method,
      path,
      status,
      durationMs: Date.now() - startedAt,
      functionName: context.functionName,
    },
    'Request completed',
  );
  return { ...response, status };
}

export async function requireUser(request: HttpRequest): Promise<PublicUser> {
  const identity =
    request.headers.get('authorization') ?? request.headers.get('cookie');
  if (!identity) {
    throw new UnauthorizedError();
  }
  return getServices().auth.authenticate(identity);
}
