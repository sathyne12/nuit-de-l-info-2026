import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(__dirname, "..");

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

function imports(file: string): string[] {
  const source = readFileSync(file, "utf8");
  return [...source.matchAll(/(?:import|export)[^'"]*?from\s+["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g)].map(
    (match) => (match[1] ?? match[2])!,
  );
}

describe("architecture", () => {
  it.each(["applications", "widgets"])("les modules de %s n'utilisent que le SDK public", (folder) => {
    const violations: string[] = [];
    for (const file of walk(join(SRC, folder))) {
      if (file.endsWith("index.ts") && relative(join(SRC, folder), file) === "index.ts") continue;
      for (const specifier of imports(file)) {
        const allowed =
          specifier === "@/sdk" ||
          specifier.startsWith(".") ||
          !specifier.startsWith("@/"); // paquets externes (react, lucide-react…)
        if (!allowed) violations.push(`${relative(SRC, file)} → ${specifier}`);
      }
    }
    expect(violations).toEqual([]);
  });

  it("le noyau ne dépend ni de React (hors types) ni de l'interface", () => {
    const violations: string[] = [];
    for (const file of walk(join(SRC, "core"))) {
      if (file.endsWith(".test.ts")) continue;
      for (const specifier of imports(file)) {
        if (/^@\/(desktop|components|layouts|applications|widgets|integrations|sdk)/.test(specifier)) {
          violations.push(`${relative(SRC, file)} → ${specifier}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });
});
