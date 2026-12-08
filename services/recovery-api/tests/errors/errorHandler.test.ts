import { describe, expect, it } from 'vitest';
import type { InvocationContext } from '@azure/functions';
import { registerSchema } from '@beacon/shared';
import { handleError } from '../../src/errors/errorHandler.js';

const context = { functionName: 'test' } as unknown as InvocationContext;

describe('error response contract', () => {
  it('returns a standard validation error with field details', () => {
    const result = registerSchema.safeParse({ email: 'not-an-email' });
    if (result.success) {
      throw new Error('Expected invalid registration input');
    }

    const response = handleError(result.error, context);
    expect(response.status).toBe(422);
    expect(response.jsonBody).toMatchObject({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed',
        details: { issues: expect.any(Array) },
      },
    });
  });

  it('does not expose internal exception messages', () => {
    const response = handleError(
      new Error('password database failure'),
      context,
    );
    expect(response.status).toBe(500);
    expect(response.jsonBody).toEqual({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An internal error occurred',
        details: null,
      },
    });
  });
});
