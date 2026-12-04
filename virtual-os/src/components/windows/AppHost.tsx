import { Suspense, useEffect, useMemo, type ComponentType } from "react";
import { AlertTriangle, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/controls";
import type { AppDefinition, AppProps } from "@/core/types";
import { OSContext, useKernel } from "@/sdk/context";
import { createOSApi } from "@/sdk/createOSApi";
import { ErrorBoundary } from "./ErrorBoundary";
import { resolveComponent } from "./resolveComponent";
import { WebApp } from "./WebApp";

/**
 * Monte une application dans sa fenêtre : API scoppée, chargement différé,
 * frontière d'erreur. Démonté uniquement à la fermeture (pas à la minimisation).
 */
export function AppHost({ appId, windowId, args }: { appId: string; windowId: string; args: unknown }) {
  const kernel = useKernel();
  const app = kernel.registry.get(appId);
  const os = useMemo(() => createOSApi(kernel, { kind: "app", appId, windowId }), [kernel, appId, windowId]);
  useEffect(() => () => os.dispose(), [os]);

  if (!app) {
    return <CenteredMessage title="Application introuvable" message={`Aucune application "${appId}" n'est installée.`} />;
  }
  // Les arguments ne sont pas validés : l'application déclare la forme attendue (cf. AppComponent).
  const Component = app.kind === "native" ? (resolveComponent(app) as ComponentType<AppProps> | null) : null;

  return (
    <OSContext.Provider value={os}>
      <ErrorBoundary
        onError={(error) => {
          console.error(`[${app.id}]`, error);
          kernel.events.emit("system:app-crashed", { appId, windowId, error: error.message });
          kernel.notifications.send({
            type: "error",
            title: `${app.name} a rencontré un problème`,
            message: error.message,
            source: "system",
            group: "system:crash",
          });
        }}
        fallback={(error, reset) => (
          <AppCrash app={app} error={error} onRestart={reset} onClose={() => kernel.windows.close(windowId)} />
        )}
      >
        <Suspense fallback={<LoadingView />}>
          {app.kind === "web" ? <WebApp app={app} windowId={windowId} /> : Component && <Component windowId={windowId} args={args} />}
        </Suspense>
      </ErrorBoundary>
    </OSContext.Provider>
  );
}

function LoadingView() {
  return (
    <div className="flex size-full items-center justify-center">
      <Spinner size={22} />
    </div>
  );
}

function AppCrash({ app, error, onRestart, onClose }: { app: AppDefinition; error: Error; onRestart: () => void; onClose: () => void }) {
  return (
    <div role="alert" className="flex size-full flex-col items-center justify-center gap-3 p-6 text-center">
      <AlertTriangle className="text-warning" size={32} />
      <div className="text-base font-semibold">{app.name} s'est arrêté de façon inattendue</div>
      <pre className="vos-selectable max-h-32 max-w-full overflow-auto rounded-control bg-surface-2 px-3 py-2 text-left font-mono-os text-xs text-fg-muted">
        {error.message}
      </pre>
      <div className="flex gap-2">
        <Button variant="primary" icon={RotateCcw} onClick={onRestart}>
          Relancer
        </Button>
        <Button icon={X} onClick={onClose}>
          Fermer
        </Button>
      </div>
    </div>
  );
}

function CenteredMessage({ title, message }: { title: string; message: string }) {
  return (
    <div className="flex size-full flex-col items-center justify-center gap-1 p-6 text-center">
      <div className="font-semibold">{title}</div>
      <div className="text-xs text-fg-muted">{message}</div>
    </div>
  );
}
