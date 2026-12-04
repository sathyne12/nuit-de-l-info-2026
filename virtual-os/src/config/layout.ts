/**
 * Seuils et métriques de mise en page, exprimés en pixels CSS du conteneur de l'OS
 * (jamais de la fenêtre du navigateur).
 */
export const BREAKPOINTS = {
  /** En dessous : smartphone (ou surface très basse). */
  compactWidth: 640,
  compactHeight: 460,
  /** En dessous : tablette / petit portable. */
  mediumWidth: 1100,
  /** Au-dessus : ultrawide / 4K. */
  largeWidth: 2400,
} as const;

export const LAYOUT = {
  taskbarHeight: 48,
  compactTaskbarHeight: 60,
  iconCell: { width: 92, height: 100 },
  compactIconCell: { width: 84, height: 96 },
  gridPadding: 12,
  /** Partie minimale d'une fenêtre devant rester visible lors d'un déplacement. */
  windowVisibleMin: 96,
  cascadeStep: 28,
  snapEdgeThreshold: 14,
  snapCornerSize: 96,
} as const;
