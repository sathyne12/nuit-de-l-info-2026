import type { TimeFormat } from "@/core/types";

export function formatTime(date: Date, format: TimeFormat, withSeconds = false): string {
  return date.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    second: withSeconds ? "2-digit" : undefined,
    hour12: format === "12h",
  });
}

export function formatDate(date: Date, style: "short" | "long" = "short"): string {
  return date.toLocaleDateString(undefined, style === "long"
    ? { weekday: "long", day: "numeric", month: "long", year: "numeric" }
    : { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function formatRelative(timestamp: number, now = Date.now()): string {
  const diff = Math.max(0, now - timestamp);
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "À l'instant";
  if (minutes < 60) return `Il y a ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Il y a ${hours} h`;
  return new Date(timestamp).toLocaleDateString();
}
