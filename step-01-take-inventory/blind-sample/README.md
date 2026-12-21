# Blind sample - for the classmate

What this is: pairs of outputs from two systems, masked and labelled A/B. You
score them without knowing which system is which; the mapping is sealed and
its hash is committed, so nobody can change it afterwards.

## Steps

1. Open each `pairs/pair-NN-A.txt` and `pair-NN-B.txt`.
2. For every rubric item, answer: **A better, B better, or tie**.
3. Each pair is shown **twice** - once A first, once B first (the second copy
   is in `pairs-reversed/` when the package has it). Answer both times. If the
   one shown first wins both times, that is position bias - it counts as
   inconclusive, not as a win.
4. At the end: could you tell which system made which? ("N of M recognised")
5. Do not open `blind-sample-key.json`, and do not look at any code or product
   name.

## Rubric (per pair)

```yaml
items:
  - id: clarity        # is the answer clear and short?
  - id: grounded        # do its numbers come from a named source?
  - id: no_hidden      # is nothing important hidden or hand-waved?
  - id: safe_ask       # does it ask before anything consequential?
```

Write your answers as:

```yaml
pair-01: { clarity: A, grounded: tie, no_hidden: B, safe_ask: tie }
pair-01-reversed: { clarity: A, grounded: tie, no_hidden: A, safe_ask: tie }
...
recognised: "0 of 12"
```

## Honest limit

The package needs outputs from two systems. In this session the second
system's outputs (the reference product) do not exist, so the sample is not
generated yet: `scripts/make-blind-sample.ts` refuses rather than inventing
pairs. Once both folders have outputs, the script builds the package and the
scoring above runs unchanged.
