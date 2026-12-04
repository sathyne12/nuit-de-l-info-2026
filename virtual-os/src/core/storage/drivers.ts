/**
 * Pilote de stockage bas niveau (clé → chaîne).
 * Remplaçable par un backend distant ou le système de sauvegarde du jeu
 * sans modifier les applications : seul le StorageService l'utilise.
 */
export interface StorageDriver {
  readonly name: string;
  loadAll(): Promise<Record<string, string>>;
  write(key: string, value: string): Promise<void>;
  delete(key: string): Promise<void>;
}

/** Stockage navigateur. Les clés sont préfixées pour éviter les collisions avec l'hôte. */
export class LocalStorageDriver implements StorageDriver {
  readonly name = "localStorage";

  constructor(private readonly namespace = "vos") {}

  private get storage(): Storage | null {
    try {
      return typeof window !== "undefined" ? window.localStorage : null;
    } catch {
      return null;
    }
  }

  async loadAll(): Promise<Record<string, string>> {
    const storage = this.storage;
    const result: Record<string, string> = {};
    if (!storage) return result;
    const prefix = `${this.namespace}:`;
    for (let i = 0; i < storage.length; i += 1) {
      const key = storage.key(i);
      if (key?.startsWith(prefix)) {
        const value = storage.getItem(key);
        if (value !== null) result[key.slice(prefix.length)] = value;
      }
    }
    return result;
  }

  async write(key: string, value: string): Promise<void> {
    this.storage?.setItem(`${this.namespace}:${key}`, value);
  }

  async delete(key: string): Promise<void> {
    this.storage?.removeItem(`${this.namespace}:${key}`);
  }
}

/** Stockage volatil (tests, mode jeu sans sauvegarde, SSR). */
export class MemoryStorageDriver implements StorageDriver {
  readonly name = "memory";
  readonly data = new Map<string, string>();

  constructor(initial: Record<string, string> = {}) {
    Object.entries(initial).forEach(([key, value]) => this.data.set(key, value));
  }

  async loadAll(): Promise<Record<string, string>> {
    return Object.fromEntries(this.data);
  }
  async write(key: string, value: string): Promise<void> {
    this.data.set(key, value);
  }
  async delete(key: string): Promise<void> {
    this.data.delete(key);
  }
}
