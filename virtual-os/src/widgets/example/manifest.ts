import { Puzzle } from "lucide-react";
import { defineWidget } from "@/sdk";

/** Widget de démonstration : stockage par instance, notifications, événements. */
export default defineWidget({
  id: "example",
  name: "Widget de démonstration",
  description: "Montre l'utilisation du SDK depuis un widget",
  icon: Puzzle,
  loader: () => import("./Widget"),
  defaultSize: { columns: 2, rows: 2 },
  minSize: { columns: 2, rows: 1 },
  maxSize: { columns: 4, rows: 3 },
  resizable: true,
  movable: true,
  // Widget de test : absent en mode jeu.
  modes: ["demo"],
});
