export interface IDatabaseService {
  findAll<T>(collection: string, ownerId: string): Promise<T[]>;
  findById<T>(
    collection: string,
    id: string,
    ownerId: string,
  ): Promise<T | null>;
  findOne<T>(
    collection: string,
    field: string,
    value: string,
  ): Promise<T | null>;
  create<T extends { id: string }>(collection: string, item: T): Promise<T>;
  update<T extends { id: string }>(collection: string, item: T): Promise<T>;
  createMany<T extends { id: string; ownerId: string }>(
    entries: readonly { collection: string; item: T }[],
  ): Promise<void>;
  delete(collection: string, id: string, ownerId: string): Promise<boolean>;
  healthCheck(): Promise<boolean>;
}
