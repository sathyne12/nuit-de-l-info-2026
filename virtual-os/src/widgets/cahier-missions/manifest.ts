import { ClipboardList } from "lucide-react";
import { defineWidget } from "@/sdk";

export default defineWidget({
  id: "cahier-missions",
  name: "Tâches du jour",
  description: "Checklist des tâches quotidiennes",
  icon: ClipboardList,
  loader: () => import("./Widget"),
  defaultSize: { columns: 4, rows: 4 },
  minSize: { columns: 3, rows: 3 },
  maxSize: { columns: 8, rows: 7 },
  resizable: true,
  movable: true,
  singleton: true,
  modes: ["demo", "game"],
  permissions: ["system", "game"],
});
