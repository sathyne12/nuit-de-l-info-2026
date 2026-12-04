# Développement

## Commandes

```bash
npm install
npm run dev              # banc de test sur http://localhost:5173
npm run typecheck        # TypeScript strict, sans émission
npm test                 # Vitest (une passe)
npm run build            # typecheck + build de l'application de démonstration (dist-demo/)
npm run build:lib        # bibliothèque : dist/virtual-os.js + dist/virtual-os.css
npm run create:app -- <id>
npm run create:widget -- <id>
```

URL utiles :

- `/?mode=game` : mode GAME simulé (tablette rangée au démarrage, pas d'Outils dev) ;
- `/?res=phone` : préréglage de résolution (`fit`, `phone`, `phone-land`, `tablet`, `tablet-land`, `laptop`, `desktop`, `ultrawide`, `4k`, `hud`) ;
- `/?storage=memory` : stockage non persistant (session vierge à chaque rechargement).

Le bouton **Réinitialiser les données** du banc de test efface le stockage du mode courant.

## Conventions

- TypeScript strict (`noUncheckedIndexedAccess`, `verbatimModuleSyntax`) : pas de `any`, imports de types avec `import type`.
- Alias `@/` → `src/`.
- Applications et widgets : imports depuis `@/sdk` uniquement (testé).
- Le cœur (`src/core`) ne dépend pas des couches d'interface (testé).
- Textes de l'interface en français.
- Les valeurs graphiques viennent des tokens (voir [THEMING.md](THEMING.md)).
- Toute interaction pointeur passe par `toLocal()` du `ShellContext` : ne jamais utiliser `clientX` directement pour positionner un élément.

## Raccourcis clavier

Actifs quand le focus est dans l'OS. `Alt+Shift` évite les conflits avec le navigateur et le jeu.

| Raccourci | Action |
| --- | --- |
| `Alt+Shift+Espace` | menu Démarrer |
| `Alt+Shift+W` | fermer la fenêtre active |
| `Alt+Shift+M` | réduire |
| `Alt+Shift+↑` / `↓` | agrandir / restaurer |
| `Alt+Shift+←` / `→` | ancrer à gauche / à droite |
| `Alt+Shift+Tab` | fenêtre suivante |
| `Alt+Shift+N` | centre de notifications |
| `Échap` | fermer menus et panneaux |

Configuration : `src/config/shortcuts.ts`.

## Tests

Les tests (`*.test.ts(x)`, environnement jsdom) couvrent :

- `EventBus` : abonnement, `once`, `waitFor`, isolation des erreurs ;
- `StorageService` : hydratation, portée par application, documents versionnés et migrations ;
- `WindowManager` : focus et ordre z, minimisation et restauration, modales, snap, contraintes de taille, mode compact, géométrie mémorisée, ouverture entièrement visible ;
- grille du bureau : placement, collisions, relocalisation temporaire ;
- registre : normalisation des manifestes, disponibilité par mode ;
- `NotificationService` : envoi, Ne pas déranger, relais HUD, groupes, persistance ;
- `Kernel` : démarrage et arrêt réversibles, relais des événements du jeu, permissions ;
- architecture : règles d'imports ;
- `<VirtualOS>` : rendu complet en mode DEMO.

## Ajouter un paramètre système

1. Ajouter la clé dans `SystemSettings` (`src/core/types/settings.ts`).
2. Ajouter sa valeur par défaut dans `DEFAULT_SETTINGS` (`src/config/defaults.ts`).
3. Si le format d'une valeur existante change, incrémenter la version du document et ajouter une migration à `SETTINGS_DOCUMENT` (`src/core/settings/SettingsService.ts`) :

```ts
export const SETTINGS_DOCUMENT: DocumentSpec<SystemSettings> = {
  key: STORAGE_KEYS.settings,
  version: 2,
  defaults: () => ({ ...DEFAULT_SETTINGS }),
  migrations: {
    2: (data) => ({ ...(data as object), timeFormat: "24h" }), // clé = version cible
  },
};
```

Les migrations sont appliquées dans l'ordre jusqu'à la version courante, puis le document est réécrit.

## Débogage

- **Outils dev** (mode DEMO) : bus d'événements en direct, fenêtres, stockage (lecture et suppression), messages envoyés au jeu.
- `onReady={(kernel) => (window.kernel = kernel)}` donne accès au noyau dans la console.
- Erreurs d'applications : capturées par l'ErrorBoundary de la fenêtre, journalisées et notifiées (`system:app-crashed`).

## Intégration au projet Next.js

Le paquet `virtual-os/` est indépendant du projet Next.js parent. Le dossier est exclu du `tsconfig.json` racine (`"exclude": ["node_modules", "virtual-os"]`) : sans cela, le typecheck de Next lirait ce paquet avec un alias `@/*` différent et échouerait.
