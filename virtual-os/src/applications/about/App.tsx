import { Button, HeartLogo, useOS, useWindow } from "@/sdk";

export default function AboutApp() {
  const os = useOS();
  const win = useWindow();
  return (
    <div className="flex size-full flex-col items-center justify-center gap-3 p-6 text-center">
      <HeartLogo size={52} />
      <div>
        <div className="text-lg font-semibold">{os.system.name}</div>
        <div className="text-xs text-fg-muted">Version {os.system.version}</div>
      </div>
      <p className="text-xs text-fg-muted">
        Application système masquée, ouverte par programmation{win.args ? " en tant que fenêtre modale" : ""}.
      </p>
      <Button variant="primary" onClick={win.close}>
        Fermer
      </Button>
    </div>
  );
}
