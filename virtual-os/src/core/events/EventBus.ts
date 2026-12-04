import type { Unsubscribe } from "@/core/types";

type Handler<P> = (payload: P) => void;
type AnyHandler<M> = (type: keyof M & string, payload: M[keyof M]) => void;

/** Arguments d'emit : le payload est optionnel quand il accepte `undefined`. */
export type EmitArgs<P> = undefined extends P ? [payload?: P] : [payload: P];

/**
 * Bus d'événements typé, sans dépendance.
 * - les erreurs d'un handler n'empêchent pas les autres d'être appelés ;
 * - un handler peut se désabonner pendant un emit.
 */
export class EventBus<M extends object> {
  private readonly handlers = new Map<keyof M, Set<Handler<never>>>();
  private readonly anyHandlers = new Set<AnyHandler<M>>();

  constructor(private readonly onError: (error: unknown, type: string) => void = defaultErrorHandler) {}

  on<K extends keyof M>(type: K, handler: Handler<M[K]>): Unsubscribe {
    let set = this.handlers.get(type);
    if (!set) {
      set = new Set();
      this.handlers.set(type, set);
    }
    set.add(handler as Handler<never>);
    return () => this.off(type, handler);
  }

  once<K extends keyof M>(type: K, handler: Handler<M[K]>): Unsubscribe {
    const unsubscribe = this.on(type, (payload) => {
      unsubscribe();
      handler(payload);
    });
    return unsubscribe;
  }

  off<K extends keyof M>(type: K, handler: Handler<M[K]>): void {
    const set = this.handlers.get(type);
    if (!set) return;
    set.delete(handler as Handler<never>);
    if (set.size === 0) this.handlers.delete(type);
  }

  /** Écoute tous les événements (outils de debug, passerelles). */
  onAny(handler: AnyHandler<M>): Unsubscribe {
    this.anyHandlers.add(handler);
    return () => {
      this.anyHandlers.delete(handler);
    };
  }

  /** Attend la prochaine occurrence d'un événement. */
  waitFor<K extends keyof M>(type: K): Promise<M[K]> {
    return new Promise((resolve) => this.once(type, resolve));
  }

  emit<K extends keyof M>(type: K, ...args: EmitArgs<M[K]>): void {
    this.dispatch(type, args[0] as M[K]);
  }

  /**
   * Émission non typée, réservée aux outils (DevTools) et aux passerelles
   * qui manipulent des noms d'événements dynamiques.
   */
  emitDynamic(type: string, payload: unknown): void {
    this.dispatch(type as keyof M, payload as M[keyof M]);
  }

  listenerCount(type?: keyof M): number {
    if (type === undefined) {
      let total = this.anyHandlers.size;
      this.handlers.forEach((set) => (total += set.size));
      return total;
    }
    return this.handlers.get(type)?.size ?? 0;
  }

  clear(): void {
    this.handlers.clear();
    this.anyHandlers.clear();
  }

  private dispatch<K extends keyof M>(type: K, payload: M[K]): void {
    const set = this.handlers.get(type);
    if (set) {
      for (const handler of [...set]) {
        try {
          (handler as Handler<M[K]>)(payload);
        } catch (error) {
          this.onError(error, String(type));
        }
      }
    }
    for (const handler of [...this.anyHandlers]) {
      try {
        handler(type as keyof M & string, payload);
      } catch (error) {
        this.onError(error, String(type));
      }
    }
  }
}

function defaultErrorHandler(error: unknown, type: string) {
  console.error(`[EventBus] Erreur dans un handler de "${type}"`, error);
}
