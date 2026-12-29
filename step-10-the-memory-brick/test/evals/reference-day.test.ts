import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { bankTransactions, calendarList, documentsRead, mailSearch } from "../../sources/src/tools";

// The reference-day eval suite, scored by code from recorded answers.
// No model and no key run here: each recorded answer is checked against the
// sources at its simulated time, for its tenant.

const loaded = import.meta.glob("../../evals/cases/reference-day/*.yaml", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

type Case = {
  id: string;
  at: string;
  question: string;
  expectedNumbers: string[];
  expectedWords?: string[];
  sourcePrefixes: string[];
  recorded: string | null;
};

const suites = Object.values(loaded).map(
  (text) => parse(text) as { suite: string; tenant: string; cases: Case[] },
);
const suite = suites.find((s) => s.suite === "reference-day") ?? {
  suite: "reference-day",
  tenant: "",
  cases: [],
};

const SOURCE_ID = /\b(?:mail|bank|calendar|doc)\/[\w.\-\/]+/g;

function availableSourceIds(tenant: string, at: string): Set<string> {
  const ids = new Set<string>();
  for (const mail of mailSearch(tenant, at, { query: "" })) ids.add(mail.sourceId);
  for (const row of bankTransactions(tenant, at, {})) ids.add(row.sourceId);
  for (const entry of calendarList(tenant, at, {})) ids.add(entry.sourceId);
  for (const document of documentsRead(tenant, at, {})) ids.add(document.sourceId);
  return ids;
}

describe("reference-day evals (level 0)", () => {
  it("has at least eight level-0 cases", () => {
    expect(suite.cases.length).toBeGreaterThanOrEqual(8);
  });

  const available = availableSourceIds(suite.tenant, "2027-03-03T09:00:00+05:00");
  for (const testCase of suite.cases) {
    if (testCase.recorded === null) {
      it(`${testCase.id}: pending a live recording`, () => {
        // Written with its expected facts; runs once a real model answer is recorded.
        expect(testCase.expectedNumbers.length + (testCase.expectedWords?.length ?? 0)).toBeGreaterThan(0);
        console.log(`PENDING: ${testCase.id} (no recorded answer yet)`);
      });
      continue;
    }
    it(`${testCase.id}: every number traces to a cited source`, () => {
      const answer = testCase.recorded ?? "";
      for (const number of testCase.expectedNumbers) expect(answer, number).toContain(number);
      for (const word of testCase.expectedWords ?? []) {
        expect(answer.toLowerCase(), word).toContain(word.toLowerCase());
      }
      const cited = [...new Set(answer.match(SOURCE_ID) ?? [])];
      expect(cited.length, "an answer cites at least one source ID").toBeGreaterThan(0);
      const at = availableSourceIds(suite.tenant, testCase.at);
      for (const id of cited) {
        expect(at.has(id) || [...at].some((known) => id.startsWith(known)), `${id} is a source of this tenant at this time`).toBe(true);
      }
    });
  }
});
