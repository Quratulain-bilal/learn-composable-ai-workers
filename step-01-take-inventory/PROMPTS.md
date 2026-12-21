# Step 01 prompts

The prompts I used for this step, in the order I used them, written from the brief
(`step-01-take-inventory/README.md`, work items 1 to 6). Each one is followed by a
line on what I had to rewrite and why.

---

**1. The plan first**

> Read AGENTS.md and step-01-take-inventory/README.md. Before you copy anything,
> list the plan: what you will copy from ../learn-ambient-ai-workers/step-19-run-it-anywhere-then-decide/,
> what you will skip (README.md, NOTES.md, node_modules, .cloudflare, .wrangler,
> dist, traces, .dev.vars, .env), and every deployed resource you will rename to
> bricks-step-01-<part>. Don't copy yet.

*Rewritten:* my first version said "copy the worker" straight away, and it
overwrote the step's own README. I rewrote it as "list the plan first, don't copy
yet" - the brief says exactly that, and it is why the README survived the second
time.

---

**2. The copy, with the rules**

> Copy it now with those rules: skip the listed files, rename every deployed
> resource to bricks-step-01-<part> (Workers, queue, Workflows, Durable Object
> namespaces), set compatibilityDate to today in UTC (2026-12-20) in
> wrangler.jsonc and both cloudflare.config.ts files. Keep package.json and
> package-lock.json in sync with the renames.

*Rewritten:* the first attempt renamed only `wrangler.jsonc`. The work-checker
then still saw Part II names in `package.json` and `package-lock.json`, so I
rewrote it to say "keep package.json and package-lock.json in sync".

---

**3. Prove the baseline before changing anything**

> Run npm ci, npm run typecheck and npm test in step-01-take-inventory and show
> me the counts. Nothing changes in this step until the reference day passes.

*Not rewritten.* The baseline was 1215 passed, 3 skipped, same as Part II.

---

**4. The inventory**

> After reading docs/worker-bricks.md and book lessons 4.1 and 32.1, draft
> INVENTORY.md: one row per file or folder with its brick, "clean" or "leaks",
> and for each leak the quoted line, its kind (one of the six) and the step that
> will fix it. Then every runtime, harness and model-provider package with the
> exact version pinned, and the wake table. Don't fix any leak.

*Rewritten:* the first draft was too coarse - it marked whole folders like
`src/models/` clean without opening them. I rewrote it to add "open the code
behind each row" and to require the quoted line for every leak, which is how the
`@openai/agents-openai` import at `src/models/openai-compatible.ts:1` was found.

---

**5. The wake table**

> Follow the reference day's five events (07:30, 08:00, 08:01, 08:15, 08:30)
> through the code: for each, what woke the worker, and where the pending
> decision lived until Nadia answered. Cite the file and line.

*Rewritten:* my first version asked only "what wakes the worker". The brief
wants the *state* too - which is the point of the table - so I added "where the
pending decision lived", and that is how the `DutyRunDO` alarm (`"wait"` in DO
storage) showed up as a leak.

---

**6. The architecture check**

> Write scripts/check-architecture.sh from my boundary rules: report every import
> of a runtime package outside src/runtime/ and every model call outside src/models/.
> Put the logic in a .ts the tests can import. Report only in this step (exit 0);
> add a --fail flag for step 12. Run it and reconcile its counts with INVENTORY.md.

*Rewritten twice:* (a) the first version counted one line twice (once as a
runtime import and once as a model call) and made the existing test expect 2 hits
instead of 1 - I rewrote it to count each line once, runtime first. (b) it matched
its own explanatory comment text as a leak; I rewrote it to skip its own file.
Also: the existing `test/scripts/check-architecture.test.ts` expects
`findViolations` to return strings, so the new version keeps that shape.

---

**7. CI**

> Add it to CI at the fork root: .github/workflows/architecture.yml, running
> step-01-take-inventory/scripts/check-architecture.sh with
> working-directory: step-01-take-inventory, plus typecheck and tests.

*Not rewritten.*

---

**8. Ledger Desk's answer**

> Answer Ledger Desk in NOTES.md in five sentences, for a non-technical reader:
> what you would keep, what you would rewrite, whether payroll day would survive
> a runtime change today, and roughly how much work it is.

*Rewritten:* my first version listed file paths. A shop owner can't use those, so
I rewrote it to say the same thing in words ("the waiting approval is kept in the
runtime's Durable Object") and moved the paths into the inventory.

---

**9. Deploy and record**

> Deploy bricks-step-01-worker with cf deploy, check /healthz and /mcp, and put
> the URL and the results in NOTES.md. Say plainly what is not deployed.

*Rewritten:* the first check said "404 on /healthz, deploy failed". A minute
later the same URL returned 200 - it was edge propagation, not a failure. I
rewrote the check to retry and to report the 401 on /mcp as the expected result,
not an error.
