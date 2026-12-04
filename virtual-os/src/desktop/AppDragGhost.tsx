import { useStore } from "zustand";
import { AppIcon } from "@/components/ui/AppIcon";
import { useKernel } from "@/sdk/context";
import { cn } from "@/utils/cn";

/** Icône qui suit le pointeur pendant qu'on tire une application vers le bureau. */
export function AppDragGhost() {
  const kernel = useKernel();
  const drag = useStore(kernel.shell, (state) => state.appDrag);
  const app = drag ? kernel.registry.get(drag.appId) : undefined;
  if (!drag || !app) return null;

  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute z-50 flex w-24 flex-col items-center gap-1 text-center transition-opacity",
        drag.overDesktop ? "opacity-100" : "opacity-60",
      )}
      style={{ left: drag.point.x, top: drag.point.y, transform: "translate(-50%, -24px)" }}
    >
      <span className="drop-shadow-lg">
        <AppIcon icon={app.icon} color={app.color} size={46} />
      </span>
      <span className="line-clamp-2 max-w-full text-xs font-medium leading-tight text-white [text-shadow:0_1px_3px_rgba(0,0,0,.65)]">
        {app.name}
      </span>
    </div>
  );
}
