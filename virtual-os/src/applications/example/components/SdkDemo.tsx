import { AppWindow, Bell, BellRing, CircleAlert, Settings } from "lucide-react";
import { Button, Card, notify, useOS } from "@/sdk";

/** Ouverture d'autres applications et notifications. */
export function SdkDemo() {
  const os = useOS();
  return (
    <Card title="SDK · applications & notifications">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" icon={Settings} onClick={() => os.apps.open("settings", { args: { section: "appearance" } })}>
          Ouvrir Paramètres
        </Button>
        <Button size="sm" icon={AppWindow} onClick={() => os.apps.open("example")}>
          Nouvelle instance
        </Button>
        <Button size="sm" icon={Bell} onClick={() => notify("Opération terminée")}>
          notify() simple
        </Button>
        <Button
          size="sm"
          icon={BellRing}
          onClick={() =>
            os.notifications.send({
              title: "Information",
              message: "Notification avec action.",
              type: "success",
              actions: [{ label: "Ouvrir Bienvenue", onClick: () => os.apps.open("welcome") }],
            })
          }
        >
          Avec action
        </Button>
        <Button
          size="sm"
          icon={CircleAlert}
          onClick={() =>
            os.notifications.send({
              title: "Attention",
              message: "Cette notification reste affichée jusqu'à sa fermeture.",
              type: "warning",
              persistent: true,
            })
          }
        >
          Persistante
        </Button>
      </div>
      <p className="mt-3 text-xs text-fg-muted">
        Applications installées : {os.apps.list().map((app) => app.name).join(", ")}
      </p>
    </Card>
  );
}
