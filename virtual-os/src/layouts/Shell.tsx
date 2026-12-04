import { useEffect } from "react";
import { ContextMenu } from "@/components/menus/ContextMenu";
import { SnapPreview, WindowLayer } from "@/components/windows/WindowLayer";
import { startRecommendationWatcher } from "@/hooks/recommendations";
import { getVitalNeedsRuntime } from "@/hooks/vitalNeeds/store";
import { useKernel } from "@/sdk/context";
import { AppDragGhost, Desktop, NotificationCenter, StartMenu, Taskbar, Toasts, WidgetConfigDialog, WidgetLibrary } from "@/desktop";

/** Composition de l'environnement de bureau (couches empilées). */
export function Shell() {
  const kernel = useKernel();
  // Les besoins vitaux tournent dès le démarrage : un objet utilisé depuis le jeu les modifie même sans application ouverte.
  useEffect(() => void getVitalNeedsRuntime(kernel), [kernel]);
  // Script automatique : propose l'objet du sac ou l'équipement Decathlon adapté quand un besoin baisse.
  useEffect(() => startRecommendationWatcher(kernel), [kernel]);
  return (
    <div className="vos-screen absolute inset-0">
      <Desktop />
      <SnapPreview />
      <WindowLayer />
      <Taskbar />
      <StartMenu />
      <NotificationCenter />
      <Toasts />
      <WidgetLibrary />
      <WidgetConfigDialog />
      <ContextMenu />
      <AppDragGhost />
    </div>
  );
}
