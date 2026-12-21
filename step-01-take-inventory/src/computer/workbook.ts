/**
 * The workbook check (step 14): the script's output is untrusted until the
 * Worker re-parses it and checks it against the records. Every sourced row's
 * amount is re-read from its source document by the Worker's own reader -
 * a row citing a real source with a wrong amount is refused even when the
 * totals still add up (offsetting errors). Totals are checked after the rows.
 * Formulas are only the script's own fixed ones; every other cell is a typed
 * string, and a workbook carries no external links or data connections.
 */

export interface Cell {
  readonly ref: string;
  readonly value: string | number;
  readonly type: "string" | "number" | "formula";
  /** Where a row's number came from, when it came from a document. */
  readonly sourceId?: string;
  /** The exact location - a table cell or a line id. "PDF page 3" is too vague. */
  readonly sourceLocation?: string;
  readonly formulaName?: string;
}

export interface Workbook {
  readonly sheet: string;
  readonly cells: readonly Cell[];
  /** External hyperlinks, data connections - anything that leaves the file. */
  readonly externalLinks: readonly string[];
}

/** The only formulas the script itself writes (fixed in code). */
export const SCRIPT_FORMULAS: ReadonlySet<string> = new Set(["SUM"]);

export type WorkbookCheck =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: string };

/** Cells starting like this can be read as a formula by a spreadsheet. */
export function looksLikeFormula(text: string): boolean {
  // After any leading whitespace, including tab and carriage return.
  return /^[\s\u0009\u000d]*[=+\-@\t\r]/.test(text);
}

/**
 * The Worker's own reader is deliberately small and separate from the
 * script's parser: if both shared a parser, a parser bug would agree with
 * itself. This one reads one exact location and nothing else.
 */
export type SourceReader = (sourceId: string, location: string) => number | null;

export function checkWorkbook(input: {
  workbook: Workbook;
  /** Totals the books (records) say, by cell ref. */
  booksTotals: Readonly<Record<string, number>>;
  sourceReader: SourceReader;
  /** The hash the output claims; the Worker's registry value. */
  claimedScriptHash: string;
  workerScriptHash: string;
}): WorkbookCheck {
  const { workbook } = input;

  if (input.claimedScriptHash !== input.workerScriptHash) {
    return { ok: false, reason: `script_hash_mismatch: the output claims ${input.claimedScriptHash}` };
  }
  if (workbook.externalLinks.length > 0) {
    return { ok: false, reason: "external_link: a workbook never leaves its own file" };
  }

  // Rows first: every sourced amount against its source, by the Worker's reader.
  for (const cell of workbook.cells) {
    if (cell.sourceId !== undefined) {
      if (cell.sourceLocation === undefined || !/^(table|line|cell):\S/.test(cell.sourceLocation.trim())) {
        return { ok: false, reason: `vague_source: ${cell.ref} cites ${cell.sourceId} without an exact location` };
      }
      const fromSource = input.sourceReader(cell.sourceId, cell.sourceLocation);
      if (fromSource === null) {
        return { ok: false, reason: `unknown_source: ${cell.ref} cites ${cell.sourceId} ${cell.sourceLocation}` };
      }
      const amount = typeof cell.value === "number" ? cell.value : Number(cell.value);
      if (Number.isNaN(amount) || amount !== fromSource) {
        return {
          ok: false,
          reason: `row_amount_mismatch: ${cell.ref} says ${String(cell.value)}, ${cell.sourceId} ${cell.sourceLocation} says ${fromSource}`,
        };
      }
      if (cell.type === "formula") {
        return { ok: false, reason: `sourced_formula: ${cell.ref} is a formula but came from a document` };
      }
    } else if (cell.type === "string" && looksLikeFormula(String(cell.value))) {
      return { ok: false, reason: `formula_like_text: ${cell.ref} was not neutralized` };
    } else if (cell.type === "formula") {
      if (cell.formulaName === undefined || !SCRIPT_FORMULAS.has(cell.formulaName)) {
        return { ok: false, reason: `unknown_formula: ${cell.ref} (${cell.formulaName ?? "?"}) is not the script's` };
      }
    }
  }

  // Totals after the rows, against the books.
  for (const cell of workbook.cells) {
    const total = input.booksTotals[cell.ref];
    if (total === undefined) continue;
    if (Number(cell.value) !== total) {
      return { ok: false, reason: `total_mismatch: ${cell.ref} says ${String(cell.value)}, the books say ${total}` };
    }
  }

  return { ok: true };
}
