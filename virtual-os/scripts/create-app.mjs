#!/usr/bin/env node
// Génère une application : npm run create:app -- <id> [options]
import { join } from "node:path";
import {
  ROOT,
  fail,
  quote,
  readCli,
  toPascalCase,
  toTitle,
  validateColor,
  validateIcon,
  validateId,
  validateUrl,
  writeFolder,
} from "./lib/scaffold.mjs";

const USAGE = `Usage : npm run create:app -- <id> [options]

  <id>                 identifiant kebab-case, devient le nom du dossier (ex. inventaire-joueur)

Options :
  --name <texte>       nom affiché (défaut : dérivé de l'id)
  --icon <Icône>       icône lucide-react en PascalCase (défaut : AppWindow)
  --color <#hex>       couleur de l'icône (défaut : #6366f1)
  --category <nom>     system | utilities | productivity | media | development | web | … (défaut : utilities)
  --web <url>          application web (iframe) au lieu d'une application React
  --dry-run            affiche les fichiers sans les écrire
  -h, --help           cette aide

Exemples :
  npm run create:app -- notes
  npm run create:app -- carte-du-monde --name "Carte" --icon Map --color "#0ea5e9"
  npm run create:app -- wiki --web https://fr.wikipedia.org`;

const { id, values } = readCli({
  usage: USAGE,
  options: {
    name: { type: "string" },
    icon: { type: "string" },
    color: { type: "string" },
    category: { type: "string" },
    web: { type: "string" },
  },
});

validateId(id, "app");
const name = values.name?.trim() || toTitle(id);
const icon = values.icon ?? (values.web ? "Globe" : "AppWindow");
const color = values.color ?? "#6366f1";
const category = values.category ?? (values.web ? "web" : "utilities");
if (!name) fail("Le nom affiché ne peut pas être vide.");
await validateIcon(icon);
validateColor(color);
if (!/^[a-z][a-z-]*$/.test(category)) fail(`Catégorie invalide : « ${category} ».`);
if (values.web) validateUrl(values.web);

const component = `${toPascalCase(id)}App`;
const folder = join(ROOT, "src", "applications", id);

const webManifest = `import { ${icon} } from "lucide-react";
import { defineApp } from "@/sdk";

/**
 * Application web : la page est affichée dans une iframe isolée (sandbox).
 * Les sites qui interdisent l'intégration (X-Frame-Options / CSP frame-ancestors)
 * afficheront un message d'erreur : aucune tentative de contournement n'est faite.
 */
export default defineApp({
  id: ${quote(id)},
  name: ${quote(name)},
  description: ${quote(`Site web : ${values.web}`)},
  icon: ${icon},
  color: ${quote(color)},
  category: ${quote(category)},
  type: "web",
  url: ${quote(values.web)},
  showOnDesktop: true,
  showInStartMenu: true,
  window: { width: 1000, height: 680, minWidth: 360, minHeight: 300 },
});
`;

const manifest = `import { ${icon} } from "lucide-react";
import { defineApp } from "@/sdk";

/**
 * Manifeste de l'application « ${name} ».
 * Il est découvert automatiquement : aucune autre déclaration n'est nécessaire.
 * Référence complète des champs : docs/CREATE_APPLICATION.md
 */
export default defineApp({
  id: ${quote(id)},
  name: ${quote(name)},
  description: "Décrivez votre application ici",
  icon: ${icon},
  color: ${quote(color)},
  category: ${quote(category)},
  keywords: [],
  version: "0.1.0",

  // Emplacements
  showOnDesktop: true, // raccourci sur le bureau
  showInStartMenu: true, // false = application cachée (ouverture par code uniquement)
  pinnedToTaskbar: false,

  // Instances
  singleton: true, // false = plusieurs fenêtres possibles

  // Permissions supplémentaires (storage, notifications, apps et events sont accordées par défaut)
  permissions: [],

  // Chargement différé : le code n'est téléchargé qu'à la première ouverture
  loader: () => import("./App"),

  window: {
    width: 720,
    height: 520,
    minWidth: 320,
    minHeight: 240,
    resizable: true,
    maximizable: true,
    minimizable: true,
  },
});
`;

const types = `/** Arguments acceptés à l'ouverture : os.apps.open(${quote(id)}, { … }) */
export interface ${toPascalCase(id)}Args {
  /** Exemple d'argument optionnel. */
  message?: string;
}

/** Données persistées par l'application (useAppStorage). */
export interface ${toPascalCase(id)}Data {
  counter: number;
}
`;

const app = `import { Bell, Plus, RotateCcw } from "lucide-react";
import { Button, Card, useAppStorage, useOS, useWindow, type AppProps } from "@/sdk";
import type { ${toPascalCase(id)}Args } from "./types";

/**
 * Point d'entrée de l'application.
 * N'importez que depuis "@/sdk" (règle vérifiée par src/test/architecture.test.ts).
 */
export default function ${component}({ args }: AppProps<${toPascalCase(id)}Args | undefined>) {
  const os = useOS();
  const win = useWindow();
  // Stockage persistant, isolé dans l'espace de nom de cette application.
  const [counter, setCounter] = useAppStorage("counter", 0);

  const notify = () =>
    os.notifications.send({
      title: ${quote(name)},
      message: \`Le compteur vaut \${counter}.\`,
      type: "info",
    });

  return (
    <div className="flex h-full flex-col gap-4 overflow-auto p-5">
      <header>
        <h1 className="text-lg font-semibold">${name.replace(/[{}<>]/g, "")}</h1>
        <p className="text-sm text-fg-muted">
          Fenêtre {win.size.width}×{win.size.height}
          {args?.message ? \` · \${args.message}\` : ""}
        </p>
      </header>

      <Card title="Exemple d'utilisation du SDK">
        <div className="flex flex-wrap items-center gap-2">
          <span className="min-w-10 text-2xl font-semibold tabular-nums">{counter}</span>
          <Button icon={Plus} onClick={() => setCounter(counter + 1)}>
            Incrémenter
          </Button>
          <Button variant="secondary" icon={RotateCcw} onClick={() => setCounter(0)}>
            Réinitialiser
          </Button>
          <Button variant="secondary" icon={Bell} onClick={notify}>
            Notifier
          </Button>
        </div>
      </Card>
    </div>
  );
}
`;

const files = values.web ? { "manifest.ts": webManifest } : { "manifest.ts": manifest, "App.tsx": app, "types.ts": types };

writeFolder(folder, files, { dryRun: values["dry-run"] });
if (!values["dry-run"]) {
  console.log(`\nL'application « ${name} » apparaîtra au prochain rechargement du serveur de développement.`);
  console.log("Documentation : docs/CREATE_APPLICATION.md\n");
}
