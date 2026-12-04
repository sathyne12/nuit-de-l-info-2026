import { lazy, type ComponentType } from "react";

const cache = new WeakMap<object, ComponentType<never>>();

/** Retourne le composant d'une définition (éventuellement chargé à la demande via React.lazy). */
export function resolveComponent<P>(definition: {
  component: ComponentType<P> | null;
  loader: (() => Promise<{ default: ComponentType<P> }>) | null;
}): ComponentType<P> | null {
  if (definition.component) return definition.component;
  if (!definition.loader) return null;
  let resolved = cache.get(definition) as ComponentType<P> | undefined;
  if (!resolved) {
    resolved = lazy(definition.loader) as unknown as ComponentType<P>;
    cache.set(definition, resolved as ComponentType<never>);
  }
  return resolved;
}
