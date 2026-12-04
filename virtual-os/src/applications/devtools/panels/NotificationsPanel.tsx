import { useState } from "react";
import { Send, Zap } from "lucide-react";
import { Button, Card, Field, SegmentedControl, Switch, TextField, useNotifications, useOS, type NotificationType } from "@/sdk";

export function NotificationsPanel() {
  const os = useOS();
  const { items, unreadCount, clear } = useNotifications();
  const [title, setTitle] = useState("Notification de test");
  const [message, setMessage] = useState("Message de démonstration.");
  const [type, setType] = useState<NotificationType>("info");
  const [persistent, setPersistent] = useState(false);
  const [withAction, setWithAction] = useState(false);
  const [source, setSource] = useState("devtools");

  const send = () =>
    os.notifications.send({
      title,
      message,
      type,
      persistent,
      source,
      group: source,
      actions: withAction ? [{ label: "Ouvrir Example", onClick: () => os.apps.open("example") }] : undefined,
    });

  return (
    <div className="grid gap-3 @[760px]:grid-cols-[1fr_280px]">
      <Card title="Composer">
        <div className="grid gap-2">
          <TextField aria-label="Titre" value={title} onChange={(event) => setTitle(event.target.value)} />
          <TextField aria-label="Message" value={message} onChange={(event) => setMessage(event.target.value)} />
          <TextField aria-label="Source (regroupement)" placeholder="Source" value={source} onChange={(event) => setSource(event.target.value)} />
        </div>
        <Field label="Type">
          <SegmentedControl<NotificationType>
            label="Type"
            value={type}
            onChange={setType}
            options={[
              { value: "info", label: "Info" },
              { value: "success", label: "Succès" },
              { value: "warning", label: "Alerte" },
              { value: "error", label: "Erreur" },
            ]}
          />
        </Field>
        <Field label="Persistante">
          <Switch label="Persistante" checked={persistent} onChange={setPersistent} />
        </Field>
        <Field label="Bouton d'action">
          <Switch label="Bouton d'action" checked={withAction} onChange={setWithAction} />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" icon={Send} onClick={send}>
            Envoyer
          </Button>
          <Button
            icon={Zap}
            onClick={() => {
              (["info", "success", "warning", "error"] as const).forEach((kind, index) =>
                setTimeout(() => os.notifications.send({ title: `Rafale ${index + 1}`, message: kind, type: kind, source: "rafale" }), index * 250),
              );
            }}
          >
            Rafale ×4
          </Button>
        </div>
      </Card>
      <Card title="État">
        <p className="text-sm">
          {items.length} dans l'historique · {unreadCount} non lue(s)
        </p>
        <Button size="sm" className="mt-3" onClick={clear}>
          Vider l'historique
        </Button>
      </Card>
    </div>
  );
}
