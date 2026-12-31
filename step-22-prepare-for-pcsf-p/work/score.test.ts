import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { parseAnswerKey, parseDomains, parseUserAnswers, score } from "./score";

const answers = readFileSync(new URL("../mock-a/answers.md", import.meta.url), "utf8");

const key = parseAnswerKey(answers);
assert.equal(Object.keys(key).length, 70);
assert.equal(key[1], "A");
assert.equal(key[55], "B");
assert.equal(key[68], "D");

const domains = parseDomains(answers);
assert.equal(domains.length, 7);
assert.equal(domains.reduce((s,d)=>s+d.questions.length,0), 70);

const user = parseUserAnswers(`1. A\n2. A\n55. A\n68. A\n`);
assert.equal(user[1], "A");
assert.equal(user[55], "A");

// perfect except 55 and 68
const all = Object.entries(key).map(([q,a]) => `${q}. ${a}`).join("\n");
const almost = all.replace(/^55\. B$/m, "55. A").replace(/^68\. D$/m, "68. A");
const result = score(answers, almost);
assert.equal(result.totalRight, 68);
assert.equal(result.gateMockA, true);
assert.equal(result.misses.length, 2);
assert.deepEqual(result.misses.map(m=>m.q), [55,68]);
assert.equal(result.gateMockB, true); // 97% and min domain still >=70
console.log("score.test.ts PASS", JSON.stringify({total:result.totalRight, percent:result.percent, minDomain:result.minDomainPercent}));
