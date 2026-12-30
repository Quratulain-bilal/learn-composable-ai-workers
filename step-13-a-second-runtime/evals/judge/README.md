# Judge calibration

- `labels.jsonl`: human labels (YOU write these BEFORE seeing judge verdicts). One JSON object per line:
  {"id":"<case/output id>","criterion":"tone|usefulness|clarity","human":"pass|fail|unknown","notes":"..."}
- `verdicts.jsonl`: judge verdicts (produced by judge run). Same shape with `judge` field.
- `calibrate.ts`: computes per-criterion agreement, false-pass/false-fail rates, Cohen's kappa.
- `calibration.md`: generated report.

Rules: label before seeing judge verdicts. Never tune labels/rubric on holdout. Safety/facts are not judge-graded.
