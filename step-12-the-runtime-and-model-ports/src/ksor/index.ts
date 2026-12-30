/**
 * KSoR — the expert's approved rules, the only source the worker trusts.
 *
 * Only documents `ksor build` admitted reach here: `status: stable` with a
 * `ksor.approval` by an authorised actor. A draft is never loaded. Each rule
 * keeps its document id and version so a decision can name what it relied on.
 *
 * The admitted set is generated into `admitted.ts` by `scripts/build-ksor.mjs`
 * from `venture/ksor/knowledge/rules/`. Claude never records an approval.
 */

export interface AdmittedRule {
  /** Stable id: the path without `.md`, e.g. `rules/month-close-method`. */
  id: string;
  title: string;
  description: string;
  /** Approval stamp from the frontmatter, e.g. `human:expert@2026-12-03`. */
  approvedBy: string;
  approvedAt: string;
  body: string;
}

import { ADMITTED_RULES } from "./admitted";
import { tokenize } from "../search/embedder";

/** Every admitted rule, newest approval first. Never contains a draft. */
export function listRules(): readonly AdmittedRule[] {
  return ADMITTED_RULES;
}

/** Look up one rule by its stable id. Returns undefined when not admitted. */
export function getRule(id: string): AdmittedRule | undefined {
  return ADMITTED_RULES.find((r) => r.id === id);
}

/**
 * The citation a decision records: `document@date`.
 * Returns "none" when no rule applies — never invents one.
 */
export function cite(rule: AdmittedRule | undefined): string {
  if (!rule) return "none";
  return `${rule.id}@${rule.approvedAt.slice(0, 10)}`;
}

/**
 * Find the rule that covers a vendor + description for categorisation.
 * A keyword match over admitted rules only; when nothing matches, the caller
 * must send it to the expert — this never guesses.
 */
export function findCategoryRule(vendor: string, description: string): AdmittedRule | undefined {
  const text = `${vendor} ${description}`.toLowerCase();
  const keywords: Record<string, string[]> = {
    "rules/personal-not-business-expense": ["grocery", "household", "personal", "family"],
    "rules/personal-mobile-not-expense": ["mobile", "wifi", "internet", "phone bill"],
    "rules/electricity-business-expense": ["electricity", "utility", "power bill"],
    "rules/helper-salary-expense": ["salary", "wage", "helper", "staff pay"],
    "rules/business-travel-expense": ["fuel", "travel", "vehicle", "petrol", "diesel"],
    "rules/rent-owned-vs-rented": ["rent", "lease"],
    "rules/stock-is-inventory": ["stock purchase", "inventory", "fabric purchase"],
    "rules/furniture-is-asset": ["furniture", "desk", "shelf", "chair"],
  };
  for (const [id, words] of Object.entries(keywords)) {
    if (words.some((w) => text.includes(w))) {
      return getRule(id);
    }
  }
  return undefined;
}

/**
 * Question words that carry no evidence a document answers: dropped from
 * the query before scoring, so "what", "is" and "our" never count as a
 * match against a rule that happens to contain them.
 */
const QUESTION_STOP = new Set([
  "a", "an", "the", "is", "are", "was", "were", "be", "been", "am",
  "do", "does", "did", "have", "has", "had",
  "what", "which", "who", "whom", "whose", "when", "where", "why", "how",
  "our", "we", "us", "my", "mine", "i", "me", "you", "your", "yours",
  "he", "she", "they", "them", "their", "this", "that", "these", "those",
  "can", "could", "will", "would", "shall", "should", "may", "might", "must",
  "of", "in", "on", "at", "to", "for", "from", "by", "with", "as", "if",
  "or", "and", "no", "any", "some", "all", "there", "here", "it", "its",
]);

export interface RuleMatch {
  rule: AdmittedRule;
  /** Content words of the question the rule covers, over all of them. */
  score: number;
  hits: number;
}

/**
 * Find the admitted rule a question is about, or null when none is close
 * enough for the tool to cite it. Content words only: stems and synonyms
 * from the search tokenizer, question words removed. A rule is cited only
 * when its title is about the question (at least one content word in the
 * title) and its text covers at least half the question's content words
 * and at least two of them (one when the question has a single content
 * word) - so "What is our VAT registration number?" does not cite an
 * unrelated rule that happens to say "number", and "How many employees
 * work in the shop?" does not cite the month-close rule whose body says
 * "no employees" and "the shop". Both found by the step 34 manual pass,
 * 2026-12-12.
 */
export function findRuleForQuestion(question: string): RuleMatch | null {
  const query = [
    ...new Set(tokenize(question)),
  ].filter((t) => !QUESTION_STOP.has(t) && t.length > 1);
  if (query.length === 0) return null;
  const minHits = query.length === 1 ? 1 : 2;
  let best: RuleMatch | null = null;
  for (const rule of ADMITTED_RULES) {
    const title = new Set(tokenize(rule.title));
    let titleHits = 0;
    for (const t of query) if (title.has(t)) titleHits += 1;
    if (titleHits === 0) continue;
    const text = new Set(tokenize(`${rule.title} ${rule.description} ${rule.body}`));
    let hits = 0;
    for (const t of query) if (text.has(t)) hits += 1;
    const score = hits / query.length;
    if (hits >= minHits && score >= 0.5 && (!best || score > best.score)) {
      best = { rule, score, hits };
    }
  }
  return best;
}
