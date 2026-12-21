/**
 * Builds a blind-score package: pairs of outputs, masked and labelled A/B.
 *
 *   node --experimental-transform-types scripts/make-blind-sample.ts
 *
 * It reads two folders of outputs (system-one/ and system-two/ - the same file
 * names in both), masks every text with the step-17 masking code, flips A/B per
 * pair from one seed, writes the pairs to blind-sample/, and seals the mapping:
 * blind-sample-key.json stays outside the folder the scorer gets, and its hash
 * is written where the scorer can see it.
 *
 * Honest limit today: the second system's folder is empty (no reference-product
 * outputs in this session), so the run refuses rather than inventing pairs.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { maskOutput } from "../src/bench/masking.ts";

const one = "blind-sample/system-one";
const two = "blind-sample/system-two";
const out = "blind-sample/pairs";
const SEED = 7;

if (!existsSync(one) || !existsSync(two)) {
  console.error(`need both folders: ${one} and ${two}`);
  process.exit(1);
}
const names = readdirSync(one).filter((n) => n.endsWith(".txt")).sort();
const other = new Set(readdirSync(two).filter((n) => n.endsWith(".txt")));
const missing = names.filter((n) => !other.has(n));
if (names.length === 0 || missing.length > 0) {
  console.error(`the second system has no output for ${missing.join(", ") || "(nothing to pair)"} - refusing to invent pairs`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
const mapping: Record<string, { a: string; b: string }> = {};
let flip = SEED;
names.forEach((name, index) => {
  flip = (flip * 48271) % 2147483647; // a small deterministic generator
  const aIsOne = flip % 2 === 0;
  const rawOne = readFileSync(join(one, name), "utf8");
  const rawTwo = readFileSync(join(two, name), "utf8");
  const maskedOne = maskOutput({ text: rawOne, productNames: ["Ledger Desk", "Claude Duet", "Dots"], uiWords: [] });
  const maskedTwo = maskOutput({ text: rawTwo, productNames: ["Ledger Desk", "Claude Duet", "Dots"], uiWords: [] });
  const id = `pair-${String(index + 1).padStart(2, "0")}`;
  writeFileSync(join(out, `${id}-A.txt`), aIsOne ? maskedOne : maskedTwo);
  writeFileSync(join(out, `${id}-B.txt`), aIsOne ? maskedTwo : maskedOne);
  mapping[id] = { a: aIsOne ? "system-one" : "system-two", b: aIsOne ? "system-two" : "system-one" };
});

const sealed = JSON.stringify(mapping);
writeFileSync("blind-sample-key.json", sealed);
const hash = createHash("sha256").update(sealed).digest("hex");
writeFileSync(join(out, "KEY-HASH.txt"), `${hash}\n`);
console.log(`wrote ${names.length} pairs to ${out}; key sealed at blind-sample-key.json (hash committed)`);
