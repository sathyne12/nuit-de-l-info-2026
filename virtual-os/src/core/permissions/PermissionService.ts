import type { Permission } from "@/core/types";

export const DEFAULT_PERMISSIONS: readonly Permission[] = ["storage", "notifications", "apps", "events"];

export class PermissionDeniedError extends Error {
  constructor(
    readonly scopeId: string,
    readonly permission: Permission,
  ) {
    super(
      `"${scopeId}" n'a pas la permission "${permission}". ` +
        `Ajoutez-la au champ "permissions" de son manifeste.`,
    );
    this.name = "PermissionDeniedError";
  }
}

/** Vérification déclarative des permissions (manifeste) — pas de demande à l'utilisateur. */
export class PermissionService {
  private readonly grants = new Map<string, Set<Permission>>();

  setDeclared(scopeId: string, permissions: readonly Permission[]): void {
    this.grants.set(scopeId, new Set([...DEFAULT_PERMISSIONS, ...permissions]));
  }

  has(scopeId: string, permission: Permission): boolean {
    if (scopeId === "system") return true;
    const granted = this.grants.get(scopeId);
    return granted ? granted.has(permission) : DEFAULT_PERMISSIONS.includes(permission);
  }

  assert(scopeId: string, permission: Permission): void {
    if (!this.has(scopeId, permission)) throw new PermissionDeniedError(scopeId, permission);
  }
}
