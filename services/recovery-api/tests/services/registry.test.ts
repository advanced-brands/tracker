import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AppConfig } from '../../src/services/config.js';
import {
  clearServices,
  createClientProviders,
  getServices,
  registerServices,
} from '../../src/services/registry.js';
import {
  CosmosEmulatorClientProvider,
  ManagedIdentityCosmosClientProvider,
} from '../../src/services/providers/cosmosClientProviders.js';
import {
  AzuriteBlobClientProvider,
  ManagedIdentityBlobClientProvider,
} from '../../src/services/providers/blobClientProviders.js';
import { InMemoryDatabase } from '../mocks/inMemoryDatabase.js';

const config: AppConfig = {
  environment: 'Development',
  cosmosEndpoint: 'http://localhost:8081',
  cosmosConnectionString:
    'AccountEndpoint=http://localhost:8081/;AccountKey=local-emulator-key',
  cosmosDatabaseName: 'beacon-test',
  cosmosRecordsContainer: 'records',
  cosmosUsersContainer: 'users',
  storageAccountUrl: 'http://127.0.0.1:10000/devstoreaccount1',
  storageConnectionString: 'UseDevelopmentStorage=true',
  azureStorageAccount: undefined,
  jwtIssuer: 'https://test.beacon.invalid',
  jwtAudience: 'beacon-test-api',
  jwtSigningKey: undefined,
};

afterEach(() => {
  clearServices();
  vi.unstubAllEnvs();
});

describe('service registry provider selection', () => {
  it('uses emulator implementations only for the exact Development value', () => {
    const development = createClientProviders(config);
    expect(development.cosmos).toBeInstanceOf(CosmosEmulatorClientProvider);
    expect(development.blob).toBeInstanceOf(AzuriteBlobClientProvider);

    for (const environment of ['', 'Production', 'Staging', 'development']) {
      const providers = createClientProviders({ ...config, environment });
      expect(providers.cosmos).toBeInstanceOf(
        ManagedIdentityCosmosClientProvider,
      );
      expect(providers.blob).toBeInstanceOf(ManagedIdentityBlobClientProvider);
    }
  });

  it('fails managed-identity provider initialization when its endpoint is missing', () => {
    vi.stubEnv('COSMOS_ENDPOINT', '');
    const providers = createClientProviders({
      ...config,
      environment: 'Production',
      cosmosEndpoint: undefined,
    });
    expect(() => providers.cosmos.getClient()).toThrow('COSMOS_ENDPOINT');
  });

  it('rejects insecure production resource endpoints', () => {
    const providers = createClientProviders({
      ...config,
      environment: 'Production',
      cosmosEndpoint: 'http://cosmos.example.invalid',
    });
    expect(() => providers.cosmos.getClient()).toThrow('HTTPS');
  });

  it('supports registered mocks and auto-initializes after clearing them', () => {
    const database = new InMemoryDatabase();
    const storage = {
      healthCheck: async () => true,
      upload: async () => 'memory://blob',
    };
    const auth = {
      register: async () => ({
        id: 'id',
        email: 'e@example.com',
        displayName: 'E',
        createdAt: 'now',
      }),
      login: async () => ({
        user: {
          id: 'id',
          email: 'e@example.com',
          displayName: 'E',
          createdAt: 'now',
        },
        token: 'test-token',
      }),
      authenticate: async () => ({
        id: 'id',
        email: 'e@example.com',
        displayName: 'E',
        createdAt: 'now',
      }),
      createUserRecord: () => ({
        id: 'id',
        email: 'e@example.com',
        displayName: 'E',
        createdAt: 'now',
        passwordHash: 'scrypt$hash',
      }),
    };
    registerServices({ database, storage, auth });
    expect(getServices().database).toBe(database);

    clearServices();
    vi.stubEnv('AZURE_FUNCTIONS_ENVIRONMENT', 'Development');
    vi.stubEnv('COSMOS_CONNECTION_STRING', config.cosmosConnectionString ?? '');
    vi.stubEnv(
      'STORAGE_CONNECTION_STRING',
      config.storageConnectionString ?? '',
    );
    vi.stubEnv('JWT_SIGNING_KEY', '');
    const autoInitialized = getServices();
    expect(autoInitialized.database).toBeDefined();
    expect(autoInitialized.storage).toBeDefined();
    expect(autoInitialized.auth).toBeDefined();
  });
});
