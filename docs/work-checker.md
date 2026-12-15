# The work-checker skill: check a step before you commit it

The **work-checker** is one of the bootcamp's two skills (in [`skills/work-checker/`](../skills/work-checker/), with a zip for the chat tab in [`skills/`](../skills/)). It comes with your fork, in `.claude/skills/` for Claude Code and `.agents/skills/` for Codex, and you check it works in [Step 00](../step-00-readiness-check/README.md#build-it-with-claude), instruction 2. Then, before you commit a step, you ask for a check in that step's session:

```text
Use the work-checker skill to check my step 8 before I commit.
```

Once the step has deployed its Workers and their URLs are at the top of the step's `NOTES.md`, the same prompt also opens them. To check only that, for example right after a deploy, ask:

```text
Use the work-checker skill to check that my step 8 Workers answer, and that my worker's MCP endpoint refuses anyone who hasn't signed in.
```

## What it does

It works in two halves, kept apart:

1. **Code checks the rules** (`scripts/check.py`, no AI inside, so the same folder always gives the same report). It finds:
   - **missing files and run evidence**: `PROMPTS.md`, `run.md` and `trace.png` in every step from 1 to 21, and every file the step's submission checklist names (`INVENTORY.md`, `src/contracts/runtime-port.ts`, `src/intake/receive.ts`, `CHOICE.md`, `commerce/`, `handover/RUNBOOK.md`, `field/OUTCOME-CONTRACT.yaml` and so on). A founders-only file is reported as optional;
   - **the eval suites**: every suite the checklist's **Evals** line names has case files in `evals/cases/<suite>/`, and from step 11 the floors are in `evals/floors.yaml`;
   - **gaps in `NOTES.md`**: your route and hours, this step's Worker URLs, the runtime, provider and model (both runtimes from step 13), a Decisions table with your design call marked **Me**, the defence link at steps 9, 14 and 19, the three reflection lines ([the layout](notes-template.md)). A missing practice record is only a reminder: the questions aren't graded;
   - **the design call, committed first**: a commit for it (`step-08: design call`) that changes `NOTES.md` and holds no code, with the code committed after it ([Design calls](design-calls.md));
   - **secrets**: API keys, connection strings with a password, private keys, and files that must never be committed (`.env`, `.dev.vars`, `node_modules/`, `.wrangler/`, `.cloudflare/`, `dist/`, `traces/`). A key in a git-ignored `.dev.vars` that was never committed is in the right place, and it says so;
   - **the rails and the stack** from `AGENTS.md`: **only `src/runtime/<adapter>/` imports a runtime or harness, and only `src/models/` calls a model** (reported in steps 1 to 11, while your worker isn't split yet, and failures from step 12, when you build the ports), a budget on every run, no tool that takes a company or user ID, no data kept in a Worker's memory, `ARCHITECTURE.md` and an architecture check that guards `src/runtime/` and `src/models/`, `cloudflare.config.ts` and no Wrangler, every Worker named `bricks-step-NN-…` with no earlier step's name left, Zod 4, the step's scripts, forced row-level security, no `BYPASSRLS` and `set_config`, with a cross-tenant suite wherever the checklist names it; **the reference day's frozen answer key**, the same as in the step before (a new case goes beside it, never an edit); and **synthetic data only**: every email address in the fixtures, `field/`, `handover/`, `run.md` and `RESULTS.md` on a reserved domain (`example.com`, `example.org`, `.test`);
   - **whether it runs**: in your step's session it runs `npm run typecheck`, `npm test`, `npm run evals` (from recorded answers, so it spends nothing) and the architecture check, and reports what passed and what failed. It never makes a live model call, opens a browser or a sandbox, calls a partner or makes a payment: live runs are yours, inside the budget you approved;
   - **whether what you deployed answers, and is safe from a stranger**: it opens each of this step's Worker URLs from `NOTES.md`, and if your worker serves an MCP endpoint, calls it without signing in. It must refuse the call (401) and refuse a made-up token; a worker that answers a stranger is a cross-tenant leak. It never signs in and never sends a key;
   - **in step 22**: your `work/` files, and that no mock question was copied into any of them.
2. **Claude reviews what code can't judge**: each item of the step's submission checklist against your files, whether the code builds the choice you recorded in your design call, whether every rule that governs lives outside the runtime, whether every action goes through `authorize` and the door, whether events are deduplicated before any model call, whether an approval is signed evidence bound to the revision Nadia saw, whether a partner's or a page's text is treated as data, whether the same suites pass on both runtimes, and whether your cross-tenant tests and evals really test what they claim. Every lead comes with a quote, the file and the line. Claude never judges your design call or suggests which option to pick.

It saves the code's report unedited as `step-check.md` in the step's folder (with a seal, so an edit shows), and Claude's review beside it as `step-check-review.md`. In the chat you get four short parts: **Passed**, **To look into**, **Your decisions** and **Ready to commit**. Commit the two files with the step if you like; they help a grader see what you checked.

## What it doesn't do

- **It doesn't fix your work.** It points to the file and the line; you write the prompt for the fix in your step's session.
- **It doesn't grade.** Only the rubric in [SUBMITTING, section 9](../SUBMITTING.md#9-how-each-step-is-graded) and the grader do. "Ready to commit" means it found nothing blocking, not that the step will pass.
- **It isn't proof.** A rule that holds in the code is not a worker that is safe. Your own suites, your cross-tenant suite acting as Crescent Sweets, and your architecture check are the proof; the checker only makes sure they are there and passing.
- **It never commits, tags, pushes, deploys or spends.** You do those yourself, as always.

## Where to run it

| Where | What it can check |
| --- | --- |
| Your step's session in the Code tab of Claude Desktop (the usual place) | Everything, including the typecheck, tests, evals, git, the design-call commit and tags. Run `npm install` in the step first if you haven't |
| Codex or OpenCode, in your fork | The same; Codex finds the skill in `.agents/skills/` |
| The chat tab, with files attached | Files, notes, secrets and rules only: no tests, evals, git or tags. Upload `skills/work-checker-skill.zip` in **Settings → Capabilities** first. Use it only when you can't open your fork |

The first time in a conversation it runs its own self-test (75 planted mistakes, each caught); if the self-test fails, don't trust the report.
