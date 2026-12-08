import type { BlobServiceClient } from '@azure/storage-blob';
import type { IBlobStorageService } from './interfaces/IBlobStorageService.js';

export class BlobStorageService implements IBlobStorageService {
  constructor(private readonly client: BlobServiceClient) {}

  async healthCheck(): Promise<boolean> {
    try {
      await this.client.getProperties();
      return true;
    } catch {
      return false;
    }
  }

  async upload(
    container: string,
    name: string,
    content: Buffer,
    contentType?: string,
  ): Promise<string> {
    const blobContainer = this.client.getContainerClient(container);
    await blobContainer.createIfNotExists();
    const blob = blobContainer.getBlockBlobClient(name);
    await blob.uploadData(content, {
      blobHTTPHeaders: contentType
        ? { blobContentType: contentType }
        : undefined,
    });
    return blob.url;
  }
}
