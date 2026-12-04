import type { JsonValue, Unsubscribe } from "@/core/types";
import type { StorageDriver } from "./drivers";

/** Migration d'une version N-1 vers la version N. */
export type Migration = (data: unknown) => unknown;

/**
 * Document versionné : `{ __v, data }`.
 * Les migrations sont indexées par la version cible.
 */
export interface DocumentSpec<T> {
  key: string;
  version: number;
  defaults: () => T;
  migrations?: Record<number, Migration>;
  /** Fusion avec les valeurs par défaut (défaut : fusion superficielle pour les objets). */
  merge?: (defaults: T, stored: unknown) => T;
}

interface Envelope {
  __v: number;
  data: unknown;
}

/** API de stockage scoppée pour une application ou un widget. */
export interface ScopedStorage {
  get<T extends JsonValue>(key: string): T | undefined;
  get<T extends JsonValue>(key: string, fallback: T): T;
  set(key: string, value: JsonValue): void;
  remove(key: string): void;
  keys(): string[];
  clear(): void;
  subscribe(key: string, listener: () => void): Unsubscribe;
}

const APP_PREFIX = "app:";

/**
 * Service de stockage :
 * - cache mémoire hydraté au démarrage (lectures synchrones),
 * - écritures transmises au pilote (asynchrones, erreurs rapportées),
 * - documents versionnés avec migrations,
 * - espaces de stockage indépendants par application.
 */
export class StorageService {
  private readonly cache = new Map<string, string>();
  private readonly listeners = new Map<string, Set<() => void>>();
  private readonly pending = new Set<Promise<void>>();
  private hydration: Promise<void> | null = null;

  constructor(
    readonly driver: StorageDriver,
    private readonly onError: (error: unknown) => void = (error) => console.error("[Storage]", error),
  ) {}

  hydrate(): Promise<void> {
    if (!this.hydration) {
      this.hydration = this.driver
        .loadAll()
        .then((entries) => {
          Object.entries(entries).forEach(([key, value]) => this.cache.set(key, value));
        })
        .catch((error) => this.onError(error));
    }
    return this.hydration;
  }

  getRaw(key: string): string | undefined {
    return this.cache.get(key);
  }

  get<T>(key: string): T | undefined {
    const raw = this.cache.get(key);
    if (raw === undefined) return undefined;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return undefined;
    }
  }

  set(key: string, value: unknown): void {
    const raw = JSON.stringify(value);
    if (raw === undefined) {
      this.remove(key);
      return;
    }
    if (this.cache.get(key) === raw) return;
    this.cache.set(key, raw);
    this.track(this.driver.write(key, raw));
    this.notify(key);
  }

  remove(key: string): void {
    if (!this.cache.has(key)) return;
    this.cache.delete(key);
    this.track(this.driver.delete(key));
    this.notify(key);
  }

  keys(prefix = ""): string[] {
    return [...this.cache.keys()].filter((key) => key.startsWith(prefix)).sort();
  }

  subscribe(key: string, listener: () => void): Unsubscribe {
    let set = this.listeners.get(key);
    if (!set) {
      set = new Set();
      this.listeners.set(key, set);
    }
    set.add(listener);
    return () => {
      set.delete(listener);
    };
  }

  /** Attend la fin des écritures en cours. */
  async flush(): Promise<void> {
    await Promise.all([...this.pending]);
  }

  // ----- Documents versionnés -------------------------------------------------

  readDocument<T>(spec: DocumentSpec<T>): T {
    const envelope = this.get<Envelope>(spec.key);
    const defaults = spec.defaults();
    if (!envelope || typeof envelope !== "object" || typeof envelope.__v !== "number") {
      return defaults;
    }
    let data = envelope.data;
    let version = envelope.__v;
    if (version > spec.version) {
      console.warn(`[Storage] "${spec.key}" v${version} est plus récent que v${spec.version} : valeurs par défaut.`);
      return defaults;
    }
    try {
      while (version < spec.version) {
        const migrate = spec.migrations?.[version + 1];
        if (!migrate) throw new Error(`Migration manquante vers v${version + 1}`);
        data = migrate(data);
        version += 1;
      }
    } catch (error) {
      console.warn(`[Storage] Migration de "${spec.key}" impossible, valeurs par défaut utilisées.`, error);
      return defaults;
    }
    const merged = (spec.merge ?? shallowMerge)(defaults, data);
    if (envelope.__v !== spec.version) this.writeDocument(spec, merged);
    return merged;
  }

  writeDocument<T>(spec: DocumentSpec<T>, data: T): void {
    this.set(spec.key, { __v: spec.version, data } satisfies Envelope);
  }

  // ----- Stockage par application -----------------------------------------------

  scoped(scopeId: string): ScopedStorage {
    const prefix = `${APP_PREFIX}${scopeId}:`;
    const service = this;
    function get<T extends JsonValue>(key: string): T | undefined;
    function get<T extends JsonValue>(key: string, fallback: T): T;
    function get<T extends JsonValue>(key: string, fallback?: T): T | undefined {
      const value = service.get<T>(prefix + key);
      return value === undefined ? fallback : value;
    }
    return {
      get,
      set: (key, value) => service.set(prefix + key, value),
      remove: (key) => service.remove(prefix + key),
      keys: () => service.keys(prefix).map((key) => key.slice(prefix.length)),
      clear: () => service.keys(prefix).forEach((key) => service.remove(key)),
      subscribe: (key, listener) => service.subscribe(prefix + key, listener),
    };
  }

  private track(promise: Promise<void>) {
    const tracked = promise.catch((error) => this.onError(error)).finally(() => this.pending.delete(tracked));
    this.pending.add(tracked);
  }

  private notify(key: string) {
    this.listeners.get(key)?.forEach((listener) => listener());
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function shallowMerge<T>(defaults: T, stored: unknown): T {
  if (isPlainObject(defaults) && isPlainObject(stored)) {
    return { ...defaults, ...stored } as T;
  }
  return (stored ?? defaults) as T;
}
