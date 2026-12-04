import { CloudSun } from "lucide-react";
import { defineApp } from "@/sdk";

export default defineApp({
  id: "meteo", name: "Météo", description: "Prévisions météo de l’oasis et menu triche",
  icon: CloudSun, color: "#ac653d", category: "utilities", modes: ["game"],
  permissions: ["game"], showOnDesktop: true, pinnedToTaskbar: true,
  singleton: true, loader: () => import("./App"),
  window: { width: 780, height: 500, minWidth: 320, minHeight: 320 },
});
