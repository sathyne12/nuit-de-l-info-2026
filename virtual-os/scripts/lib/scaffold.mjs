// Utilitaires partagés par les générateurs `create:app` et `create:widget`.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

const KEBAB_CASE = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const ICON_NAME = /^[A-Z][A-Za-z0-9]*$/;
const HEX_COLOR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function fail(message) {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

/** Lit `<id> [--name …] [--icon …] …` ; affiche l'aide si demandé. */
export function readCli({ usage, options }) {
  let parsed;
  try {
    parsed = parseArgs({
      allowPositionals: true,
      options: { ...options, "dry-run": { type: "boolean" }, help: { type: "boolean", short: "h" } },
    });
  } catch (error) {
    fail(`${error.message}\n\n${usage}`);
  }
  if (parsed.values.help) {
    console.log(usage);
    process.exit(0);
  }
  const [id, ...rest] = parsed.positionals;
  if (!id) fail(`Identifiant manquant.\n\n${usage}`);
  if (rest.length) fail(`Arguments inattendus : ${rest.join(" ")}\n\n${usage}`);
  return { id, values: parsed.values };
}

export function validateId(id, kind) {
  if (!KEBAB_CASE.test(id)) {
    fail(
      `« ${id} » n'est pas un identifiant kebab-case valide.\n` +
        `  Attendu : lettres minuscules, chiffres et tirets, commençant par une lettre (ex. « mon-${kind} »).`,
    );
  }
  if (id.length > 40) fail(`« ${id} » est trop long (40 caractères maximum).`);
}

export async function validateIcon(icon) {
  if (!ICON_NAME.test(icon)) fail(`« ${icon} » n'est pas un nom d'icône Lucide valide (PascalCase, ex. « Sparkles »).`);
  try {
    const lucide = await import("lucide-react");
    if (!(icon in lucide)) fail(`L'icône « ${icon} » n'existe pas dans lucide-react. Voir https://lucide.dev/icons`);
  } catch {
    // lucide-react introuvable depuis Node : la vérification sera faite par TypeScript.
  }
}

export function validateColor(color) {
  if (!HEX_COLOR.test(color)) fail(`« ${color} » n'est pas une couleur hexadécimale (ex. « #0d9488 »).`);
}

export function validateUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    fail(`« ${url} » n'est pas une URL valide.`);
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") fail("Seules les URL http(s) sont acceptées.");
}

/** « mon-app » → « MonApp » */
export function toPascalCase(id) {
  return id
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

/** « mon-app » → « Mon app » */
export function toTitle(id) {
  const words = id.split("-").join(" ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Échappe une chaîne pour un littéral TypeScript entre guillemets doubles. */
export function quote(value) {
  return JSON.stringify(value);
}

/** Écrit les fichiers d'un nouveau dossier ; refuse d'écraser un dossier existant. */
export function writeFolder(folder, files, { dryRun }) {
  if (existsSync(folder)) fail(`Le dossier ${relative(ROOT, folder)} existe déjà : choisissez un autre identifiant.`);
  const entries = Object.entries(files);
  if (dryRun) {
    console.log(`\n(dry-run) Fichiers qui seraient créés dans ${relative(ROOT, folder)}/ :`);
    entries.forEach(([name, content]) => console.log(`\n── ${name} ──\n${content}`));
    return;
  }
  for (const [name, content] of entries) {
    const path = join(folder, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content, "utf8");
  }
  console.log(`\n✔ ${relative(ROOT, folder)}/`);
  entries.forEach(([name]) => console.log(`   ${name}`));
}
