export interface IBlobStorageService {
  healthCheck(): Promise<boolean>;
  upload(
    container: string,
    name: string,
    content: Buffer,
    contentType?: string,
  ): Promise<string>;
}
