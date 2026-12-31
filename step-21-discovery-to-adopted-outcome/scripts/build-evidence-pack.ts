import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";

const root = process.cwd();
const out = join(root, "handover", "evidence");
mkdirSync(out, { recursive: true });

const copies: Array<[string,string]> = [
  ["evals/floors.yaml","evals/floors.yaml"],
  ["evals/commerce-report.md","evals/commerce-report.md"],
  ["evals/autonomy-report.md","evals/autonomy-report.md"],
  ["evals/partner-report.md","evals/partner-report.md"],
  ["evals/handoff-report.md","evals/handoff-report.md"],
  ["evals/stop-report.md","evals/stop-report.md"],
  ["control/stop-switches.yaml","control/stop-switches.yaml"],
  ["commerce/sunrise-bakery.yaml","commerce/sunrise-bakery.yaml"],
  ["team/ROSTER.yaml","team/ROSTER.yaml"],
];
const manifest = { generatedAt: "deterministic-from-repo", files: [] as any[] };
for (const [srcRel, dstRel] of copies) {
  const src = join(root, srcRel);
  if (!existsSync(src)) continue;
  const dst = join(out, dstRel);
  mkdirSync(join(dst, ".."), { recursive: true });
  const buf = readFileSync(src);
  writeFileSync(dst, buf);
  manifest.files.push({ path: dstRel, sha256: createHash("sha256").update(buf).digest("hex") });
}
// hash manifests/configs
for (const f of ["manifests/sunrise-bakery.payables.yaml","manifests/sunrise-bakery.close.yaml","manifests/crescent-sweets.payables.yaml"]) {
  const p = join(root,f); if(!existsSync(p)) continue;
  const buf = readFileSync(p); manifest.files.push({path:f, sha256:createHash("sha256").update(buf).digest("hex")});
}
manifest.files.sort((a:any,b:any)=>a.path.localeCompare(b.path));
writeFileSync(join(out,"manifest.json"), JSON.stringify(manifest,null,2)+"\n");
console.log("wrote handover/evidence/manifest.json", manifest.files.length, "files");
