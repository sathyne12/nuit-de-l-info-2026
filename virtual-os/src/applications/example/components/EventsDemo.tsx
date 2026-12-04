import { useRef } from "react";
import { Radio, Send } from "lucide-react";
import { Button, Card, useOS, useWindow } from "@/sdk";
import { useEventLog } from "../hooks/useEventLog";

/** Envoi et réception d'événements typés. Ouvrez deux instances pour les voir communiquer. */
export function EventsDemo() {
  const os = useOS();
  const win = useWindow();
  const count = useRef(0);
  const log = useEventLog();
  return (
    <Card title="Bus d'événements">
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          icon={Send}
          onClick={() => os.events.emit("example:ping", { count: ++count.current, windowId: win.id })}
        >
          Émettre example:ping
        </Button>
        <Button size="sm" icon={Radio} onClick={() => os.events.emit("custom:event", { value: 42 })}>
          custom:event
        </Button>
      </div>
      <ul className="mt-3 flex min-h-24 flex-col gap-1 font-mono-os text-[11px] text-fg-muted">
        {log.length === 0 && <li>En attente d'événements…</li>}
        {log.map((entry) => (
          <li key={entry.id} className="truncate">
            <span className="text-fg-subtle">{entry.at.toLocaleTimeString()}</span> {entry.text}
          </li>
        ))}
      </ul>
    </Card>
  );
}
