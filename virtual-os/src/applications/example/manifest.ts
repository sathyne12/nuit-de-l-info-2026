import { Boxes } from "lucide-react";
import { defineApp } from "@/sdk";

/**
 * Application de référence pour les développeurs : chaque carte montre une partie du SDK.
 * Copier ce dossier (ou utiliser `npm run create:app -- <nom>`) pour démarrer.
 */
export default defineApp({
  id: "example",
  name: "Example",
  description: "Démonstration du SDK pour les développeurs",
  icon: Boxes,
  color: "#0d9488",
  category: "development",
  keywords: ["sdk", "exemple", "démo"],
  // Outil de test : absent en mode jeu.
  modes: ["demo"],
  showOnDesktop: true,
  showInStartMenu: true,
  pinnedToTaskbar: true,
  singleton: false,
  permissions: ["game"],
  loader: () => import("./App"),
  window: {
    width: 880,
    height: 600,
    minWidth: 320,
    minHeight: 260,
    resizable: true,
    maximizable: true,
    minimizable: true,
  },
});
