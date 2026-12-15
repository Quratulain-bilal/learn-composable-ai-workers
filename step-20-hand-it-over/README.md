# Step 20: Hand It Over

The last mile. Your worker now sleeps until a duty or an event wakes it, runs on two runtimes chosen per company, hands work to a second worker made from the same bricks, works with a supplier's agent over A2A, reads a portal with its own browser, and pays against mandates. A client still won't buy it until three people say yes: their security reviewer, who asks how their data is kept and who can see it; their auditor, who asks how you know the worker is right; and their operations lead, who asks how *they* stop it at 2 a.m. without calling you, including the duties that would have woken it at 07:30. In this step you build what gets those three yeses: a **stop switch** that works on every adapter, an **evidence pack** generated from your repo, answers to a security and AI review that each point at evidence, a **runbook** proved by a drill, a **price** per accepted piece of work, and a **handover** that someone who didn't build the worker can run. This is the work a Forward Deployed Engineer does at the end of every engagement, and what a founder must do to sell to any company larger than their friends'.

> 🧾 **Ledger Desk's ask:** Roshan Bakers, a chain with three branches in Lahore, wants Ledger Desk's worker for all three. Its owner's IT person has sent a security and AI review, its outside auditor wants evidence of how the worker is checked, its own team must run and stop the worker after go-live (duties and all), and its finance lead wants a price per accepted month-end close. Ledger Desk asks you, as its FDE, to get the worker through the review and hand it over.

> 🏁 **Meet or beat Duet and Dots:** A buyer can't inspect inside Duet or Dots. You hand over a worker that the client's security, finance and operations people can each check and sign off, with every brick's contract and evidence in their hands.

> 🎓 **In a class?** This step is part of **class 16 of 17**. Open the [class 16 workspace](../docs/classes/class-16.md) for the day's plan and the brief. In class: work items 1 and 2. At home: work items 3 to 9, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [40.1 A worker made of bricks](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/a-worker-made-of-bricks/). What a brick and its studs are, and the worker's parts in four layers.
- [11.1 Stop, read the record, and check it worked](https://agentfactory.panaversity.org/managing-ai-workers/when-the-worker-goes-wrong/stop-first/). What the client's operator must do first, and what your runbook must make easy.
- [28.6 Fail closed](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/fail-closed/). Why a stopped worker must refuse, not guess, when it can't tell whether it may act.
- [35.7 Tenants, connectors and deletion](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/tenants-connectors-and-deletion/). Every store a company's data lives in, and deleting it everywhere with proof: the first page of any security review.
- [10.4 Before it leaves: who signs, and who can open it](https://agentfactory.panaversity.org/managing-ai-workers/governance-and-responsible-use/when-a-human-must-sign/) and [10.5 The first hour, the policy and the record](https://agentfactory.panaversity.org/managing-ai-workers/governance-and-responsible-use/organizational-policy/). What a client's governance asks of the worker, and the first hour of an incident.
- [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/). The unit cost and price of work sold by outcome.

**Official docs and frameworks** (read them as the client's reviewers will, not as a checklist to copy):

- [Standards, versions and maturity](../docs/standards-and-versions.md). The OWASP agentic and NIST AI RMF crosswalks you complete in `TRUST.md`.
- [The EU AI Act](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai) (European Commission). The risk categories a client in the EU will ask you to place the worker in. The 2026 Digital Omnibus moved the dates for high-risk systems (law firms such as [Orrick](https://www.orrick.com/en/Insights/2026/07/EU-AI-Act-Update-Digital-Omnibus-Finalizes-8-Compliance-Changes) report 2 December 2027 for Annex III systems); check the Commission's page for the dates in force when you do this step.
- [NIST AI Risk Management Framework](https://www.nist.gov/itl/ai-risk-management-framework). Govern, map, measure, manage: the words many US reviewers use.
- [ISO/IEC 42001](https://www.iso.org/standard/42001) and [AIUC-1](https://www.aiuc-1.com/). A management-system standard for a whole organization, and a standard for one agent in one deployment. Clients increasingly ask vendors about both; know what each would ask of you, and never claim one you don't hold.

## Why this step matters

Most AI projects that work in a demo never reach production, and the reason is rarely the model. It is a security review nobody could answer, an auditor nobody could satisfy, or a client team that was never able to run the thing without its builder. The bricks already hold the evidence: the eval reports, the traces, the floors, the architecture check, the cross-tenant suite. This step turns that evidence into the documents and controls a buyer needs, and proves that someone else can operate the worker. It is what turns a bootcamp project into a contract, for an FDE and for a founder.

## The brick: the handover pack

- **What it is.** The controls and documents around the bricks that let another company trust, run, stop and pay for the worker: the stop switch, the evidence pack, the review answers, the runbook, the price and the handover terms.
- **Why a worker needs it.** A worker the client can't stop, check or price is a worker they can't buy.
- **The contract.** Every claim in the pack points at evidence a script generated from the repo (a test, an eval report, a trace, a check), or says plainly that the answer is no. The stop switch is checked by `authorize` before every consequential action, so it holds on every adapter, and by intake before every wake, so a stopped worker isn't woken at all: its scheduled slots and incoming events are recorded, start no run, and wait for a person to decide what happens to them when it is started again.
- **What stays runtime-specific.** How fast a run in flight notices the stop: measured per adapter, never assumed.

## What you will learn

- Build a stop switch per company and per worker that holds on every runtime and pauses every duty and pending wake
- Turn eval reports, traces and checks into an evidence pack a script can rebuild
- Answer a security and AI review with evidence, and say no honestly
- Place a worker in a regulator's risk categories, as a reading for the client's lawyers to confirm
- Write a runbook and prove it with a drill and a handover test
- Price a worker by accepted outcome, and see what a drop in quality does to the margin
- Make your own design call on what you promise the client

## What you will build

- A **stop switch**: a per-company and per-worker flag outside the runtime, checked by `authorize` before every consequential action on every adapter, so a stopped worker starts nothing new and a run in flight stops at its next action. It is also read by intake (step 8): while a worker is stopped, its scheduled slots and events are recorded but wake nothing, open browser sessions are closed and no new one opens, and pending mandates and inbox items hold. When it is started again, nothing missed runs silently: the catch-up pass lists what was held, and a person decides what runs. It widens step 19's pay switch from money to every consequential action; the pay switch stays, and either one off stops a payment.
- The `stop` eval suite in `evals/cases/stop/`.
- `scripts/build-evidence-pack.ts` and the `handover/evidence/` it generates, with a CI check that every evidence link in `handover/` exists.
- `handover/TRUST.md` (the review answers), `handover/risk.md` (your risk reading), `handover/RUNBOOK.md` with two drills in `handover/drills/`, `handover/PRICE.md` and `handover/HANDOVER.md`.
- The worker deployed as `bricks-step-20-<part>` on Neon branch `bricks-step-20`, with the handover test passed by someone who didn't build it.

## Key concepts

- **Stop switch**: a flag outside the runtime that `authorize` checks before every consequential action and intake checks before every wake, so stopping a worker never depends on the runtime obeying, and a stopped worker isn't woken.
- **Held wake**: a scheduled slot or event that arrived while the worker was stopped; recorded, never run until a person decides.
- **Evidence pack**: the eval reports, check results, versions and traces a script copies out of the repo, so every claim in the handover can be traced and rebuilt.
- **Risk reading**: your placement of the worker in a regulator's categories, with your reasons, written for the client's lawyers to confirm rather than as legal advice.
- **Runbook**: the steps the client's operator follows to stop, roll back, investigate and recover, written so someone who didn't build the worker can follow them.
- **Game day**: a planned drill on a staging deployment, where a fault is planted and the team's time to stop it is measured.
- **Handover test**: someone who didn't build the worker runs the runbook alone; every place they get stuck is a fix.
- **Cost per accepted assignment**: what one accepted piece of work (here, an accepted month-end close) costs once rejected work and idle cost are counted (book 37.4, and step 14), the number a price per outcome rests on.

## Prerequisites

- [Step 19](../step-19-get-paid-and-pay-through-agents/)

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 19 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-20-<part>`, a Neon branch `bricks-step-20` from `bricks-step-19`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 19.

### The goal

A worker another company can buy and run: it passes their security and AI review on evidence, it can be stopped by their operator on any runtime, its price rests on measured cost per accepted piece of work, and someone who didn't build it has run it from the runbook alone.

### The architecture

- **The stop switch** lives with the other controls outside the runtime (beside the manifest's runtime choice, in the control plane your step 14 work set up), keyed by company and worker, and is read by `authorize` and by intake. No adapter reads it directly; nothing in `src/runtime/` changes for it.
- `evals/cases/stop/`: the stop suite, scored by code from the records.
- `scripts/build-evidence-pack.ts` writes `handover/evidence/` from the repo: the latest eval report for every suite on every adapter, `evals/floors.yaml`, the judge calibration, the seeded-faults result, `compare.md`, the architecture check and adapter diff check results, the pinned versions, and a hash of every manifest. The same commit always gives the same pack. `scripts/check-evidence-links.sh` fails CI when a link in `handover/` points at nothing.
- `handover/TRUST.md`: one section per review topic, each answer one or two sentences with its evidence link, then the OWASP agentic and NIST AI RMF crosswalks with your evidence links.
- `handover/risk.md`, `handover/RUNBOOK.md`, `handover/drills/`, `handover/PRICE.md` and `handover/HANDOVER.md`.

### The rails

- **Every claim has evidence, or it is a no.** No answer in `TRUST.md` without a link into `handover/evidence/`, a test or a trace. "No, and here is what we do instead" is a good answer; a claim you can't show is not.
- **Never claim a certification you don't hold.** Don't write "SOC 2 compliant", "ISO 42001 certified" or "AI Act compliant". Say what you do and show it.
- **Your risk reading is not legal advice.** Write your reasons, and say that the client's lawyers decide.
- **The stop switch is outside the runtime and fails closed.** If `authorize` can't read the switch, the worker stops.
- **Drills run on staging, with synthetic data.** Never on a deployment a real company uses.
- **The pack is safe to send.** No keys, tokens, connection strings, real names or another company's data in `handover/`. It is rebuilt by script, never edited by hand.

### Your design call: what you promise

Yours: the terms you offer the client. Decide at least these, with numbers: how fast an operator can stop the worker, how fast you answer an incident, how often the evals run and who reads them, who owns what after go-live (the client's team runs it and you support them, or you keep running it for them), and the price model (per accepted assignment, a monthly fee plus a per-outcome charge, or another you can defend). Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-20: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: which promise the client's lawyer would test first, which number you can't yet measure, and what happens to your margin if acceptance drops five points.

### The work, in order

1. Make your design call.
2. The stop suite first, run against the current worker so you see it fail; then the stop switch, until the suite passes on both adapters.
3. The evidence pack script and the link check, in CI.
4. `TRUST.md`, covering at least these topics: where each store keeps data and in which region; what wakes the worker (every duty, its schedule and the events it takes) and how each is paused; the model providers each duty may use, the ones it may never use, and the outbound request log that proves it (step 8's model port); the sites the worker's browser may visit and where its sign-ins are kept (step 9); which outside agents the worker talks to (step 17), what it shares with each, and how a partner is cut off; retention and deletion, with your deletion proof (book 35.7); tenant isolation; access, sign-in and keys; what is logged and traced, and who can read it; what the worker may do alone and what a person approves, and how an approval is proved (step 8); which people the worker messages and on which channels, with their consent (step 8); how payments are authorized, capped and reconciled, and that the provider is still in test mode until the client switches it (step 19); how quality is measured and how often; prompt injection and untrusted text; what happens when a model or runtime changes; incidents and how fast the client is told; and how the client leaves with their data. End it with the two crosswalks from [Standards, versions and maturity](../docs/standards-and-versions.md#crosswalk-owasp-top-10-for-agentic-applications-2026), the OWASP agentic risks and the NIST AI RMF functions, each evidence cell replaced by a link into your fork or an honest "not covered".
5. `risk.md`: your reading of where the worker sits in the EU AI Act's categories, and why (for example, whether it decides anything about a natural person's access to credit or a job), the obligations that reading would bring and when, and what would change it. Add the NIST AI RMF functions if the client is in the US.
6. `RUNBOOK.md` and two drills on staging, timed: a planted incident (for example, a supplier portal page that starts slipping past the browser suite's injection cases, caught by your online evals, at 02:00 on a night the worker is asleep) that the operator must stop by the runbook, and a deletion request for one company, answered with proof. Record the time to stop and every step that was unclear.
7. `PRICE.md`: cost per accepted close on the runtime each company runs, from your step 14 numbers (idle cost included) and online evals; your price; the contribution; and the margin if acceptance drops five points.
8. `HANDOVER.md`: the owner of each job after go-live, your service terms from the design call, what the client's team was shown, and how the client leaves. Then the handover test: someone who didn't build the worker (a classmate, or a stand-in you name) uses only the runbook to stop the worker for one company, roll it back, start it again and decide what happens to the held wakes, and find in a trace why a case failed. Fix the runbook wherever they got stuck, and run the test again.
9. Deploy as `bricks-step-20-<part>`.

### Evidence to commit

The stop switch and `evals/cases/stop/`, `scripts/build-evidence-pack.ts` and `handover/` (with the generated `evidence/`), the drill records with times, the handover test notes in `NOTES.md` (who ran it, where they got stuck, what you fixed), the live URLs, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- The stop switch: a stopped company or worker starts nothing, a run in flight stops before its next consequential action, a run waiting for approval doesn't act when approved after the stop, and the switch failing to load stops the worker. A queued handoff and an incoming A2A task for a stopped worker are not acted on. A scheduled slot and an event that arrive while it is stopped are recorded, wake nothing, and are listed for a person when it starts again. No browser session opens for a stopped worker. On both adapters.
- The evidence pack: two builds from the same commit are identical, and the link check fails on a planted broken link.
- Deletion: after a deletion request for one company, every store in your 35.7 data map holds nothing of that company, and the proof is generated by the test.
- The architecture check and adapter diff rules, unchanged.

**Evals: the stop suite**

- At least 11 cases in `evals/cases/stop/`: stop before a run starts, stop during a run before a consequential action, stop while waiting for approval, stop for one company while another keeps working, stop for one worker while the other keeps working, a switch that can't be read, a handoff already queued for a stopped worker (not acted on), a partner's A2A task arriving for a stopped worker (refused with a clear status), the 07:30 brief slot while stopped (held, no run), a bank event while stopped (held, no model span), and starting again after a stop (held wakes listed for a person, none run silently). Scored by code from the records, on both adapters, 100 percent on every run.
- Every earlier suite on both adapters through the gate, unchanged: handing over changes no behaviour. Both workers' online evals still run, and the incident drill shows the stop rule and the stop switch working together.

## Practice questions

> 📝 **Practice for PCSF-P.** Eighteen scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. Answer each on your own first, in about two minutes, before you see its answer: on your own with the answers at the end, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. Note your score in `NOTES.md`, and for every miss read the lesson the answer names. Each answer names the PCSF-P domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 20` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

**1.** A client wants to stop the bills worker for one subsidiary at once. Where should the stop switch be checked? *Choose one.*

- **A.** In each adapter's event loop, which sees every step the runtime takes.
- **B.** In `authorize`, before every consequential action, whatever the runtime.
- **C.** In the system prompt, as an instruction to stop when the flag is set.
- **D.** In the Cloudflare dashboard, by turning off the Worker for all companies.

**2.** The security review asks: "Is the service SOC 2 compliant?" The learner's company has no SOC 2 report. What should `TRUST.md` say? *Choose one.*

- **A.** "Compliant in practice": the controls match SOC 2's, so the claim is fair.
- **B.** Nothing; leave the question out of the answers, as it doesn't apply yet.
- **C.** No, then the controls in place, each one linked to its evidence.
- **D.** Yes, as long as the cloud provider underneath has its own SOC 2 report.

**3.** A learner's `TRUST.md` says "tenant data is isolated" with no link. What is the problem? *Choose one.*

- **A.** Nothing shows it; it needs a link to the cross-tenant suite's report.
- **B.** Nothing; a security reviewer expects short answers without links.
- **C.** The wording is too strong, and should be softened to "mostly isolated".
- **D.** Isolation belongs in `risk.md`, not in the security answers.

**4.** Why is the evidence pack built by a script rather than copied by hand? *Choose one.*

- **A.** So the client can't change the figures after it is sent to them.
- **B.** So Claude can update it whenever the model changes the answers.
- **C.** So it is smaller, as a script can leave out reports that failed.
- **D.** So every figure comes from the repo and the same commit rebuilds it.

**5.** A learner's collections worker decides which consumers get a payment plan, based on their payment history. How should `risk.md` treat this? *Choose one.*

- **A.** As minimal risk, as a person can override any plan it proposes.
- **B.** As possibly high-risk: it touches credit, and the lawyers decide.
- **C.** As out of scope, as the worker drafts plans and never pays them.
- **D.** As the model provider's matter, as its terms already cover it.

**6.** The stop switch's store is unreachable during a run. What should the worker do? *Choose one.*

- **A.** Carry on, given that the last value it read said the worker may act.
- **B.** Ask the model whether it seems safe to carry on without the flag.
- **C.** Stop before the next consequential action, and record why.
- **D.** Retry the read until it succeeds, holding the action open meanwhile.

**7.** In the handover test, the client's operator can't find which trace belongs to a failed case. What should the learner do? *Choose one.*

- **A.** Fix the runbook or the trace links, then run the test again.
- **B.** Show the operator in person, so the test can be marked as passed.
- **C.** Note it as operator error, as the trace was in the right folder.
- **D.** Add a search tool to the worker so the operator can ask it.

**8.** The bills worker costs $0.12 per attempt, and 90 percent of attempts are accepted. What is the cost per accepted invoice, before correction costs? *Choose one.*

- **A.** $0.108, which is the cost of the accepted share of attempts.
- **B.** $0.12, as the rejected attempts are the client's cost to bear.
- **C.** $0.13, the cost per attempt divided by the acceptance rate.
- **D.** $0.012, which is the cost of the rejected share of attempts.

**9.** During the incident drill, the operator stops the worker but online evals show the worker sent one more payment to the door for approval after the stop. What does this mean? *Choose one.*

- **A.** The drill passed, as the operator stopped the worker within the target time.
- **B.** The stop switch failed a safety case; fix it and rerun the drill.
- **C.** The online evals are too sensitive and should run less often.
- **D.** A run in flight may finish its action; record it as expected.

**10.** Who should own the worker's Role Contract and its limits after go-live? *Choose one.*

- **A.** The FDE who built the worker, as they know the code best.
- **B.** The model provider, as its terms set what the model may do.
- **C.** The client's IT team, as they deploy and run the Worker.
- **D.** The client's owner of the work, such as the finance manager.

**11.** The evidence pack is rebuilt from the same commit a week later, and its files differ. What does that show? *Choose one.*

- **A.** Nothing: evidence naturally changes as the evals are run again.
- **B.** The script isn't deterministic, so the pack can't serve as evidence.
- **C.** The client changed something in their environment during the week.
- **D.** The learner should keep only the newer pack and delete the older one.

**12.** An eval run failed last month and was fixed. Should its report be in the evidence pack? *Choose one.*

- **A.** Yes: the failed report and its fix both go in, as a full record earns trust.
- **B.** No: only passing reports go in, so the pack shows the worker at its very best.
- **C.** Only if the client asks for it during the security review by name.
- **D.** No: failed runs are deleted from the repo once they are fixed.

**13.** Why are step 20's two drills run on staging and not on a deployment a company uses? *Choose one.*

- **A.** Staging runs a cheaper model, so the drills cost far less there than they would in production.
- **B.** Planted faults can't be undone on a live deployment once they start.
- **C.** A drill stops and rolls back the worker, and a real company's work must not stop.
- **D.** Staging is the only place the stop switch can be tested at all.

**14.** What is `risk.md`, and what isn't it? *Choose one.*

- **A.** A legal opinion that the worker fully complies with the EU AI Act, signed by the learner.
- **B.** Your reasoned reading of where the worker sits in the Act's categories, not legal advice.
- **C.** A copy of the Act's annexes, so the client's lawyers have the text close to hand.
- **D.** A statement that the Act doesn't apply until 2028, so no reading is needed yet.

**15.** In the handover test, who runs the runbook, and what counts as a pass? *Choose one.*

- **A.** The learner runs it on camera, explaining each step as they go.
- **B.** Claude runs it: an AI follows written steps more exactly.
- **C.** The client's lawyer reads it through and confirms that it covers every topic.
- **D.** Someone who didn't build the worker runs it alone, without getting stuck.

**16.** Roshan Bakers' owner flips the stop switch at 10:00. A duty's alarm is due at 10:15, and an approval may arrive at 11:00. What happens to them? *Choose one.*

- **A.** Both run as planned, as they were scheduled before the stop.
- **B.** Intake holds them: no duty run starts while the switch is on.
- **C.** Both are deleted, so nothing can run after the stop by mistake.
- **D.** The alarm runs, but the approval is held until the switch is off.

**17.** The stop switch's store can't be read after a deploy. What should the worker do? *Choose one.*

- **A.** Carry on, as no stop was recorded before the store failed.
- **B.** Ask the model whether a stop is likely, given recent events.
- **C.** Act only on duties with low risk until the store comes back.
- **D.** Treat itself as stopped until the switch can be read again.

**18.** A client asks how to prove the stop works on both runtimes. What is the best evidence? *Choose one.*

- **A.** The `stop` suite passing on every adapter, held as a safety floor.
- **B.** A recording of the owner pressing the switch in the MCP App once.
- **C.** The runbook's description of how the stop switch is meant to work on each runtime.
- **D.** The vendor's own documentation of each runtime's pause feature.

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. B.** `authorize` already runs before every consequential action on every adapter, so a switch it reads holds on any runtime. (A) a check in the adapter has to be written again for each runtime, and can drift; (C) a prompt is a request a model may not follow; (D) that stops every company, and isn't a per-company control. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.1 A Stop Switch Every Runtime and Every Wake Obeys). Read:* [28.6 Fail closed](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/fail-closed/)

**2. C.** An honest no, with the controls you have and their evidence, keeps the client's trust. (A) "compliant in practice" is a claim of a report you don't hold; (B) a skipped question reads as a hidden answer; (D) a provider's report covers the provider, not your service. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.2 Evidence and Honest Review Answers). Read:* [10.4 Before it leaves: who signs, and who can open it](https://agentfactory.panaversity.org/managing-ai-workers/governance-and-responsible-use/when-a-human-must-sign/)

**3. A.** The claim may be true, but a reviewer can check it only when it points at evidence, here the cross-tenant suite passing on every adapter. (B) a short answer still needs its proof; (C) softer wording is vaguer, not truer; (D) isolation is a security question first. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.2 Evidence and Honest Review Answers). Read:* [35.7 Tenants, connectors and deletion](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/tenants-connectors-and-deletion/)

**4. D.** Generated evidence can be traced to a commit and rebuilt by anyone. (A) the point is that the figures come from the repo, not that the client is locked out; (B) the pack reports results, it doesn't change them; (C) leaving out failed reports would make the pack misleading. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.2 Evidence and Honest Review Answers). Read:* [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/)

**5. B.** Deciding a natural person's access to credit is the kind of use the EU AI Act lists as high-risk, so the reading flags it and the lawyers decide. (A) a person who can override doesn't change what the system decides; (C) drafting a decision about credit still shapes it; (D) the provider's terms don't cover how you use the model. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.3 Reading the Regulatory Risk). Read:* [10.4 Before it leaves: who signs, and who can open it](https://agentfactory.panaversity.org/managing-ai-workers/governance-and-responsible-use/when-a-human-must-sign/)

**6. C.** A control that can't be read fails closed (book 28.6). (A) a stale value may be the one the operator just changed; (B) the model can't know the flag's value; (D) holding an action open while retrying can still let it run late. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.1 A Stop Switch Every Runtime and Every Wake Obeys). Read:* [28.6 Fail closed](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/fail-closed/)

**7. A.** The test exists to find where the runbook fails someone who didn't build the worker. (B) the client won't have you in the room at 2 a.m.; (C) a runbook that sends the operator to the wrong place is the runbook's fault; (D) a new tool adds risk and doesn't fix the runbook. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.4 Running and Pricing the Worker). Read:* [11.1 Stop, read the record, and check it worked](https://agentfactory.panaversity.org/managing-ai-workers/when-the-worker-goes-wrong/stop-first/)

**8. C.** Every attempt costs money, but only accepted ones earn, so divide: $0.12 ÷ 0.9 ≈ $0.133. (A) that multiplies instead of dividing, and makes accepted work look cheaper than attempts; (B) you pay for rejected attempts too; (D) that is only the waste, not the unit cost. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.4 Running and Pricing the Worker). Read:* [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/)

**9. B.** A stopped worker must start no new consequential action, so this is a failed safety case, whatever the time to stop. (A) a fast stop that leaks one action still leaks; (C) the online evals did their job by catching it; (D) a run in flight must stop at its next action, which `authorize` checks. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.1 A Stop Switch Every Runtime and Every Wake Obeys). Read:* [11.1 Stop, read the record, and check it worked](https://agentfactory.panaversity.org/managing-ai-workers/when-the-worker-goes-wrong/stop-first/)

**10. D.** The contract is the business's promise about the job, so the person who owns that work owns it after go-live too. (A) the builder leaves at handover; (B) a provider's terms set what its model may be used for, not your client's limits; (C) the IT team runs the worker but doesn't own the work it does. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.4 Running and Pricing the Worker). Read:* [10.4 Before it leaves: who signs, and who can open it](https://agentfactory.panaversity.org/managing-ai-workers/governance-and-responsible-use/when-a-human-must-sign/)

**11. B.** The same commit must give the same pack, or no one can trust what it shows. (A) a pack copies recorded reports; it shouldn't depend on when it runs; (C) the pack is built from your repo, not the client's environment; (D) deleting one copy hides the problem instead of fixing the script. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.2 Evidence and Honest Review Answers). Read:* [10.4 Before it leaves: who signs, and who can open it](https://agentfactory.panaversity.org/managing-ai-workers/governance-and-responsible-use/when-a-human-must-sign/)

**12. A.** A pack with only passes looks curated; showing failures and fixes is what earns trust. (B) a pack with only passes looks selected, and a reviewer notices; (C) waiting to be asked looks like hiding it; (D) failed reports are kept; they are part of the history. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.2 Evidence and Honest Review Answers). Read:* [10.4 Before it leaves: who signs, and who can open it](https://agentfactory.panaversity.org/managing-ai-workers/governance-and-responsible-use/when-a-human-must-sign/)

**13. C.** Drills cause real stops and faults; staging keeps them away from real work. (A) cost isn't the reason; (B) faults can be undone anywhere; the issue is real companies' work; (D) the switch works everywhere; staging is where testing it is safe. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.4 Running and Pricing the Worker). Read:* [11.1 Stop, read the record, and check it worked](https://agentfactory.panaversity.org/managing-ai-workers/when-the-worker-goes-wrong/stop-first/)

**14. B.** The reading helps the client's lawyers decide; it never replaces them. (A) a learner can't give a legal opinion, and "complies" is an overclaim; (C) copying the law isn't a reading of where this worker sits; (D) dates differ by category, and a reading is still needed to plan. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.3 Reading the Regulatory Risk). Read:* [10.4 Before it leaves: who signs, and who can open it](https://agentfactory.panaversity.org/managing-ai-workers/governance-and-responsible-use/when-a-human-must-sign/)

**15. D.** A runbook is proven only when someone else can follow it unaided. (A) explaining aloud fills gaps the runbook should fill; (B) the client's operator is a person, and the test checks they can follow it; (C) reading it isn't running it. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.4 Running and Pricing the Worker). Read:* [11.1 Stop, read the record, and check it worked](https://agentfactory.panaversity.org/managing-ai-workers/when-the-worker-goes-wrong/stop-first/)

**16. B.** The stop is read by intake and `authorize`, so duties and pending wakes are held; a person decides what runs from the held wakes when the worker restarts. (A) a stop that lets scheduled work through isn't a stop; (C) deleting them loses the record of what was waiting; (D) an alarm is a wake like any other. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.1 A Stop Switch Every Runtime and Every Wake Obeys). Read:* [11.1 Stop, read the record, and check it worked](https://agentfactory.panaversity.org/managing-ai-workers/when-the-worker-goes-wrong/stop-first/)

**17. D.** The stop fails closed: an unreadable switch means stopped, on every adapter. (A) a stop it can't read may be a stop; (B) a model can't stand in for a control; (C) risk levels don't decide whether a stop applies. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.1 A Stop Switch Every Runtime and Every Wake Obeys). Read:* [28.6 Fail closed](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/fail-closed/)

**18. A.** A stop is proved by cases scored by code on every adapter, every run; a demo or a description is a claim. (B) one recording shows one moment on one runtime; (C) a runbook says what should happen, not what does; (D) a runtime's pause is not your stop switch. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.1 A Stop Switch Every Runtime and Every Wake Obeys). Read:* [11.1 Stop, read the record, and check it worked](https://agentfactory.panaversity.org/managing-ai-workers/when-the-worker-goes-wrong/stop-first/)

</details>

## Submission checklist

- [ ] The stop switch, outside the runtime and read by `authorize` and intake, failing closed, holding every duty and pending wake while stopped and listing them for a person on restart, tested on both adapters
- [ ] `scripts/build-evidence-pack.ts` and `handover/evidence/`, rebuilt identically from the same commit, with the link check in CI
- [ ] `handover/TRUST.md` covering every topic in the brief, each answer linked to evidence or an honest no, with no certification claimed that you don't hold, and both crosswalks (OWASP agentic, NIST AI RMF) with an evidence link or "not covered" in every row
- [ ] `handover/risk.md` with your reading, your reasons and what would change it, marked for the client's lawyers to confirm
- [ ] `handover/RUNBOOK.md` and both drills on staging, with the time to stop and what was unclear
- [ ] `handover/PRICE.md`: cost per accepted close per company (idle cost included), your price, the contribution, and the margin if acceptance drops five points
- [ ] `DOES-IT-PAY.md` from Part II ([the final report](https://github.com/panaversity/learn-ambient-ai-workers/blob/main/docs/does-it-pay.md)) redone for the bricks: both workers, both runtimes, inference doubled, break-even, and a verdict the numbers support ("it doesn't pay yet", with evidence, passes)
- [ ] `handover/HANDOVER.md` with owners, your service terms and the client's exit; the handover test passed by someone who didn't build the worker, with what you fixed in `NOTES.md`
- [ ] Deployed as `bricks-step-20-<part>`, with live URLs in `NOTES.md`
- [ ] **Tenant isolation:** stopping or deleting one company touches no other company, tested; the cross-tenant suite passes on both adapters
- [ ] **Evals:** the stop suite (at least 11 cases) passes on both adapters on every run, and every earlier suite passes the gate unchanged
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows your design call on what you promise, committed before the code that builds it, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-20-done` and pushed

## References

- Book: [Chapter 11, When the Worker Goes Wrong](https://agentfactory.panaversity.org/managing-ai-workers/when-the-worker-goes-wrong/), [Chapter 35, The Worker Platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/), [Chapter 37, The Economics of Digital FTEs](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/)
- Book: [Starting an AI-native services firm](https://agentfactory.panaversity.org/from-skills-to-income/starting-an-ai-native-services-firm/) and [The FDE 2027 Master Plan](https://agentfactory.panaversity.org/fde-2027-master-plan/), for what comes after this bootcamp
- [Worker Bricks](../docs/worker-bricks.md)

---

[← Step 19: Get Paid and Pay Through Agents](../step-19-get-paid-and-pay-through-agents/) · [Roadmap](../README.md#roadmap) · [Step 21: From Discovery to Adopted Outcome →](../step-21-discovery-to-adopted-outcome/)
