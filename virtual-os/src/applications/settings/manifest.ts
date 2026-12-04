import { Settings } from "lucide-react";
import { defineApp } from "@/sdk";

export default defineApp({
  id: "settings",
  name: "Paramètres",
  description: "Apparence, notifications, bureau…",
  icon: Settings,
  color: "#64748b",
  category: "system",
  keywords: ["thème", "fond d'écran", "accent", "son", "heure", "réglages"],
  showOnDesktop: true,
  pinnedToTaskbar: true,
  singleton: true,
  permissions: ["system"],
  loader: () => import("./App"),
  window: { width: 860, height: 580, minWidth: 340, minHeight: 380 },
});
