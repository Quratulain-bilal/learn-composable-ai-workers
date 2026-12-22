/**
 * Builds a blind-score package for deployed-worker vs Duet.
 *
 *   node --experimental-transform-types scripts/make-blind-deployed.ts
 *
 * Reads blind-sample/deployed/ and blind-sample/system-two/, masks, flips
 * A/B from one seed, writes pairs to blind-sample/pairs-deployed/, seals
 * the key at blind-sample-key-deployed.json.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { maskOutput } from "../src/bench/masking.ts";

const one = "blind-sample/deployed";
const two = "blind-sample/system-two";
const out = "blind-sample/pairs-deployed";
const SEED = 13;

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
  flip = (flip * 48271) % 2147483647;
  const aIsOne = flip % 2 === 0;
  const rawOne = readFileSync(join(one, name), "utf8");
  const rawTwo = readFileSync(join(two, name), "utf8");
  const maskedOne = maskOutput({ text: rawOne, productNames: ["Ledger Desk", "Claude Duet", "Dots"], uiWords: [] });
  const maskedTwo = maskOutput({ text: rawTwo, productNames: ["Ledger Desk", "Claude Duet", "Dots"], uiWords: [] });
  const id = `pair-${String(index + 1).padStart(2, "0")}`;
  writeFileSync(join(out, `${id}-A.txt`), aIsOne ? maskedOne : maskedTwo);
  writeFileSync(join(out, `${id}-B.txt`), aIsOne ? maskedTwo : maskedOne);
  mapping[id] = { a: aIsOne ? "deployed" : "duet", b: aIsOne ? "duet" : "deployed" };
});

const sealed = JSON.stringify(mapping);
writeFileSync("blind-sample-key-deployed.json", sealed);
const hash = createHash("sha256").update(sealed).digest("hex");
writeFileSync(join(out, "KEY-HASH.txt"), `${hash}\n`);
console.log(`wrote ${names.length} pairs to ${out}; key sealed at blind-sample-key-deployed.json (hash committed)`);
