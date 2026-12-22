/**
 * Seals the holdout cases.
 *
 *   HOLDOUT_KEY=... node evals/holdout/seal.mjs <plaintext.yaml> evals/holdout/golden-holdout.yaml.enc
 *
 * The plaintext is never committed and never left in the repo: it is read,
 * encrypted with AES-256-GCM under a key derived from HOLDOUT_KEY, and only the
 * sealed file is written. The key belongs in a CI secret, so the agent working
 * on the repo cannot read the holdout.
 */
import { createCipheriv, createHash, randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const [input, output] = process.argv.slice(2);
const secret = process.env.HOLDOUT_KEY;
if (!input || !output || !secret) {
	console.error("usage: HOLDOUT_KEY=... node evals/holdout/seal.mjs <plaintext.yaml> <out.enc>");
	process.exit(2);
}
const key = createHash("sha256").update(secret).digest();
const iv = randomBytes(12);
const cipher = createCipheriv("aes-256-gcm", key, iv);
const sealed = Buffer.concat([cipher.update(readFileSync(input)), cipher.final()]);
const payload = Buffer.concat([iv, cipher.getAuthTag(), sealed]).toString("base64");
writeFileSync(output, payload + "\n");
console.log(`sealed ${input} -> ${output} (${sealed.length} bytes)`);
