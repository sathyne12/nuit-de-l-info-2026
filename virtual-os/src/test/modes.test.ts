import { describe, expect, it } from "vitest";
import { applications } from "@/applications";
import type { OSMode } from "@/core/types";
import { widgets } from "@/widgets";

/** Même règle que le registre : sans `modes`, disponible partout. */
const isAvailableIn = (entry: { modes?: OSMode[] }, mode: OSMode) => !entry.modes || entry.modes.includes(mode);

/** Les outils et exemples de test n'existent qu'en mode démo. */
const DEMO_ONLY_APPS = ["devtools", "example", "web-example"];
const DEMO_ONLY_WIDGETS = ["example"];

describe("Éléments réservés au mode démo", () => {
  it("masque les applications de test en mode jeu", () => {
    const inGame = applications.filter((app) => isAvailableIn(app, "game")).map((app) => app.id);
    for (const id of DEMO_ONLY_APPS) {
      expect(applications.some((app) => app.id === id && isAvailableIn(app, "demo"))).toBe(true);
      expect(inGame).not.toContain(id);
    }
    expect(inGame).toEqual(expect.arrayContaining(["decathlon", "portefeuille", "besoins-vitaux", "cahier-missions", "settings"]));
  });

  it("masque les widgets de test en mode jeu", () => {
    const inGame = widgets.filter((widget) => isAvailableIn(widget, "game")).map((widget) => widget.id);
    for (const id of DEMO_ONLY_WIDGETS) expect(inGame).not.toContain(id);
    expect(inGame).toEqual(expect.arrayContaining(["clock", "cahier-missions", "besoins-vitaux"]));
  });
});
