import { ClipboardList } from "lucide-react";
import { defineApp } from "@/sdk";

export default defineApp({
  id: "cahier-missions",
  name: "Checklist quotidienne",
  description: "Les tâches journalières du camp scientifique",
  icon: ClipboardList,
  color: "#14b8a6",
  category: "productivity",
  keywords: ["tâches", "missions", "quotidien", "checklist"],
  showOnDesktop: true,
  showInStartMenu: true,
  pinnedToTaskbar: true,
  singleton: true,
  permissions: ["system", "game"],
  loader: () => import("./App"),
  window: { width: 650, height: 620, minWidth: 340, minHeight: 420 },
});
