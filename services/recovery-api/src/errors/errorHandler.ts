import type { HttpResponseInit, InvocationContext } from '@azure/functions';
import { ZodError } from 'zod';
import { AppError } from './AppError.js';
import { getLogger } from '../logger.js';

const logger = getLogger('errors');

export function handleError(
  error: unknown,
  _context: InvocationContext,
): HttpResponseInit {
  if (error instanceof AppError) {
    logger.warn(
      { code: error.code, status: error.statusCode },
      'Request rejected',
    );
    return {
      status: error.statusCode,
      jsonBody: {
        error: {
          code: error.code,
          message: error.message,
          details: error.details,
        },
      },
    };
  }

  if (error instanceof ZodError) {
    return {
      status: 422,
      jsonBody: {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Request validation failed',
          details: {
            issues: error.issues.map((issue) => ({
              field: issue.path.join('.'),
              message: issue.message,
            })),
          },
        },
      },
    };
  }

  logger.error(
    { errorName: error instanceof Error ? error.name : 'UnknownError' },
    'Unhandled request failure',
  );
  return {
    status: 500,
    jsonBody: {
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An internal error occurred',
        details: null,
      },
    },
  };
}
