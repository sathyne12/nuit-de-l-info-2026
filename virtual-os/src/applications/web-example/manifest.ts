import { Globe } from "lucide-react";
import { defineApp } from "@/sdk";

/** Application web : affiche un site dans une iframe (composant générique WebApp). */
export default defineApp({
  id: "web-example",
  name: "Site web",
  description: "Exemple d'application web (iframe)",
  icon: Globe,
  color: "#2563eb",
  type: "web",
  url: "https://example.com",
  category: "web",
  // Exemple de test : absent en mode jeu.
  modes: ["demo"],
  showOnDesktop: true,
  showInStartMenu: true,
  window: { width: 900, height: 620 },
});
