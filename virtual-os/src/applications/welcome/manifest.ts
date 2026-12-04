import { Sparkles } from "lucide-react";
import { defineApp } from "@/sdk";

export default defineApp({
  id: "welcome",
  name: "Bienvenue",
  description: "Découvrir le système",
  icon: Sparkles,
  color: "#e11d48",
  category: "system",
  // Pas d'icône sur le bureau : on l'ouvre depuis le menu Démarrer.
  showOnDesktop: false,
  pinnedToTaskbar: false,
  singleton: true,
  loader: () => import("./App"),
  window: { width: 720, height: 520, minWidth: 340, minHeight: 360, position: "center" },
});
