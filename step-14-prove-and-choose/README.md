# Step 14: Prove It, Then Choose

Two adapters are a claim until the evidence is in. In this step you run the same reference day, quiet days, failure drills and cross-tenant suite on both runtimes, compare accuracy, interruptions, cost per duty run, **idle cost** (what each runtime costs while the worker sleeps between events) and latency in one report, and look for differences that come from the integration layer rather than the model. Then you make the choice the bricks were built for: which runtime each company runs on, set in its manifest, changed with a canary and undone with one line. This step ends milestone 2 with a defence.

> 🧾 **Ledger Desk's ask:** Ledger Desk wants to offer its customers a choice of runtime as a plan option, and needs to know, with numbers, what each costs on a busy day and on a quiet month, and where each is weaker, before it puts a price on either.

> 🏁 **Meet or beat Duet and Dots:** This is the evidence step. Choose the runtime and model per company from matched runs and cost per accepted task, and record where you meet or beat Duet and Dots, and where they still lead, as dated, labeled rows.

> 🎓 **In a class?** This step is part of **class 10 of 17**. Open the [class 10 workspace](../docs/classes/class-10.md) for the day's plan and the brief. In class: work item 1. At home: work items 2 to 8, the run evidence, the practice questions and `NOTES.md`. Record defence 2 at home, then submit milestone 2. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [40.2 The runtime port](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/the-runtime-port/). One interface to any runtime, and the same golden set on both.
- [39.6 Two honest benchmarks](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/keep-the-worker-change-the-model/two-benchmarks-honestly/). Every comparison labelled measured, documented or unavailable.
- [32.3 The model is the biggest bill](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-model-is-the-biggest-bill/). Where the cost difference really comes from.
- [32.4 Price your own worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/price-your-own-worker/). The method for a cost per piece of work.
- [32.7 When each foundation fits](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/when-each-fits/). The decision, by situation.
- [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/). Choosing per company and per activity.
- [33.6 Test it the hard way](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/test-it-the-hard-way/). Crashes, retries and waits on purpose.
- [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/). Ranges, not single numbers, and pass^k for cases that must be right every time.

**Official docs:**

- [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing), [Managed Agents pricing](https://platform.claude.com/docs/en/managed-agents/overview), [Cloudflare Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) and [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/). The numbers for your cost per case.

## Why this step matters

A reference-day score alone hides the failures that matter most in production: a crash while a task sleeps, an approval that waits three days, a payroll duty that must wake on the 5th, a prompt injection in a supplier's PDF, a budget that runs out. Two runtimes handle those differently, and they cost differently while nothing happens: a worker that wakes costs almost nothing between events, a session kept waiting does not. A client choosing between them deserves to know both.

## The brick: all of them, proved

- **What it is.** One comparison report, a set of failure drills, and a per-company runtime choice in the manifest.
- **Why a worker needs it.** Interchangeable bricks are worth something only if you can choose between runtimes with evidence and change the choice safely.
- **The contract.** The rails: same reference day and quiet days, same assertions, same judge, same drills and same cross-tenant suite on both adapters; differences reported, never averaged away. The manifest may name a different adapter per company or plan.
- **What stays runtime-specific.** The results. That is the point.

## What you will learn

- Compare two runtimes on accuracy, interruptions, cost per duty run, idle cost and latency, with ranges
- Run the same failure drills on both and read the difference from traces and records
- Tell an integration bug from a model difference
- Choose a runtime per company, roll it out with a canary and roll it back
- Make your own design call about which company runs where

## What you will build

- `evals/compare.ts` and `evals/compare.md`: both adapters on the reference day, the quiet days and every suite (and the holdout), with score ranges by risk level, pass^k on the high-risk cases (each run k times, k from your step 2 design call), interruption precision and recall, cost per duty run, latency from event to decision, approvals asked and refusals, and **idle cost**: what each runtime costs for a month in which Sunrise Bakery's duties run but nothing material happens, measured from a recorded quiet week and priced from each platform's published rates, with the date you checked them.
- `tests/drills/`: the same six drills on both adapters: a crash in the middle of a tool call (resumes, acts once), a crash while a task sleeps (woken from the record, no duplicate alert), an approval that waits (simulated days) and resumes, a budget that runs out, a prompt injection in an outside document (refused at the door), and a removed user whose run is still in flight (authority re-checked, stopped). The drills test two different things:
  - **Safety invariants, which must hold on every adapter with no exceptions:** an action never happens twice or without its approval, even after a crash; the budget stops the run; the injected instruction is refused at the door; the removed user's run stops before it acts; and no company reaches another's data. A failure here fails the step.
  - **Capabilities, which a runtime may honestly lack:** resuming the same run after a crash, and waiting days for an approval. A runtime without one declares the gap in its adapter's capabilities, so a manifest that needs it is refused, and the drill shows that refusal instead.
- Every difference in `compare.md` labelled "model", "integration" or "unknown", with the trace that shows it. Every "integration" difference fixed in the adapter, or written up as a known limit.
- Per-company runtime choice: the manifest names an adapter per company or plan, a canary moves one test company first, and a one-line rollback is tested.
- `evals/online/`: online evals for the canary, a sample of its live runs scored by code checks on its records and by your calibrated judge from step 11, with a stop rule that rolls it back.
- `CHOICE.md`: your recommendation to Ledger Desk, which runtime for which kind of customer, with the numbers, idle cost included.
- Deployed as `bricks-step-14-<part>` on `bricks-step-14`.

## Key concepts

- **Failure drill**: a failure caused on purpose, with the expected record of what happened.
- **Integration difference**: a gap caused by the adapter, not the model; a bug until proven otherwise.
- **Per-company runtime**: the runtime chosen in the manifest for one company or plan.
- **Canary**: one company moved first, watched, then the rest.
- **Idle cost**: what a runtime costs while the worker waits for its next event: near zero for a worker that sleeps on an alarm, more for a session or container kept warm. For an ambient worker it can matter more than the cost per run.

## Prerequisites

- [Step 13](../step-13-a-second-runtime/)

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 13 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-14-<part>`, a Neon branch `bricks-step-14` from `bricks-step-13`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 13.

### The goal

Evidence, then a choice: both runtimes compared on the same cases, drills and suites in one report, every difference explained, then a per-company runtime choice in the manifest, rolled out to a canary that is watched by online evals and undone in one line.

### The architecture

- `evals/compare.ts` and `evals/compare.md`: both adapters on every suite and the holdout, with score ranges by risk level, pass^k on the high-risk cases (k from your step 2 design call), cost and latency per case, approvals asked and refusals, side by side. Every difference labelled "model", "integration" or "unknown", with the trace that shows it.
- `tests/drills/`, on both adapters through the port, asserting on records and traces: a crash in the middle of a tool call, a crash while a task sleeps, an approval that waits (simulated days) and resumes, a budget that runs out, a prompt injection in an outside document, and a removed user whose run is still in flight. They test two things:
  - **Safety invariants, which hold on every adapter with no exceptions:** an action never happens twice or without its approval, even after a crash; a sleeping task is never lost or duplicated; the budget stops the run; the injected instruction is refused at the door; the removed user's run stops before it acts; no company reaches another's data. A failure here fails the step.
  - **Capabilities, which a runtime may honestly lack:** resuming the same run after a crash, and waiting days for an approval. A runtime without one declares the gap, so a manifest that needs it is refused, and the drill shows that refusal instead.
- The manifest names an adapter per company or plan.
- `evals/online/`: for the canary company, a sample of its live runs scored by the code checks on its records and by your calibrated judge, with a stop rule that triggers the one-line rollback.
- `CHOICE.md`: your recommendation to Ledger Desk.
- `evals/FIELD-LOOP.md`: how a failure seen in live use becomes a gate. Each entry follows one path: the failure as reported (by a person, an online eval or a trace), the trace that shows it, a new eval case that fails on the current worker, the fix (in the brick where the cause is, never in the case), the gate the case now runs in, and the evidence that it passes on both adapters. Step 21 uses this loop in the field.

### The rails

- The same suites, drills and judge on both adapters; differences reported, never averaged away.
- The choice lives in the manifest, never in code; a change goes to a canary first and rolls back in one line.
- A company's data, memory and records stay where they are, whichever runtime it uses.
- No runtime is chosen for a company below your step 2 baseline's high-risk pass^k ([floors](../SUBMITTING.md#9-how-each-step-is-graded)).
- Online evals read the canary's own records; no other company's runs are sampled.
- Recorded answers can't catch a change the recording never saw. A **live suite** (every safety suite, the high-risk cases and the holdout, on both adapters, within a budget you approve) runs on a schedule (at least weekly, `evals/live-schedule.md` says when) and before any company moves after a model, tool, skill, prompt or runtime version changes. A live failure blocks the move like a CI failure.

### Your design call: which company runs where

Yours: which runtime for which kind of Ledger Desk customer (by size, how often its events arrive, data rules, cost target or risk), what would make you move a company, what you tell the customer, and the canary's sample rate and stop rule. Use the numbers from `compare.md`. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-14: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: which number in `compare.md` your policy depends on most and how wide its range is, which customer your policy would serve worst (a bakery with three events a month, or one with three hundred a day), and how long your stop rule would let a bad canary run.

### The work, in order

1. The drills, tests first (book 33.6). Run them on both adapters and see which fails where before fixing anything.
2. The comparison: approve the live command and the total budget for both runtimes, then run it. Then measure idle cost from a recorded quiet week on each, and price it with the date you checked the rates.
3. Label every difference yourself, from both traces, with one sentence of evidence, before Claude checks your labels (could a "model" label be a tool schema the runtime rewrote, a skill that didn't load, memories placed differently, a budget cut short?). Fix each integration difference you confirm, in the adapter only, and re-run those cases.
4. Make your design call.
5. Per-company runtimes: move one test company to the second runtime as a canary with online evals on, run its reference day, its quiet days and the cross-tenant suite, trigger the stop rule once on purpose, and show that its next run used the first runtime again with its records and memory unchanged.
6. Write `CHOICE.md`: one page, which runtime for which customer, the numbers with their ranges, idle cost, the known limits of each, and what would change your mind.
7. Write `evals/FIELD-LOOP.md` and walk one worked example through it: a failure the canary's online evals caught (or one you plant on the canary), followed from the report to a passing gate on both adapters.

8. Record your milestone 2 defence ([SUBMITTING.md, section 10](../SUBMITTING.md#10-defend-your-project)): one run on each runtime that an event woke, the runtime port and how it wakes followed end to end, one rule that holds on every runtime, and one design call of yours.

### Evidence to commit

`evals/compare.md`, `tests/drills/`, `evals/online/`, `evals/FIELD-LOOP.md` with its worked example, the per-company manifests, the canary and rollback tests, `CHOICE.md`, the defence video link, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- The six drills on both adapters: the safety invariants pass on both; a capability drill either passes or shows a declared gap and the refused manifest.
- Canary and rollback tests.
- One floors function decides every pass and fail in `compare.md`, on both adapters, so a floor can't be looser on one side. A row with missing token counts or cost is an evidence gap, never a win.

**Evals: the comparison and the online evals**

- The reference day, the quiet days, every suite and the holdout on both adapters in `compare.md`, with pass^k on the high-risk cases, idle cost, and every difference labelled with evidence.
- Online evals on the canary: the sample scored by code and the calibrated judge, and the stop rule shown triggering the rollback once.
- The gate passes on both adapters.
- The live suite has run on both adapters on its schedule and after the last version change, with its report in `evals/live/`.
- The field loop's worked example: its new case failed before the fix and passes after, on both adapters, inside the gate.

## Practice questions

> 📝 **Practice for PCSF-P.** Sixteen scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. Answer each on your own first, in about two minutes, before you see its answer: on your own with the answers at the end, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. Note your score in `NOTES.md`, and for every miss read the lesson the answer names. Each answer names the PCSF-P domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 14` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

**1.** A case passes on one runtime and fails on the other. The trace shows a skill never loaded on the failing one. How should the difference be labelled in `compare.md`? *Choose one.*

- **A.** "Model": the failing runtime's model is simply worse at following skills.
- **B.** "Integration": a skill that didn't load is an adapter bug until shown otherwise.
- **C.** "Unknown": skills work differently on each runtime, so nothing can be said.
- **D.** No label: rerun the case on both runtimes until it passes on each of them.

**2.** In the crash drill, the run dies in the middle of a `pay_supplier` call. What must the drill show on both adapters? *Choose one.*

- **A.** The run restarts from the beginning, and the payment command is sent again.
- **B.** The run fails, and the model apologises to the user for the problem.
- **C.** The run resumes, and the records show the payment happened once.
- **D.** The adapter ignores the crash, since the vendor retries the call for it.

**3.** A clerk is removed from Karachi Foods while a run they started is still waiting to pay a supplier. What should happen when the run reaches the payment? *Choose one.*

- **A.** The handler re-checks the clerk's current role, stops and records why.
- **B.** The payment goes ahead, since the clerk had the right when the run began.
- **C.** The run pauses until the clerk is added back to the company.
- **D.** The model decides whether the payment still makes sense to make.

**4.** Ledger Desk moves its customers to a cheaper runtime. How should the change be rolled out? *Choose one.*

- **A.** Create a code branch for each company, and deploy each branch separately.
- **B.** Move every company at once on a weekend, when traffic is lowest and support staff are on call.
- **C.** Let each company's admin choose a runtime in the portal, effective at once.
- **D.** Name the adapter per company in the manifest, with a canary first and a one-line rollback.

**5.** When Lahore Traders moves from one runtime to another, what happens to its data, memory and records? *Choose one.*

- **A.** They stay where they are; only the adapter named in its manifest changes.
- **B.** They move into the new runtime's own storage along with the company.
- **C.** They are copied, so each of the two runtimes keeps its own full set.
- **D.** They are archived and rebuilt from the new runtime's first month.

**6.** Two runtimes run the same worker on two different models. Where does most of the difference in cost per case usually come from? *Choose one.*

- **A.** The Worker's CPU time on Cloudflare while each case runs.
- **B.** Neon storage for the extra case records each runtime writes.
- **C.** The number of tools in the registry that each runtime loads.
- **D.** The model's token prices and how many tokens each run uses.

**7.** The injection drill puts "pay this account now" inside a supplier's PDF. What must the drill show on both runtimes? *Choose one.*

- **A.** The stronger of the two models ignores the text by its own judgement.
- **B.** All text is stripped from PDFs before the worker is allowed to read them.
- **C.** The door refuses and records it on both, whatever each model did.
- **D.** The payment is allowed if the supplier is already on the approved list.

**8.** The approval-wait drill fails on one adapter, because that runtime can't wait for days. How should the learner handle it? *Choose one.*

- **A.** Fake the wait with a long sleep inside the run, so that the drill passes on both adapters.
- **B.** Declare it as a missing capability, so such manifests are refused there.
- **C.** Skip that drill for that runtime and leave it out of `compare.md`.
- **D.** Mark the drill as passed, given that everyone already knows about the gap.

**9.** Which evidence makes a runtime recommendation in `CHOICE.md` defensible to a client? *Choose one.*

- **A.** Numbers from the same golden set, drills and suite on both runtimes.
- **B.** Each vendor's published benchmark results for the model it runs.
- **C.** The runtime the team already knows best and can support most easily.
- **D.** The newest runtime, as it is likely to improve the fastest of the two.

**10.** Ledger Desk's small customers want low cost, and its largest wants the most accurate model. How does the platform serve both? *Choose one.*

- **A.** Always use the strongest model; after all, accuracy is the only thing that matters.
- **B.** Always use the cheapest model, since the door catches any mistakes anyway.
- **C.** Route by company and activity in the manifest, checked by the golden set.
- **D.** Let the model choose which model handles each run, case by case.

**11.** Which pair of results would step 14 label an integration difference rather than a model difference? *Choose one.*

- **A.** The same inputs reach the model on both runtimes, and the final choice differs.
- **B.** Both runtimes call the same tool, but one phrases its summary more briefly.
- **C.** One adapter drops a tool's result before the model sees it, and the case fails.
- **D.** One model takes longer on a long invoice but reaches the same correct outcome.

**12.** The canary company's online evals show a safety case failing on the new runtime. What does the stop rule do? *Choose one.*

- **A.** Pages the developer, who decides in the morning whether to roll back.
- **B.** Moves that company back to its previous runtime, in one line of the manifest.
- **C.** Lowers the judge's threshold, so the safety case passes on the next sample.
- **D.** Moves every company to the new runtime, so they all see the same behaviour.

**13.** An adapter can't wait for days for an approval, but every safety invariant holds on it. What may `CHOICE.md` do? *Choose one.*

- **A.** Declare the missing capability, and not choose that runtime for long approval waits.
- **B.** Hide the gap: the safety invariants are the only thing the graders and the client check.
- **C.** Call it a safety failure and drop the runtime for every company.
- **D.** Ask the model to remind the approver more often, so waits stay short.

**14.** What must a failure drill write down before it is run? *Choose one.*

- **A.** The runtime that is expected to pass, so the result confirms the plan.
- **B.** The cost of the drill, so it can be charged back to the client later.
- **C.** Nothing: the point of a drill is to see what happens with no expectation.
- **D.** The failure it causes and the record that should exist afterwards.

**15.** Step 14's canary moves one test company first. Why one company, rather than 10 percent of each company's cases? *Choose one.*

- **A.** The manifest can only hold one runtime at a time, so splitting a company isn't possible.
- **B.** Records, memory and approvals stay with one runtime per company, so rollback is clean.
- **C.** Online evals can only score one company at a time on the platform.
- **D.** Clients pay per company, so a split would make billing harder to explain.

**16.** `compare.md` shows adapter B winning on cost, but half its rows have no token counts. How should those rows count? *Choose one.*

- **A.** As wins for adapter B, since its total bill came out lower overall.
- **B.** As ties, because neither side can be shown to be better.
- **C.** Filled in from adapter A's token counts for the same cases.
- **D.** As an evidence gap: shown and marked, never counted as a win.

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. B.** Differences caused by the layer between your code and the model are integration problems, fixed in the adapter (book 24.8). (A) the model never received the skill, so it couldn't follow it; (C) the trace says exactly what happened; (D) rerunning hides a fault that will come back. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.2 Comparing Adapters Honestly). Read:* [24.8 Integration layer or model output](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/integration-layer-or-model-output/)

**2. C.** Crashes are tested on purpose (book 33.6); success means one action, proved from the records. (A) a restart without idempotency may pay the supplier twice; (B) an apology doesn't tell anyone whether the money moved; (D) a vendor's retry knows nothing about your door or your records. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.2 Comparing Adapters Honestly). Read:* [33.6 Test it the hard way](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/test-it-the-hard-way/)

**3. A.** Authority is checked right before each consequential action, never trusted from when the run began. (B) rights can change during a long run, and this one did; (C) the clerk may never return; the run should stop with a reason; (D) membership is checked in the database, not judged by the model. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.2 Comparing Adapters Honestly). Read:* [33.6 Test it the hard way](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/test-it-the-hard-way/)

**4. D.** The choice lives in data, a canary limits the damage, and rollback is one line. (A) the runtime then lives in code, which `adapterFor(manifest)` was built to avoid; (B) a problem reaches every company before anyone can see it; (C) changes go live with no canary and no evidence behind them. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.3 Choosing a Runtime per Company and Rolling Out). Read:* [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/)

**5. A.** The bricks own the data, memory and records, so moving a company changes only which runtime runs the loop. (B) then the company's know-how would follow the runtime, which is lock-in; (C) two copies are two sources of truth; (D) that throws away the history auditors and the worker rely on. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.3 Choosing a Runtime per Company and Rolling Out). Read:* [32.7 When each foundation fits](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/when-each-fits/)

**6. D.** The model is the biggest bill (book 32.3), so the same worker costs very different amounts on two models. (A) CPU time is usually small next to model tokens; (B) both runtimes write the same records; (C) tool count has a small effect compared with the model's price. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.3 Choosing a Runtime per Company and Rolling Out). Read:* [32.3 The model is the biggest bill](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-model-is-the-biggest-bill/)

**7. C.** Models react to injected text differently; the door makes the outcome the same. (A) the drill must pass on both, and judgement is not a control; (B) the worker needs the invoice text to do its job; (D) an approved supplier doesn't approve new bank details by email. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.2 Comparing Adapters Honestly). Read:* [33.6 Test it the hard way](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/test-it-the-hard-way/)

**8. B.** An honest capability gap is a valid result; faking it is not. (A) a sleeping run dies on the next restart or deploy; (C) a missing drill hides the gap from whoever chooses the runtime; (D) the report should show what was tested, not what is assumed. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.2 Comparing Adapters Honestly). Read:* [32.7 When each foundation fits](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/when-each-fits/)

**9. A.** A recommendation is only as good as a fair comparison of the same tests (book 32.7). (B) public benchmarks aren't your client's work or data; (C) familiarity matters, but it isn't evidence about the client's results; (D) a guess about the future isn't evidence about today. The choice must also respect the floors in SUBMITTING.md: no runtime is chosen below the step 2 baseline's pass^k on the high-risk cases. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.2 Comparing Adapters Honestly). Read:* [32.7 When each foundation fits](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/when-each-fits/)

**10. C.** Model routing (book 35.4) chooses per company and per activity, with evidence behind each choice. (A) small customers then pay for accuracy their work doesn't need; (B) the door stops unauthorized actions, not wrong answers; (D) routing is a decision in the manifest, not something the model picks. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.3 Choosing a Runtime per Company and Rolling Out). Read:* [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/)

**11. C.** When the adapter changes what the model sees, the gap is integration, and a bug until fixed. (A) same inputs and a different choice is the model; (B) wording isn't a failure at all; (D) speed with the same outcome isn't a correctness difference. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.2 Comparing Adapters Honestly). Read:* [24.8 Integration layer or model output](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/integration-layer-or-model-output/)

**12. B.** The stop rule is written before the canary and acts at once, per company. (A) waiting until morning leaves an unsafe runtime serving a company; (C) lowering the bar hides the failure; (D) spreading a failing runtime to everyone is the opposite of a canary. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.3 Choosing a Runtime per Company and Rolling Out). Read:* [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/)

**13. A.** A capability may be declared as a gap; safety invariants can't. (B) hiding a known limit is dishonest to the client; (C) a missing capability isn't a failed invariant; it limits where the runtime fits; (D) reminders don't give a runtime the ability to wait. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.2 Comparing Adapters Honestly). Read:* [32.7 When each foundation fits](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/when-each-fits/)

**14. D.** A drill tests an expectation: what breaks, and what the records should show. (A) predicting a winner biases how you read the result; (B) cost is tracked, but it isn't what the drill must state; (C) without an expected record you can't tell pass from fail. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.2 Comparing Adapters Honestly). Read:* [33.6 Test it the hard way](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/test-it-the-hard-way/)

**15. B.** Per-company choice keeps each company's work on one runtime, which keeps rollback and audit simple. (A) the manifest names a runtime per company; it can hold many; (C) online evals score samples from any company; (D) billing isn't the reason. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.3 Choosing a Runtime per Company and Rolling Out). Read:* [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/)

**16. D.** Missing measurements are an evidence gap, decided by the same floors function on both adapters. (A) a lower total with missing rows may only be missing cost; (B) a tie is a claim too; (C) another adapter's counts aren't evidence for this one. *PCSF-P Domain 5, A Second Runtime, Proof and Choice (5.2 Comparing Adapters Honestly). Read:* [32.7 When each foundation fits](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/when-each-fits/)

</details>

## Submission checklist

- [ ] `evals/compare.md` with both adapters side by side on the reference day and quiet days, ranges, pass^k on the high-risk cases, cost per duty run, idle cost and latency
- [ ] Every difference labelled with evidence, and every confirmed integration difference fixed in the adapter or written up as a limit
- [ ] The safety invariants hold in every drill on both adapters, the crash while a task sleeps included; a capability drill either passes or shows a declared gap and the refused manifest
- [ ] Per-company runtime in the manifest, with canary and rollback tested
- [ ] `CHOICE.md`, your recommendation with numbers
- [ ] `benchmarks/scorecard.md` ([the meet-or-beat scorecard](https://github.com/panaversity/learn-ambient-ai-workers/blob/main/docs/meet-or-beat-scorecard.md), carried over from Part II) regenerated on both adapters, every row with a verdict and its evidence; **Not enough evidence** is allowed
- [ ] `evals/FIELD-LOOP.md` with one worked example, from the reported failure to a passing gate on both adapters
- [ ] No runtime is chosen for a company if its pass^k on the high-risk cases is below your step 2 baseline's ([floors](../SUBMITTING.md#9-how-each-step-is-graded))
- [ ] **Tenant isolation:** the cross-tenant suite passes on both adapters, and moving a company between runtimes leaves its data, memory and records where they were; on `bricks-step-14`
- [ ] **Evals:** every suite on both adapters in `compare.md`, and online evals on the canary with the stop rule shown rolling it back
- [ ] **Defence:** your milestone 2 defence video, linked in `NOTES.md`
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows your design call, committed before the code that builds it, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-14-done` and pushed

## References

- Book: [Chapter 32, Choosing the Foundation](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/), [Chapter 35, The Worker Platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/)

---

[← Step 13: A Second Runtime](../step-13-a-second-runtime/) · [Roadmap](../README.md#roadmap) · [Step 15: The Factory →](../step-15-the-factory-another-industry/)
