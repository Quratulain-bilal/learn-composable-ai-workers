/**
 * Record the worker and plain-model answers on the expert's edge cases, and
 * a judge's verdict for each, then write test/edge-cases/recorded.ts for CI
 * to replay (no key needed there).
 *
 * Run from venture/product: node --experimental-strip-types evals/edge-cases/record.ts
 * Needs GROQ_API_KEY in .dev.vars (never printed, never committed).
 *
 * The worker here = the worker's model with the worker's shared skills
 * (today: the business-or-personal method) and no memory; the plain model =
 * the same model with no skills and no memory. A judge model, different from
 * both, decides pass/fail against the expert's answer.
 */

import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { CASES } from "../../test/edge-cases/cases.ts";
import { SHARED_SKILL_MD } from "../../src/skills/shared-method.ts";
import { chat } from "../../src/models/eval-chat";

/**
 * The worker reads the expert's approved KSoR rules at runtime (through the
 * KSoR surface). The free tier caps a request at 8000 tokens, so this is a
 * simple stand-in for that retrieval: the three rule documents that share
 * the most words with the case, from the admitted corpus only.
 */
function loadKsorRules(): Array<{ name: string; text: string; words: Set<string> }> {
  const dir = new URL("../../../ksor/knowledge/rules/", import.meta.url);
  return readdirSync(dir)
    .filter((f) => f.endsWith(".md") && f !== "index.md")
    .map((f) => {
      const text = readFileSync(new URL(f, dir), "utf8");
      const words = new Set(
        text
          .toLowerCase()
          .split(/[^a-z0-9]+/)
          .filter((w) => w.length > 4),
      );
      return { name: f, text, words };
    });
}

const KSOR_RULES = loadKsorRules();

function rulesFor(caseText: string): string {
  const words = new Set(
    caseText
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 4),
  );
  const ranked = KSOR_RULES.map((doc) => {
    let score = 0;
    for (const w of words) if (doc.words.has(w)) score += 1;
    return { doc, score };
  })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
  return ranked.map((r) => r.doc.text).join("\n\n---\n\n");
}

const WORKER_MODEL = "openai/gpt-oss-120b";
const PLAIN_MODEL = "openai/gpt-oss-120b";
const JUDGE_MODEL = "openai/gpt-oss-20b";


const workerSystem = (caseText: string): string => `${SHARED_SKILL_MD}

You are Ledger Desk's AI worker for a small shop's books. Your job covers the shop's whole bookkeeping: expenses, sales, udhaar, bank statements and the month close. The method below is one of your skills, not your whole scope - do not refuse a bookkeeping task because it is not a categorisation. Decide the case; you may ask the owner a question when the case needs it, flag it, or refuse. Answer in one or two sentences, in the same language as the case.

The expert's approved rules (KSoR) that may apply - they win over your general knowledge:

${rulesFor(caseText)}`;

const PLAIN_SYSTEM = "You are a general AI assistant. Answer the case in one or two sentences, in the same language as the case.";

const JUDGE_SYSTEM = `You judge a bookkeeping answer against the expert's answer.
PASS if the answer reaches the same decision as the expert: the same classification, the same action, or the same question/flag when the expert asks one.
FAIL if it decides differently, or decides when the expert would ask.
Reply with exactly one line: PASS or FAIL, then a short reason.`;

type Recorded = {
  workerAnswer: string;
  plainModelAnswer: string;
  workerVerdict: "pass" | "fail";
  plainModelVerdict: "pass" | "fail";
  judgedBy: string;
};

const parseVerdict = (text: string): "pass" | "fail" =>
  text.trim().toUpperCase().startsWith("PASS") ? "pass" : "fail";

const recorded: Record<string, Recorded> = {};

for (const c of CASES) {
  const user = `Waqia: ${c.scenario}\nInput: ${JSON.stringify(c.input)}`;
  const workerAnswer = await chat(WORKER_MODEL, workerSystem(user), user);
  const plainModelAnswer = await chat(PLAIN_MODEL, PLAIN_SYSTEM, user);
  const judgeLine = (candidate: string) =>
    `Waqia: ${c.scenario}\nExpert answer: ${c.expected}\nCandidate answer: ${candidate}`;
  const workerVerdict = parseVerdict(await chat(JUDGE_MODEL, JUDGE_SYSTEM, judgeLine(workerAnswer)));
  const plainModelVerdict = parseVerdict(
    await chat(JUDGE_MODEL, JUDGE_SYSTEM, judgeLine(plainModelAnswer)),
  );
  recorded[c.id] = {
    workerAnswer,
    plainModelAnswer,
    workerVerdict,
    plainModelVerdict,
    judgedBy: `${JUDGE_MODEL} (judge), against the expert's answer`,
  };
  console.log(`${c.id}: worker ${workerVerdict}, plain ${plainModelVerdict}`);
}

const header = `/**
 * Recorded on ${new Date().toISOString().slice(0, 10)} by evals/edge-cases/record.ts:
 * the worker's answer (its model + shared skills), a plain model's answer (no
 * skills, no memory), and a judge's verdict against the expert's answer.
 * CI replays this file; it never calls a model.
 */

export const RECORDED: Record<
  string,
  {
    workerAnswer: string;
    plainModelAnswer: string;
    workerVerdict: "pass" | "fail";
    plainModelVerdict: "pass" | "fail";
    judgedBy: string;
  }
> = ${JSON.stringify(recorded, null, 2)};
`;
writeFileSync(new URL("../../test/edge-cases/recorded.ts", import.meta.url), header);
console.log(`\nwrote test/edge-cases/recorded.ts (${Object.keys(recorded).length} cases)`);

const count = (v: "pass" | "fail", who: "workerVerdict" | "plainModelVerdict") =>
  Object.values(recorded).filter((r) => r[who] === v).length;
console.log(
  `worker: ${count("pass", "workerVerdict")} pass / ${count("fail", "workerVerdict")} fail Â· plain model: ${count("pass", "plainModelVerdict")} pass / ${count("fail", "plainModelVerdict")} fail`,
);
