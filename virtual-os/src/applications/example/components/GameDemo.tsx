import { useEffect, useState } from "react";
import { Gamepad2, UserRound } from "lucide-react";
import { Button, Card, useGameBridge, type PlayerSnapshot } from "@/sdk";

/** Communication avec le jeu via le GameBridge (permission "game"). */
export function GameDemo() {
  const game = useGameBridge();
  const [player, setPlayer] = useState<PlayerSnapshot | null>(null);
  const [lastWorldChange, setLastWorldChange] = useState<string | null>(null);

  useEffect(() => game.on("player:updated", setPlayer), [game]);
  useEffect(() => game.on("world:changed", ({ key, value }) => setLastWorldChange(`${key} = ${JSON.stringify(value)}`)), [game]);

  return (
    <Card title="GameBridge">
      <p className="text-xs text-fg-muted">
        Implémentation : <b className="text-fg">{game.kind}</b> · tablette : <b className="text-fg">{game.tabletState}</b>
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" icon={UserRound} onClick={() => void game.getPlayer().then(setPlayer)}>
          Récupérer le joueur
        </Button>
        <Button size="sm" icon={Gamepad2} onClick={() => game.send("custom", { name: "example:hello", data: { from: "example" } })}>
          Envoyer au jeu
        </Button>
      </div>
      {player && (
        <pre className="vos-selectable mt-3 overflow-auto rounded-control bg-surface-2 p-2 font-mono-os text-[11px]">
          {JSON.stringify(player, null, 2)}
        </pre>
      )}
      {lastWorldChange && <p className="mt-2 text-xs">Monde : {lastWorldChange}</p>}
    </Card>
  );
}
