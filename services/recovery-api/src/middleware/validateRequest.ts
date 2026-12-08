import type { HttpRequest } from '@azure/functions';
import type { ZodType } from 'zod';
import { ValidationError } from '../errors/errorTypes.js';

export async function validateBody<T>(
  request: HttpRequest,
  schema: ZodType<T>,
): Promise<T> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ValidationError('Request body must be valid JSON');
  }
  const result = schema.safeParse(body);
  if (!result.success) {
    throw result.error;
  }
  return result.data;
}

export function validateParams<T>(params: unknown, schema: ZodType<T>): T {
  const result = schema.safeParse(params);
  if (!result.success) {
    throw result.error;
  }
  return result.data;
}
