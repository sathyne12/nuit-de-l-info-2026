import type { ComponentType } from "react";
import { HeartLogo } from "@/components/ui/HeartLogo";
import type { IconProps } from "@/core/types";

/**
 * Identité visuelle de l'OS : PDA OS (Personal Digital Assistant).
 * Tout est surchargeable via la prop `identity` de <VirtualOS>.
 */
export interface OSIdentity {
  name: string;
  shortName: string;
  version: string;
  tagline: string;
  logo: ComponentType<IconProps>;
  /** Afficher l'écran de démarrage. */
  bootScreen: boolean;
}

export const DEFAULT_IDENTITY: OSIdentity = {
  name: "PDA OS",
  shortName: "PDA",
  version: "0.1.0",
  tagline: "Personal Digital Assistant",
  logo: HeartLogo,
  bootScreen: true,
};
