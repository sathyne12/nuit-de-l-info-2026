import { describe, expect, it } from "vitest";
import { ITEM_CATALOG } from "@/config/items";
import type { VitalNeedId } from "@/hooks/vitalNeeds/types";
import { recommend, type RecommendContext } from "./engine";

const FULL: Record<VitalNeedId, number> = {
  food: 100,
  hydration: 100,
  fatigue: 100,
  oxygen: 100,
  temperature: 100,
  concentration: 100,
  mental: 100,
  hygiene: 100,
};

type Overrides = Partial<Omit<RecommendContext, "needs">> & { needs?: Partial<Record<VitalNeedId, number>>; bag?: Record<string, number> };

function context(overrides: Overrides = {}): RecommendContext {
  const bag = overrides.bag ?? {};
  return {
    profile: "beginner",
    balance: 500,
    count: (itemId) => bag[itemId] ?? 0,
    definition: (itemId) => ITEM_CATALOG.find((item) => item.id === itemId),
    ...overrides,
    needs: { ...FULL, ...overrides.needs },
  };
}

describe("recommandations", () => {
  it("ne propose rien quand tous les besoins sont satisfaisants", () => {
    expect(recommend(context())).toEqual([]);
  });

  it("propose une gourde à une personne qui a soif et rien à boire", () => {
    const [rec] = recommend(context({ needs: { hydration: 50 } }));
    expect(rec).toMatchObject({
      needId: "hydration",
      kind: "buy",
      title: "Vous avez soif",
      products: [expect.objectContaining({ id: "lifestraw-go" })],
    });
  });

  it("propose d'abord de boire l'eau du sac, puis la gourde pour durer", () => {
    const recs = recommend(context({ needs: { hydration: 50 }, bag: { eau: 2 } }));
    expect(recs.map((rec) => [rec.kind, rec.itemId ?? rec.products[0]?.id])).toEqual([
      ["use", "eau"],
      ["buy", "lifestraw-go"],
    ]);
  });

  it("ne propose pas d'acheter une gourde à qui en a déjà une", () => {
    const recs = recommend(context({ needs: { hydration: 50 }, bag: { "gourde-filtrante": 1 } }));
    expect(recs).toEqual([expect.objectContaining({ kind: "use", itemId: "gourde-filtrante", actionId: "filtrer" })]);
  });

  it("ne propose la gourde filtrante que près de l'eau, sinon la bouteille", () => {
    const far = recommend(context({ needs: { hydration: 50 }, bag: { "gourde-filtrante": 1, eau: 1 }, isAt: () => false }));
    expect(far).toEqual([expect.objectContaining({ kind: "use", itemId: "eau" })]);
    const near = recommend(
      context({ needs: { hydration: 50 }, bag: { "gourde-filtrante": 1, eau: 1 }, isAt: (place) => place === "water" }),
    );
    expect(near[0]).toMatchObject({ kind: "use", itemId: "gourde-filtrante" });
  });

  it("donne un kit complet au débutant et l'article seul à l'expert", () => {
    const beginner = recommend(context({ needs: { food: 20 } })).find((rec) => rec.kind === "buy")!;
    expect(beginner.products.map((p) => p.id)).toEqual(["dahl-lyophilise", "msr-pocketrocket-deluxe", "cartouche-gaz"]);
    expect(beginner.total).toBe(9 + 79 + 6);

    const expert = recommend(context({ profile: "expert", needs: { food: 20 } })).find((rec) => rec.kind === "buy")!;
    expect(expert.products.map((p) => p.id)).toEqual(["dahl-lyophilise"]);
    expect(expert.message).toContain("Nécessite");
  });

  it("le kit débutant ne reprend pas ce que le sac contient déjà", () => {
    const rec = recommend(context({ needs: { food: 20 }, bag: { rechaud: 1 } })).find((r) => r.kind === "buy")!;
    expect(rec.products.map((p) => p.id)).toEqual(["dahl-lyophilise", "cartouche-gaz"]);
  });

  it("prévient le débutant dès la vigilance, l'expert seulement quand c'est préoccupant", () => {
    const watch = { needs: { hydration: 70 } };
    expect(recommend(context(watch))).not.toEqual([]);
    expect(recommend(context({ ...watch, profile: "expert" }))).toEqual([]);
    expect(recommend(context({ needs: { hydration: 40 }, profile: "expert" }))).not.toEqual([]);
  });

  it("classe les besoins du plus urgent au moins urgent et signale un solde insuffisant", () => {
    const recs = recommend(context({ needs: { hydration: 55, fatigue: 10 }, balance: 20 }));
    expect(recs[0]).toMatchObject({ needId: "fatigue", kind: "buy", affordable: false });
    expect(recs[1]).toMatchObject({ needId: "hydration" });
  });
});
