import { Dices } from "lucide-react";
import { defineApp } from "@/sdk";

export default defineApp({
  // L'id reste "casino-roulette" : il identifie l'historique des parties déjà enregistré.
  id: "casino-roulette",
  name: "Roulette",
  description: "Roulette européenne, mises en euros du portefeuille",
  icon: Dices,
  color: "#d4a84f",
  category: "entertainment",
  keywords: ["casino", "roulette", "jeu", "mises", "loisirs"],
  showInStartMenu: true,
  showOnDesktop: false,
  pinnedToTaskbar: false,
  singleton: true,
  permissions: ["wallet", "storage", "notifications"],
  loader: () => import("./App"),
  window: { width: 1040, height: 760, minWidth: 360, minHeight: 480 },
});
