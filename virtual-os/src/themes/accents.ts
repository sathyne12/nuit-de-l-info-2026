export const ACCENT_PRESETS = [
  { name: "Rose", value: "#e11d48" },
  { name: "Corail", value: "#f97316" },
  { name: "Ambre", value: "#d97706" },
  { name: "Émeraude", value: "#059669" },
  { name: "Sarcelle", value: "#0d9488" },
  { name: "Azur", value: "#2563eb" },
  { name: "Indigo", value: "#4f46e5" },
  { name: "Violet", value: "#9333ea" },
  { name: "Ardoise", value: "#475569" },
] as const;

/** Couleur de texte lisible sur l'accent (contraste WCAG simplifié). */
export function readableForeground(hex: string): string {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match?.[1]) return "#ffffff";
  const int = Number.parseInt(match[1], 16);
  const channel = (value: number) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const luminance = 0.2126 * channel((int >> 16) & 255) + 0.7152 * channel((int >> 8) & 255) + 0.0722 * channel(int & 255);
  return luminance > 0.45 ? "#111214" : "#ffffff";
}
