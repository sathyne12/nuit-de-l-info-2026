import type { IconComponent } from "@/core/types";
import { cn } from "@/utils/cn";

interface AppIconProps {
  icon: IconComponent;
  color?: string | null;
  /** Taille de la tuile en px (avant densité). */
  size?: number;
  className?: string;
}

/** Tuile d'icône d'application (couleur du manifeste ou accent). */
export function AppIcon({ icon: Icon, color, size = 40, className }: AppIconProps) {
  const tile = color ?? "var(--os-accent)";
  return (
    <span
      aria-hidden="true"
      className={cn("relative inline-flex shrink-0 items-center justify-center text-white", className)}
      style={{
        width: `calc(${size}px * var(--os-ui-scale))`,
        height: `calc(${size}px * var(--os-ui-scale))`,
        borderRadius: `calc(${size * 0.26}px * var(--os-ui-scale))`,
        background: `linear-gradient(155deg, color-mix(in srgb, ${tile} 78%, white) 0%, ${tile} 55%, color-mix(in srgb, ${tile} 80%, black) 100%)`,
        boxShadow: `inset 0 1px 0 rgba(255,255,255,.25), 0 2px 6px -2px color-mix(in srgb, ${tile} 60%, black)`,
      }}
    >
      <Icon size={`calc(${size * 0.52}px * var(--os-ui-scale))`} strokeWidth={2} />
    </span>
  );
}
