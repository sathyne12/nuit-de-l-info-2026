import type { NotificationType } from "@/core/types";

/**
 * Sons de notification synthétisés (WebAudio, aucun fichier).
 * Remplacer `url` pour utiliser un fichier audio à la place.
 */
export interface NotificationSound {
  url?: string;
  /** Fréquences jouées successivement (Hz). */
  notes: number[];
  noteDuration: number;
  wave: OscillatorType;
}

export const NOTIFICATION_SOUNDS: Record<NotificationType, NotificationSound> = {
  info: { notes: [660, 880], noteDuration: 0.09, wave: "sine" },
  success: { notes: [523, 659, 784], noteDuration: 0.08, wave: "sine" },
  warning: { notes: [587, 587], noteDuration: 0.11, wave: "triangle" },
  error: { notes: [392, 294], noteDuration: 0.14, wave: "triangle" },
};
