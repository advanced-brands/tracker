import { AppError } from './AppError.js';

export class ValidationError extends AppError {
  constructor(message: string, details: Record<string, unknown> | null = null) {
    super(422, 'VALIDATION_ERROR', message, details);
  }
}
export class NotFoundError extends AppError {
  constructor(message = 'Resource was not found') {
    super(404, 'NOT_FOUND', message);
  }
}
export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required') {
    super(401, 'UNAUTHORIZED', message);
  }
}
export class ForbiddenError extends AppError {
  constructor(message = 'This action is not permitted') {
    super(403, 'FORBIDDEN', message);
  }
}
export class ConflictError extends AppError {
  constructor(message = 'Resource already exists') {
    super(409, 'CONFLICT', message);
  }
}
export class BadRequestError extends AppError {
  constructor(message = 'Request could not be processed') {
    super(400, 'BAD_REQUEST', message);
  }
}
