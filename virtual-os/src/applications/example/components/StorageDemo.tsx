import { Minus, Plus, Trash2 } from "lucide-react";
import { Button, Card, TextField, useAppStorage, useOS } from "@/sdk";

/** Stockage persistant propre à l'application (espace "example"). */
export function StorageDemo() {
  const os = useOS();
  const [counter, setCounter] = useAppStorage("counter", 0);
  const [note, setNote] = useAppStorage("note", "");
  return (
    <Card title="Stockage">
      <div className="flex items-center gap-2">
        <Button size="sm" icon={Minus} aria-label="Décrémenter" onClick={() => setCounter(counter - 1)} />
        <span className="min-w-10 text-center text-lg font-semibold tabular-nums">{counter}</span>
        <Button size="sm" icon={Plus} aria-label="Incrémenter" onClick={() => setCounter(counter + 1)} />
        <Button
          size="sm"
          variant="ghost"
          icon={Trash2}
          className="ml-auto"
          onClick={() => {
            os.storage.clear("example");
            os.notifications.send({ title: "Stockage de l'application vidé", type: "info" });
          }}
        >
          Vider
        </Button>
      </div>
      <TextField
        className="mt-3"
        placeholder="Note persistante…"
        aria-label="Note persistante"
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />
      <p className="mt-2 text-xs text-fg-muted">
        Clés : {os.storage.keys("example").join(", ") || "aucune"} — survivent au rechargement.
      </p>
    </Card>
  );
}
