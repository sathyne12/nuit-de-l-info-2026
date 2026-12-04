# Thème et identité visuelle

## Tokens

Toutes les valeurs graphiques viennent de variables CSS définies sur `.vos-root` (`src/themes/tokens.css`) :

| Famille | Variables |
| --- | --- |
| Surfaces | `--os-bg`, `--os-window-bg`, `--os-window-header`, `--os-panel`, `--os-surface`, `--os-surface-2`, `--os-control`, `--os-hover`, `--os-active` |
| Texte | `--os-fg`, `--os-fg-muted`, `--os-fg-subtle` |
| Bordures | `--os-border`, `--os-border-strong` |
| Accent | `--os-accent`, `--os-accent-fg` (calculé pour le contraste), `--os-accent-soft` |
| États | `--os-success`, `--os-warning`, `--os-danger`, `--os-info` |
| Formes | `--os-radius-window`, `--os-radius-panel`, `--os-radius-control`, `--os-radius-chip`, `--os-blur` |
| Ombres | `--os-shadow-window`, `--os-shadow-window-active`, `--os-shadow-popover`, `--os-shadow-widget` |
| Typo | `--os-font-sans`, `--os-font-mono`, `--text-xs` … `--text-4xl` |
| Densité | `--os-ui-scale`, `--spacing` |

Les thèmes clair et sombre redéfinissent les surfaces, le texte, les bordures et les ombres (`[data-theme="light"]` / `[data-theme="dark"]`).

Dans Tailwind, ces tokens sont exposés via `@theme inline` : `bg-window`, `bg-panel`, `bg-surface`, `bg-control`, `hover:bg-hover`, `bg-active`, `text-fg`, `text-fg-muted`, `text-fg-subtle`, `border-line`, `border-line-strong`, `bg-accent`, `text-accent`, `text-accent-fg`, `bg-accent-soft`, `text-success`, `rounded-window`, `rounded-panel`, `rounded-control`, `shadow-window`, `shadow-popover`, `font-os`…

**Ne jamais écrire de couleur en dur** dans une application : utiliser ces classes pour que le thème et l'accent s'appliquent.

## Variantes

| Variante | Active quand |
| --- | --- |
| `dark:` | thème sombre |
| `compact:` | breakpoint compact (téléphone, petit écran) |
| `large:` | très grand écran |
| `@sm:`, `@md:`, `@lg:`… | taille de la fenêtre (container queries) |

## Paramètres utilisateur

**Paramètres → Apparence** : thème (clair, sombre, système), couleur d'accent (préréglages ou couleur libre), fond d'écran (préréglages ou URL), animations (système, activées, désactivées).

Les fonds d'écran prédéfinis sont dans `src/themes/wallpapers.ts` (dégradés et SVG, sans fichier externe). Pour en ajouter un :

```ts
{ id: "aurore", name: "Aurore", background: "linear-gradient(160deg, #1e1b4b, #0f766e)", tone: "dark" }
```

## Identité

Le nom, le logo et la version sont provisoires et surchargeables :

```tsx
<VirtualOS
  mode="game"
  bridge={bridge}
  identity={{ name: "NovaOS", shortName: "Nova", logo: MonLogo, bootScreen: false }}
/>
```

Le logo par défaut est `HeartLogo` : un cœur qui suit la couleur d'accent. Il est utilisé pour le bouton Démarrer, l'écran de démarrage et « À propos ». La couleur d'accent par défaut (`#e11d48`) et le reste des valeurs initiales sont dans `src/config/defaults.ts`.

## Animations

- Les presets sont centralisés dans `src/components/animations/presets.ts` (`SPRINGS`, `FADE`).
- Les animations sont interruptibles : ressorts Motion sur des `MotionValue`, sans attente de fin d'animation pour réagir.
- Le **mouvement réduit** est respecté : réglage « Animations : système » et `prefers-reduced-motion: reduce`, ou « désactivées ». `MotionConfig reducedMotion` est alors appliqué à tout l'OS et les transitions deviennent instantanées.
