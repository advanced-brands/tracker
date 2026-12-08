import { CosmosClient } from '@azure/cosmos';
import { DefaultAzureCredential } from '@azure/identity';
import type { AppConfig } from '../config.js';
import { requireHttpsEndpoint, requireSetting } from '../config.js';
import type { ICosmosClientProvider } from '../interfaces/ICosmosClientProvider.js';

function parseLocalConnectionString(connectionString: string): {
  endpoint: string;
  key: string;
} {
  const endpoint = connectionString.match(
    /(?:^|;)AccountEndpoint=([^;]+)/i,
  )?.[1];
  const key = connectionString.match(/(?:^|;)AccountKey=([^;]+)/i)?.[1];
  if (!endpoint || !key) {
    throw new Error(
      'COSMOS_CONNECTION_STRING must contain AccountEndpoint and AccountKey in Development',
    );
  }
  return { endpoint, key };
}

export class CosmosEmulatorClientProvider implements ICosmosClientProvider {
  private client: CosmosClient | undefined;

  constructor(private readonly config: AppConfig) {}

  getClient(): CosmosClient {
    if (!this.client) {
      const { endpoint, key } = parseLocalConnectionString(
        this.config.cosmosConnectionString ??
          requireSetting('COSMOS_CONNECTION_STRING'),
      );
      this.client = new CosmosClient({
        endpoint,
        key,
      });
    }
    return this.client;
  }
}

export class ManagedIdentityCosmosClientProvider
  implements ICosmosClientProvider
{
  private client: CosmosClient | undefined;

  constructor(private readonly config: AppConfig) {}

  getClient(): CosmosClient {
    if (!this.client) {
      const endpoint = requireHttpsEndpoint(
        'COSMOS_ENDPOINT',
        this.config.cosmosEndpoint ?? requireSetting('COSMOS_ENDPOINT'),
      );
      this.client = new CosmosClient({
        endpoint,
        aadCredentials: new DefaultAzureCredential(),
      });
    }
    return this.client;
  }
}
