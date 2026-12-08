import { loadConfig } from './config.js';
import type { IDatabaseService } from './interfaces/IDatabaseService.js';
import type { IBlobStorageService } from './interfaces/IBlobStorageService.js';
import type { IAuthService } from './interfaces/IAuthService.js';
import { CosmosDatabaseService } from './cosmosDatabaseService.js';
import { BlobStorageService } from './blobStorageService.js';
import { AuthService } from './authService.js';
import {
  CosmosEmulatorClientProvider,
  ManagedIdentityCosmosClientProvider,
} from './providers/cosmosClientProviders.js';
import {
  AzuriteBlobClientProvider,
  ManagedIdentityBlobClientProvider,
} from './providers/blobClientProviders.js';
import type { ICosmosClientProvider } from './interfaces/ICosmosClientProvider.js';
import type { IBlobClientProvider } from './interfaces/IBlobClientProvider.js';
import type { AppConfig } from './config.js';

export interface ServiceRegistry {
  database: IDatabaseService;
  storage: IBlobStorageService;
  auth: IAuthService;
}

let services: ServiceRegistry | null = null;

export function createClientProviders(config: AppConfig): {
  cosmos: ICosmosClientProvider;
  blob: IBlobClientProvider;
} {
  if (config.environment === 'Development') {
    return {
      cosmos: new CosmosEmulatorClientProvider(config),
      blob: new AzuriteBlobClientProvider(config),
    };
  }
  return {
    cosmos: new ManagedIdentityCosmosClientProvider(config),
    blob: new ManagedIdentityBlobClientProvider(config),
  };
}

export function registerServices(registry: ServiceRegistry): void {
  services = registry;
}

export function clearServices(): void {
  services = null;
}

export function getServices(): ServiceRegistry {
  if (!services) {
    initializeServices();
  }
  if (!services) {
    throw new Error('Service initialization failed');
  }
  return services;
}

function initializeServices(): void {
  const config = loadConfig();
  const isDevelopment = config.environment === 'Development';
  const providers = createClientProviders(config);

  const database = new CosmosDatabaseService(
    providers.cosmos.getClient(),
    config,
    isDevelopment,
  );
  const storage = new BlobStorageService(providers.blob.getClient());
  const auth = new AuthService(database, config);
  services = { database, storage, auth };
}
