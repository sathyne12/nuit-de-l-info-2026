import { Wallet } from "lucide-react";
import { defineApp } from "@/sdk";

export default defineApp({
  id: "portefeuille",
  name: "Portefeuille",
  description: "Solde et historique de l'argent du joueur",
  icon: Wallet,
  color: "#d97706",
  category: "utilities",
  keywords: ["argent", "euros", "solde", "monnaie", "wallet"],
  // Pas d'icône sur le bureau : on l'ouvre depuis le menu Démarrer.
  showOnDesktop: true,
  showInStartMenu: true,
  pinnedToTaskbar: false,
  singleton: true,
  permissions: ["wallet"],
  loader: () => import("./App"),
  window: { width: 480, height: 620, minWidth: 320, minHeight: 400 },
});
