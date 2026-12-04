import { Info } from "lucide-react";
import { Button, Card, useGameBridge, useOS, useViewport, useWindow } from "@/sdk";
import { defineSettingsSection } from "../defineSettingsSection";

function AboutSection() {
  const os = useOS();
  const win = useWindow();
  const viewport = useViewport();
  const game = useGameBridge();
  const rows: Array<[string, string]> = [
    ["Système", `${os.system.name} ${os.system.version}`],
    ["Mode", os.mode === "demo" ? "Démonstration" : "Jeu"],
    ["GameBridge", game.kind],
    ["État de la tablette", game.tabletState],
    ["Surface", `${viewport.width} × ${viewport.height} (${viewport.breakpoint})`],
    ["Applications installées", String(os.apps.list({ includeHidden: true }).length)],
  ];
  return (
    <Card>
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-fg-muted">{label}</dt>
            <dd className="vos-selectable font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4">
        <Button size="sm" icon={Info} onClick={() => os.apps.open("about", { modalOf: win.id, args: { modal: true } })}>
          Ouvrir « À propos » (fenêtre modale)
        </Button>
      </div>
    </Card>
  );
}

export default defineSettingsSection({
  id: "about",
  label: "À propos",
  description: "Informations système",
  icon: Info,
  order: 90,
  component: AboutSection,
});
