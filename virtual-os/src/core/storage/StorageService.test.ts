import { describe, expect, it } from "vitest";
import { MemoryStorageDriver } from "./drivers";
import { StorageService, type DocumentSpec } from "./StorageService";

describe("StorageService", () => {
  it("hydrate le cache depuis le pilote et écrit en retour", async () => {
    const driver = new MemoryStorageDriver({ greeting: JSON.stringify("bonjour") });
    const storage = new StorageService(driver);
    await storage.hydrate();
    expect(storage.get("greeting")).toBe("bonjour");
    storage.set("count", 3);
    await storage.flush();
    expect(driver.data.get("count")).toBe("3");
  });

  it("isole le stockage de chaque application", async () => {
    const storage = new StorageService(new MemoryStorageDriver());
    await storage.hydrate();
    const a = storage.scoped("app-a");
    const b = storage.scoped("app-b");
    a.set("key", "A");
    b.set("key", "B");
    expect(a.get("key")).toBe("A");
    expect(b.get("key")).toBe("B");
    expect(a.get("missing", 12)).toBe(12);
    a.clear();
    expect(a.keys()).toEqual([]);
    expect(b.keys()).toEqual(["key"]);
  });

  it("notifie les abonnés d'une clé", async () => {
    const storage = new StorageService(new MemoryStorageDriver());
    let calls = 0;
    storage.subscribe("k", () => (calls += 1));
    storage.set("k", 1);
    storage.set("k", 1); // inchangé : pas de notification
    storage.remove("k");
    expect(calls).toBe(2);
  });

  it("applique les migrations des documents versionnés", async () => {
    const driver = new MemoryStorageDriver({
      prefs: JSON.stringify({ __v: 1, data: { color: "red" } }),
    });
    const storage = new StorageService(driver);
    await storage.hydrate();
    const spec: DocumentSpec<{ colour: string; size: number }> = {
      key: "prefs",
      version: 2,
      defaults: () => ({ colour: "blue", size: 1 }),
      migrations: {
        2: (data) => ({ colour: (data as { color: string }).color }),
      },
    };
    expect(storage.readDocument(spec)).toEqual({ colour: "red", size: 1 });
    // la version migrée est réécrite
    expect(storage.get<{ __v: number }>("prefs")?.__v).toBe(2);
  });

  it("revient aux valeurs par défaut si une migration manque", async () => {
    const storage = new StorageService(
      new MemoryStorageDriver({ doc: JSON.stringify({ __v: 1, data: { a: 1 } }) }),
    );
    await storage.hydrate();
    const doc = storage.readDocument({ key: "doc", version: 3, defaults: () => ({ a: 0 }) });
    expect(doc).toEqual({ a: 0 });
  });
});
