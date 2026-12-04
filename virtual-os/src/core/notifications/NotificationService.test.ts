import { describe, expect, it, vi } from "vitest";
import { EventBus } from "@/core/events";
import { SettingsService } from "@/core/settings";
import { MemoryStorageDriver, StorageService } from "@/core/storage";
import type { OSEventMap } from "@/core/types";
import { NotificationService, groupNotifications } from "./NotificationService";
import { notify, setNotifySink } from "./notify";

function setup(visible = true) {
  const storage = new StorageService(new MemoryStorageDriver());
  const events = new EventBus<OSEventMap>();
  const settings = new SettingsService(storage, events);
  const sound = { play: vi.fn() };
  const onHidden = vi.fn();
  const service = new NotificationService({
    storage,
    events,
    settings,
    sound,
    isVisible: () => visible,
    onHiddenNotification: onHidden,
  });
  return { service, settings, sound, onHidden, events, storage };
}

describe("NotificationService", () => {
  it("accepte une chaîne simple et affiche un toast avec son", () => {
    const { service, sound } = setup();
    const id = service.send("Nouvelle mission disponible");
    const state = service.store.getState();
    expect(state.items[0]).toMatchObject({ id, title: "Nouvelle mission disponible", type: "info", read: false });
    expect(state.toasts).toEqual([id]);
    expect(sound.play).toHaveBeenCalledWith("info", expect.any(Number));
  });

  it("respecte le mode Ne pas déranger (historique sans toast ni son)", () => {
    const { service, settings, sound } = setup();
    settings.set("doNotDisturb", true);
    service.send({ title: "Silencieux", type: "warning" });
    expect(service.items).toHaveLength(1);
    expect(service.store.getState().toasts).toEqual([]);
    expect(sound.play).not.toHaveBeenCalled();
  });

  it("gère non lues, suppression individuelle et globale", () => {
    const { service } = setup();
    const a = service.send({ title: "A", source: "app-a" });
    service.send({ title: "B", source: "app-b" });
    expect(service.unreadCount).toBe(2);
    service.markRead(a);
    expect(service.unreadCount).toBe(1);
    service.remove(a);
    expect(service.items.map((item) => item.title)).toEqual(["B"]);
    service.clear();
    expect(service.items).toEqual([]);
  });

  it("regroupe par source", () => {
    const { service } = setup();
    service.send({ title: "1", source: "game" });
    service.send({ title: "2", source: "system" });
    service.send({ title: "3", source: "game" });
    const groups = groupNotifications(service.items);
    expect(groups.map((group) => [group.key, group.items.length])).toEqual([
      ["game", 2],
      ["system", 1],
    ]);
  });

  it("relaie vers le HUD du jeu quand l'OS n'est pas visible", () => {
    const { service, onHidden } = setup(false);
    service.send({ title: "Hors tablette" });
    expect(onHidden).toHaveBeenCalledWith(expect.objectContaining({ title: "Hors tablette" }));
  });

  it("persiste l'historique (sans les callbacks d'action)", async () => {
    const { service, storage, settings, events } = setup();
    service.send({ title: "Avec action", actions: [{ label: "Ok", onClick: () => {} }] });
    service.flush();
    const restored = new NotificationService({ storage, events, settings, sound: { play: () => {} }, isVisible: () => true });
    restored.load();
    expect(restored.items[0]).toMatchObject({ title: "Avec action", actions: [] });
  });

  it("notify() global met en file avant le démarrage du noyau", () => {
    const sink = vi.fn(() => "id");
    setNotifySink(null);
    expect(notify("En attente")).toBeNull();
    setNotifySink(sink);
    expect(sink).toHaveBeenCalledWith("En attente");
    expect(notify({ title: "Direct" })).toBe("id");
    setNotifySink(null);
  });
});
