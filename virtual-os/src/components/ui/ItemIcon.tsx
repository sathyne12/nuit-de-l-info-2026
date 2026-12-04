import {
  Backpack,
  Bike,
  BriefcaseMedical,
  Cookie,
  CookingPot,
  Cylinder,
  Droplets,
  Flame,
  Flashlight,
  Footprints,
  GlassWater,
  Key,
  Layers,
  Package,
  Soup,
  Sparkles,
  Tent,
  Wrench,
} from "lucide-react";
import type { IconComponent } from "@/core/types";

/**
 * Icônes utilisables par les objets de l'inventaire (champ `icon` d'un `ItemDefinition`).
 * Un nom absent de cette liste affiche un colis.
 */
export const ITEM_ICONS: Record<string, IconComponent> = {
  Backpack,
  Bike,
  BriefcaseMedical,
  Cookie,
  CookingPot,
  Cylinder,
  Droplets,
  Flame,
  Flashlight,
  Footprints,
  GlassWater,
  Key,
  Layers,
  Package,
  Soup,
  Sparkles,
  Tent,
  Wrench,
};

export function ItemIcon({ name, size = 20, className }: { name: string; size?: number; className?: string }) {
  const Icon = ITEM_ICONS[name] ?? Package;
  return <Icon size={size} className={className} aria-hidden="true" />;
}
