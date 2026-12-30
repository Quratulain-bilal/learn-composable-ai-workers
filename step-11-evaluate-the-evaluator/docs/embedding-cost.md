# The cost of embedding a customer's documents

Embeddings are cheap but not free. `bge-m3` on Workers AI bills per input token,
with a daily free allowance (see [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)).
The exact rate changes, so check the pricing page before quoting a customer.

## How to estimate

1. Count the tokens: roughly 1 token per 4 characters of English text.
2. Multiply by the number of passages you (re-)embed: a 20-page policy is about
   40,000 characters, about 10,000 tokens.
3. One question also embeds, at a few dozen tokens per search - negligible.
4. Re-ingest is idempotent: an unchanged document is skipped, so you pay once.

## A typical customer

A small shop with an expense policy and a folder of accountant rulings: tens of
thousands of tokens, embedded once - well inside the daily free allowance. A
large customer with hundreds of documents pays for the excess at the published
rate; the exact figure goes into the step 36 numbers (`venture/docs/metrics.md`)
using the real rate at that time, not a remembered number.

## Keeping it low

- Ingest only when the document changes (content hash), never on every chat.
- Split into passages before embedding; embed nothing twice.
- The expert's rules are embedded once per publish, not per company.
