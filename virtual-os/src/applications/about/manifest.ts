import { Info } from "lucide-react";
import { defineApp } from "@/sdk";

/** Application système masquée : uniquement accessible par programmation (`os.apps.open("about")`). */
export default defineApp({
  id: "about",
  name: "À propos",
  icon: Info,
  color: "#475569",
  category: "system",
  hidden: true,
  singleton: true,
  loader: () => import("./App"),
  window: { width: 360, height: 300, resizable: false, maximizable: false, minimizable: false, position: "center" },
});
