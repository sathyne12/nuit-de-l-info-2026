#!/usr/bin/env node
// Génère un widget : npm run create:widget -- <id> [options]
import { join } from "node:path";
import { ROOT, fail, quote, readCli, toPascalCase, toTitle, validateIcon, validateId, writeFolder } from "./lib/scaffold.mjs";

const USAGE = `Usage : npm run create:widget -- <id> [options]

  <id>                 identifiant kebab-case, devient le nom du dossier (ex. meteo)

Options :
  --name <texte>       nom affiché dans la bibliothèque de widgets (défaut : dérivé de l'id)
  --icon <Icône>       icône lucide-react en PascalCase (défaut : LayoutGrid)
  --size <CxR>         taille par défaut en cellules de grille (défaut : 2x2)
  --dry-run            affiche les fichiers sans les écrire
  -h, --help           cette aide

Exemples :
  npm run create:widget -- meteo
  npm run create:widget -- stats-joueur --name "Statistiques" --icon BarChart3 --size 3x2`;

const { id, values } = readCli({
  usage: USAGE,
  options: { name: { type: "string" }, icon: { type: "string" }, size: { type: "string" } },
});

validateId(id, "widget");
const name = values.name?.trim() || toTitle(id);
const icon = values.icon ?? "LayoutGrid";
if (!name) fail("Le nom affiché ne peut pas être vide.");
await validateIcon(icon);

const sizeMatch = /^([1-6])x([1-6])$/.exec(values.size ?? "2x2");
if (!sizeMatch) fail(`Taille invalide : « ${values.size} ». Format attendu : CxR entre 1x1 et 6x6 (ex. 2x2).`);
const columns = Number(sizeMatch[1]);
const rows = Number(sizeMatch[2]);

const pascal = toPascalCase(id);
const folder = join(ROOT, "src", "widgets", id);

const manifest = `import { ${icon} } from "lucide-react";
import { defineWidget } from "@/sdk";
import ${pascal}Settings from "./Settings";
import type { ${pascal}Config } from "./types";

/**
 * Manifeste du widget « ${name} », découvert automatiquement.
 * Référence complète des champs : docs/CREATE_WIDGET.md
 */
export default defineWidget<${pascal}Config>({
  id: ${quote(id)},
  name: ${quote(name)},
  description: "Décrivez votre widget ici",
  icon: ${icon},
  // Chargement différé du composant principal
  loader: () => import("./Widget"),
  configComponent: ${pascal}Settings,
  defaultConfig: { label: ${quote(name)}, accent: true },
  // Tailles en cellules de la grille du bureau
  defaultSize: { columns: ${columns}, rows: ${rows} },
  minSize: { columns: 1, rows: 1 },
  maxSize: { columns: ${Math.max(columns, 4)}, rows: ${Math.max(rows, 3)} },
  resizable: true,
  movable: true,
  singleton: false,
});
`;

const types = `/** Configuration propre à chaque instance (sauvegardée avec la disposition du bureau). */
export type ${pascal}Config = {
  label: string;
  accent: boolean;
};
`;

const widget = `import { Bell } from "lucide-react";
import { cn, useAppStorage, useOS, useWidget } from "@/sdk";
import type { ${pascal}Config } from "./types";

/**
 * Composant du widget. Il occupe toute la cellule : adaptez l'affichage à \`gridSize\`.
 * Les éléments interactifs doivent être dans un conteneur \`data-no-drag\`
 * pour ne pas déclencher le déplacement du widget.
 */
export default function ${pascal}Widget() {
  const os = useOS();
  const { config, gridSize } = useWidget<${pascal}Config>();
  // Stockage propre à cette instance du widget.
  const [count, setCount] = useAppStorage("count", 0);

  return (
    <div className="flex size-full flex-col justify-between gap-2 p-3">
      <div className="min-w-0">
        <div className={cn("truncate text-xs font-semibold", config.accent ? "text-accent" : "text-fg-muted")}>{config.label}</div>
        <div className="text-2xl font-semibold tabular-nums">{count}</div>
        {gridSize.rows > 1 && <div className="text-xs text-fg-muted">Taille : {gridSize.columns}×{gridSize.rows}</div>}
      </div>
      <div data-no-drag className="flex gap-1.5">
        <button
          type="button"
          onClick={() => setCount(count + 1)}
          className="h-7 flex-1 rounded-control bg-control text-xs hover:bg-active"
        >
          +1
        </button>
        <button
          type="button"
          aria-label="Envoyer une notification"
          onClick={() => os.notifications.send({ title: config.label, message: \`Valeur : \${count}\` })}
          className="flex h-7 w-8 items-center justify-center rounded-control bg-control hover:bg-active"
        >
          <Bell size={13} />
        </button>
      </div>
    </div>
  );
}
`;

const settings = `import { Field, Switch, TextField, useWidget } from "@/sdk";
import type { ${pascal}Config } from "./types";

/** Formulaire affiché via « Configurer » dans le menu contextuel du widget. */
export default function ${pascal}Settings() {
  const { config, setConfig } = useWidget<${pascal}Config>();
  return (
    <div>
      <Field label="Libellé">
        <TextField aria-label="Libellé" value={config.label} onChange={(event) => setConfig({ label: event.target.value })} />
      </Field>
      <Field label="Couleur d'accentuation">
        <Switch label="Couleur d'accentuation" checked={config.accent} onChange={(accent) => setConfig({ accent })} />
      </Field>
    </div>
  );
}
`;

writeFolder(
  folder,
  { "manifest.ts": manifest, "Widget.tsx": widget, "Settings.tsx": settings, "types.ts": types },
  { dryRun: values["dry-run"] },
);
if (!values["dry-run"]) {
  console.log(`\nLe widget « ${name} » sera disponible dans « Ajouter des widgets… » (clic droit sur le bureau).`);
  console.log("Documentation : docs/CREATE_WIDGET.md\n");
}
