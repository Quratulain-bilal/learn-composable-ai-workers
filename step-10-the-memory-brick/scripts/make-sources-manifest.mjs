/**
 * Writes sources/src/fixture-manifest.json: every fixture file as raw text.
 *
 *   node scripts/make-sources-manifest.mjs
 *
 * The sandbox sources Worker has no filesystem, so its fixtures must be bundled.
 * `import.meta.glob` does that in the Vite dev/test build but is left
 * untransformed by the deploy build (the runtime error was
 * "(intermediate value).glob is not a function"), so the manifest is a plain
 * JSON import instead - deploy-safe everywhere. Runs as `predeploy`.
 */
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.cwd();
const fixturesDir = join(root, "fixtures");
const out = join(root, "sources", "src", "fixture-manifest.json");

const files = {};
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full);
    else files[relative(root, full).replace(/\\/g, "/")] = readFileSync(full, "utf8");
  }
}
walk(fixturesDir);
writeFileSync(out, JSON.stringify(files, null, 2) + "\n");
console.log(`wrote sources/src/fixture-manifest.json (${Object.keys(files).length} files)`);
