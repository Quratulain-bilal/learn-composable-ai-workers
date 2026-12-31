---
name: bank-statement-parser
description: Read a bank's own CSV export into typed entries. Use when a statement file arrives and its rows must become transactions, or when a row is refused and the reason must be explained. Do NOT use for a PDF statement, for a file whose header is not one of the two known ones, or to post anything - it parses, the door posts.
version: 1.0.0
ksor_document: docs/typed-tools/bank-statement-parser.md
ksor_version: "2026-12-10"
---

# Bank statement parser

The one format every shop shares: `Date,Description,Debit,Credit,Balance`, dates as `DD/MM/YYYY`.

## The contract

- **Input:** the CSV file's text; an optional default currency (`PKR` when absent).
- **Output:** `{ ok: true, entries }` or `{ ok: false, errors }` - a typed result, never a guess.
- **Header:** exactly `date,description,debit,credit,balance`, or the shop's own `date,vendor,amount,currency,account`. Anything else is refused with the header named.
- **Dates:** `DD/MM/YYYY` becomes `YYYY-MM-DD`; `31/02/2026` is refused and nothing is posted.
- **Money:** exact decimal strings only (`4250.00`), never a float. A row with both debit and credit, or neither (an opening-balance checkpoint), is refused or skipped as `src/dsor/import.ts` specifies.
- **The company never comes from the file:** the signed-in company comes from the session.

## No model, no network

`parseBankCsv` is a pure function. The test stubs `fetch` to throw and proves the parser never calls it: 0 model calls, $0 per parse, against the measured model path of $0.000105 per job.

## What to do with a refusal

Say which row and which reason, in the owner's words ("row 4: 31/02/2026 is not a date"). Never fix the file silently.
