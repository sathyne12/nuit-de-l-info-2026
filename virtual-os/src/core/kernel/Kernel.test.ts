import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { MemoryStorageDriver } from "@/core/storage";
import { defineApp } from "@/core/registry";
import { silentSoundPlayer } from "@/core/notifications";
import { MockGameBridge } from "@/integrations/demo/MockGameBridge";
import { GameBridgeAdapter } from "@/integrations/game/GameBridgeAdapter";
import { createOSApi } from "@/sdk/createOSApi";
import { PermissionDeniedError } from "@/core/permissions";
import type { GameBridge } from "@/core/types";
import { createKernel } from "./Kernel";

const Icon = () => null;
const View = () => createElement("div");

const apps = [
  defineApp({ id: "notes", name: "Notes", icon: Icon, component: View, showOnDesktop: true, pinnedToTaskbar: true }),
  defineApp({ id: "single", name: "Single", icon: Icon, component: View, singleton: true }),
  defineApp({ id: "gamer", name: "Gamer", icon: Icon, component: View, permissions: ["game"] }),
  defineApp({ id: "shop", name: "Shop", icon: Icon, component: View, permissions: ["wallet", "inventory"] }),
  defineApp({ id: "demo-only", name: "Demo only", icon: Icon, component: View, modes: ["demo"] }),
];

async function boot(bridge: GameBridge = new MockGameBridge({ latency: 0 }), mode: "demo" | "game" = "demo") {
  const kernel = createKernel({ mode, bridge, storage: new MemoryStorageDriver(), apps, sound: silentSoundPlayer });
  kernel.setViewport(1600, 900);
  await kernel.start();
  return kernel;
}

describe("Kernel", () => {
  it("applique les valeurs par défaut des manifestes au bureau et à la barre des tâches", async () => {
    const kernel = await boot();
    expect(kernel.desktop.layout.shortcuts).toContain("notes");
    expect(kernel.desktop.layout.pinned).toEqual(["notes"]);
    kernel.stop();
  });

  it("ouvre plusieurs instances, mais une seule pour les singletons", async () => {
    const kernel = await boot();
    const a = kernel.apps.open("notes");
    const b = kernel.apps.open("notes");
    expect(a).not.toBe(b);
    const s1 = kernel.apps.open("single");
    const s2 = kernel.apps.open("single", { args: { tab: 2 } });
    expect(s1).toBe(s2);
    expect(kernel.windows.get(s1!)?.args).toEqual({ tab: 2 });
    kernel.stop();
  });

  it("n'installe pas les applications réservées à un autre mode", async () => {
    const kernel = await boot(new GameBridgeAdapter(), "game");
    expect(kernel.apps.open("demo-only")).toBeNull();
    kernel.stop();
  });

  it("émet app:opened / app:closed et prévient le jeu", async () => {
    const bridge = new MockGameBridge({ latency: 0 });
    const kernel = await boot(bridge);
    const closed = vi.fn();
    kernel.events.on("app:closed", closed);
    const id = kernel.apps.open("notes")!;
    kernel.apps.close("notes");
    expect(closed).toHaveBeenCalledWith({ appId: "notes", windowId: id });
    const appMessages = bridge.getSentMessages().filter((message) => message.type.startsWith("app:"));
    expect(appMessages.map((message) => message.type)).toEqual(["app:opened", "app:closed"]);
    kernel.stop();
  });

  it("transmet les événements du jeu sur le bus et en notifications", async () => {
    const bridge = new MockGameBridge({ latency: 0 });
    const kernel = await boot(bridge);
    const onWorld = vi.fn();
    kernel.events.on("game:world:changed", onWorld);
    bridge.simulate("world:changed", { key: "time", value: "night" });
    bridge.simulate("notification", { title: "Depuis le jeu" });
    expect(onWorld).toHaveBeenCalledWith({ key: "time", value: "night" });
    expect(kernel.notifications.items[0]).toMatchObject({ title: "Depuis le jeu", source: "game" });
    kernel.stop();
  });

  it("conserve fenêtres et données quand la tablette est rangée, et relaie les notifications au HUD", async () => {
    const bridge = new GameBridgeAdapter({ initialTabletState: "FULLSCREEN" });
    const hud = vi.fn();
    bridge.host.on("notification:hud", hud);
    const kernel = await boot(bridge, "game");
    const id = kernel.apps.open("notes")!;
    bridge.host.setTabletState("CLOSED");
    expect(kernel.display.tabletState).toBe("CLOSED");
    expect(kernel.windows.get(id)).toBeDefined();
    kernel.notify({ title: "Pendant la fermeture" });
    expect(hud).toHaveBeenCalledWith(expect.objectContaining({ title: "Pendant la fermeture" }));
    bridge.host.setTabletState("TABLET_3D");
    expect(kernel.windows.get(id)).toBeDefined();
    kernel.stop();
  });

  it("vérifie les permissions déclarées par les applications", async () => {
    const kernel = await boot();
    const notes = createOSApi(kernel, { kind: "app", appId: "notes", windowId: "w" });
    const gamer = createOSApi(kernel, { kind: "app", appId: "gamer", windowId: "w" });
    expect(() => notes.game.send("custom", { name: "x", data: 1 })).toThrow(PermissionDeniedError);
    expect(() => gamer.game.send("custom", { name: "x", data: 1 })).not.toThrow();
    expect(() => notes.settings.set("theme", "light")).toThrow(PermissionDeniedError);
    expect(() => notes.storage.set("gamer", "k", 1)).toThrow();
    notes.storage.set("notes", "k", 1);
    expect(notes.storage.get("notes", "k")).toBe(1);
    kernel.stop();
  });

  it("partage le portefeuille entre applications, avec la permission wallet", async () => {
    const kernel = await boot();
    const notes = createOSApi(kernel, { kind: "app", appId: "notes", windowId: "w" });
    const shop = createOSApi(kernel, { kind: "app", appId: "shop", windowId: "w" });
    expect(() => notes.wallet.balance()).toThrow(PermissionDeniedError);
    expect(() => notes.wallet.credit(10)).toThrow(PermissionDeniedError);
    const start = shop.wallet.balance();
    const seen = vi.fn();
    shop.wallet.subscribe(seen);
    expect(shop.wallet.debit(start + 1, "Trop cher")).toMatchObject({ ok: false, error: "insufficient-funds" });
    expect(shop.wallet.debit(10, "Ration")).toMatchObject({ ok: true, balance: start - 10 });
    expect(shop.wallet.transactions(1)[0]).toMatchObject({ source: "shop", reason: "Ration" });
    expect(seen).toHaveBeenCalledWith(start - 10, expect.objectContaining({ amount: -10 }));
    expect(() => shop.wallet.set(0)).toThrow(PermissionDeniedError);
    kernel.stop();
  });

  it("laisse le jeu créditer, débiter et lire le solde par le GameBridge", async () => {
    const bridge = new GameBridgeAdapter({ initialTabletState: "FULLSCREEN" });
    const changed = vi.fn();
    const results = vi.fn();
    bridge.host.on("wallet:changed", changed);
    bridge.host.on("wallet:result", results);
    const kernel = createKernel({ mode: "game", bridge, storage: new MemoryStorageDriver(), apps, sound: silentSoundPlayer, initialBalance: 100 });
    await kernel.start();
    await Promise.resolve();
    expect(changed).toHaveBeenLastCalledWith({ balance: 100, transaction: null });

    bridge.host.emit("wallet:credit", { amount: 40, reason: "Vente", requestId: "r1" });
    expect(kernel.wallet.balance).toBe(140);
    expect(results).toHaveBeenLastCalledWith({ requestId: "r1", ok: true, balance: 140 });
    expect(changed).toHaveBeenLastCalledWith({ balance: 140, transaction: expect.objectContaining({ source: "game", reason: "Vente" }) });

    bridge.host.emit("wallet:debit", { amount: 500, requestId: "r2" });
    expect(results).toHaveBeenLastCalledWith(expect.objectContaining({ requestId: "r2", ok: false, error: "insufficient-funds", balance: 140 }));

    bridge.host.emit("wallet:set", { balance: 7 });
    expect(kernel.wallet.balance).toBe(7);

    changed.mockClear();
    bridge.host.emit("wallet:sync", {});
    expect(changed).toHaveBeenCalledWith({ balance: 7, transaction: null });
    kernel.stop();
  });

  it("laisse le jeu ajouter, retirer et utiliser des objets par le GameBridge", async () => {
    const bridge = new GameBridgeAdapter({ initialTabletState: "FULLSCREEN" });
    const changed = vi.fn();
    const results = vi.fn();
    const used = vi.fn();
    bridge.host.on("inventory:changed", changed);
    bridge.host.on("inventory:result", results);
    bridge.host.on("inventory:used", used);
    const kernel = createKernel({
      mode: "game",
      bridge,
      storage: new MemoryStorageDriver(),
      apps,
      sound: silentSoundPlayer,
      initialInventory: [{ itemId: "eau", quantity: 1 }],
    });
    await kernel.start();
    await Promise.resolve();
    expect(changed).toHaveBeenLastCalledWith({ items: [expect.objectContaining({ itemId: "eau", quantity: 1 })], change: null });

    bridge.host.emit("inventory:add", { itemId: "eau", quantity: 2, reason: "Ramassée", requestId: "i1" });
    expect(results).toHaveBeenLastCalledWith({ requestId: "i1", ok: true, itemId: "eau", quantity: 3 });
    expect(changed).toHaveBeenLastCalledWith(expect.objectContaining({ change: expect.objectContaining({ kind: "add", source: "game", reason: "Ramassée" }) }));

    bridge.host.emit("inventory:use", { itemId: "eau", requestId: "i2" });
    expect(used).toHaveBeenCalledWith(expect.objectContaining({ itemId: "eau", actionId: "boire", source: "game" }));
    expect(kernel.inventory.count("eau")).toBe(2);

    bridge.host.emit("inventory:remove", { itemId: "eau", quantity: 5, requestId: "i3" });
    expect(results).toHaveBeenLastCalledWith(expect.objectContaining({ requestId: "i3", ok: false, error: "not-enough" }));

    bridge.host.emit("inventory:define", { item: { id: "cle", name: "Clé", description: "", icon: "Key", category: "misc" } });
    bridge.host.emit("inventory:add", { itemId: "cle" });
    expect(kernel.inventory.count("cle")).toBe(1);

    // Une application avec la permission « inventory » voit les mêmes objets.
    const shop = createOSApi(kernel, { kind: "app", appId: "shop", windowId: "w" });
    expect(shop.inventory.count("cle")).toBe(1);
    const notes = createOSApi(kernel, { kind: "app", appId: "notes", windowId: "w2" });
    expect(() => notes.inventory.items()).toThrow(PermissionDeniedError);
    kernel.stop();
  });

  it("nettoie les abonnements d'une API scoppée à sa destruction", async () => {
    const kernel = await boot();
    const os = createOSApi(kernel, { kind: "app", appId: "notes", windowId: "w" });
    const before = kernel.events.listenerCount("custom:event");
    os.events.on("custom:event", () => {});
    os.events.on("custom:event", () => {});
    expect(kernel.events.listenerCount("custom:event")).toBe(before + 2);
    os.dispose();
    expect(kernel.events.listenerCount("custom:event")).toBe(before);
    kernel.stop();
  });

  it("restaure les préférences et la disposition après redémarrage", async () => {
    const driver = new MemoryStorageDriver();
    const first = createKernel({ mode: "demo", bridge: new MockGameBridge(), storage: driver, apps, sound: silentSoundPlayer });
    await first.start();
    first.settings.set("theme", "light");
    first.desktop.removeShortcut("notes");
    first.stop();
    await first.storage.flush();
    const second = createKernel({ mode: "demo", bridge: new MockGameBridge(), storage: driver, apps, sound: silentSoundPlayer });
    await second.start();
    expect(second.settings.get("theme")).toBe("light");
    expect(second.desktop.layout.shortcuts).not.toContain("notes");
    second.stop();
  });

  it("est redémarrable (stop/start) sans dupliquer les abonnements", async () => {
    const bridge = new MockGameBridge({ latency: 0 });
    const kernel = await boot(bridge);
    kernel.stop();
    await kernel.start();
    bridge.simulate("notification", { title: "Une seule fois" });
    expect(kernel.notifications.items.filter((item) => item.title === "Une seule fois")).toHaveLength(1);
    kernel.stop();
  });
});
