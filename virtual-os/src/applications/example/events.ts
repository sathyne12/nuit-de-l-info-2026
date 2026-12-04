/**
 * Déclaration d'événements propres à l'application (augmentation de module) :
 * ils deviennent typés partout où le bus est utilisé.
 */
declare module "@/core/types/events" {
  interface OSEventMap {
    "example:ping": { count: number; windowId: string };
  }
}

export {};
