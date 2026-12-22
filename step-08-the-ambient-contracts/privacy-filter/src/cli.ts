import { detectText } from "./detect.ts";

/** One text on stdin, labelled spans as JSON on stdout. Used by the evaluation. */

const chunks: Buffer[] = [];
for await (const chunk of process.stdin) chunks.push(chunk as Buffer);
const text = Buffer.concat(chunks).toString("utf8");
const threshold = Number(process.env.PRIVACY_THRESHOLD ?? 0.5);
const spans = await detectText(text, threshold);
console.log(JSON.stringify({ spans }));
