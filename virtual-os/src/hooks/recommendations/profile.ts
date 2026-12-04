import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { Profile } from "@/config/decathlon";
import type { Kernel } from "@/core/kernel";
import { useKernel } from "@/sdk/context";

/** Le profil du joueur est partagé : la boutique, les recommandations et le jeu lisent le même. */
const SCOPE = "player";
const KEY = "profile";

export function readProfile(kernel: Kernel): Profile {
  return kernel.storage.scoped(SCOPE).get<string>(KEY) === "expert" ? "expert" : "beginner";
}

export function writeProfile(kernel: Kernel, profile: Profile): void {
  kernel.storage.scoped(SCOPE).set(KEY, profile);
}

export function subscribeProfile(kernel: Kernel, listener: () => void) {
  return kernel.storage.scoped(SCOPE).subscribe(KEY, listener);
}

/** Profil du joueur (« Débutant » ou « Expert »), réactif et modifiable. */
export function usePlayerProfile(): [Profile, (profile: Profile) => void] {
  const kernel = useKernel();
  const subscribe = useCallback((listener: () => void) => subscribeProfile(kernel, listener), [kernel]);
  const profile = useSyncExternalStore(subscribe, () => readProfile(kernel));
  const setProfile = useCallback((next: Profile) => writeProfile(kernel, next), [kernel]);
  return useMemo(() => [profile, setProfile], [profile, setProfile]);
}
