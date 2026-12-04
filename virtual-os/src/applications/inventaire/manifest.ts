import { Backpack } from "lucide-react";
import { defineApp } from "@/sdk";

export default defineApp({
  id: "inventaire",
  name: "Inventaire",
  description: "Objets du sac : boire, manger, dormir, s'équiper",
  icon: Backpack,
  color: "#7c5a3a",
  category: "utilities",
  keywords: ["sac", "objets", "eau", "nourriture", "équipement", "inventory"],
  showOnDesktop: true,
  showInStartMenu: true,
  pinnedToTaskbar: false,
  singleton: true,
  permissions: ["inventory"],
  loader: () => import("./App"),
  window: { width: 860, height: 600, minWidth: 340, minHeight: 420 },
});
