import { useState } from "react";
import { RefreshCw, Trash2 } from "lucide-react";
import { Button, Card, IconButton, useOS } from "@/sdk";

/** Inspecteur du stockage (documents système versionnés et espaces des applications). */
export function StoragePanel() {
  const os = useOS();
  const dev = os.dev!;
  const [entries, setEntries] = useState(() => dev.storageEntries());
  const refresh = () => setEntries(dev.storageEntries());
  return (
    <Card title={`Clés (${entries.length})`}>
      <Button size="sm" icon={RefreshCw} className="mb-3" onClick={refresh}>
        Actualiser
      </Button>
      <ul className="font-mono-os text-[11px]">
        {entries.map((entry) => (
          <li key={entry.key} className="flex items-start gap-2 border-b border-line py-1.5 last:border-0">
            <div className="min-w-0 flex-1">
              <div className="truncate text-accent">{entry.key}</div>
              <div className="vos-selectable line-clamp-2 break-all text-fg-muted">{entry.value}</div>
            </div>
            <span className="shrink-0 text-fg-subtle">{entry.value.length} o</span>
            <IconButton
              icon={Trash2}
              label={`Supprimer ${entry.key}`}
              size={13}
              onClick={() => {
                dev.removeStorageKey(entry.key);
                refresh();
              }}
            />
          </li>
        ))}
      </ul>
    </Card>
  );
}
