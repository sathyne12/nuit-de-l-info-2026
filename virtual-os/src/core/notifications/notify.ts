import type { NotifyInput } from "@/core/types";

type NotifySink = (input: NotifyInput) => string;

let sink: NotifySink | null = null;
const queue: NotifyInput[] = [];

/** Branché par le noyau actif. Les notifications émises avant le démarrage sont mises en file. */
export function setNotifySink(next: NotifySink | null): void {
  sink = next;
  if (sink) queue.splice(0).forEach((input) => sink?.(input));
}

/**
 * Envoie une notification depuis n'importe où (applications, services, intégrations).
 * ```ts
 * notify("Opération terminée");
 * notify({ title: "Info", message: "…", type: "success" });
 * ```
 * Retourne l'id de la notification, ou null si elle a été mise en file.
 */
export function notify(input: NotifyInput): string | null {
  if (sink) return sink(input);
  queue.push(input);
  return null;
}
