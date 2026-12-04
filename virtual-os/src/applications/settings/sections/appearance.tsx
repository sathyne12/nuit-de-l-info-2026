import { Check, Palette } from "lucide-react";
import { ACCENT_PRESETS, Card, Field, SegmentedControl, TextField, WALLPAPERS, cn, useSettings } from "@/sdk";
import { defineSettingsSection } from "../defineSettingsSection";

function AppearanceSection() {
  const { settings, set } = useSettings();
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <Field label="Thème" description="Clair, sombre ou selon le système">
          <SegmentedControl
            label="Thème"
            value={settings.theme}
            onChange={(value) => set("theme", value)}
            options={[
              { value: "light", label: "Clair" },
              { value: "dark", label: "Sombre" },
              { value: "system", label: "Système" },
            ]}
          />
        </Field>
        <div className="h-px bg-line" />
        <Field label="Couleur d'accentuation">
          <div className="flex flex-wrap items-center gap-1.5">
            {ACCENT_PRESETS.map((preset) => (
              <button
                key={preset.value}
                type="button"
                aria-label={preset.name}
                aria-pressed={settings.accentColor === preset.value}
                title={preset.name}
                onClick={() => set("accentColor", preset.value)}
                className="flex size-6.5 items-center justify-center rounded-full ring-offset-2 ring-offset-window transition-transform hover:scale-110 aria-pressed:ring-2 aria-pressed:ring-fg"
                style={{ background: preset.value }}
              >
                {settings.accentColor === preset.value && <Check size={13} className="text-white" />}
              </button>
            ))}
            <label className="relative flex size-6.5 cursor-pointer items-center justify-center rounded-full border border-dashed border-line-strong" title="Personnalisée">
              <input
                type="color"
                aria-label="Couleur personnalisée"
                value={settings.accentColor}
                onChange={(event) => set("accentColor", event.target.value)}
                className="absolute inset-0 cursor-pointer opacity-0"
              />
              <Palette size={12} className="text-fg-muted" />
            </label>
          </div>
        </Field>
      </Card>

      <Card title="Fond d'écran">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(110px,1fr))] gap-2">
          {WALLPAPERS.map((wallpaper) => (
            <button
              key={wallpaper.id}
              type="button"
              aria-pressed={settings.wallpaper === wallpaper.id}
              onClick={() => set("wallpaper", wallpaper.id)}
              className={cn(
                "group overflow-hidden rounded-control border-2 text-left transition-colors",
                settings.wallpaper === wallpaper.id ? "border-accent" : "border-transparent hover:border-line-strong",
              )}
            >
              <span className="block aspect-video w-full" style={{ background: wallpaper.background }} />
              <span className="block px-2 py-1 text-xs">{wallpaper.name}</span>
            </button>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-2">
          <TextField
            placeholder="URL d'une image personnalisée"
            aria-label="URL du fond d'écran personnalisé"
            defaultValue={settings.customWallpaperUrl}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              set("customWallpaperUrl", event.currentTarget.value.trim());
              set("wallpaper", "custom");
            }}
            onBlur={(event) => {
              const value = event.currentTarget.value.trim();
              if (value && value !== settings.customWallpaperUrl) {
                set("customWallpaperUrl", value);
                set("wallpaper", "custom");
              }
            }}
          />
        </div>
      </Card>

      <Card>
        <Field label="Animations" description="« Système » respecte la préférence de réduction des animations">
          <SegmentedControl
            label="Animations"
            value={settings.animations}
            onChange={(value) => set("animations", value)}
            options={[
              { value: "system", label: "Système" },
              { value: "on", label: "Activées" },
              { value: "off", label: "Réduites" },
            ]}
          />
        </Field>
      </Card>
    </div>
  );
}

export default defineSettingsSection({
  id: "appearance",
  label: "Apparence",
  description: "Thème, accentuation, fond d'écran, animations",
  icon: Palette,
  order: 10,
  component: AppearanceSection,
});
