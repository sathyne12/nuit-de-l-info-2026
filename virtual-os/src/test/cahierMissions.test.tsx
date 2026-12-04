import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryStorageDriver } from "@/core/storage";
import { MockGameBridge } from "@/integrations/demo/MockGameBridge";
import { VirtualOS } from "@/VirtualOS";

describe("Checklist quotidienne", () => {
  it("affiche le widget simplifié, ouvre l'application et persiste les cases cochées", async () => {
    const storage = new MemoryStorageDriver();
    const view = () => (
      <div style={{ width: 1280, height: 800 }}>
        <VirtualOS mode="demo" bridge={new MockGameBridge({ latency: 0 })} storage={storage} identity={{ bootScreen: false }} />
      </div>
    );

    const { unmount } = render(view());
    expect(await screen.findByText("Tâches du jour", {}, { timeout: 5000 })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cocher Bilan de santé" }));
    expect(screen.getByRole("button", { name: "Décocher Bilan de santé" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Ouvrir la checklist quotidienne" }));
    expect(await screen.findByRole("heading", { name: "Checklist quotidienne" })).toBeTruthy();

    unmount();
    render(view());
    expect(await screen.findByRole("button", { name: "Décocher Bilan de santé" })).toBeTruthy();
  });
});
