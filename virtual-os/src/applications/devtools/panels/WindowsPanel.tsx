import { useEffect, useState } from "react";
import { Focus, Layers, X } from "lucide-react";
import { Button, Card, IconButton, useOS, type WindowInfo } from "@/sdk";

/** Liste des fenêtres (état du gestionnaire de fenêtres) et ouverture en masse. */
export function WindowsPanel() {
  const os = useOS();
  const [windows, setWindows] = useState<WindowInfo[]>(() => os.windows.list());

  useEffect(() => {
    const refresh = () => setWindows(os.windows.list());
    const offs = [os.events.on("app:opened", refresh), os.events.on("app:closed", refresh), os.events.on("window:focused", refresh)];
    const timer = setInterval(refresh, 1000);
    return () => {
      offs.forEach((off) => off());
      clearInterval(timer);
    };
  }, [os]);

  return (
    <Card title={`Fenêtres ouvertes (${windows.length})`}>
      <Button
        size="sm"
        icon={Layers}
        className="mb-3"
        onClick={() => os.apps.list().forEach((app, index) => setTimeout(() => os.apps.open(app.id), index * 120))}
      >
        Ouvrir toutes les applications
      </Button>
      <table className="w-full text-left text-xs">
        <thead className="text-fg-subtle">
          <tr>
            <th className="py-1 font-medium">Titre</th>
            <th className="font-medium">App</th>
            <th className="font-medium">État</th>
            <th className="font-medium">Géométrie</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {windows.map((win) => (
            <tr key={win.id} className="border-t border-line">
              <td className="max-w-40 truncate py-1.5 font-medium">
                {win.focused && <span className="mr-1 text-accent">●</span>}
                {win.title}
              </td>
              <td>{win.appId}</td>
              <td>
                {win.mode}
                {win.snap ? ` · ${win.snap}` : ""}
                {win.alwaysOnTop ? " · épinglée" : ""}
              </td>
              <td className="font-mono-os tabular-nums">
                {Math.round(win.bounds.x)},{Math.round(win.bounds.y)} {Math.round(win.bounds.width)}×{Math.round(win.bounds.height)}
              </td>
              <td className="text-right">
                <IconButton icon={Focus} label="Mettre au premier plan" size={13} onClick={() => os.windows.focus(win.id)} />
                <IconButton icon={X} label="Fermer" size={13} onClick={() => os.windows.close(win.id)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
