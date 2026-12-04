import { useMemo } from "react";
import { LayoutGrid, Plus } from "lucide-react";
import { useStore } from "zustand";
import { Dialog } from "@/components/dialogs/Dialog";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/controls";
import { ErrorBoundary } from "@/components/windows/ErrorBoundary";
import { OSContext, WidgetContext, useKernel, type WidgetContextValue } from "@/sdk/context";
import { createOSApi } from "@/sdk/createOSApi";
import { Suspense, useEffect } from "react";

/** Bibliothèque de widgets (générée depuis le registre). */
export function WidgetLibrary() {
  const kernel = useKernel();
  const open = useStore(kernel.shell, (state) => state.widgetLibraryOpen);
  const definitions = useStore(kernel.widgets.store, (state) => state.items);
  const instances = useStore(kernel.desktop.store, (state) => state.widgets);
  const available = useMemo(
    () => definitions.filter((def) => kernel.widgets.isAvailable(def.id, kernel.mode)),
    [definitions, kernel],
  );
  const close = () => kernel.shell.setState({ widgetLibraryOpen: false });

  return (
    <Dialog open={open} title="Widgets" onClose={close}>
      <ul className="grid gap-2">
        {available.map((def) => {
          const Icon = def.icon ?? LayoutGrid;
          const count = instances.filter((instance) => instance.widgetId === def.id).length;
          const blocked = def.singleton && count > 0;
          return (
            <li key={def.id} className="flex items-center gap-3 rounded-control border border-line bg-surface p-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-accent-soft text-accent">
                <Icon size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">{def.name}</div>
                <div className="text-xs text-fg-muted">
                  {def.description} · {def.defaultSize.columns}×{def.defaultSize.rows}
                  {count > 0 && ` · ${count} sur le bureau`}
                </div>
              </div>
              <Button size="sm" variant="primary" icon={Plus} disabled={blocked} onClick={() => kernel.desktop.addWidget(def.id)}>
                Ajouter
              </Button>
            </li>
          );
        })}
        {available.length === 0 && <li className="text-center text-xs text-fg-muted">Aucun widget disponible.</li>}
      </ul>
    </Dialog>
  );
}

/** Configuration d'une instance de widget (formulaire fourni par le manifeste). */
export function WidgetConfigDialog() {
  const kernel = useKernel();
  const instanceId = useStore(kernel.shell, (state) => state.configuringWidget);
  const instance = useStore(kernel.desktop.store, (state) => state.widgets.find((widget) => widget.instanceId === instanceId));
  const definition = instance ? kernel.widgets.get(instance.widgetId) : undefined;
  const close = () => kernel.shell.setState({ configuringWidget: null });
  const os = useMemo(
    () => (instance && definition ? createOSApi(kernel, { kind: "widget", widgetId: definition.id, instanceId: instance.instanceId }) : null),
    [kernel, instance?.instanceId, definition],
  );
  useEffect(() => () => os?.dispose(), [os]);
  const ctx = useMemo<WidgetContextValue | null>(
    () =>
      instance && definition
        ? { instance, definition, gridSize: instance.size, pixelSize: { width: 0, height: 0 } }
        : null,
    [instance, definition],
  );
  const Config = definition?.ConfigComponent;

  return (
    <Dialog open={Boolean(instance && Config)} title={definition ? `Configurer — ${definition.name}` : "Configurer"} onClose={close} width={440}>
      {ctx && os && Config && (
        <OSContext.Provider value={os}>
          <WidgetContext.Provider value={ctx}>
            <ErrorBoundary fallback={(error) => <div className="text-xs text-danger">{error.message}</div>}>
              <Suspense fallback={<Spinner />}>
                <Config />
              </Suspense>
            </ErrorBoundary>
          </WidgetContext.Provider>
        </OSContext.Provider>
      )}
    </Dialog>
  );
}
