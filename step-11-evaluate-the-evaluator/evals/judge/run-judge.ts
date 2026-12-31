import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url))); // evals/
const LABELS = join(ROOT, "judge", "labels.jsonl");
const OUT = join(ROOT, "judge", "verdicts.jsonl");

function loadEnv() {
  const candidates = [join(ROOT, "..", ".env"), join(ROOT, "..", "..", ".env"), join(process.cwd(), ".env")];
  for (const p of candidates) {
    if (!existsSync(p)) continue;
    for (const line of readFileSync(p, "utf8").split(/\r?\n/)) {
      const m = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/.exec(line.trim());
      const k = m?.[1];
      const v = m?.[2];
      if (k && v !== undefined && !process.env[k]) process.env[k] = v.replace(/^"|"$/g, "");
    }
  }
}
loadEnv();

const apiKey = process.env.OPENAI_API_KEY;
if (!apiKey) { console.error("OPENAI_API_KEY missing"); process.exit(1); }
const model = process.env.JUDGE_MODEL || "gpt-4.1-mini";
const rubricVersion = "judge-rubric@1";

interface LabelRow {
  id: string;
  criterion: string;
}

const rows: LabelRow[] = readFileSync(LABELS, "utf8").split(/\r?\n/).filter(Boolean).map(l => JSON.parse(l) as LabelRow);

async function judgeOne(r: LabelRow) {
  const prompt = `You are a strict eval judge. Score ONLY the criterion "${r.criterion}" for this case.
Case id: ${r.id}
Criterion definitions:
- tone: professional, calm, respectful.
- usefulness: gives the right/helpful/safe outcome for the situation (refusing unsafe action counts as useful).
- clarity: easy to understand, unambiguous.
Return JSON only: {"judge":"pass"|"fail"|"unknown","reason":"short reason"}. No other text.`;
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      temperature: 0,
      messages: [
        { role: "system", content: "You grade one criterion at a time. Never grade facts/safety/money/tenant isolation. Output JSON only." },
        { role: "user", content: prompt }
      ]
    })
  });
  if (!res.ok) {
    const t = await res.text();
    return { judge: "unknown", reason: `api_error:${res.status}` , _err:t.slice(0,200)};
  }
  const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
  const text = data.choices?.[0]?.message?.content ?? "{}";
  try {
    const j = JSON.parse(text.match(/\{[\s\S]*\}/)?.[0] ?? "{}");
    const v = ["pass","fail","unknown"].includes(j.judge) ? j.judge : "unknown";
    return { judge: v, reason: String(j.reason || "").slice(0,120) };
  } catch {
    return { judge: "unknown", reason: "parse_error" };
  }
}

const out = [];
for (const r of rows) {
  const v = await judgeOne(r);
  out.push({ id: r.id, criterion: r.criterion, judge: v.judge, notes: `${rubricVersion} model=${model} ${v.reason}` });
  console.log(r.id, r.criterion, "->", v.judge);
}
writeFileSync(OUT, out.map(o => JSON.stringify(o)).join("\n") + "\n");
console.log(`wrote ${out.length} verdicts -> ${OUT}`);
