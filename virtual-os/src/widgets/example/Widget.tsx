import { Bell, Plus } from "lucide-react";
import { useAppStorage, useEvent, useNotifications, useOS, useWidget } from "@/sdk";
import { useState } from "react";

export default function ExampleWidget() {
  const os = useOS();
  const { gridSize } = useWidget();
  const { unreadCount } = useNotifications();
  const [clicks, setClicks] = useAppStorage("clicks", 0);
  const [lastEvent, setLastEvent] = useState<string | null>(null);
  useEvent("custom:event", ({ value }) => setLastEvent(`custom:event (${value})`));

  return (
    <div className="flex size-full flex-col justify-between gap-2 p-3">
      <div>
        <div className="text-xs font-semibold text-fg-muted">Démo widget</div>
        <div className="mt-1 text-2xl font-semibold tabular-nums">{clicks}</div>
        {gridSize.rows > 1 && (
          <div className="text-xs text-fg-muted">
            {unreadCount} notification(s) non lue(s)
            {lastEvent && <div className="truncate">Reçu : {lastEvent}</div>}
          </div>
        )}
      </div>
      <div data-no-drag className="flex gap-1.5">
        <button type="button" onClick={() => setClicks(clicks + 1)} className="flex h-7 flex-1 items-center justify-center gap-1 rounded-control bg-control text-xs hover:bg-active">
          <Plus size={13} /> Compter
        </button>
        <button
          type="button"
          aria-label="Envoyer une notification"
          onClick={() => os.notifications.send({ title: "Depuis un widget", message: `Compteur : ${clicks}`, type: "success" })}
          className="flex h-7 w-8 items-center justify-center rounded-control bg-control hover:bg-active"
        >
          <Bell size={13} />
        </button>
      </div>
    </div>
  );
}
