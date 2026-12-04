import { useEffect, useState } from "react";
import { Pause, Play, Send, Trash2 } from "lucide-react";
import { Button, Card, TextField, useOS } from "@/sdk";

interface Entry {
  id: number;
  type: string;
  payload: string;
  at: number;
}

let counter = 0;

/** Journal en direct du bus d'événements + émission d'événements arbitraires. */
export function EventsPanel() {
  const os = useOS();
  const dev = os.dev!;
  const [entries, setEntries] = useState<Entry[]>([]);
  const [paused, setPaused] = useState(false);
  const [filter, setFilter] = useState("");
  const [type, setType] = useState("custom:event");
  const [payload, setPayload] = useState('{ "value": 42 }');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (paused) return;
    return dev.onAnyEvent((eventType, data) => {
      let text: string;
      try {
        text = JSON.stringify(data) ?? "undefined";
      } catch {
        text = String(data);
      }
      setEntries((current) => [{ id: counter++, type: eventType, payload: text, at: Date.now() }, ...current].slice(0, 200));
    });
  }, [dev, paused]);

  const emit = () => {
    try {
      dev.emitDynamic(type, payload.trim() ? JSON.parse(payload) : undefined);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const visible = filter ? entries.filter((entry) => entry.type.includes(filter)) : entries;

  return (
    <div className="grid gap-3">
      <Card title="Émettre">
        <div className="flex flex-wrap gap-2">
          <TextField aria-label="Type d'événement" className="w-48 flex-none" value={type} onChange={(event) => setType(event.target.value)} />
          <TextField aria-label="Payload JSON" className="min-w-40 flex-1 font-mono-os" value={payload} onChange={(event) => setPayload(event.target.value)} />
          <Button variant="primary" icon={Send} onClick={emit}>
            Émettre
          </Button>
        </div>
        {error && <p className="mt-2 text-xs text-danger">JSON invalide : {error}</p>}
      </Card>
      <Card title={`Journal (${visible.length})`}>
        <div className="mb-2 flex gap-2">
          <TextField aria-label="Filtrer" placeholder="Filtrer par type…" value={filter} onChange={(event) => setFilter(event.target.value)} />
          <Button icon={paused ? Play : Pause} onClick={() => setPaused(!paused)}>
            {paused ? "Reprendre" : "Pause"}
          </Button>
          <Button icon={Trash2} onClick={() => setEntries([])}>
            Effacer
          </Button>
        </div>
        <ul className="max-h-80 overflow-auto font-mono-os text-[11px]">
          {visible.map((entry) => (
            <li key={entry.id} className="vos-selectable flex gap-2 border-b border-line py-1 last:border-0">
              <span className="shrink-0 text-fg-subtle">{new Date(entry.at).toLocaleTimeString()}</span>
              <span className="shrink-0 text-accent">{entry.type}</span>
              <span className="truncate text-fg-muted">{entry.payload}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
