import { useState } from "react";
import { Activity, AppWindow, Bell, Database, Gamepad2, Radio, Wallet } from "lucide-react";
import { cn, useOS, type IconComponent } from "@/sdk";
import { BridgePanel } from "./panels/BridgePanel";
import { EventsPanel } from "./panels/EventsPanel";
import { NotificationsPanel } from "./panels/NotificationsPanel";
import { StoragePanel } from "./panels/StoragePanel";
import { WindowsPanel } from "./panels/WindowsPanel";
import { VitalNeedsPanel } from "./panels/VitalNeedsPanel";
import { WalletPanel } from "./panels/WalletPanel";

const PANELS: Array<{ id: string; label: string; icon: IconComponent; component: () => React.JSX.Element }> = [
  { id: "bridge", label: "Jeu (bridge)", icon: Gamepad2, component: BridgePanel },
  { id: "notifications", label: "Notifications", icon: Bell, component: NotificationsPanel },
  { id: "events", label: "Événements", icon: Radio, component: EventsPanel },
  { id: "windows", label: "Fenêtres", icon: AppWindow, component: WindowsPanel },
  { id: "storage", label: "Stockage", icon: Database, component: StoragePanel },
  { id: "vital-needs", label: "Besoins vitaux", icon: Activity, component: VitalNeedsPanel },
  { id: "wallet", label: "Portefeuille", icon: Wallet, component: WalletPanel },
];

export default function DevToolsApp() {
  const os = useOS();
  const [active, setActive] = useState(PANELS[0]!.id);
  if (!os.dev) {
    return <div className="p-6 text-sm text-fg-muted">Les outils de développement ne sont disponibles qu'en mode DEMO.</div>;
  }
  const Panel = PANELS.find((panel) => panel.id === active)!.component;
  return (
    <div className="flex size-full flex-col">
      <div role="tablist" aria-label="Outils" className="flex shrink-0 gap-1 overflow-x-auto border-b border-line px-2 py-1.5">
        {PANELS.map((panel) => (
          <button
            key={panel.id}
            type="button"
            role="tab"
            aria-selected={panel.id === active}
            onClick={() => setActive(panel.id)}
            className={cn(
              "flex h-8 shrink-0 items-center gap-2 rounded-control px-3 text-xs font-medium transition-colors",
              panel.id === active ? "bg-accent-soft text-fg" : "text-fg-muted hover:bg-hover hover:text-fg",
            )}
          >
            <panel.icon size={14} className={panel.id === active ? "text-accent" : undefined} />
            {panel.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="vos-scroll min-h-0 flex-1 p-4">
        <Panel />
      </div>
    </div>
  );
}
