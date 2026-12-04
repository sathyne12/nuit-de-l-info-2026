import { Bell, BellDot, BellOff, FlaskConical, TabletSmartphone } from "lucide-react";
import { useStore } from "zustand";
import { togglePanel } from "@/core/kernel";
import { useClock } from "@/hooks/useClock";
import { useKernel } from "@/sdk/context";
import { cn } from "@/utils/cn";
import { formatDate, formatTime } from "@/utils/time";

/** Zone système : mode, tablette, notifications, horloge. */
export function SystemTray() {
  const kernel = useKernel();
  const unread = useStore(kernel.notifications.store, (state) => state.items.filter((item) => !item.read).length);
  const dnd = useStore(kernel.settings.store, (state) => state.doNotDisturb);
  const timeFormat = useStore(kernel.settings.store, (state) => state.timeFormat);
  const centerOpen = useStore(kernel.shell, (state) => state.notificationCenterOpen);
  const compact = useStore(kernel.display.store, (state) => state.viewport.layout.breakpoint === "compact");
  const now = useClock("minute");
  const BellIcon = dnd ? BellOff : unread > 0 ? BellDot : Bell;

  return (
    <div className="flex h-full shrink-0 items-center gap-0.5 pl-1">
      {kernel.mode === "demo" && !compact && (
        <span
          title="Mode démonstration"
          className="mr-1 inline-flex items-center gap-1 rounded-chip border border-line px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-fg-muted"
        >
          <FlaskConical size={11} /> Demo
        </span>
      )}
      <TrayButton label="Ranger la tablette" onClick={() => kernel.requestTabletState("CLOSING")}>
        <TabletSmartphone size={16} />
      </TrayButton>
      <TrayButton
        label={`Notifications${unread ? ` (${unread} non lue${unread > 1 ? "s" : ""})` : ""}${dnd ? " — Ne pas déranger" : ""}`}
        active={centerOpen}
        data-shell-toggle="notifications"
        onClick={() => togglePanel(kernel.shell, "notificationCenterOpen")}
      >
        <span className="relative flex">
          <BellIcon size={16} />
          {unread > 0 && !dnd && (
            <span className="absolute -right-1.5 -top-1.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-accent px-0.5 text-[9px] font-bold leading-none text-accent-fg">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </span>
      </TrayButton>
      <button
        type="button"
        aria-label={`${formatDate(now, "long")}, ${formatTime(now, timeFormat)}`}
        data-shell-toggle="notifications"
        onClick={() => togglePanel(kernel.shell, "notificationCenterOpen")}
        className="flex h-[78%] flex-col items-end justify-center rounded-control px-2 text-right leading-tight transition-colors hover:bg-hover"
      >
        <span className="text-xs font-medium tabular-nums">{formatTime(now, timeFormat)}</span>
        {!compact && <span className="text-[10.5px] text-fg-muted tabular-nums">{formatDate(now)}</span>}
      </button>
    </div>
  );
}

function TrayButton({
  label,
  active,
  children,
  className,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string; active?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "flex aspect-square h-[70%] items-center justify-center rounded-control text-fg-muted transition-colors hover:bg-hover hover:text-fg",
        active && "bg-hover text-fg",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
