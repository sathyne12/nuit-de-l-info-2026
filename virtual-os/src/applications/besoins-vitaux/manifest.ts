import { Activity } from "lucide-react";
import { defineApp } from "@/sdk";
export default defineApp({ id: "besoins-vitaux", name: "Besoins vitaux", description: "Tableau de bord physiologique du scientifique", icon: Activity, color: "#22d3ee", category: "utilities", keywords: ["vital", "surveillance", "scientifique", "santé"], showOnDesktop: true, showInStartMenu: true, pinnedToTaskbar: false, singleton: true, permissions: ["system", "game"], loader: () => import("./App"), window: { width: 900, height: 680, minWidth: 520, minHeight: 450 } });
