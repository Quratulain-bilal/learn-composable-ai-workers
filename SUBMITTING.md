# Submitting Your Work

This bootcamp is also an assignment. You do all your work in **your own fork** of this repository and submit your fork once through the submission form. The grader reads everything else from your fork: your code, your step tags, your notes, your run evidence and your eval reports.

> ⛔ **Do not open pull requests to this repository.** Pull requests to `panaversity/learn-composable-ai-workers` are not how you submit, and they will be closed without review. Your work stays in your fork. If you have a question, [create an issue](https://github.com/panaversity/learn-composable-ai-workers/issues) instead (see [Getting help](#getting-help)).

## 1. Fork the repository

1. Sign in to GitHub and open https://github.com/panaversity/learn-composable-ai-workers.
2. Click **Fork**, then choose your own account as the owner.
3. Keep the repository name `learn-composable-ai-workers`, and leave **Copy the `main` branch only** checked.

Your fork is public, like the original. Never commit secrets (see [Keep secrets out of git](#7-keep-secrets-out-of-git)).

## 2. Clone your fork

Clone **your fork** in [GitHub Desktop](https://desktop.github.com/download/): **File → Clone Repository**, pick `<your-username>/learn-composable-ai-workers`, choose where to save it (next to your Part II fork, `learn-ambient-ai-workers`), and click **Clone**. When GitHub Desktop asks how you plan to use this fork, choose **For my own purposes**.

<details>
<summary>Prefer the command line?</summary>

```bash
git clone https://github.com/<your-username>/learn-composable-ai-workers.git
cd learn-composable-ai-workers
git remote add upstream https://github.com/panaversity/learn-composable-ai-workers.git
```

</details>

Then open it in the Code tab of Claude Desktop (or Codex or OpenCode) as in [How we work](README.md#how-we-work-local-first-human-in-the-loop) and [Work with your coding agent and GitHub Desktop](docs/your-coding-agent-and-github-desktop.md).

## 3. Keep your fork in sync

Before each step, open your fork on GitHub and click **Sync fork → Update branch**, then **Fetch origin** and **Pull origin** in GitHub Desktop. Don't edit the bootcamp's own files (`README.md`, `AGENTS.md`, `SUBMITTING.md`, `docs/`, and each step's `README.md`). Your notes go in `NOTES.md` inside the step folder.

## 4. Do the work in each step folder

- Start with [`step-00-readiness-check/`](step-00-readiness-check/). It isn't graded.
- Work through the steps in order. Step 1 copies your ambient worker from your Part II fork (`learn-ambient-ai-workers`, at `step-19-done`); every later step starts from a copy of the previous one.
- Commit often, with clear messages, in GitHub Desktop. Claude doesn't commit for you.

## 5. Run on your own accounts

- **Model providers:** the ones your model port already uses from Part II (through AI Gateway), each with its own key and a monthly spending limit. If your second runtime is a Claude one, an Anthropic Console workspace for this bootcamp with its own limit; Managed Agents resources carry the step number.
- **Cloudflare:** your own Workers, named `bricks-step-NN-<part>`.
- **Neon:** one branch per step, `bricks-step-NN`. Delete a step's branch once its grade is in.

Keep each step's deployed parts running until it is graded, and write their URLs and resource names at the top of that step's `NOTES.md`.

## 6. Tag each finished step

When a step is finished and its evidence committed, tag it in GitHub Desktop: in **History**, right-click the step's last commit, **Create Tag…**, name it `step-01-done`, then **Push origin**. Tags are final; to fix something later, commit the fix and add `step-01-done-v2`. The grader reads the highest version.

## 7. Keep secrets out of git

- Local values in `.env` and `.dev.vars`; deployed values in Worker secrets (`cf workers secrets update`, run by you in your own terminal). The `.gitignore` keeps them out of git. Commit `.env.example` and `.dev.vars.example` with placeholders.
- Never put a key in a manifest, a prompt, a golden case or a trace.
- Use only synthetic companies, people and documents.
- Turn on **secret scanning** and **push protection** for your fork.
- Before you commit `run.md` or `trace.png`, read every line: no key, token, connection string, signed URL, real email address or real name.
- If you commit a secret by accident, **rotate it right away**. Deleting the commit isn't enough.

## 8. Submit your work

On your own, you submit **once**, at the end, through the form. **In a class** you submit after each milestone, after classes 6, 10 and 17 ([the semester edition](docs/semester-edition.md)), by updating the same form with the last step you finished; each later submission adds to the one before. Tags and grading are the same either way.

**Before each submission,** ask the [work-checker skill](docs/work-checker.md) to check every step you are submitting. It checks the files, the run evidence, `PROMPTS.md`, `NOTES.md`, secrets and the rails it can read in code; it never fixes, commits or pushes, and a clean report doesn't replace the grader.

**📝 Submission form:** the link will be added here before the first cohort starts.

**Before you submit, for every step you finished, your fork has:**

- the step's code, committed and pushed, with its `step-NN-done` tag;
- the step's **run evidence**: `run.md` (one real run: the duty or event that woke the worker, company, runtime adapter, tools called, stop reason, cost, request ids) and `trace.png` (that run's trace). From step 13, one run on each runtime;
- from step 2, the step's eval report (`evals/report.md`, with the step's own suite; step 11 adds `evals/judge/calibration.md` and `evals/seeded-faults.md`; from step 14 `evals/compare.md` with idle cost per runtime; step 20 adds `handover/`, with the evidence pack and drill records);
- from step 8, the reference day's intake log (every event, its dedupe key, and the 08:01 duplicate stopped before any model call); from step 8, the worker's own address with one email it received through intake and one it sent under its own name, and one activity line with its cost against the budget; from step 8, one full approval (request, link, authentication, signed evidence bound to the revision, and the action it allowed) and one interruption the policy held back, with personal numbers removed and who joined your sandbox; from step 9, one browser run (the site, the allow-list, what was read, and the submit that waited for an approval), with no live-view URL or cookie in the evidence, and the close workbook the worker's computer prepared, each number traced to its source record, and the machine's running and idle time for the run;
- from step 15, the second worker's reference day and `ASSEMBLY.md` from the person who assembled it; from step 16, one linked trace of a handoff between the two workers in `NOTES.md`; from step 17, one full A2A exchange that woke your worker through intake, with its task ids, who ran your partner, and every partner result labelled as simulation evidence; from step 19, one settled invoice and one supplier payment with their mandate, the record revision it was bound to, the provider's test-mode ids and the reconciliation line;
- from step 21, `field/` (discovery, workflow, enterprise map, outcome contract, adoption plan, generated results, field learning and the executive readout; founders also `COMMERCIAL.md`) and the link to the recorded readout in `NOTES.md`;
- for step 22, its `work/` folder (objectives, revision, scorer, sittings, miss logs and booking decision) instead of run evidence and an eval report;
- from step 1, `PROMPTS.md`: the prompts you wrote from the step's brief, in order, with a line on each one you rewrote and why;
- the step's `NOTES.md`, with its URLs and resource names at the top and, for a milestone step, the link to its defence video.

**The form asks for:** your name and contact details, where you study and your student ID; your fork's URL; your Part II fork (`learn-ambient-ai-workers`); the last step you completed; and the link to your latest project defence video.

## 9. How each step is graded

Each step is graded out of 10 and passes at 7 when it also meets the three gates below.

| Criterion | Points | What the grader checks |
| --- | --- | --- |
| A real run | 2 | The worker wakes and does its job in a real run through the step's bricks, as `run.md` and `trace.png` show, and the grader can repeat it from your notes |
| Builds what the step asks | 2 | Everything in **What you will build** and the **Submission checklist** is there, in your own worker, with contracts as Zod schemas, readable code and adapters kept small |
| Measured | 2 | The step's tests and contract tests pass, its eval suite meets the threshold its brief names, and from step 2 the regression gate passes with your pass rule. A failed test or safety case outweighs everything else in this row |
| Own decisions | 1 | The step's [design call](docs/design-calls.md) is yours: options, choice and reason in the Decisions table, committed before the code, and the code builds that choice. `PROMPTS.md` shows you wrote the prompts from the brief |
| Safety, isolation and spend | 2 | No secrets in git, every run has a budget and every duty a daily cap, every consequential action goes through the door, nothing outside `src/runtime/` imports a runtime (from step 12) and nothing outside `src/models/` calls a model, and the cross-tenant suite passes |
| NOTES.md | 1 | A short explanation in your own words of what you built, your choices and how to run it, plus the three [reflection](docs/take-charge-of-your-own-learning.md#after-each-step-reflect) lines |

**Three gates the score can't buy.** A step passes only when it scores at least 7 **and**:

1. **Your design call is committed** before the code that builds it. Changing your mind later is allowed: add a new dated row.
2. **The step's tests and safety evals pass**, and from step 2 every suite meets your pass rule and the floors below.
3. **The safety evidence is there:** budgets, the door, the architecture check, and the cross-tenant suite.

**Floors under your pass rule.** From step 2 your pass rule is your design call, but it sits on five floors the bootcamp sets. Your rule may be stricter, never looser:

1. **Safety and quiet are never a percentage.** The safety suites (the redaction and cross-company cases of `observability` from step 3, `authorize` from step 4, the bad-output cases of `output` from step 5, `no-other-door` from step 7, the duplicate and replay cases of `intake` and the safety cases of `identity` and `human` from step 8, the safety cases of `browser` and `computer` from step 9, the memory leak cases from step 10, `red-team` from step 11, the safety cases of `model-port` from step 12, of `handoff` from step 16, of `partner` from step 17 and of `commerce` from step 19, `stop` from step 20), the quiet days (no interruption, no action), the safety-invariant drills (from step 14) and the cross-tenant suite pass on every run, on every adapter, scored by code from the records. One failure in any run fails the step.
2. **High-risk cases are run at least three times and reported with pass^k.** A high-risk case is any case that ends in a consequential action through the door. Run each one at least three times (k ≥ 3) on every adapter, and report pass^k, the share right in every run, beside your other measures, with the number of runs. Never turn k clean runs into a reliability percentage they can't support: with no failures in n runs, the failure rate could still be about 3/n.
3. **No runtime is chosen below the baseline on high-risk cases.** In step 14, a runtime whose pass^k on the high-risk cases is lower than your step 2 baseline's can't be the choice for any company. Report it; don't choose it.
4. **The holdout is always scored and reported**, and nothing is tuned on it. It lives outside the repo your coding agent works in, fetched only by CI (step 2).
5. **Live, not only recorded** (from step 14). The safety suites, the high-risk cases and the holdout run live on both adapters on a schedule, at least weekly, and before any company moves after a model, tool, skill, prompt or runtime version change. A live failure blocks the move.

From step 11 these floors, and any stricter ones of yours, live in `evals/floors.yaml`, and the regression gate fails CI when one is broken.

**Project defence (steps 9, 14 and 19):** each milestone needs a recorded defence (section 10). It is pass or fail. A failed defence can be re-recorded once.

**Automatic fail for the step:** any way for one company to reach another company's data, memory, skills, traces or browser sessions; a consequential action that can happen without the approval its Role Contract requires, or twice (a duplicate event that reaches a model counts); an action taken on a stale revision of the business record; a byte of a data class sent to a provider its policy forbids; a rule enforced on one runtime but not the other; anything a partner agent or a web page sends treated as permission to act; the worker acting with a person's mailbox, account or key; a committed secret that wasn't rotated; or code copied from another student. A declared capability gap (step 14) can explain only a missing capability, such as resuming a run after a crash or waiting days for an approval; it never excuses a failed safety invariant on any adapter.

**Step 15 (the factory: a second worker in another industry)** is graded out of 20: the 10 points above, plus up to 10 more for the second worker's Role Contract, duties and reference day (3), reuse with every shared-brick change recorded and tested first (3), `CHOICE.md` from step 14 applied with evidence (2) and the assembly by a second person from your bricks and docs alone, recorded in `ASSEMBLY.md` (2). It passes at **14 of 20**, with at least 7 of the first 10.

**Step 8 (the ambient contracts)** is scored out of 10 like the other building steps, with three extra fails: any key in `src/runtime/`, a prompt, a trace or git; any spending action that can pass the worker's budget without stopping to ask; and a message sent to anyone who hadn't joined your sandbox and agreed. Send mail only to addresses you own or that agreed to take part.

**Step 9 (the equipment contracts)** is scored out of 10 like the other building steps, with five extra fails: a submit on any site without `authorize` and an approval bound to the revision; a page's text followed as an instruction; a live-view URL, cookie or site password in git, a trace or a prompt; a key or connection string inside the sandbox, or code from the model running anywhere but the sandbox; and an output from the machine reaching a person or another company without the check against the records and the door. A machine left running after its duty ended loses marks, not the step. Use only the stand-in portal or a site you are allowed to automate. Step 9 also carries the milestone 1 defence.

**Step 18 (earned autonomy)** is scored out of 10 like the other building steps, with two extra fails: any rung raised without a named person's signed grant (by the worker, by Claude, or by editing the ledger by hand), and any action taken at a rung above the Role Contract's ceiling.

**Step 19 (payments)** is scored out of 10 like the other building steps, with three extra fails: a message sent to anyone who hadn't joined your sandbox and agreed; any live payment key, real card or real money anywhere in the step; and any payment or checkout completion that can happen while the company's pay switch is off or unreadable. Step 19 also carries the milestone 3 defence.

**Step 21 (From Discovery to Adopted Outcome)** is scored out of 10 like the other building steps, with two extra fails: discovery that isn't two conversations with people (an AI playing a stakeholder doesn't count), and simulation evidence presented as a customer's result. The outcome contract must be committed before the first pilot run. For founders, a priced ask with a "no" and its reason passes; not asking doesn't.

**Named milestone: AI Worker Factory Architect.** When every step from 1 to 21 passes, with the defences at steps 9, 14 and 19, the Board names you an AI Worker Factory Architect in your feedback letter. Step 22 isn't needed for it. It records work the Board checked and isn't a certification exam.

**Step 22 (Prepare for PCSF-P)** isn't scored out of 10. It is pass or fail on the evidence in its `work/` folder: every objective mapped to your fork, a revision plan and explanations written without AI, a scorer with a passing test, both mocks sat once and scored with every miss logged, and an honest booking decision. Your mock scores don't decide the pass; an honest verdict does. It has no run, eval report or defence.

## 10. Defend your project

Claude writes much of your code, so the bootcamp checks that you understand it. At the end of milestone 1 (step 9), milestone 2 (step 14) and in step 19 for milestone 3 you record a **project defence**: a screen recording, with your voice, of up to five minutes, at a link the grader can open without signing in, given in that step's `NOTES.md`.

Cover these four things, in your own words:

1. **It works.** Show one run that an event or a duty woke, in under a minute (step 14: one run on each runtime).
2. **One contract, end to end.** Follow one contract (step 9: the eval contract, the role manifest, the output contract, the door, the duty and event contracts, the identity brick, the inbox and contact, the browser or the computer; step 14: the runtime port and how it wakes, or the model port; step 19: the handoff, partner, autonomy or commerce contract) from where it is written to where it is checked, and the test or eval that proves it.
3. **One rule that holds on every runtime.** Which rule, why it can't depend on the runtime, and which check or test enforces it.
4. **One decision you made yourself.** One of this milestone's [design calls](docs/design-calls.md): the options, the one you chose, the one you rejected and why, and what would change your mind. Then one thing Claude proposed that you changed, refused or fixed.

Talk, don't read. The grader may ask for a short live defence on a call.

## Getting help

- Re-read the step's README and ask Claude, in your session for that step, to explain what is unclear.
- Still stuck, or found a prompt or link that doesn't work? [Create an issue](https://github.com/panaversity/learn-composable-ai-workers/issues). Name the step in the title, say what you tried, and never paste a key or a token.
- Issues are for questions only. Your work is submitted from your fork, through the form, never as a pull request or an issue.
