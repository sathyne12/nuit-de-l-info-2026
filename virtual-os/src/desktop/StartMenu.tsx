import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bell, Monitor, Palette, Pin, PinOff, Search, Settings, SquareArrowOutUpRight, TabletSmartphone, Monitor as DesktopIcon, MonitorOff } from "lucide-react";
import { useStore } from "zustand";
import { INSTANT, SPRINGS } from "@/components/animations/presets";
import { openContextMenu, separator } from "@/components/menus/menuActions";
import { AppIcon } from "@/components/ui/AppIcon";
import { SegmentedControl } from "@/components/ui/controls";
import type { AppDefinition } from "@/core/types";
import { useShell } from "@/layouts/ShellContext";
import { useKernel } from "@/sdk/context";
import { cn } from "@/utils/cn";
import { useAppDragSource } from "./appDrag";

type Filter = "all" | "desktop" | "no-shortcut";

const CATEGORY_LABELS: Record<string, string> = {
  system: "Système",
  utilities: "Utilitaires",
  productivity: "Productivité",
  media: "Médias",
  development: "Développement",
  web: "Web",
};

const SETTINGS_SHORTCUTS = [
  { section: "appearance", label: "Apparence", icon: Palette },
  { section: "notifications", label: "Notifications", icon: Bell },
  { section: "desktop", label: "Bureau", icon: Monitor },
];

/**
 * Menu Démarrer. La liste est générée depuis le registre : aucune application
 * n'y est codée en dur. Les applications masquées (`hidden`) n'y apparaissent jamais.
 */
export function StartMenu() {
  const kernel = useKernel();
  const { identity, reducedMotion } = useShell();
  const open = useStore(kernel.shell, (state) => state.startMenuOpen);
  const viewport = useStore(kernel.display.store, (state) => state.viewport);
  const compact = viewport.layout.breakpoint === "compact";
  const bottom = viewport.layout.taskbarHeight + (compact ? 0 : 8);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="start"
          data-shell-panel
          role="dialog"
          aria-label="Menu Démarrer"
          className={cn(
            "vos-glass absolute z-30 flex flex-col overflow-hidden shadow-popover",
            compact ? "inset-x-0 top-0 rounded-none" : "left-2 rounded-panel",
          )}
          style={
            compact
              ? { bottom }
              : {
                  bottom,
                  width: `min(calc(620px * var(--os-ui-scale)), calc(100% - 16px))`,
                  height: `min(calc(600px * var(--os-ui-scale)), calc(100% - ${bottom + 8}px))`,
                }
          }
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
          transition={reducedMotion ? INSTANT : SPRINGS.panel}
          onKeyDown={(event) => {
            if (event.key === "Escape") kernel.shell.setState({ startMenuOpen: false });
          }}
        >
          <StartMenuContent identityName={identity.name} Logo={identity.logo} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function StartMenuContent({ identityName, Logo }: { identityName: string; Logo: ReturnType<typeof useShell>["identity"]["logo"] }) {
  const kernel = useKernel();
  const { toLocal } = useShell();
  const apps = useStore(kernel.registry.store, (state) => state.items);
  const shortcuts = useStore(kernel.desktop.store, (state) => state.shortcuts);
  const pinned = useStore(kernel.desktop.store, (state) => state.pinned);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [category, setCategory] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const startDrag = useAppDragSource();

  useEffect(() => {
    searchRef.current?.focus({ preventScroll: true });
  }, []);

  const visible = useMemo(
    () =>
      apps
        .filter((app) => app.showInStartMenu && !app.hidden && kernel.registry.isAvailable(app.id, kernel.mode))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [apps, kernel],
  );
  const categories = useMemo(() => [...new Set(visible.map((app) => app.category))].sort(), [visible]);

  const normalized = query.trim().toLowerCase();
  const filtered = visible.filter((app) => {
    if (normalized) {
      return [app.name, app.description, app.category, ...app.keywords].some((value) => value.toLowerCase().includes(normalized));
    }
    if (category && app.category !== category) return false;
    if (filter === "desktop") return shortcuts.includes(app.id);
    if (filter === "no-shortcut") return !shortcuts.includes(app.id);
    return true;
  });
  const pinnedApps = pinned
    .map((id) => visible.find((app) => app.id === id))
    .filter((app): app is AppDefinition => Boolean(app));

  const launch = (appId: string, args?: unknown) => {
    kernel.shell.setState({ startMenuOpen: false });
    kernel.apps.open(appId, args ? { args } : undefined);
  };

  const showMenu = (app: AppDefinition, event: React.MouseEvent) => {
    event.preventDefault();
    const onDesktop = shortcuts.includes(app.id);
    const isPinned = pinned.includes(app.id);
    openContextMenu(kernel.shell, toLocal(event.clientX, event.clientY), [
      { id: "open", label: "Ouvrir", icon: SquareArrowOutUpRight, onSelect: () => launch(app.id) },
      separator("s"),
      isPinned
        ? { id: "unpin", label: "Désépingler de la barre des tâches", icon: PinOff, onSelect: () => kernel.desktop.unpin(app.id) }
        : { id: "pin", label: "Épingler à la barre des tâches", icon: Pin, onSelect: () => kernel.desktop.pin(app.id) },
      onDesktop
        ? { id: "rm-desktop", label: "Retirer du bureau", icon: MonitorOff, onSelect: () => kernel.desktop.removeShortcut(app.id) }
        : { id: "add-desktop", label: "Ajouter au bureau", icon: DesktopIcon, onSelect: () => kernel.desktop.addShortcut(app.id) },
    ]);
  };

  const focusItems = (event: React.KeyboardEvent, from: HTMLElement | null) => {
    const items = [...(listRef.current?.querySelectorAll<HTMLElement>("[data-start-item]") ?? [])];
    if (items.length === 0) return;
    const index = from ? items.indexOf(from) : -1;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      event.preventDefault();
      items[Math.min(items.length - 1, index + 1)]?.focus();
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      event.preventDefault();
      if (index <= 0) searchRef.current?.focus();
      else items[index - 1]?.focus();
    }
  };

  return (
    <>
      <div className="shrink-0 p-4 pb-3">
        <label className="flex h-10 items-center gap-2.5 rounded-control border border-line bg-control px-3 focus-within:border-accent compact:h-11">
          <Search size={16} className="text-fg-subtle" />
          <input
            ref={searchRef}
            type="search"
            aria-label="Rechercher une application"
            placeholder="Rechercher une application, un paramètre…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && filtered[0]) launch(filtered[0].id);
              else if (event.key === "ArrowDown") focusItems(event, null);
            }}
            className="h-full min-w-0 flex-1 bg-transparent text-sm text-fg focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
        </label>
      </div>

      <div ref={listRef} className="vos-scroll min-h-0 flex-1 px-4" onKeyDown={(event) => focusItems(event, event.target as HTMLElement)}>
        {!normalized && pinnedApps.length > 0 && (
          <section className="mb-4">
            <SectionTitle>Épinglées</SectionTitle>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(calc(84px*var(--os-ui-scale)),1fr))] gap-1">
              {pinnedApps.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  data-start-item
                  title="Cliquer pour ouvrir, glisser vers le bureau pour créer un raccourci"
                  onClick={() => launch(app.id)}
                  onPointerDown={(event) => startDrag(app.id, event)}
                  onContextMenu={(event) => showMenu(app, event)}
                  className="flex select-none flex-col items-center gap-1.5 rounded-control px-1 py-2.5 text-center hover:bg-hover"
                >
                  <AppIcon icon={app.icon} color={app.color} size={36} />
                  <span className="line-clamp-1 w-full text-xs">{app.name}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        <section>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <SectionTitle>{normalized ? `Résultats (${filtered.length})` : "Toutes les applications"}</SectionTitle>
            {!normalized && (
              <SegmentedControl<Filter>
                label="Filtrer les applications"
                value={filter}
                onChange={setFilter}
                options={[
                  { value: "all", label: "Toutes" },
                  { value: "desktop", label: "Sur le bureau" },
                  { value: "no-shortcut", label: "Sans raccourci" },
                ]}
              />
            )}
          </div>
          {!normalized && categories.length > 1 && (
            <div role="group" aria-label="Catégories" className="mb-2 flex flex-wrap gap-1">
              {[null, ...categories].map((cat) => (
                <button
                  key={cat ?? "all"}
                  type="button"
                  aria-pressed={category === cat}
                  onClick={() => setCategory(cat)}
                  className={cn(
                    "h-6.5 rounded-full border px-2.5 text-xs transition-colors",
                    category === cat ? "border-transparent bg-accent text-accent-fg" : "border-line text-fg-muted hover:bg-hover hover:text-fg",
                  )}
                >
                  {cat ? (CATEGORY_LABELS[cat] ?? cat) : "Toutes catégories"}
                </button>
              ))}
            </div>
          )}
          <ul className="pb-3">
            {filtered.map((app) => (
              <li key={app.id}>
                <button
                  type="button"
                  data-start-item
                  title="Cliquer pour ouvrir, glisser vers le bureau pour créer un raccourci"
                  onClick={() => launch(app.id)}
                  onPointerDown={(event) => startDrag(app.id, event)}
                  onContextMenu={(event) => showMenu(app, event)}
                  className="flex w-full select-none items-center gap-3 rounded-control px-2 py-1.5 text-left hover:bg-hover compact:py-2.5"
                >
                  <AppIcon icon={app.icon} color={app.color} size={30} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{app.name}</span>
                    {app.description && <span className="block truncate text-xs text-fg-muted">{app.description}</span>}
                  </span>
                  {shortcuts.includes(app.id) && (
                    <span title="Raccourci sur le bureau" className="shrink-0 rounded-chip border border-line px-1.5 py-px text-[10px] text-fg-subtle">
                      Bureau
                    </span>
                  )}
                </button>
              </li>
            ))}
            {filtered.length === 0 && <li className="px-2 py-6 text-center text-xs text-fg-muted">Aucune application trouvée.</li>}
          </ul>
        </section>
      </div>

      <footer className="flex shrink-0 flex-wrap items-center gap-1 border-t border-line bg-surface px-3 py-2">
        <div className="mr-auto flex min-w-0 items-center gap-2 pr-2">
          <Logo size={20} />
          <span className="truncate text-xs font-medium">{identityName}</span>
        </div>
        {SETTINGS_SHORTCUTS.map(({ section, label, icon: Icon }) => (
          <button
            key={section}
            type="button"
            title={`Paramètres — ${label}`}
            aria-label={`Paramètres — ${label}`}
            onClick={() => launch("settings", { section })}
            className="flex size-8 items-center justify-center rounded-control text-fg-muted hover:bg-hover hover:text-fg compact:size-10"
          >
            <Icon size={16} />
          </button>
        ))}
        <button
          type="button"
          title="Paramètres"
          aria-label="Paramètres"
          onClick={() => launch("settings")}
          className="flex size-8 items-center justify-center rounded-control text-fg-muted hover:bg-hover hover:text-fg compact:size-10"
        >
          <Settings size={16} />
        </button>
        <button
          type="button"
          title="Ranger la tablette"
          aria-label="Ranger la tablette"
          onClick={() => {
            kernel.shell.setState({ startMenuOpen: false });
            kernel.requestTabletState("CLOSING");
          }}
          className="flex size-8 items-center justify-center rounded-control text-fg-muted hover:bg-hover hover:text-fg compact:size-10"
        >
          <TabletSmartphone size={16} />
        </button>
      </footer>
    </>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="mb-1.5 px-1 text-xs font-semibold text-fg-muted">{children}</h3>;
}
