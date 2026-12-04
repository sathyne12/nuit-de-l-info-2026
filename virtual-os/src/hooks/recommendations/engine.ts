import { DECATHLON_PRODUCTS, getDecathlonProduct, type Product, type Profile } from "@/config/decathlon";
import type { ItemDefinition } from "@/core/types";
import { vitalNeedConfig } from "@/hooks/vitalNeeds/config";
import { statusOf } from "@/hooks/vitalNeeds/engine";
import type { VitalNeedId, VitalNeedStatus } from "@/hooks/vitalNeeds/types";
import { ALERT_STATUSES, NEED_RULES } from "./rules";

export interface Recommendation {
  id: string;
  needId: VitalNeedId;
  needName: string;
  value: number;
  status: VitalNeedStatus;
  /** `use` : un objet du sac suffit. `buy` : un achat Decathlon règle le besoin. */
  kind: "use" | "buy";
  title: string;
  message: string;
  /** `use` : objet et action à lancer. */
  itemId?: string;
  actionId?: string;
  actionLabel?: string;
  /** `buy` : produits proposés (un kit complet pour un débutant), et leur prix total. */
  products: Product[];
  total: number;
  affordable: boolean;
}

export interface RecommendContext {
  needs: Record<VitalNeedId, number>;
  profile: Profile;
  balance: number;
  count(itemId: string): number;
  definition(itemId: string): ItemDefinition | undefined;
  /** Le joueur est-il au lieu demandé (`ItemAction.place`) ? Absent : lieu inconnu, l'action reste proposée. */
  isAt?(place: string): boolean;
}

const STATUS_RANK: Record<VitalNeedStatus, number> = { satisfying: 0, watch: 1, concern: 2, critical: 3 };

/** Le besoin mérite-t-il une proposition pour ce profil ? */
export function shouldAlert(profile: Profile, status: VitalNeedStatus): boolean {
  return ALERT_STATUSES[profile].includes(status);
}

export const statusRank = (status: VitalNeedStatus) => STATUS_RANK[status];

/** Objets qui manquent pour une action (prérequis et objets consommés). */
function missingFor(context: RecommendContext, itemId: string, actionId: string): string[] {
  const action = context.definition(itemId)?.actions?.find((a) => a.id === actionId);
  if (!action) return [itemId];
  const missing = (action.requires ?? []).filter((id) => context.count(id) < 1);
  if (action.place && context.isAt && !context.isAt(action.place)) missing.push(action.place);
  for (const used of action.uses ?? []) if (context.count(used.itemId) < used.quantity) missing.push(used.itemId);
  return missing;
}

/** Produits Decathlon qui fournissent les objets manquants pour utiliser `product`. */
function companionProducts(context: RecommendContext, product: Product): Product[] {
  const actions = context.definition(product.itemId)?.actions ?? [];
  const needed = new Set(actions.flatMap((action) => action.requires ?? []).filter((id) => context.count(id) < 1));
  return DECATHLON_PRODUCTS.filter((candidate) => needed.has(candidate.itemId));
}

const canStillBuy = (context: RecommendContext, product: Product) =>
  context.count(product.itemId) < (context.definition(product.itemId)?.maxStack ?? 99);

/**
 * Propositions pour l'état actuel du joueur, du besoin le plus urgent au moins urgent.
 * Pour chaque besoin en alerte : d'abord un objet du sac à utiliser s'il y en a un,
 * puis un achat Decathlon si le joueur n'a pas déjà la solution durable.
 */
export function recommend(context: RecommendContext): Recommendation[] {
  const results: Recommendation[] = [];
  const needIds = (Object.keys(NEED_RULES) as VitalNeedId[]).sort((a, b) => context.needs[a] - context.needs[b]);

  for (const needId of needIds) {
    const rule = NEED_RULES[needId]!;
    const value = Math.round(context.needs[needId]);
    const status = statusOf(needId, value);
    if (!shouldAlert(context.profile, status)) continue;
    const needName = vitalNeedConfig(needId).name;
    const base = { needId, needName, value, status, title: rule.title, products: [] as Product[], total: 0, affordable: true };

    // 1. Un objet du sac utilisable tout de suite ?
    const usable = rule.use.find(({ itemId, actionId }) => context.count(itemId) > 0 && missingFor(context, itemId, actionId).length === 0);
    if (usable) {
      const item = context.definition(usable.itemId)!;
      const action = item.actions!.find((a) => a.id === usable.actionId)!;
      const gain = action.effects?.find((effect) => effect.needId === needId)?.amount ?? 0;
      results.push({
        ...base,
        id: `${needId}:use:${usable.itemId}`,
        kind: "use",
        itemId: usable.itemId,
        actionId: usable.actionId,
        actionLabel: action.label,
        message:
          context.profile === "expert"
            ? `${item.name} dans le sac : ${needName.toLowerCase()} ${value} % → ${Math.min(100, value + gain)} %.`
            : `Vous avez ${item.name.toLowerCase()} dans votre sac. ${action.label} vous fera du bien.`,
      });
    }

    // 2. Un achat qui règle le besoin durablement ?
    const main = rule.buy ? getDecathlonProduct(rule.buy) : undefined;
    if (!main || !canStillBuy(context, main)) continue;
    // Une solution réutilisable déjà possédée (gourde, tente) rend l'achat inutile.
    if (usable && !context.definition(usable.itemId)?.actions?.find((a) => a.id === usable.actionId)?.consumes) continue;

    let products: Product[];
    let message: string;
    if (context.profile === "expert") {
      // Expert : l'article principal et ses caractéristiques ; il complète lui-même son matériel.
      products = [main];
      const specs = main.expert.specs
        .slice(0, 2)
        .map((spec) => `${spec.label.toLowerCase()} ${spec.value}`)
        .join(", ");
      const missing = companionProducts(context, main);
      message = `${main.name} (${specs}).${missing.length ? ` Nécessite : ${missing.map((p) => p.name).join(", ")}.` : ""}`;
    } else {
      // Débutant : un kit complet prêt à l'emploi et une explication simple.
      products = [main, ...companionProducts(context, main)];
      message = products.length > 1 ? `${main.beginner.why} Le kit comprend tout le nécessaire.` : main.beginner.why;
    }
    const total = products.reduce((sum, product) => sum + product.price, 0);
    results.push({
      ...base,
      id: `${needId}:buy:${main.id}`,
      kind: "buy",
      message,
      products,
      total,
      affordable: total <= context.balance,
    });
  }
  return results;
}
