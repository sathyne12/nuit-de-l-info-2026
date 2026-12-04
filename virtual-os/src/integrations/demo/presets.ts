export interface ResolutionPreset {
  id: string;
  label: string;
  width: number;
  height: number;
}

/** Résolutions simulées par le banc de test (mode DEMO). "fit" = taille de la zone disponible. */
export const RESOLUTION_PRESETS: ResolutionPreset[] = [
  { id: "fit", label: "Adapter à la fenêtre", width: 0, height: 0 },
  { id: "phone", label: "Smartphone — 390×844", width: 390, height: 844 },
  { id: "phone-land", label: "Smartphone paysage — 844×390", width: 844, height: 390 },
  { id: "tablet", label: "Tablette — 820×1180", width: 820, height: 1180 },
  { id: "tablet-land", label: "Tablette paysage — 1180×820", width: 1180, height: 820 },
  { id: "laptop", label: "Portable — 1366×768", width: 1366, height: 768 },
  { id: "desktop", label: "Bureau — 1920×1080", width: 1920, height: 1080 },
  { id: "ultrawide", label: "Ultrawide — 3440×1440", width: 3440, height: 1440 },
  { id: "4k", label: "4K — 3840×2160", width: 3840, height: 2160 },
  { id: "hud", label: "Surface 3D (HtmlMesh) — 1024×640", width: 1024, height: 640 },
];
