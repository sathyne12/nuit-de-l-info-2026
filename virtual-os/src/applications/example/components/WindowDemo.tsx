import { Maximize2, Pin, Type } from "lucide-react";
import { Button, Card, useWindow } from "@/sdk";

/** Informations et contrôle de la fenêtre courante (le WM gère la géométrie). */
export function WindowDemo() {
  const win = useWindow();
  return (
    <Card title="Fenêtre">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs">
        <dt className="text-fg-muted">Contenu</dt>
        <dd className="font-medium tabular-nums">
          {win.size.width} × {win.size.height} px
        </dd>
        <dt className="text-fg-muted">État</dt>
        <dd className="font-medium">
          {win.mode}
          {win.isFocused ? " · active" : ""}
        </dd>
        <dt className="text-fg-muted">Id</dt>
        <dd className="vos-selectable truncate font-mono-os">{win.id}</dd>
      </dl>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" icon={Type} onClick={() => win.setTitle(`Example — ${new Date().toLocaleTimeString()}`)}>
          Changer le titre
        </Button>
        <Button size="sm" icon={Maximize2} onClick={win.toggleMaximize}>
          {win.isMaximized ? "Restaurer" : "Agrandir"}
        </Button>
        <Button size="sm" icon={Pin} onClick={() => win.setAlwaysOnTop(true)}>
          Au-dessus
        </Button>
      </div>
      <p className="mt-2 text-xs text-fg-muted">
        La mise en page de cette application s'adapte à la largeur de sa fenêtre (container queries).
      </p>
    </Card>
  );
}
