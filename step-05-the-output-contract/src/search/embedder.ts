/**
 * Embedders (step 32).
 *
 * An embedding turns text into a list of numbers that places similar
 * meanings close together. Production uses `bge-m3` on Workers AI (1,024
 * dimensions); tests and CI use `TestEmbedder`, a deterministic stand-in
 * with a small synonym table, so no key is needed in the build.
 */

export interface Embedder {
  readonly dimensions: number;
  embed(texts: string[]): Promise<number[][]>;
}

/** Small domain synonym groups: a stand-in for a real model's meaning. */
const SYNONYM_GROUPS: string[][] = [
  ["phone", "mobile", "cell", "wifi", "internet"],
  ["van", "vehicle", "car", "truck", "transport"],
  ["refund", "return", "reversal"],
  ["rent", "lease", "premises"],
  ["salary", "wages", "pay", "helper"],
  ["bill", "invoice", "receipt", "utility"],
  ["travel", "trip", "tour", "flight"],
  ["electricity", "power", "utility", "electric"],
  ["furniture", "asset", "desk", "chair", "equipment"],
  ["unpaid", "debt", "default", "overdue", "receivable"],
  ["stock", "inventory", "goods", "items"],
  ["discount", "markdown", "reduced"],
  ["sell", "sold", "sale", "sales"],
  ["drawings", "withdrawal", "personal", "owner"],
  ["premium", "increase", "price", "higher"],
  ["deductible", "claim", "expense", "business", "cost"],
  ["solar", "panel", "energy", "renewable"],
];

const GROUP_OF = new Map<string, string[]>();
for (const group of SYNONYM_GROUPS) for (const w of group) GROUP_OF.set(w, group);

/** Tiny stemmer so "move"/"moving", "expense"/"expenses" meet in tests. */
export function stem(w: string): string {
  if (w.length > 5 && w.endsWith("ing")) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith("ed")) return w.slice(0, -2);
  if (w.length > 4 && w.endsWith("es")) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  return w;
}

/** Lowercase word tokens, stemmed and expanded with their synonym group. */
export function tokenize(text: string): string[] {
  const words = text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  const out: string[] = [];
  for (const raw of words) {
    const w = stem(raw);
    out.push(w);
    // "moving" and "move" meet: keep the e-form of an -ing word too.
    if (raw.endsWith("ing") && raw.length > 5) out.push(stem(raw.slice(0, -3) + "e"));
    const group = GROUP_OF.get(raw) ?? GROUP_OF.get(w);
    if (group) out.push(...group.map(stem));
  }
  return out;
}

function fnv1a(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

function normalize(vec: number[]): number[] {
  let sum = 0;
  for (const v of vec) sum += v * v;
  const len = Math.sqrt(sum) || 1;
  return vec.map((v) => v / len);
}

/** Deterministic hashed bag of words + bigrams. Same text, same vector. */
export class TestEmbedder implements Embedder {
  readonly dimensions = 1024;

  async embed(texts: string[]): Promise<number[][]> {
    return texts.map((text) => {
      const vec = new Array<number>(this.dimensions).fill(0);
      const toks = tokenize(text);
      for (const t of toks) { const i = fnv1a(t) % this.dimensions; vec[i] = (vec[i] ?? 0) + 1; }
      for (let i = 1; i < toks.length; i += 1) {
        const j = fnv1a(toks[i - 1] + "_" + toks[i]) % this.dimensions;
        vec[j] = (vec[j] ?? 0) + 0.5;
      }
      return normalize(vec);
    });
  }
}

interface WorkersAi {
  run(model: string, input: { text: string[] }): Promise<{ data: number[][] }>;
}

/** Real embeddings: `bge-m3` on Workers AI through the AI binding. */
export class WorkersAiEmbedder implements Embedder {
  readonly dimensions = 1024;
  constructor(private readonly ai: WorkersAi) {}

  async embed(texts: string[]): Promise<number[][]> {
    const result = await this.ai.run("@cf/baai/bge-m3", { text: texts });
    return result.data;
  }
}

export function cosine(a: number[], b: number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i += 1) {
    dot += a[i]! * b[i]!;
    na += a[i]! * a[i]!;
    nb += b[i]! * b[i]!;
  }
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}




