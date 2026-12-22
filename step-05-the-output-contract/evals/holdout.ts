/**
 * Opens the sealed holdout cases.
 *
 * The key comes from HOLDOUT_KEY (a CI secret in a real submission; `.env`
 * locally, which is git-ignored). Nothing here can read the cases without it,
 * and the plaintext is never written to disk.
 */
import { createDecipheriv, createHash } from "node:crypto";
import { parse } from "yaml";
import { GoldenSuite, type GoldenSuite as Suite } from "../src/contracts/golden-case";

export function openHoldout(sealedBase64: string, secret: string): Suite[] {
	const raw = Buffer.from(sealedBase64.trim(), "base64");
	const iv = raw.subarray(0, 12);
	const tag = raw.subarray(12, 28);
	const body = raw.subarray(28);
	const key = createHash("sha256").update(secret).digest();
	const decipher = createDecipheriv("aes-256-gcm", key, iv);
	decipher.setAuthTag(tag);
	const plain = Buffer.concat([decipher.update(body), decipher.final()]).toString("utf8");
	const doc = parse(plain) as { suites: unknown[] };
	return doc.suites.map((s) => GoldenSuite.parse(s));
}
