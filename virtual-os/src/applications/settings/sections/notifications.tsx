import { Bell, Volume2 } from "lucide-react";
import { Button, Card, Field, Slider, Switch, useOS, useSettings } from "@/sdk";
import { defineSettingsSection } from "../defineSettingsSection";

function NotificationsSection() {
  const os = useOS();
  const { settings, set } = useSettings();
  return (
    <Card>
      <Field label="Ne pas déranger" description="Les notifications restent dans l'historique, sans bannière ni son">
        <Switch label="Ne pas déranger" checked={settings.doNotDisturb} onChange={(value) => set("doNotDisturb", value)} />
      </Field>
      <div className="h-px bg-line" />
      <Field label="Son des notifications">
        <Switch label="Son des notifications" checked={settings.notificationSound} onChange={(value) => set("notificationSound", value)} />
      </Field>
      <Field label="Volume" description={`${Math.round(settings.notificationVolume * 100)} %`}>
        <div className="flex w-48 items-center gap-2">
          <Volume2 size={15} className="shrink-0 text-fg-muted" />
          <Slider label="Volume des notifications" value={settings.notificationVolume} onChange={(value) => set("notificationVolume", value)} />
        </div>
      </Field>
      <div className="pt-2">
        <Button
          size="sm"
          icon={Bell}
          onClick={() => os.notifications.send({ title: "Notification de test", message: "Voici à quoi ressemblent les notifications.", type: "info" })}
        >
          Tester
        </Button>
      </div>
    </Card>
  );
}

export default defineSettingsSection({
  id: "notifications",
  label: "Notifications",
  description: "Ne pas déranger, sons, volume",
  icon: Bell,
  order: 20,
  component: NotificationsSection,
});
