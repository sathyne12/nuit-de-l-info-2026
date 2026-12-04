import { useEffect, useMemo, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { cn, useWindow } from "@/sdk";
import type { SettingsSection } from "./defineSettingsSection";

const sections: SettingsSection[] = Object.values(
  import.meta.glob<{ default: SettingsSection }>("./sections/*.tsx", { eager: true }),
)
  .map((mod) => mod.default)
  .sort((a, b) => a.order - b.order);

export default function SettingsApp() {
  const win = useWindow();
  const requested = (win.args as { section?: string } | undefined)?.section;
  const [activeId, setActiveId] = useState<string>(requested ?? sections[0]?.id ?? "");
  // En largeur réduite, on affiche soit la liste, soit la section (navigation type mobile).
  const [showList, setShowList] = useState(!requested);
  const narrow = win.size.width > 0 && win.size.width < 600;

  useEffect(() => {
    if (requested) {
      setActiveId(requested);
      setShowList(false);
    }
  }, [requested]);

  const active = useMemo(() => sections.find((section) => section.id === activeId) ?? sections[0], [activeId]);
  const ActiveComponent = active?.component;

  return (
    <div className="flex size-full">
      {(!narrow || showList) && (
        <nav aria-label="Catégories de paramètres" className={cn("vos-scroll shrink-0 border-r border-line bg-surface p-2", narrow ? "w-full border-r-0" : "w-56")}>
          {sections.map((section) => (
            <button
              key={section.id}
              type="button"
              aria-current={section.id === active?.id ? "page" : undefined}
              onClick={() => {
                setActiveId(section.id);
                setShowList(false);
              }}
              className={cn(
                "mb-0.5 flex w-full items-center gap-3 rounded-control px-3 py-2 text-left text-sm transition-colors",
                section.id === active?.id && !narrow ? "bg-accent-soft text-fg" : "text-fg-muted hover:bg-hover hover:text-fg",
              )}
            >
              <section.icon size={16} className={section.id === active?.id ? "text-accent" : undefined} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{section.label}</span>
                {narrow && section.description && <span className="block truncate text-xs text-fg-subtle">{section.description}</span>}
              </span>
            </button>
          ))}
        </nav>
      )}
      {(!narrow || !showList) && active && ActiveComponent && (
        <main className="vos-scroll min-w-0 flex-1">
          <div className="mx-auto max-w-2xl p-6 @max-[600px]:p-4">
            <header className="mb-4 flex items-center gap-2">
              {narrow && (
                <button type="button" aria-label="Retour" onClick={() => setShowList(true)} className="flex size-8 items-center justify-center rounded-control hover:bg-hover">
                  <ChevronLeft size={18} />
                </button>
              )}
              <div>
                <h1 className="text-xl font-semibold">{active.label}</h1>
                {active.description && <p className="text-xs text-fg-muted">{active.description}</p>}
              </div>
            </header>
            <ActiveComponent />
          </div>
        </main>
      )}
    </div>
  );
}
