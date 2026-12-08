import type { BlobServiceClient } from '@azure/storage-blob';

export interface IBlobClientProvider {
  getClient(): BlobServiceClient;
}
