import { createElement } from "react";
import { defineApp, type IconComponent } from "@/sdk";

const PinguIcon: IconComponent = ({ size = 24, className, strokeWidth = 2 }) => {
  return createElement("svg", { className, width: size, height: size, viewBox: "0 0 32 32", fill: "none", strokeWidth, "aria-hidden": true },
    createElement("path", { d: "M8 11 10 5 15 3h5l5 4 2 7-2 8-5 5h-8l-5-5-2-7Z", fill: "#25354a" }),
    createElement("path", { d: "m11 10 2-4 4-1 4 2 2 5-1 5-3 3h-5l-3-4Z", fill: "#fffaf0" }),
    createElement("circle", { cx: 14, cy: 12, r: 1.3, fill: "#25354a" }), createElement("circle", { cx: 20, cy: 12, r: 1.3, fill: "#25354a" }),
    createElement("path", { d: "m15 16 3-1 4 2-4 2h-2Z", fill: "#ef8a48" }), createElement("path", { d: "m11 25 5 1-1 3-5-1Zm8 1 5-2 2 3-5 2Z", fill: "#ef8a48" }));
}

export default defineApp({
  id: "pingu-envahit",
  name: "Pingu envahit la page !",
  description: "Un jeu de plateforme enneigé et pixelisé",
  icon: PinguIcon,
  color: "#79a6cf",
  category: "entertainment",
  keywords: ["pingu", "pingouin", "plateforme", "neige", "jeu", "pièces", "envahit la page"],
  showInStartMenu: true,
  showOnDesktop: false,
  pinnedToTaskbar: false,
  singleton: true,
  loader: () => import("./App"),
  window: { width: 1080, height: 720, minWidth: 620, minHeight: 480, resizable: true, maximizable: true, minimizable: true },
});
