import { Wrench } from "lucide-react";
import { defineApp } from "@/sdk";

/** Outils de test, installés uniquement en mode DEMO. */
export default defineApp({
  id: "devtools",
  name: "Outils dev",
  description: "Simuler le jeu, les notifications et les événements",
  icon: Wrench,
  color: "#7c3aed",
  category: "development",
  keywords: ["debug", "test", "simulation", "bridge"],
  modes: ["demo"],
  showOnDesktop: true,
  pinnedToTaskbar: true,
  singleton: true,
  permissions: ["system", "game", "wallet"],
  loader: () => import("./App"),
  window: { width: 920, height: 620, minWidth: 360, minHeight: 320 },
});
