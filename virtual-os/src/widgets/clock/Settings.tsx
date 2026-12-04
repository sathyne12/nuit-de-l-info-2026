import { Field, SegmentedControl, Switch, useWidget } from "@/sdk";
import type { ClockConfig } from "./types";

export default function ClockSettings() {
  const { config, setConfig } = useWidget<ClockConfig>();
  return (
    <div>
      <Field label="Style">
        <SegmentedControl<ClockConfig["style"]>
          label="Style"
          value={config.style}
          onChange={(style) => setConfig({ style })}
          options={[
            { value: "digital", label: "Numérique" },
            { value: "analog", label: "Analogique" },
          ]}
        />
      </Field>
      <Field label="Afficher les secondes">
        <Switch label="Afficher les secondes" checked={config.showSeconds} onChange={(showSeconds) => setConfig({ showSeconds })} />
      </Field>
      <Field label="Afficher la date">
        <Switch label="Afficher la date" checked={config.showDate} onChange={(showDate) => setConfig({ showDate })} />
      </Field>
    </div>
  );
}
