import { describe, expect, it, vi } from "vitest";
import { createAppRegistry, defineApp } from "./index";

const Icon = () => null;
const Component = () => null;

describe("AppRegistry", () => {
  it("normalise les manifestes avec des valeurs par défaut", () => {
    const registry = createAppRegistry();
    registry.register(defineApp({ id: "demo", name: "Demo", icon: Icon, component: Component }));
    const app = registry.get("demo")!;
    expect(app).toMatchObject({ showInStartMenu: true, showOnDesktop: false, singleton: false, kind: "native" });
  });

  it("filtre par mode et masque les applications cachées", () => {
    const registry = createAppRegistry();
    registry.register(
      defineApp({ id: "dev", name: "Dev", icon: Icon, component: Component, modes: ["demo"] }),
      defineApp({ id: "secret", name: "Secret", icon: Icon, component: Component, hidden: true, showOnDesktop: true }),
    );
    expect(registry.list("game").map((app) => app.id)).toEqual(["secret"]);
    expect(registry.list("demo")).toHaveLength(2);
    // une application masquée n'apparaît ni sur le bureau ni dans le menu
    expect(registry.get("secret")).toMatchObject({ showOnDesktop: false, showInStartMenu: false });
  });

  it("accepte les applications web et rejette les manifestes invalides", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const registry = createAppRegistry();
    registry.register(
      defineApp({ id: "site", name: "Site", icon: Icon, type: "web", url: "https://example.com" }),
      { id: "Bad Id", name: "Bad", icon: Icon, component: Component },
    );
    expect(registry.get("site")?.kind).toBe("web");
    expect(registry.has("Bad Id")).toBe(false);
    expect(error).toHaveBeenCalled();
    error.mockRestore();
  });
});
