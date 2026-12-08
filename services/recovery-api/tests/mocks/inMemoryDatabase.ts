import type { IDatabaseService } from '../../src/services/interfaces/IDatabaseService.js';

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null) {
    return {};
  }
  return value as Record<string, unknown>;
}

export class InMemoryDatabase implements IDatabaseService {
  private readonly collections = new Map<string, Map<string, unknown>>();

  async findAll<T>(collection: string, ownerId: string): Promise<T[]> {
    return [...this.getCollection(collection).values()]
      .filter((item) => asRecord(item).ownerId === ownerId)
      .map((item) => item as T);
  }

  async findById<T>(
    collection: string,
    id: string,
    ownerId: string,
  ): Promise<T | null> {
    const item = this.getCollection(collection).get(id);
    if (!item) {
      return null;
    }
    const record = asRecord(item);
    const scopedOwner = collection === 'users' ? record.id : record.ownerId;
    return scopedOwner === ownerId ? (item as T) : null;
  }

  async findOne<T>(
    collection: string,
    field: string,
    value: string,
  ): Promise<T | null> {
    for (const item of this.getCollection(collection).values()) {
      if (asRecord(item)[field] === value) {
        return item as T;
      }
    }
    return null;
  }

  async create<T extends { id: string }>(
    collection: string,
    item: T,
  ): Promise<T> {
    this.getCollection(collection).set(item.id, item);
    return item;
  }

  async update<T extends { id: string }>(
    collection: string,
    item: T,
  ): Promise<T> {
    this.getCollection(collection).set(item.id, item);
    return item;
  }

  async createMany<T extends { id: string; ownerId: string }>(
    entries: readonly { collection: string; item: T }[],
  ): Promise<void> {
    if (
      entries.length > 0 &&
      entries.some(({ item }) => item.ownerId !== entries[0].item.ownerId)
    ) {
      throw new Error('Transactional records must belong to the same owner');
    }
    for (const { collection, item } of entries) {
      this.getCollection(collection).set(item.id, item);
    }
  }

  async delete(
    collection: string,
    id: string,
    ownerId: string,
  ): Promise<boolean> {
    const item = this.getCollection(collection).get(id);
    if (!item || asRecord(item).ownerId !== ownerId) {
      return false;
    }
    return this.getCollection(collection).delete(id);
  }

  async healthCheck(): Promise<boolean> {
    return true;
  }

  private getCollection(collection: string): Map<string, unknown> {
    let items = this.collections.get(collection);
    if (!items) {
      items = new Map<string, unknown>();
      this.collections.set(collection, items);
    }
    return items;
  }
}
