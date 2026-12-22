# Typed tool spec: bank statement parser

**Status:** built, tested, no model call; registered as the worker tool `import_bank_statement` (reviewer/owner roles, governed door, duplicate rows asked about). **Date:** 2026-12-10. **Requested by:** the founder, after the experience records (step 43) showed the same activity repeated: making sense of the bank's own CSV export.

## The repeated activity

Every pilot's records arrive as the bank's export: `Date,Description,Debit,Credit,Balance`, dates as `DD/MM/YYYY`. Before this tool, each new file was a job for the model (or for the founder). It is the one format every shop shares.

## The contract

- **Input:** the CSV file's text; an optional default currency (`PKR` when absent).
- **Output:** `{ ok: true, entries }` or `{ ok: false, errors }` — a typed result, never a guess.
- **Header:** exactly `date,description,debit,credit,balance`, or the shop's own `date,vendor,amount,currency,account`. Anything else is refused with the header named.
- **Dates:** `DD/MM/YYYY` → `YYYY-MM-DD`; `31/02/2026` is refused, nothing posted.
- **Money:** exact decimal strings only (`4250.00`), never a float; a row with both debit and credit, or neither (an opening-balance checkpoint), is refused or skipped as specified in `src/dsor/import.ts`.
- **The company never comes from the file** — the signed-in company comes from the session, as everywhere.

## No model, no network

`parseBankCsv` is a pure function. `test/learning/typed-tool.test.ts` stubs `global.fetch` to throw and proves the parser never calls it: **0 model calls, $0.000000 per parse**, against the measured model path of **$0.000105 per job** (15 held-out jobs, total $0.001571 — `venture/toolkit/tiny-worker/eval-report.md`).

## Golden set

The parser's golden set is the recorded fixtures in `test/dsor/import.test.ts`: the pilot's original December 2026 statement (8 transactions posted, opening-balance row skipped), the malformed-date and both-debit-and-credit refusals (zero writes), and the exact-decimal checks. They run key-free in Vitest. There is no Promptfoo case for this tool and none is invented: a model judge would measure nothing about a function that calls no model.

## Known gap (stated, not hidden)

Every bank-export row's amount is stored under `debit` (`src/dsor/import.ts`, line 108), so the statement's Debit/Credit **direction** is lost at the transaction level; cash answers today sum entries as a "slice model" (`src/tools/ask-books.ts`), not a signed balance. This is step 26's frozen, tested behaviour. Making balances direction-aware belongs to the step that changes the balance math — not to this tool's first release. Owners' trust rule stands: "ek baar bhi galat cash bataya to mera bharosa khatam" — so that change needs its own tests before any customer sees it.

## How it becomes part of a release

A release manifest lists typed tools by name (`typedTools: ["parseBankCsv"]`). The canary (about one assignment in ten) runs new releases per company; the budget's stop rules decide whether dreaming proposes anything at all. The founder approves each release; the model never does.
