export interface CacheService {
  get(key: string): string | undefined;
  set(key: string, value: string): void;
}

export class InMemoryCacheService implements CacheService {
  private store = new Map<string, string>();

  get(key: string) {
    return this.store.get(key);
  }

  set(key: string, value: string) {
    this.store.set(key, value);
  }
}

