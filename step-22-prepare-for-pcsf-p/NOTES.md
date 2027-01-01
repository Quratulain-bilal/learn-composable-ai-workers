# NOTES - Step 22

Route: On my own
Hours: in class 0 · at home 4 · total 4

## Status
- Mock A: completed (see `work/sittings.md`). Score 68/70 (97.14%), 88 minutes, closed-book.
- Mock B: completed 2027-01-02 (>=2 day gap after Mock A satisfied). Scored 70/70 (100%) via local scorer (`work/mock-b-score.json`, from `mock-b/my_answer.md`).

## Domain scores (Mock A)
- Total recorded in `work/sittings.md`: 68/70 (97.14%); full per-domain breakdown was not logged for Mock A (only the 2 missed questions in Domain 4.3 and Domain 6.5 are logged in `work/missed-a.md`). Mock B domain breakdown not exported/provided; user reported all correct.

## Miss causes (Mock A)
- Q55 (Domain 4.3): confused worker identity/budget enforcement; picked inbox-sharing option. Lesson: worker needs own principal/address and budget enforced in code.
- Q68 (Domain 6.5): treated browser allow-list as making actions safe; missed that every submit still goes through authorize+approval.

## Artifacts
- `work/objectives.md` - 38 objectives mapped to fork evidence.
- `work/revision.md` - weak objectives + explanations written without AI.
- `work/score.ts` + `work/score.test.ts` - local scorer (`npx tsx work/score.ts <answers.md> <my-answers.md>`).
- `work/sittings.md`, `work/missed-a.md`, `work/booking.md`.

## Honest note
- Mock B scored locally with repo scorer (`npx tsx work/score.ts mock-b/answers.md mock-b/my_answer.md`) on 2027-01-02. Score output saved to `work/mock-b-score.json`.

## Reflection

- What I learned: Mapping all 38 PCSF-P objectives back to real code and evidence in my fork made the boundary rules concrete — especially that a worker needs its own principal and code-enforced budget (Domain 4.3), and that a browser allow-list only restricts destinations while every submit still requires `authorize` plus a revision-bound approval (Domain 6.5).
- What was hard, and how I got past it: Spotting subtle traps under timed closed-book conditions (like Q55 and Q68 in Mock A) where an option sounds operationally convenient but weakens a code rail; writing my own miss causes and revision explanations without AI helped lock in the exact mechanism behind each rule.
- What I will learn next on my own: After sitting Mock B on or after 2027-01-02 (respecting the required spacing gap), I will review any remaining weak domains, finalize the booking decision in `work/booking.md`, and keep drilling real-world failure modes before the PCSF-P exam.
