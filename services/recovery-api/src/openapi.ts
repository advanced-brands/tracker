const jsonRequest = (schema: string) => ({
  required: true,
  content: {
    'application/json': {
      schema: { $ref: `#/components/schemas/${schema}` },
    },
  },
});

const jsonResponse = (description: string, schema?: string) => ({
  description,
  ...(schema
    ? {
        content: {
          'application/json': {
            schema: { $ref: `#/components/schemas/${schema}` },
          },
        },
      }
    : {}),
});

const deviceIdParameter = {
  in: 'path',
  name: 'deviceId',
  required: true,
  schema: { type: 'string', format: 'uuid' },
};

const authRequired = [{ SessionCookie: [] }];

export const openApiDocument = {
  openapi: '3.0.3',
  info: {
    title: 'Beacon Recovery API',
    version: '1.0.0',
    description:
      'Owner-authenticated recovery IDs, device enrollment, and official-service handoffs.',
  },
  servers: [{ url: '/' }],
  paths: {
    '/api/health': {
      get: {
        summary: 'Check API and essential service health',
        responses: {
          '200': jsonResponse('Healthy or degraded', 'HealthResponse'),
          '503': jsonResponse(
            'Essential services unavailable',
            'HealthResponse',
          ),
        },
      },
    },
    '/api/auth/register': {
      post: {
        summary: 'Create a portal account',
        requestBody: jsonRequest('RegisterRequest'),
        responses: {
          '201': jsonResponse('Account created', 'UserResponse'),
          '409': jsonResponse('Email is already registered', 'ErrorResponse'),
          '422': jsonResponse('Invalid input', 'ErrorResponse'),
        },
      },
    },
    '/api/auth/login': {
      post: {
        summary: 'Create a short-lived authenticated session',
        requestBody: jsonRequest('LoginRequest'),
        responses: {
          '200': jsonResponse(
            'Session cookie set; token is not returned in the response body',
            'UserResponse',
          ),
          '401': jsonResponse('Invalid credentials', 'ErrorResponse'),
        },
      },
      '/api/auth/logout': {
        post: {
          summary: 'Clear the current portal session cookie',
          responses: {
            '204': jsonResponse('Session cookie cleared'),
          },
        },
      },
    },
    '/api/auth/me': {
      get: {
        security: authRequired,
        summary: 'Get the authenticated portal user',
        responses: {
          '200': jsonResponse('Current user', 'UserResponse'),
          '401': jsonResponse('Authentication required', 'ErrorResponse'),
        },
      },
    },
    '/api/recovery-ids': {
      post: {
        security: authRequired,
        summary: 'Issue a recovery ID to the authenticated owner',
        requestBody: jsonRequest('RecoveryIdRequest'),
        responses: {
          '201': jsonResponse('Recovery ID issued', 'RecoveryIdResponse'),
          '401': jsonResponse('Authentication required', 'ErrorResponse'),
          '403': jsonResponse('Owner mismatch', 'ErrorResponse'),
          '422': jsonResponse('Invalid input', 'ErrorResponse'),
        },
      },
    },
    '/api/devices': {
      get: {
        security: authRequired,
        summary: 'List the authenticated owner’s devices',
        responses: {
          '200': jsonResponse('Owner-scoped device list', 'DevicesResponse'),
          '401': jsonResponse('Authentication required', 'ErrorResponse'),
        },
      },
      post: {
        security: authRequired,
        summary: 'Enroll an owner device',
        requestBody: jsonRequest('EnrollDeviceRequest'),
        responses: {
          '201': jsonResponse(
            'Device and recovery ID created',
            'EnrollDeviceResponse',
          ),
          '401': jsonResponse('Authentication required', 'ErrorResponse'),
          '422': jsonResponse('Invalid input', 'ErrorResponse'),
        },
      },
    },
    '/api/devices/{deviceId}/ownership-checks': {
      post: {
        security: authRequired,
        summary: 'Start an official ownership-verification handoff',
        parameters: [deviceIdParameter],
        requestBody: jsonRequest('OwnershipCheckRequest'),
        responses: {
          '200': jsonResponse(
            'Verification flow started; no ownership claim is made',
            'OwnershipCheckResponse',
          ),
          '403': jsonResponse('Not permitted', 'ErrorResponse'),
          '404': jsonResponse('Device not found', 'ErrorResponse'),
          '422': jsonResponse('Invalid input', 'ErrorResponse'),
        },
      },
    },
    '/api/devices/{deviceId}/handoffs': {
      post: {
        security: authRequired,
        summary: 'Record consented handoff to a fixed official platform URL',
        parameters: [deviceIdParameter],
        requestBody: jsonRequest('HandoffRequest'),
        responses: {
          '201': jsonResponse(
            'Handoff recorded using a fixed official URL',
            'HandoffResponse',
          ),
          '403': jsonResponse('Not permitted', 'ErrorResponse'),
          '404': jsonResponse('Device not found', 'ErrorResponse'),
          '422': jsonResponse('Consent or request is invalid', 'ErrorResponse'),
        },
      },
    },
    '/api/devices/{deviceId}/history': {
      get: {
        security: authRequired,
        summary: 'Read history for an owner device',
        parameters: [deviceIdParameter],
        responses: {
          '200': jsonResponse(
            'Owner-visible recovery events',
            'HistoryResponse',
          ),
          '401': jsonResponse('Authentication required', 'ErrorResponse'),
          '404': jsonResponse('Device not found', 'ErrorResponse'),
        },
      },
    },
    '/api/account/consent': {
      get: {
        security: authRequired,
        summary: 'Read the authenticated owner’s recovery consent preferences',
        responses: {
          '200': jsonResponse('Owner consent preferences', 'ConsentResponse'),
          '401': jsonResponse('Authentication required', 'ErrorResponse'),
        },
      },
      patch: {
        security: authRequired,
        summary: 'Update owner recovery consent preferences',
        requestBody: jsonRequest('ConsentRequest'),
        responses: {
          '200': jsonResponse('Consent preferences updated', 'ConsentResponse'),
          '401': jsonResponse('Authentication required', 'ErrorResponse'),
          '422': jsonResponse('Invalid input', 'ErrorResponse'),
        },
      },
    },
  },
  components: {
    securitySchemes: {
      SessionCookie: { type: 'apiKey', in: 'cookie', name: 'beacon_session' },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        required: ['error'],
        properties: {
          error: {
            type: 'object',
            required: ['code', 'message', 'details'],
            properties: {
              code: {
                type: 'string',
                enum: [
                  'VALIDATION_ERROR',
                  'BAD_REQUEST',
                  'NOT_FOUND',
                  'CONFLICT',
                  'UNAUTHORIZED',
                  'FORBIDDEN',
                  'INTERNAL_ERROR',
                ],
              },
              message: { type: 'string' },
              details: { type: 'object', nullable: true },
            },
          },
        },
      },
      HealthResponse: {
        type: 'object',
        required: ['status', 'services'],
        properties: {
          status: {
            type: 'string',
            enum: ['healthy', 'degraded', 'unhealthy'],
          },
          services: {
            type: 'object',
            additionalProperties: { type: 'boolean' },
          },
        },
      },
      PublicUser: {
        type: 'object',
        required: ['id', 'email', 'displayName', 'createdAt'],
        properties: {
          id: { type: 'string', format: 'uuid' },
          email: { type: 'string', format: 'email' },
          displayName: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      UserResponse: {
        type: 'object',
        required: ['user'],
        properties: { user: { $ref: '#/components/schemas/PublicUser' } },
      },
      RecoveryIdResponse: {
        type: 'object',
        required: ['recoveryId', 'status'],
        properties: {
          recoveryId: { type: 'string' },
          status: { type: 'string', enum: ['active'] },
        },
      },
      Device: {
        type: 'object',
        required: [
          'id',
          'ownerId',
          'nickname',
          'platform',
          'deviceType',
          'recoveryId',
          'status',
          'createdAt',
          'updatedAt',
        ],
        properties: {
          id: { type: 'string', format: 'uuid' },
          ownerId: { type: 'string', format: 'uuid' },
          nickname: { type: 'string' },
          platform: { type: 'string', enum: ['apple', 'google', 'microsoft'] },
          deviceType: { type: 'string', enum: ['phone', 'tablet', 'laptop'] },
          reference: { type: 'string' },
          recoveryId: { type: 'string' },
          status: {
            type: 'string',
            enum: ['verification-pending', 'verified', 'recovery-ready'],
          },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      DevicesResponse: {
        type: 'object',
        required: ['devices'],
        properties: {
          devices: {
            type: 'array',
            items: { $ref: '#/components/schemas/Device' },
          },
        },
      },
      EnrollDeviceResponse: {
        type: 'object',
        required: ['device', 'recoveryId'],
        properties: {
          device: { $ref: '#/components/schemas/Device' },
          recoveryId: { type: 'string' },
        },
      },
      OwnershipCheckResponse: {
        type: 'object',
        required: ['checkId', 'status', 'officialServiceUrl'],
        properties: {
          checkId: { type: 'string', format: 'uuid' },
          status: { type: 'string', enum: ['started', 'completed'] },
          officialServiceUrl: { type: 'string', format: 'uri' },
        },
      },
      HandoffResponse: {
        type: 'object',
        required: ['handoffId', 'status', 'officialServiceUrl'],
        properties: {
          handoffId: { type: 'string', format: 'uuid' },
          status: { type: 'string', enum: ['redirected'] },
          officialServiceUrl: { type: 'string', format: 'uri' },
        },
      },
      HistoryResponse: {
        type: 'object',
        required: ['events'],
        properties: {
          events: {
            type: 'array',
            items: {
              type: 'object',
              required: [
                'id',
                'ownerId',
                'deviceId',
                'action',
                'result',
                'createdAt',
              ],
              properties: {
                id: { type: 'string', format: 'uuid' },
                ownerId: { type: 'string', format: 'uuid' },
                deviceId: { type: 'string', format: 'uuid' },
                action: {
                  type: 'string',
                  enum: [
                    'ownership-verification',
                    'official-recovery-handoff',
                    'device-enrolled',
                  ],
                },
                result: { type: 'string' },
                createdAt: { type: 'string', format: 'date-time' },
              },
            },
          },
        },
      },
      ConsentResponse: {
        type: 'object',
        required: ['consent'],
        properties: {
          consent: {
            type: 'object',
            required: [
              'ownerId',
              'recoveryNotifications',
              'locationRequests',
              'updatedAt',
            ],
            properties: {
              ownerId: { type: 'string', format: 'uuid' },
              recoveryNotifications: { type: 'boolean' },
              locationRequests: { type: 'boolean', enum: [false] },
              updatedAt: { type: 'string', format: 'date-time' },
            },
          },
        },
      },
      RegisterRequest: {
        type: 'object',
        required: ['email', 'displayName', 'password'],
        properties: {
          email: { type: 'string', format: 'email', maxLength: 254 },
          displayName: { type: 'string', minLength: 1, maxLength: 100 },
          password: { type: 'string', minLength: 12, maxLength: 128 },
        },
        additionalProperties: false,
      },
      LoginRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email', maxLength: 254 },
          password: { type: 'string', minLength: 1, maxLength: 128 },
        },
        additionalProperties: false,
      },
      RecoveryIdRequest: {
        type: 'object',
        required: ['ownerId'],
        properties: { ownerId: { type: 'string', format: 'uuid' } },
        additionalProperties: false,
      },
      EnrollDeviceRequest: {
        type: 'object',
        required: ['nickname', 'platform', 'deviceType'],
        properties: {
          nickname: { type: 'string', minLength: 1, maxLength: 80 },
          platform: { type: 'string', enum: ['apple', 'google', 'microsoft'] },
          deviceType: { type: 'string', enum: ['phone', 'tablet', 'laptop'] },
          reference: { type: 'string', maxLength: 120 },
        },
        additionalProperties: false,
      },
      OwnershipCheckRequest: {
        type: 'object',
        required: ['method'],
        properties: {
          method: {
            type: 'string',
            enum: ['device-possession', 'official-account-recovery'],
          },
        },
        additionalProperties: false,
      },
      HandoffRequest: {
        type: 'object',
        required: ['platformAction', 'consent'],
        properties: {
          platformAction: {
            type: 'string',
            enum: ['account-recovery', 'find-device', 'secure-device'],
          },
          consent: { type: 'boolean', enum: [true] },
        },
        additionalProperties: false,
      },
      ConsentRequest: {
        type: 'object',
        required: ['recoveryNotifications', 'locationRequests'],
        properties: {
          recoveryNotifications: { type: 'boolean' },
          locationRequests: { type: 'boolean', enum: [false] },
        },
        additionalProperties: false,
      },
    },
  },
} as const;
