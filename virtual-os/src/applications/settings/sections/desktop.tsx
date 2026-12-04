import { useState } from "react";
import { Monitor, RotateCcw } from "lucide-react";
import { Button, Card, Field, useOS } from "@/sdk";
import { defineSettingsSection } from "../defineSettingsSection";

function DesktopSection() {
  const os = useOS();
  const [confirming, setConfirming] = useState(false);
  return (
    <Card>
      <Field
        label="Réinitialiser la disposition du bureau"
        description="Rétablit les raccourcis, les applications épinglées et les widgets par défaut."
      >
        {confirming ? (
          <>
            <Button size="sm" onClick={() => setConfirming(false)}>
              Annuler
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => {
                os.desktop.resetLayout();
                setConfirming(false);
                os.notifications.send({ title: "Bureau réinitialisé", type: "success" });
              }}
            >
              Confirmer
            </Button>
          </>
        ) : (
          <Button size="sm" icon={RotateCcw} onClick={() => setConfirming(true)}>
            Réinitialiser
          </Button>
        )}
      </Field>
    </Card>
  );
}

export default defineSettingsSection({
  id: "desktop",
  label: "Bureau",
  description: "Disposition, raccourcis, widgets",
  icon: Monitor,
  order: 40,
  component: DesktopSection,
});
