import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryStorageDriver } from "@/core/storage";
import { MockGameBridge } from "@/integrations/demo/MockGameBridge";
import type { Kernel } from "@/core/kernel";
import { VirtualOS } from "./VirtualOS";

describe("<VirtualOS>", () => {
  it("démarre, affiche le bureau et ouvre une application découverte automatiquement", async () => {
    let kernel: Kernel | null = null;
    render(
      <div style={{ width: 1280, height: 800 }}>
        <VirtualOS
          mode="demo"
          bridge={new MockGameBridge({ latency: 0 })}
          storage={new MemoryStorageDriver()}
          identity={{ bootScreen: false }}
          onReady={(k) => (kernel = k)}
        />
      </div>,
    );
    expect(await screen.findByRole("button", { name: "Menu Démarrer" })).toBeTruthy();
    expect(kernel).not.toBeNull();
    // Applications découvertes via import.meta.glob
    const ids = kernel!.registry.list("demo").map((app) => app.id);
    expect(ids).toEqual(expect.arrayContaining(["welcome", "settings", "example", "devtools", "about", "web-example"]));
    // Widget horloge par défaut
    expect(kernel!.desktop.layout.widgets.map((widget) => widget.widgetId)).toContain("clock");
    await act(async () => {
      kernel!.apps.open("about");
    });
    expect(await screen.findByRole("dialog", { name: "À propos" })).toBeTruthy();
  });
});
