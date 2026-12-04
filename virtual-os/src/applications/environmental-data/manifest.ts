import { Globe2 } from "lucide-react";
import { defineApp } from "@/sdk";

export default defineApp({
  id: "environmental-data",
  name: "Données environnementales",
  description: "Surveillance du terrain, des ressources hydriques et des dangers",
  icon: Globe2,
  color: "#57c7a2",
  category: "utilities",
  keywords: ["environnement", "température", "sol", "eau", "orage", "tempête", "surveillance"],
  showOnDesktop: true,
  showInStartMenu: true,
  pinnedToTaskbar: false,
  singleton: true,
  permissions: ["system", "game"],
  loader: () => import("./App"),
  window: { width: 1120, height: 760, minWidth: 620, minHeight: 500, resizable: true, maximizable: true, minimizable: true },
});
