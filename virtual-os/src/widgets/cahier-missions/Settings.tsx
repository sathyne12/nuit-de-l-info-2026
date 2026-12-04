import { Field, SegmentedControl, Switch, useWidget } from "@/sdk";
import type { MissionWidgetConfig, MissionWidgetViewMode } from "./types";

export default function MissionWidgetSettings() {
  const { config, setConfig } = useWidget<MissionWidgetConfig>();

  return (
    <div>
      <Field label="Affichage par défaut" description="Organisation des missions dans la vue principale.">
        <SegmentedControl<MissionWidgetViewMode>
          label="Affichage par défaut"
          value={config.viewMode}
          onChange={(viewMode) => setConfig({ viewMode })}
          options={[
            { value: "grouped", label: "Par catégorie" },
            { value: "list", label: "Liste globale" },
          ]}
        />
      </Field>
      <Field label="Afficher les missions terminées" description="Conserver les missions validées visibles dans la liste du jour.">
        <Switch
          label="Afficher les missions terminées"
          checked={config.showCompleted}
          onChange={(showCompleted) => setConfig({ showCompleted })}
        />
      </Field>
      <Field label="Alertes système sur anomalie" description="Envoyer une notification OS lors d'une anomalie haute ou critique.">
        <Switch
          label="Alertes système sur anomalie"
          checked={config.notifyOnAnomaly}
          onChange={(notifyOnAnomaly) => setConfig({ notifyOnAnomaly })}
        />
      </Field>
      <Field label="Contrôles de simulation" description="Afficher les outils de changement de journée et conditions de test.">
        <Switch
          label="Contrôles de simulation"
          checked={config.showSimulationBar}
          onChange={(showSimulationBar) => setConfig({ showSimulationBar })}
        />
      </Field>
    </div>
  );
}
