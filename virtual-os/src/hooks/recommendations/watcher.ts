import type { Kernel } from "@/core/kernel";
import type { NotificationAction } from "@/core/types";
import { getVitalNeedsRuntime } from "@/hooks/vitalNeeds/store";
import type { VitalNeedId, VitalNeedStatus } from "@/hooks/vitalNeeds/types";
import { recommend, statusRank, type Recommendation } from "./engine";
import { readProfile } from "./profile";
import { NOTIFY_COOLDOWN } from "./rules";

const watchers = new WeakMap<Kernel, () => void>();

/** Contexte de recommandation à partir de l'état courant de l'OS. */
export function recommendationsFor(kernel: Kernel): Recommendation[] {
  const vital = getVitalNeedsRuntime(kernel).getState();
  const needs = Object.fromEntries(Object.entries(vital.needs).map(([id, need]) => [id, need.value])) as Record<VitalNeedId, number>;
  return recommend({
    needs,
    profile: readProfile(kernel),
    balance: kernel.wallet.balance,
    count: (itemId) => kernel.inventory.count(itemId),
    definition: (itemId) => kernel.inventory.definition(itemId),
    isAt: (place) => kernel.inventory.isAt(place),
  });
}

/**
 * Script automatique : surveille les besoins vitaux et propose, par notification,
 * l'objet du sac à utiliser ou l'équipement Decathlon à acheter.
 *
 * Une notification part quand un besoin entre en alerte (seuil selon le profil, voir ALERT_STATUSES),
 * puis seulement s'il s'aggrave ou après NOTIFY_COOLDOWN. Elle se tait quand le besoin redevient satisfaisant.
 */
export function startRecommendationWatcher(kernel: Kernel): () => void {
  const existing = watchers.get(kernel);
  if (existing) return existing;
  const runtime = getVitalNeedsRuntime(kernel);
  const last = new Map<VitalNeedId, { status: VitalNeedStatus; at: number }>();

  const check = () => {
    const now = Date.now();
    const recommendations = recommendationsFor(kernel);
    const alerted = new Set(recommendations.map((rec) => rec.needId));
    // Besoin revenu à la normale : on oublie, la prochaine baisse sera signalée.
    for (const needId of [...last.keys()]) if (!alerted.has(needId)) last.delete(needId);

    for (const needId of alerted) {
      const best = recommendations.find((rec) => rec.needId === needId)!;
      const previous = last.get(needId);
      const worse = !previous || statusRank(best.status) > statusRank(previous.status);
      if (!worse && now - previous.at < NOTIFY_COOLDOWN) continue;
      last.set(needId, { status: best.status, at: now });
      notify(
        kernel,
        best,
        recommendations.find((rec) => rec.needId === needId && rec.kind === "buy"),
      );
    }
  };

  const unsubscribe = runtime.subscribe((state, previous) => {
    if (state.needs !== previous.needs) check();
  });
  check();
  const stop = () => {
    unsubscribe();
    watchers.delete(kernel);
  };
  watchers.set(kernel, stop);
  return stop;
}

function notify(kernel: Kernel, best: Recommendation, buy: Recommendation | undefined) {
  const actions: NotificationAction[] = [];
  if (best.kind === "use" && best.itemId && best.actionId) {
    const { itemId, actionId } = best;
    actions.push({
      label: best.actionLabel ?? "Utiliser",
      onClick: () => kernel.inventory.use(itemId, actionId, { source: "recommandations" }),
    });
  }
  const product = (best.kind === "buy" ? best : buy)?.products[0];
  if (product) {
    actions.push({
      label: best.kind === "buy" ? `Voir le kit (${best.total} ${kernel.wallet.currency.symbol})` : "Voir en boutique",
      onClick: () =>
        kernel.apps.open("decathlon", { args: { productId: product.id, recommendation: (best.kind === "buy" ? best : buy)!.id } }),
    });
  }
  const message =
    best.kind === "buy" && !best.affordable
      ? `${best.message} Il vous manque ${best.total - kernel.wallet.balance} ${kernel.wallet.currency.symbol}.`
      : best.message;
  kernel.notify({
    title: `${best.title} (${best.needName.toLowerCase()} ${best.value} %)`,
    message,
    type: best.status === "critical" ? "error" : "warning",
    source: "recommandations",
    group: `recommandation:${best.needId}`,
    duration: 9000,
    actions,
  });
}
