import { useEffect, useState } from "react";
import { Backpack, Bell, GlassWater, Globe2, Minus, Plus, Radio, RefreshCw, UserRound, Wallet } from "lucide-react";
import { Button, Card, TextField, cn, useGameBridge, useOS, type SentGameMessage, type TabletState } from "@/sdk";

const STATES: TabletState[] = ["CLOSED", "OPENING", "TABLET_3D", "FULLSCREEN", "CLOSING"];

/** Simule le jeu : événements entrants et journal des messages envoyés par l'OS. */
export function BridgePanel() {
  const os = useOS();
  const dev = os.dev!;
  const game = useGameBridge();
  const [messages, setMessages] = useState<readonly SentGameMessage[]>(() => [...dev.getGameMessages()].reverse());
  const [worldKey, setWorldKey] = useState("weather");
  const [worldValue, setWorldValue] = useState("sandstorm");
  const [gameTitle, setGameTitle] = useState("Message du jeu");

  useEffect(() => dev.onGameMessage((message) => setMessages((current) => [message, ...current].slice(0, 100))), [dev]);

  return (
    <div className="grid gap-3 @[760px]:grid-cols-2">
      <Card title="État de la tablette (simulé)">
        <div className="flex flex-wrap gap-1.5">
          {STATES.map((state) => (
            <button
              key={state}
              type="button"
              onClick={() => dev.simulateGameEvent("tablet:state", { state })}
              className={cn(
                "h-7 rounded-chip border px-2.5 font-mono-os text-[11px]",
                game.tabletState === state ? "border-transparent bg-accent text-accent-fg" : "border-line hover:bg-hover",
              )}
            >
              {state}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-fg-muted">
          CLOSED masque l'OS sans le démonter : fenêtres et données sont conservées. Les notifications reçues pendant ce
          temps sont relayées au HUD du jeu (« notification:hud »).
        </p>
      </Card>

      <Card title="Événements du jeu → OS">
        <div className="grid gap-2">
          <div className="flex gap-2">
            <TextField aria-label="Titre de la notification du jeu" value={gameTitle} onChange={(event) => setGameTitle(event.target.value)} />
            <Button icon={Bell} onClick={() => dev.simulateGameEvent("notification", { title: gameTitle, message: "Envoyée par le GameBridge simulé.", type: "info" })}>
              Notifier
            </Button>
          </div>
          <div className="flex gap-2">
            <TextField aria-label="Clé" value={worldKey} onChange={(event) => setWorldKey(event.target.value)} />
            <TextField aria-label="Valeur" value={worldValue} onChange={(event) => setWorldValue(event.target.value)} />
            <Button icon={Globe2} onClick={() => dev.simulateGameEvent("world:changed", { key: worldKey, value: worldValue })}>
              Monde
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              icon={UserRound}
              onClick={() =>
                dev.simulateGameEvent("player:updated", {
                  id: "player_demo",
                  name: "Joueur de test",
                  data: { level: 1 + Math.floor(Math.random() * 10), health: Math.floor(Math.random() * 100) },
                })
              }
            >
              Joueur modifié
            </Button>
            <Button icon={Radio} onClick={() => dev.simulateGameEvent("device:message", { deviceId: "device_01", channel: "status", data: { online: true } })}>
              Message d'équipement
            </Button>
            <Button icon={RefreshCw} onClick={() => dev.simulateGameEvent("custom", { name: "demo:ping", data: Date.now() })}>
              Personnalisé
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button icon={Plus} onClick={() => dev.simulateGameEvent("wallet:credit", { amount: 100, reason: "Récompense (test)", requestId: `dev_${Date.now()}` })}>
              Créditer 100
            </Button>
            <Button icon={Minus} onClick={() => dev.simulateGameEvent("wallet:debit", { amount: 100, reason: "Achat (test)", requestId: `dev_${Date.now()}` })}>
              Débiter 100
            </Button>
            <Button icon={Wallet} onClick={() => dev.simulateGameEvent("wallet:sync", {})}>
              Lire le solde
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              icon={Plus}
              onClick={() => dev.simulateGameEvent("inventory:add", { itemId: "eau", quantity: 1, reason: "Ramassée (test)", requestId: `dev_${Date.now()}` })}
            >
              Ramasser une eau
            </Button>
            <Button icon={GlassWater} onClick={() => dev.simulateGameEvent("inventory:use", { itemId: "eau", requestId: `dev_${Date.now()}` })}>
              Boire (depuis le jeu)
            </Button>
            <Button
              icon={Minus}
              onClick={() => dev.simulateGameEvent("inventory:remove", { itemId: "eau", quantity: 1, reason: "Déposée (test)", requestId: `dev_${Date.now()}` })}
            >
              Déposer une eau
            </Button>
            <Button icon={Backpack} onClick={() => dev.simulateGameEvent("inventory:sync", {})}>
              Lire l'inventaire
            </Button>
          </div>
        </div>
      </Card>

      <Card title={`OS → jeu (${messages.length})`} className="@[760px]:col-span-2">
        <ul className="max-h-60 overflow-auto font-mono-os text-[11px]">
          {messages.length === 0 && <li className="text-fg-muted">Aucun message. Ouvrez une application ou rangez la tablette.</li>}
          {messages.map((message, index) => (
            <li key={`${message.at}-${index}`} className="vos-selectable flex gap-2 border-b border-line py-1 last:border-0">
              <span className="shrink-0 text-fg-subtle">{new Date(message.at).toLocaleTimeString()}</span>
              <span className="shrink-0 text-accent">{message.type}</span>
              <span className="truncate text-fg-muted">{JSON.stringify(message.payload)}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
