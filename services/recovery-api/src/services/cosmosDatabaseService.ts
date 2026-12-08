import type {
  Container,
  CosmosClient,
  Database,
  SqlQuerySpec,
} from '@azure/cosmos';
import type { IDatabaseService } from './interfaces/IDatabaseService.js';
import type { AppConfig } from './config.js';

interface StoredDocument {
  id: string;
  collection: string;
  ownerId?: string;
  [key: string]: unknown;
}

export class CosmosDatabaseService implements IDatabaseService {
  private localInitialization: Promise<void> | undefined;

  constructor(
    private readonly client: CosmosClient,
    private readonly config: AppConfig,
    private readonly local: boolean,
  ) {}

  async findAll<T>(collection: string, ownerId: string): Promise<T[]> {
    await this.ensureLocalContainers();
    const query: SqlQuerySpec = {
      query:
        'SELECT * FROM c WHERE c.collection = @collection AND c.ownerId = @ownerId',
      parameters: [
        { name: '@collection', value: collection },
        { name: '@ownerId', value: ownerId },
      ],
    };
    const result = await this.records()
      .items.query<StoredDocument>(query, {
        partitionKey: ownerId,
      })
      .fetchAll();
    return result.resources.map(
      ({ collection: _collection, ...item }) => item as T,
    );
  }

  async findById<T>(
    collection: string,
    id: string,
    ownerId: string,
  ): Promise<T | null> {
    await this.ensureLocalContainers();
    if (collection === 'users') {
      const query: SqlQuerySpec = {
        query:
          'SELECT TOP 1 * FROM c WHERE c.collection = @collection AND c.id = @id',
        parameters: [
          { name: '@collection', value: collection },
          { name: '@id', value: id },
        ],
      };
      const result = await this.users()
        .items.query<StoredDocument>(query)
        .fetchAll();
      const document = result.resources[0];
      if (!document || document.id !== id || document.id !== ownerId) {
        return null;
      }
      const { collection: _collection, ...item } = document;
      return item as T;
    }

    try {
      const response = await this.records()
        .item(id, ownerId)
        .read<StoredDocument>();
      const document = response.resource;
      if (!document || document.collection !== collection) {
        return null;
      }
      const { collection: _collection, ...item } = document;
      return item as T;
    } catch (error) {
      if (this.statusCode(error) === 404) {
        return null;
      }
      throw error;
    }
  }

  async findOne<T>(
    collection: string,
    field: string,
    value: string,
  ): Promise<T | null> {
    await this.ensureLocalContainers();
    if (!/^[A-Za-z][A-Za-z0-9]*$/.test(field)) {
      throw new Error('Unsupported database field');
    }
    const container = collection === 'users' ? this.users() : this.records();
    const query: SqlQuerySpec = {
      query: `SELECT TOP 1 * FROM c WHERE c.collection = @collection AND c["${field}"] = @value`,
      parameters: [
        { name: '@collection', value: collection },
        { name: '@value', value },
      ],
    };
    const response = await container.items
      .query<StoredDocument>(query)
      .fetchAll();
    const document = response.resources[0];
    if (!document) {
      return null;
    }
    const { collection: _collection, ...item } = document;
    return item as T;
  }

  async create<T extends { id: string }>(
    collection: string,
    item: T,
  ): Promise<T> {
    await this.ensureLocalContainers();
    const document = { ...item, collection } as StoredDocument;
    this.partitionFor(collection, item);
    await this.containerFor(collection).items.create(document);
    return item;
  }

  async update<T extends { id: string }>(
    collection: string,
    item: T,
  ): Promise<T> {
    await this.ensureLocalContainers();
    const document = { ...item, collection } as StoredDocument;
    const partition = this.partitionFor(collection, item);
    await this.containerFor(collection)
      .item(item.id, partition)
      .replace(document);
    return item;
  }

  async createMany<T extends { id: string; ownerId: string }>(
    entries: readonly { collection: string; item: T }[],
  ): Promise<void> {
    if (entries.length === 0) {
      return;
    }
    await this.ensureLocalContainers();
    const ownerId = entries[0].item.ownerId;
    if (entries.some(({ item }) => item.ownerId !== ownerId)) {
      throw new Error('Transactional records must belong to the same owner');
    }
    const operations = entries.map(({ collection, item }) => ({
      operationType: 'Create' as const,
      resourceBody: { ...item, collection },
    }));
    const response = await this.records().items.batch(operations, ownerId);
    const results = response.result ?? [];
    if (
      results.some(
        (operation) =>
          operation.statusCode < 200 || operation.statusCode >= 300,
      )
    ) {
      throw new Error('Could not persist recovery records atomically');
    }
  }

  async delete(
    collection: string,
    id: string,
    ownerId: string,
  ): Promise<boolean> {
    await this.ensureLocalContainers();
    const item = this.records().item(id, ownerId);
    try {
      const current = await item.read<StoredDocument>();
      if (!current.resource || current.resource.collection !== collection) {
        return false;
      }
      await item.delete();
      return true;
    } catch (error) {
      if (this.statusCode(error) === 404) {
        return false;
      }
      throw error;
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      await this.ensureLocalContainers();
      await this.client.database(this.config.cosmosDatabaseName).read();
      await this.records().read();
      await this.users().read();
      return true;
    } catch {
      return false;
    }
  }

  private async ensureLocalContainers(): Promise<void> {
    if (!this.local) {
      return;
    }
    if (!this.localInitialization) {
      this.localInitialization = this.initializeLocalContainers();
    }
    await this.localInitialization;
  }

  private async initializeLocalContainers(): Promise<void> {
    const databaseResponse = await this.client.databases.createIfNotExists({
      id: this.config.cosmosDatabaseName,
    });
    const database: Database = databaseResponse.database;
    await database.containers.createIfNotExists({
      id: this.config.cosmosRecordsContainer,
      partitionKey: { paths: ['/ownerId'] },
    });
    await database.containers.createIfNotExists({
      id: this.config.cosmosUsersContainer,
      partitionKey: { paths: ['/email'] },
      uniqueKeyPolicy: { uniqueKeys: [{ paths: ['/email'] }] },
    });
  }

  private records(): Container {
    return this.client
      .database(this.config.cosmosDatabaseName)
      .container(this.config.cosmosRecordsContainer);
  }

  private users(): Container {
    return this.client
      .database(this.config.cosmosDatabaseName)
      .container(this.config.cosmosUsersContainer);
  }

  private containerFor(collection: string): Container {
    return collection === 'users' ? this.users() : this.records();
  }

  private partitionFor(collection: string, item: { id: string }): string {
    if (collection === 'users') {
      const email = (item as { email?: unknown }).email;
      if (typeof email !== 'string' || email.length === 0) {
        throw new Error('User records require an email partition key');
      }
      return email;
    }
    const ownerId = (item as { ownerId?: unknown }).ownerId;
    if (typeof ownerId !== 'string' || ownerId.length === 0) {
      throw new Error('Owner-scoped records require an ownerId');
    }
    return ownerId;
  }

  private statusCode(error: unknown): number | undefined {
    if (typeof error === 'object' && error !== null && 'code' in error) {
      const { code } = error;
      if (typeof code === 'number') {
        return code;
      }
    }
    if (typeof error === 'object' && error !== null && 'statusCode' in error) {
      const { statusCode } = error;
      if (typeof statusCode === 'number') {
        return statusCode;
      }
    }
    return undefined;
  }
}
