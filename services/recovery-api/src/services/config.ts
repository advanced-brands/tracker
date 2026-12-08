export interface AppConfig {
  environment: string;
  cosmosEndpoint: string | undefined;
  cosmosConnectionString: string | undefined;
  cosmosDatabaseName: string;
  cosmosRecordsContainer: string;
  cosmosUsersContainer: string;
  storageAccountUrl: string | undefined;
  storageConnectionString: string | undefined;
  azureStorageAccount: string | undefined;
  jwtIssuer: string;
  jwtAudience: string;
  jwtSigningKey: string | undefined;
}

export function requireSetting(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function requireHttpsEndpoint(name: string, value: string): string {
  let endpoint: URL;
  try {
    endpoint = new URL(value);
  } catch {
    throw new Error(`${name} must be a valid HTTPS endpoint`);
  }
  if (
    endpoint.protocol !== 'https:' ||
    endpoint.username ||
    endpoint.password
  ) {
    throw new Error(`${name} must be a valid HTTPS endpoint`);
  }
  return endpoint.toString();
}

export function loadConfig(): AppConfig {
  return {
    environment: process.env.AZURE_FUNCTIONS_ENVIRONMENT ?? 'Production',
    cosmosEndpoint: process.env.COSMOS_ENDPOINT,
    cosmosConnectionString: process.env.COSMOS_CONNECTION_STRING,
    cosmosDatabaseName: process.env.COSMOS_DATABASE_NAME ?? 'beacon-recovery',
    cosmosRecordsContainer:
      process.env.COSMOS_RECORDS_CONTAINER ?? 'recoveryRecords',
    cosmosUsersContainer: process.env.COSMOS_USERS_CONTAINER ?? 'users',
    storageAccountUrl: process.env.STORAGE_ACCOUNT_URL,
    storageConnectionString: process.env.STORAGE_CONNECTION_STRING,
    azureStorageAccount: process.env.AZURE_STORAGE_ACCOUNT,
    jwtIssuer: process.env.JWT_ISSUER ?? 'https://beacon-recovery.local',
    jwtAudience: process.env.JWT_AUDIENCE ?? 'beacon-recovery-api',
    jwtSigningKey: process.env.JWT_SIGNING_KEY,
  };
}
