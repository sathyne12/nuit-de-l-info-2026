import { describe, expect, it, vi } from "vitest";
import { EventBus } from "@/core/events";
import { MemoryStorageDriver, StorageService } from "@/core/storage";
import type { ItemDefinition, OSEventMap } from "@/core/types";
import { InventoryService } from "./InventoryService";

const catalog: ItemDefinition[] = [
  {
    id: "eau",
    name: "Eau",
    description: "",
    icon: "GlassWater",
    category: "water",
    actions: [{ id: "boire", label: "Boire", consumes: 1, effects: [{ needId: "hydration", amount: 30 }] }],
  },
  { id: "rechaud", name: "Réchaud", description: "", icon: "Flame", category: "gear", maxStack: 1 },
  {
    id: "repas",
    name: "Repas",
    description: "",
    icon: "CookingPot",
    category: "food",
    actions: [
      {
        id: "cuisiner",
        label: "Cuisiner",
        consumes: 1,
        requires: ["rechaud"],
        uses: [{ itemId: "eau", quantity: 1 }],
        effects: [{ needId: "food", amount: 40 }],
      },
    ],
  },
  {
    id: "gourde",
    name: "Gourde filtrante",
    description: "",
    icon: "Droplets",
    category: "water",
    actions: [{ id: "filtrer", label: "Filtrer", place: "water", effects: [{ needId: "hydration", amount: 20 }] }],
  },
  {
    id: "tente",
    name: "Tente",
    description: "",
    icon: "Tent",
    category: "gear",
    actions: [{ id: "dormir", label: "Dormir", effects: [{ needId: "fatigue", amount: 45 }] }],
  },
];

function setup(initial = [{ itemId: "eau", quantity: 2 }], driver = new MemoryStorageDriver()) {
  const storage = new StorageService(driver);
  const events = new EventBus<OSEventMap>();
  const inventory = new InventoryService({ storage, events, catalog, initial });
  inventory.load();
  return { inventory, events, storage };
}

describe("InventoryService", () => {
  it("part du sac de départ et empile les ajouts", () => {
    const { inventory } = setup();
    expect(inventory.count("eau")).toBe(2);
    expect(inventory.add("eau", 3, { source: "game" })).toMatchObject({
      ok: true,
      quantity: 5,
      change: { kind: "add", delta: 3, source: "game" },
    });
    expect(inventory.entries).toHaveLength(1);
  });

  it("refuse les objets inconnus, les quantités invalides et les piles pleines", () => {
    const { inventory } = setup();
    expect(inventory.add("licorne")).toMatchObject({ ok: false, error: "unknown-item" });
    expect(inventory.add("eau", 0)).toMatchObject({ ok: false, error: "invalid-quantity" });
    expect(inventory.add("rechaud")).toMatchObject({ ok: true });
    expect(inventory.add("rechaud")).toMatchObject({ ok: false, error: "stack-full" });
    expect(inventory.remove("eau", 9)).toMatchObject({ ok: false, error: "not-enough", quantity: 2 });
  });

  it("retire l'objet de la liste quand sa quantité tombe à zéro", () => {
    const { inventory } = setup();
    inventory.remove("eau", 2);
    expect(inventory.entries).toEqual([]);
  });

  it("consomme l'objet utilisé et annonce ses effets", () => {
    const { inventory, events } = setup();
    const used = vi.fn();
    events.on("inventory:used", used);
    expect(inventory.use("eau")).toMatchObject({ ok: true, quantity: 1, effects: [{ needId: "hydration", amount: 30 }] });
    expect(used).toHaveBeenCalledWith(expect.objectContaining({ itemId: "eau", actionId: "boire" }));
  });

  it("vérifie les prérequis et consomme les ingrédients", () => {
    const { inventory } = setup([
      { itemId: "repas", quantity: 1 },
      { itemId: "eau", quantity: 1 },
    ]);
    expect(inventory.use("repas", "cuisiner")).toMatchObject({
      ok: false,
      error: "missing-requirement",
      message: "Il vous faut : Réchaud.",
    });
    inventory.add("rechaud");
    expect(inventory.use("repas", "cuisiner")).toMatchObject({ ok: true });
    expect(inventory.count("repas")).toBe(0);
    expect(inventory.count("eau")).toBe(0);
    expect(inventory.count("rechaud")).toBe(1);
  });

  it("garde un équipement réutilisable après usage", () => {
    const { inventory } = setup([{ itemId: "tente", quantity: 1 }]);
    expect(inventory.use("tente", "dormir")).toMatchObject({ ok: true, quantity: 1 });
  });

  it("n'autorise la gourde filtrante qu'au bord d'un point d'eau signalé par le jeu", () => {
    const { inventory } = setup([{ itemId: "gourde", quantity: 1 }]);
    expect(inventory.use("gourde", "filtrer")).toMatchObject({
      ok: false,
      error: "missing-requirement",
      message: expect.stringContaining("point d'eau"),
    });
    inventory.setPlaces(["water"]);
    expect(inventory.missingFor(inventory.definition("gourde")!, "filtrer")).toEqual([]);
    expect(inventory.use("gourde", "filtrer")).toMatchObject({ ok: true, quantity: 1 });
    inventory.setPlaces([]);
    expect(inventory.use("gourde", "filtrer")).toMatchObject({ ok: false });
  });

  it("accepte des objets déclarés à la volée et les sauvegarde", async () => {
    const driver = new MemoryStorageDriver();
    const first = setup([], driver);
    expect(first.inventory.define({ id: "cle", name: "Clé du hangar", description: "", icon: "Key", category: "misc" })).toBe(true);
    first.inventory.add("cle");
    await first.storage.flush();
    const second = setup([], driver);
    await second.storage.hydrate();
    second.inventory.load();
    expect(second.inventory.count("cle")).toBe(1);
    expect(second.inventory.definition("cle")?.name).toBe("Clé du hangar");
  });
});
