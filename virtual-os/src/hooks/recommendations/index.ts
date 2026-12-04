import { useMemo } from "react";
import { useStore } from "zustand";
import { useKernel } from "@/sdk/context";
import { getVitalNeedsRuntime } from "@/hooks/vitalNeeds/store";
import { recommendationsFor } from "./watcher";
import { usePlayerProfile } from "./profile";

export { recommend, shouldAlert, type Recommendation, type RecommendContext } from "./engine";
export { ALERT_STATUSES, NEED_RULES, NOTIFY_COOLDOWN, type NeedRule } from "./rules";
export { usePlayerProfile } from "./profile";
export { recommendationsFor, startRecommendationWatcher } from "./watcher";

/** Propositions du moment (objets à utiliser, équipement à acheter), réactives. */
export function useRecommendations() {
  const kernel = useKernel();
  const needs = useStore(getVitalNeedsRuntime(kernel), (state) => state.needs);
  const entries = useStore(kernel.inventory.store, (state) => state.entries);
  const balance = useStore(kernel.wallet.store, (state) => state.balance);
  const [profile] = usePlayerProfile();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => recommendationsFor(kernel), [kernel, needs, entries, balance, profile]);
}
