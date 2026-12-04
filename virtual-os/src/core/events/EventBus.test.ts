import { describe, expect, it, vi } from "vitest";
import { EventBus } from "./EventBus";

interface TestEvents {
  ping: { value: number };
  empty: undefined;
}

describe("EventBus", () => {
  it("abonne, émet et désabonne", () => {
    const bus = new EventBus<TestEvents>();
    const handler = vi.fn();
    const off = bus.on("ping", handler);
    bus.emit("ping", { value: 1 });
    off();
    bus.emit("ping", { value: 2 });
    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith({ value: 1 });
    expect(bus.listenerCount()).toBe(0);
  });

  it("gère les abonnements à usage unique", () => {
    const bus = new EventBus<TestEvents>();
    const handler = vi.fn();
    bus.once("ping", handler);
    bus.emit("ping", { value: 1 });
    bus.emit("ping", { value: 2 });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("isole les erreurs des handlers", () => {
    const onError = vi.fn();
    const bus = new EventBus<TestEvents>(onError);
    const ok = vi.fn();
    bus.on("ping", () => {
      throw new Error("boom");
    });
    bus.on("ping", ok);
    bus.emit("ping", { value: 1 });
    expect(ok).toHaveBeenCalled();
    expect(onError).toHaveBeenCalledOnce();
  });

  it("permet le désabonnement pendant un emit", () => {
    const bus = new EventBus<TestEvents>();
    const second = vi.fn();
    const off = bus.on("ping", () => off());
    bus.on("ping", second);
    bus.emit("ping", { value: 1 });
    bus.emit("ping", { value: 1 });
    expect(second).toHaveBeenCalledTimes(2);
  });

  it("notifie les écouteurs globaux et accepte les payloads vides", () => {
    const bus = new EventBus<TestEvents>();
    const any = vi.fn();
    bus.onAny(any);
    bus.emit("empty");
    bus.emitDynamic("custom:thing", 42);
    expect(any).toHaveBeenNthCalledWith(1, "empty", undefined);
    expect(any).toHaveBeenNthCalledWith(2, "custom:thing", 42);
  });

  it("waitFor résout à la prochaine occurrence", async () => {
    const bus = new EventBus<TestEvents>();
    const promise = bus.waitFor("ping");
    bus.emit("ping", { value: 7 });
    await expect(promise).resolves.toEqual({ value: 7 });
  });
});
