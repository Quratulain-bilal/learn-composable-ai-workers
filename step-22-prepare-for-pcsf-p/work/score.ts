import { readFileSync } from "node:fs";

export type DomainRow = { domain: string; questions: number[] };

export function parseAnswerKey(md: string): Record<number, string> {
  const out: Record<number, string> = {};
  // table rows like: | 1 | A | 15 | C | ...
  for (const line of md.split(/\r?\n/)) {
    const m = line.match(/^\|\s*\d+\s*\|/);
    if (!m) continue;
    const cells = line.split("|").map(s => s.trim()).filter(Boolean);
    // pairs: Q, Key, Q, Key...
    for (let i = 0; i + 1 < cells.length; i += 2) {
      const q = Number(cells[i]);
      const a = cells[i + 1]?.toUpperCase();
      if (Number.isInteger(q) && q > 0 && /^[ABCD]$/.test(a)) out[q] = a;
    }
  }
  return out;
}

export function parseDomains(md: string): DomainRow[] {
  const rows: DomainRow[] = [];
  for (const line of md.split(/\r?\n/)) {
    if (!line.startsWith("|")) continue;
    if (line.includes("Question numbers")) continue; // header
    if (line.includes("---")) continue;
    const cells = line.split("|").map(s => s.trim());
    // | Domain | Questions | Question numbers | Your right answers | Your percent |
    const domain = cells[1];
    const nums = cells[3];
    if (!domain || !nums || domain.startsWith("**Total")) continue;
    // domain rows have descriptive names; skip answer-key numeric rows
    if (/^\d+$/.test(domain)) continue;
    const questions = nums.split(",").map(s => Number(s.trim())).filter(n => Number.isInteger(n) && n > 0);
    if (questions.length && /[A-Za-z]/.test(domain)) rows.push({ domain, questions });
  }
  return rows;
}

export function parseUserAnswers(md: string): Record<number, string> {
  const out: Record<number, string> = {};
  for (const line of md.split(/\r?\n/)) {
    const m = line.match(/^\s*(\d+)[\.)\s:-]+([ABCD])\b/i);
    if (m) out[Number(m[1])] = m[2].toUpperCase();
  }
  return out;
}

export function score(answersMd: string, userMd: string) {
  const key = parseAnswerKey(answersMd);
  const domains = parseDomains(answersMd);
  const user = parseUserAnswers(userMd);
  const totalQuestions = Object.keys(key).length;
  let totalRight = 0;
  const misses: Array<{ q: number; got: string; expected: string }> = [];
  for (const [qStr, expected] of Object.entries(key)) {
    const q = Number(qStr);
    const got = user[q];
    if (got === expected) totalRight++;
    else misses.push({ q, got: got ?? "-", expected });
  }
  const domainScores = domains.map(d => {
    const right = d.questions.filter(q => user[q] === key[q]).length;
    return { domain: d.domain, right, total: d.questions.length, percent: d.questions.length ? +(right / d.questions.length * 100).toFixed(2) : 0 };
  });
  const percent = totalQuestions ? +(totalRight / totalQuestions * 100).toFixed(2) : 0;
  const minDomain = domainScores.reduce((m, d) => Math.min(m, d.percent), 100);
  return {
    totalRight,
    totalQuestions,
    percent,
    misses: misses.sort((a,b)=>a.q-b.q),
    domainScores,
    gateMockA: percent >= 75,
    gateMockB: percent >= 80 && minDomain >= 70,
    minDomainPercent: minDomain,
  };
}

function main() {
  const [answersPath, userPath] = process.argv.slice(2);
  if (!answersPath || !userPath) {
    console.error("Usage: npx tsx work/score.ts <answers.md> <my-answers.md>");
    process.exit(2);
  }
  const result = score(readFileSync(answersPath, "utf8"), readFileSync(userPath, "utf8"));
  console.log(JSON.stringify(result, null, 2));
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("score.ts")) {
  // only run when executed directly
  try { main(); } catch (e) { /* imported as module */ }
}
