import { useId } from "react";
import type { IconProps } from "@/core/types";

/**
 * Logo de l'OS : un cœur. Utilise la couleur d'accentuation courante.
 * Remplaçable via la configuration d'identité (`identity.logo`).
 */
export function HeartLogo({ size = 24, className, filled = true }: IconProps & { filled?: boolean }) {
  const id = useId();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--os-accent)" stopOpacity="0.75" />
          <stop offset="1" stopColor="var(--os-accent)" />
        </linearGradient>
      </defs>
      <path
        d="M12 20.6c-.3 0-.6-.1-.8-.3C6.1 15.9 3 13.1 3 9.4 3 6.6 5.2 4.4 7.9 4.4c1.6 0 3.1.8 4.1 2.1 1-1.3 2.5-2.1 4.1-2.1 2.7 0 4.9 2.2 4.9 5 0 3.7-3.1 6.5-8.2 10.9-.2.2-.5.3-.8.3Z"
        fill={filled ? `url(#${id}-g)` : "none"}
        stroke={filled ? "none" : "currentColor"}
        strokeWidth={filled ? 0 : 1.8}
        strokeLinejoin="round"
      />
      {filled && (
        <path
          d="M7.4 7.2c-1.2.3-2 1.3-2.1 2.5"
          stroke="white"
          strokeOpacity="0.55"
          strokeWidth="1.3"
          strokeLinecap="round"
          fill="none"
        />
      )}
    </svg>
  );
}
