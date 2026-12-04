import { useState } from "react";
import { useEvent } from "@/sdk";

export interface LogEntry {
  id: number;
  text: string;
  at: Date;
}

let nextId = 0;

/** Écoute les pings de toutes les instances d'Example (et l'événement "custom:event"). */
export function useEventLog(limit = 6): LogEntry[] {
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const push = (text: string) => setEntries((current) => [{ id: nextId++, text, at: new Date() }, ...current].slice(0, limit));
  useEvent("example:ping", ({ count, windowId }) => push(`example:ping #${count} depuis ${windowId.slice(0, 10)}…`));
  useEvent("custom:event", ({ value }) => push(`custom:event value=${value}`));
  return entries;
}
