import { Clock } from "lucide-react";
import { Card, Field, SegmentedControl, useSettings } from "@/sdk";
import { defineSettingsSection } from "../defineSettingsSection";

function DateTimeSection() {
  const { settings, set } = useSettings();
  return (
    <Card>
      <Field label="Format de l'heure">
        <SegmentedControl
          label="Format de l'heure"
          value={settings.timeFormat}
          onChange={(value) => set("timeFormat", value)}
          options={[
            { value: "24h", label: "24 h" },
            { value: "12h", label: "12 h" },
          ]}
        />
      </Field>
    </Card>
  );
}

export default defineSettingsSection({
  id: "datetime",
  label: "Date et heure",
  description: "Format d'affichage",
  icon: Clock,
  order: 30,
  component: DateTimeSection,
});
