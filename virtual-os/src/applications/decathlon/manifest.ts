import { Bike } from "lucide-react";
import { defineApp } from "@/sdk";

export default defineApp({
  id: "decathlon",
  name: "Decathlon",
  description: "Boutique : équipement adapté à vos besoins, panier et paiement",
  icon: Bike,
  color: "#0073ce",
  category: "web",
  keywords: ["sport", "vélo", "tente", "réchaud", "gourde", "boutique", "acheter"],
  permissions: ["wallet", "inventory"],
  // Pas d'icône sur le bureau : on l'ouvre depuis le menu Démarrer ou la barre des tâches.
  showOnDesktop: true,
  showInStartMenu: true,
  pinnedToTaskbar: true,
  singleton: true,
  loader: () => import("./App"),
  window: {
    width: 1180,
    height: 760,
    minWidth: 420,
    minHeight: 500,
    resizable: true,
    maximizable: true,
    minimizable: true,
  },
});
