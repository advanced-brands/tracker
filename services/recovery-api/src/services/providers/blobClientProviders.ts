import { DefaultAzureCredential } from '@azure/identity';
import { BlobServiceClient } from '@azure/storage-blob';
import type { AppConfig } from '../config.js';
import { requireHttpsEndpoint, requireSetting } from '../config.js';
import type { IBlobClientProvider } from '../interfaces/IBlobClientProvider.js';

export class AzuriteBlobClientProvider implements IBlobClientProvider {
  private client: BlobServiceClient | undefined;

  constructor(private readonly config: AppConfig) {}

  getClient(): BlobServiceClient {
    if (!this.client) {
      this.client = BlobServiceClient.fromConnectionString(
        this.config.storageConnectionString ??
          requireSetting('STORAGE_CONNECTION_STRING'),
      );
    }
    return this.client;
  }
}

export class ManagedIdentityBlobClientProvider implements IBlobClientProvider {
  private client: BlobServiceClient | undefined;

  constructor(private readonly config: AppConfig) {}

  getClient(): BlobServiceClient {
    if (!this.client) {
      const account =
        this.config.azureStorageAccount ??
        requireSetting('AZURE_STORAGE_ACCOUNT');
      const endpoint = requireHttpsEndpoint(
        'STORAGE_ACCOUNT_URL',
        this.config.storageAccountUrl ??
          `https://${account}.blob.core.windows.net`,
      );
      this.client = new BlobServiceClient(
        endpoint,
        new DefaultAzureCredential(),
      );
    }
    return this.client;
  }
}
