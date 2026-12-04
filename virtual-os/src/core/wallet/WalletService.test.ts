import { describe, expect, it, vi } from "vitest";
import { EventBus } from "@/core/events";
import { MemoryStorageDriver, StorageService } from "@/core/storage";
import type { OSEventMap } from "@/core/types";
import { WalletService, formatMoney } from "./WalletService";

function setup(initialBalance = 100, driver = new MemoryStorageDriver()) {
  const storage = new StorageService(driver);
  const events = new EventBus<OSEventMap>();
  const wallet = new WalletService({ storage, events, initialBalance });
  wallet.load();
  return { wallet, events, storage, driver };
}

describe("WalletService", () => {
  it("crédite et débite en historisant chaque opération", () => {
    const { wallet } = setup(100);
    expect(wallet.credit(50, { reason: "Mission terminée", source: "cahier-missions" })).toMatchObject({ ok: true, balance: 150 });
    expect(wallet.debit(30, { reason: "Ration", source: "game" })).toMatchObject({ ok: true, balance: 120 });
    expect(wallet.balance).toBe(120);
    expect(wallet.transactions.map((t) => [t.kind, t.amount, t.balance, t.reason, t.source])).toEqual([
      ["debit", -30, 120, "Ration", "game"],
      ["credit", 50, 150, "Mission terminée", "cahier-missions"],
    ]);
  });

  it("refuse un débit supérieur au solde sans rien modifier", () => {
    const { wallet } = setup(20);
    const result = wallet.debit(21);
    expect(result).toMatchObject({ ok: false, error: "insufficient-funds", balance: 20 });
    expect(wallet.balance).toBe(20);
    expect(wallet.transactions).toHaveLength(0);
    expect(wallet.canAfford(20)).toBe(true);
    expect(wallet.canAfford(21)).toBe(false);
  });

  it("refuse les montants non entiers, nuls ou négatifs", () => {
    const { wallet } = setup(100);
    for (const amount of [0, -5, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(wallet.credit(amount)).toMatchObject({ ok: false, error: "invalid-amount" });
      expect(wallet.debit(amount)).toMatchObject({ ok: false, error: "invalid-amount" });
    }
    expect(wallet.set(-1)).toMatchObject({ ok: false, error: "invalid-amount" });
    expect(wallet.balance).toBe(100);
  });

  it("fixe le solde avec set en enregistrant l'écart", () => {
    const { wallet } = setup(100);
    expect(wallet.set(40, { reason: "Sauvegarde du jeu" })).toMatchObject({ ok: true, balance: 40 });
    expect(wallet.transactions[0]).toMatchObject({ kind: "set", amount: -60, balance: 40 });
  });

  it("annonce chaque changement sur le bus", () => {
    const { wallet, events } = setup(10);
    const listener = vi.fn();
    events.on("wallet:changed", listener);
    wallet.credit(5);
    expect(listener).toHaveBeenCalledWith(expect.objectContaining({ balance: 15, previous: 10 }));
    wallet.debit(100);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("retrouve solde et historique après redémarrage", async () => {
    const driver = new MemoryStorageDriver();
    const first = setup(100, driver);
    first.wallet.credit(25, { reason: "Prime" });
    await first.storage.flush();
    const second = setup(999, driver);
    await second.storage.hydrate();
    second.wallet.load();
    expect(second.wallet.balance).toBe(125);
    expect(second.wallet.transactions[0]).toMatchObject({ reason: "Prime" });
  });

  it("limite la taille de l'historique", () => {
    const { wallet } = setup(0);
    for (let i = 0; i < 250; i += 1) wallet.credit(1);
    expect(wallet.balance).toBe(250);
    expect(wallet.transactions).toHaveLength(200);
  });

  it("se réinitialise au solde de départ avec un historique vide", () => {
    const { wallet, events } = setup(100);
    wallet.credit(50);
    const listener = vi.fn();
    events.on("wallet:changed", listener);
    expect(wallet.reset()).toMatchObject({ ok: true, balance: 100 });
    expect(wallet.transactions).toHaveLength(0);
    expect(listener).toHaveBeenCalledWith(expect.objectContaining({ balance: 100, previous: 150 }));
  });

  it("formate les montants", () => {
    expect(formatMoney(1250).replace(/\s/g, " ")).toBe("1 250 €");
  });
});
