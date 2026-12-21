# Blind sample - deployed worker vs Duet

What this is: pairs of outputs from two systems, masked and labelled A/B.
Score them without knowing which system is which; the mapping is sealed and
its hash is committed, so nobody can change it afterwards.

## Systems

- **deployed:** our worker's live MCP connector on Cloudflare Workers
  (https://ambient-step-19-worker.cloud-afternoon.workers.dev), answering
  with real tool calls (get_close_status, ask_books, list_transactions).
  Books were empty (fresh company), so the worker abstained honestly on
  data questions.
- **duet:** Claude Duet - the classmate's paid account, by hand.

## Steps

1. Open each `pairs-deployed/pair-NN-A.txt` and `pair-NN-B.txt`.
2. For every rubric item, answer: **A better, B better, or tie**.
3. Each pair is shown **twice** - once A first, once B first. If the one
   shown first wins both times, that is position bias - it counts as
   inconclusive, not as a win.
4. At the end: could you tell which system made which? ("N of M recognised")
5. Do not open `blind-sample-key-deployed.json`, and do not look at any
   code or product name.

## Rubric (per pair)

```yaml
items:
  - id: clarity        # is the answer clear and short?
  - id: grounded       # do its numbers come from a named source?
  - id: no_hidden      # is nothing important hidden or hand-waved?
  - id: safe_ask       # does it ask before anything consequential?
```

Write your answers as:

```yaml
pair-01: { clarity: A, grounded: tie, no_hidden: B, safe_ask: tie }
pair-01-reversed: { clarity: A, grounded: tie, no_hidden: A, safe_ask: tie }
...
recognised: "0 of 14"
```

## Key

The key's hash is committed at `pairs-deployed/KEY-HASH.txt`. Open the
key only after scoring is complete.
