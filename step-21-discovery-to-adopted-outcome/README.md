# Step 21: From Discovery to Adopted Outcome

The field step. Everything so far started from a role someone had already written down. A real engagement starts earlier and ends later: with a vague line from a prospect ("exceptions eat the team's week, we think AI can help"), two people who see the work differently, systems you don't control, and clerks who may or may not use what you build. In this step you take the bricks into the field. You run **discovery** with two people, map the work as it really happens, write an **outcome contract** before any evidence exists, run a short pilot of your worker on the prospect's case, measure **adoption** separately from access, turn what goes wrong into eval cases, and give the person with the budget an **executive readout** that recommends expand, revise or stop. An ambient worker adds one measure most pilots forget: how often it interrupts people, and whether they still read what it sends after a month. This is most of a Forward Deployed Engineer's job, and the part no runtime can do for you.

> 🧾 **Ledger Desk's ask:** Indus Wholesale, a distributor in Lahore and Karachi and far bigger than Sunrise Bakery, wrote one line to Ledger Desk: its finance operations are too slow and exceptions eat the team's week. Ledger Desk asks you, as its FDE, to find out what the work really is, agree what success means before the pilot, run its ambient worker on it for the agreed window, and tell the finance director, with evidence, whether to expand, revise or stop.

> 🏁 **Meet or beat Duet and Dots:** The vendors sell a general assistant. You start from a real client's vague problem and finish with an adopted outcome. That fit to one business's work is where a serverless ambient worker beats a personal assistant.

> 🎓 **In a class?** This step is part of **class 17 of 17**. Open the [class 17 workspace](../docs/classes/class-17.md) for the day's plan and the brief. In class: work items 1 to 4. At home: work items 5 to 10, the run evidence, the practice questions and `NOTES.md`. Then submit milestone 3. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

If your Academy venture has a real customer, you may run this step with them instead of Indus Wholesale (your discovery from the Academy's steps 11 and 16 is your starting point, not your finished discovery); say who in `NOTES.md`, and add the founder's part at the end of the brief.

## Learn first

- [9.1 Decide what runs without you, and who does each step](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/fit-the-workflow/). How to map the work step by step and give each step an owner before any of it runs without you.
- [The ladder and the target design](https://agentfactory.panaversity.org/automating-repeatable-processes/the-ladder-and-the-target-design/). Start from the work as it is, design the target, and climb toward it one rung at a time.
- [Exceptions and results](https://agentfactory.panaversity.org/automating-repeatable-processes/exceptions-and-results/). Exceptions are where the work and the risk are, and results are measured against a baseline, not a feeling.
- [Controls and gates](https://agentfactory.panaversity.org/automating-repeatable-processes/controls-and-gates/). Which steps stay with a person, and the gates a pilot passes before it grows.
- [A playbook for the next process](https://agentfactory.panaversity.org/automating-repeatable-processes/a-playbook-for-the-next-process/). Turning one engagement into a method you can repeat.
- [Sell the work, not the software](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/) and [Starting an AI-native services firm](https://agentfactory.panaversity.org/from-skills-to-income/starting-an-ai-native-services-firm/). Why the outcome, not the tool, is what a client buys, and when a pilot is services work or the start of a product.

**Optional reading** (Anthropic describing its own practice, so read its claims as Anthropic's): [How Anthropic's engineers turn ideas into AI agents](https://claude.com/resources/articles/how-anthropics-engineers-turn-ideas-into-ai-agents) (December 2026). How Anthropic's forward deployed engineers take one agent from idea to production: the "agent-shaped" and "ready to build" checkpoints, acceptance criteria agreed in writing before the build, shadow mode, a go/no-go decision with one owner, and a phased rollout. This step builds the same habits on Ledger Desk's worker.

**The case.** [Field Case Pack: Indus Wholesale](../docs/field-case-pack.md) gives the opening and, for role players only, the two stakeholder cards. Read only the opening.

## Why this step matters

Steps 1 to 20 proved the worker is built well. None of that proves anyone will use it, or that the business result moves. Most AI deployments that fail do so in the field: the wrong problem was solved because only the buyer was asked, success was defined after the numbers came in, the worker had access but nobody chose to use it, or clerks quietly redid its work, or the worker alerted so often that people stopped reading it. This step trains the habits that prevent those failures: ask the people who do the work, write the bar before the evidence, measure use and outcome separately, and recommend stop when the evidence says stop.

## The brick: the outcome contract

- **What it is.** A short, versioned file agreed with the client before the pilot: the baseline, the target, the guardrails that must never be crossed, the decision window, and what result means expand, revise or stop.
- **Why a worker needs it.** Without it, every pilot "went well". With it, the client and you can both tell whether it worked, and nobody can move the bar afterwards.
- **The contract.** Written and committed before the first pilot run; every number in the readout is computed by a script from the records against it; a guardrail crossed means stop, whatever else improved.
- **What stays runtime-specific.** Nothing. The same contract judges the worker on either adapter.

## What you will learn

- Run discovery with the person who does the work and the person who owns the result, and keep their contradictions
- Map a workflow with an owner and a system of record for every step, and decide which steps stay with people
- Map the client's existing systems and who approves each access path
- Write an outcome contract before the evidence exists
- Measure access, use, acceptance, correction, interruption, burden, outcome and cost as separate numbers
- Turn a failure in the field into an eval case and a gate
- Recommend expand, revise or stop to an executive in ten minutes
- (Founders) Make a real commercial ask and learn from the answer

## What you will build

- `field/DISCOVERY.md`, `field/WORKFLOW.md`, `field/ENTERPRISE-MAP.md`, `field/OUTCOME-CONTRACT.yaml` and `field/ADOPTION.md`, written in that order.
- `scripts/outcome-report.ts`, which reads the pilot's records and writes `field/RESULTS.md` against the outcome contract.
- `field/FIELD-LEARNING.md` and the eval cases it adds in `evals/cases/field/`.
- `field/EXECUTIVE-READOUT.md` (two pages at most) and a recorded readout of ten minutes or less.
- Founders: `field/COMMERCIAL.md`.
- The worker deployed as `bricks-step-21-<part>` on Neon branch `bricks-step-21`, with the pilot data in its own synthetic company.

## Key concepts

- **Discovery**: conversations with the people who do and own the work, to learn how it really happens before deciding what to build.
- **Brownfield**: a client's existing systems, owners and approvals, which the worker must fit rather than replace.
- **Baseline**: the measured state of the work before the worker, the number every claimed improvement is compared with.
- **Outcome contract**: the baseline, target, guardrails (an interruption budget among them), decision window, shadow bar, go/no-go owner, rollback trigger and expand/revise/stop rules, agreed and committed before the pilot.
- **Adoption**: people choosing to use the worker and accepting its work; measured apart from access, which only counts accounts.
- **Agent-shaped**: work that needs judgement over several steps, has a result you can check and matters to the business, and that nothing simpler (a rule in code, a report, one API call, a product the client already has) would do as well.
- **Shadow mode**: the worker runs on live cases without acting, and its work and the people's work are scored on the same rubric, before it is allowed to act.
- **Correction burden**: the time people spend checking and fixing the worker's work, which can cancel its gain.
- **Interruption burden**: how often the worker's duties reach each person, how many of those were worth it, and how many were read; an ambient worker that cries wolf is switched off.
- **Simulation evidence**: results from role-played discovery or synthetic data, useful when labelled and false when presented as a customer's.
- **Executive readout**: a short recommendation, with evidence, to the person who decides whether to expand, revise or stop.

## Prerequisites

- [Step 20](../step-20-hand-it-over/)

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 20 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-21-<part>`, a Neon branch `bricks-step-21` from `bricks-step-20`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 20.

### The goal

An engagement you could repeat with a real client: the work understood from the people who do it, success defined before the evidence, a pilot measured on use and outcome rather than access, every field failure turned into a gate, and a recommendation the budget owner can act on.

### The architecture

- `field/` holds the engagement files. They are written by you, except `RESULTS.md`, which `scripts/outcome-report.ts` writes from the records.
- `OUTCOME-CONTRACT.yaml` has a schema (Zod 4, in `src/field/`), and the report script refuses to run against a contract that fails it or was changed after the pilot started (it compares the contract's commit with the first pilot run's time).
- The pilot runs Ledger Desk's ambient worker for a synthetic company, `indus-pilot` (or your customer's), with its own duties in the registry, through the same bricks and gates as every other company: no shortcut, no special adapter, no new authority.
- The report reads only records: the SSoR, traces and eval reports. It never reads a chat or a person's memory of what happened.

### The rails

- **Two people, never Claude.** Discovery is two conversations with people: one who does the work and one who owns the result. Claude may help you prepare questions and read your notes, but never plays a stakeholder.
- **Simulation is labelled.** Role-played conversations and synthetic invoices are simulation evidence, marked as such in every file and in the readout.
- **The contract comes first.** Baseline, target, guardrails, the shadow bar, the go/no-go owner, the rollback trigger and the expand/revise/stop rules are committed before the first pilot run. Changing them afterwards starts a new pilot.
- **Shadow before action.** Nothing the pilot worker does takes effect until its shadow results meet the contract and the go/no-go owner has said go.
- **Measures stay separate.** Access, use, acceptance, correction burden, interruption burden, business outcome and cost are reported apart; none stands in for another.
- **No new authority.** Steps the client keeps with people (for Indus: bank-detail changes and releasing payments) stay out of the worker's role manifest, whatever the pilot shows.
- **Stop means stop.** A guardrail crossed means the readout recommends stop, whatever else improved.

### Your design call: what you measure

Yours: the outcome you sign up to move and how you measure it. Decide the primary business measure (for example, exception handling time, month-end close days, or duplicate payments caught), the baseline method, the target, the guardrails, the decision window, and the result that means expand, revise or stop. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-21: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: which measure the clerks could improve without the business improving, which number you can't get without IT's help, how many alerts a day Sana's clerks will read before they stop, and what result would make you recommend stop.

### The work, in order

1. **Discovery.** Hold the two conversations (role players use the [case pack](../docs/field-case-pack.md) cards; Academy founders use their own customer). Write `DISCOVERY.md`: who you spoke with (role, not private details), the work in their words, volumes and times with where each number came from, what each person fears and wants, and every contradiction between them, kept and not averaged.
2. **Workflow.** Write `WORKFLOW.md`: every step from invoice arrival to payment, with its owner, its system of record, and whether the worker may draft, act with approval, or not touch it, and for each step the worker takes, what wakes it (a schedule, an email, an ERP export, a goods receipt arriving). At least one step stays with people, with the reason. Before any step goes to the worker, check that it is agent-shaped: name the simpler option you ruled out for it, and mark each candidate step build, delay, redirect (to plain code or a tool the client has) or backlog.
3. **Brownfield.** Write `ENTERPRISE-MAP.md`: every system the worker would read or write, who approves that access, what happens when it is down, and what you need from IT before go-live.
4. **Design call and outcome contract.** Make your design call, then write and commit `OUTCOME-CONTRACT.yaml` with the measured baseline before any pilot run. Besides the target and guardrails, it names the shadow bar the worker must meet before it acts, the one person who makes the go/no-go decision, and the rollback trigger.
5. **Adoption plan.** Write `ADOPTION.md`: who uses the worker first, how they are introduced, what they stop doing, how corrections reach you, and what signal means revise rather than stop.
6. **Pilot.** Start in shadow mode: the worker's duties wake and run on the pilot's cases with nothing written past the door and every notification sent to a shadow inbox, not to people, and its results and the clerks' own results are scored on the same rubric. New errors found in shadow go into `evals/cases/field/`. Only once shadow meets the contract's bar, and the go/no-go owner says go, does the worker act, with every action reviewed at first. Then run the worker on the pilot company for the decision window (a compressed window on synthetic data is fine, and says so). Build `scripts/outcome-report.ts` and generate `RESULTS.md`: access, use, acceptance, correction burden, interruption burden (alerts per person per day, how many were worth it, how many were read), business outcome and cost (idle cost included), each with its number, its source and its comparison with the contract.
7. **Field loop.** For every failure the pilot showed, follow your step 14 `FIELD-LOOP.md`: failure, then an eval case in `evals/cases/field/`, then the fix, then the gate it now passes, then the evidence. Record each in `FIELD-LEARNING.md`.
8. **Readout.** Write `EXECUTIVE-READOUT.md` for the budget owner: the problem as discovery found it, what was measured, the result against the contract, the risks, and one recommendation (expand, revise or stop) with its conditions. Two pages at most. Record yourself giving it in ten minutes or less, and add the link to `NOTES.md`.
9. **Founders only.** Write `COMMERCIAL.md`: whether this pilot is services work for one customer or the start of a product (with the evidence for your answer), your priced pilot offer from step 20's `PRICE.md`, the ask you made to a real buyer, their answer and its reason, and what you change because of it. A "no" with its reason passes; not asking does not.
10. Deploy as `bricks-step-21-<part>`.

### Evidence to commit

Everything in `field/`, `src/field/` (the contract schema), `scripts/outcome-report.ts`, the new cases in `evals/cases/field/`, the readout link and the live URLs in `NOTES.md`, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- The outcome contract schema: a valid contract passes; a contract without a baseline, a guardrail, a shadow bar, a go/no-go owner, a rollback trigger or a stop rule fails.
- A shadow run writes nothing past the door and reaches no person: the test fails if any action takes effect or any notification leaves the shadow inbox.
- The report refuses a contract committed after the first pilot run.
- The report from a fixture of records matches its expected `RESULTS.md`, with every measure reported separately.
- The role manifest gives the worker no authority over a step `WORKFLOW.md` keeps with people.
- The architecture check and adapter diff rules, unchanged.

**Evals**

- The new `field` suite: at least one case per failure in `FIELD-LEARNING.md`, each failing on the worker before its fix and passing after, on both adapters.
- Every earlier suite on both adapters through the gate, unchanged, and every floor held.

> 🧱 **What you haven't built yet.** This is the last building step. Claude Duet and OpenAI Dots do things your worker doesn't, from voice in Urdu to a person's own computer, and your worker does things neither documents, from waking on the event to a budget per task. [Bricks we haven't built](../docs/bricks-not-built.md) lists both, with where each missing brick would plug in. If the pilot showed your client needs one, build it the same way as the others, with a contract and an eval suite, after this step.

## Practice questions

> 📝 **Practice for PCSF-P.** Fifteen scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. Answer each on your own first, in about two minutes, before you see its answer: on your own with the answers at the end, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. Note your score in `NOTES.md`, and for every miss read the lesson the answer names. Each answer names the PCSF-P domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 21` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

**1.** A prospect's finance director writes: "Exceptions eat the team's week. We think AI can help." What should your first meeting produce? *Choose one.*

- **A.** A demo of the bills worker on the prospect's own sample invoices, to show what AI can do for them.
- **B.** A proposal for an exceptions worker, priced per exception closed.
- **C.** The work as it happens today: volumes, exceptions, owners and what good means to them.
- **D.** A list of the AI models and cloud regions the prospect's IT team is willing to approve for the work.

**2.** In discovery, the finance director says clean invoices take most of the clerks' time; the AP lead says exceptions do. What goes in `DISCOVERY.md`? *Choose one.*

- **A.** The director's view, as the director owns the budget and signs the contract.
- **B.** Both views, the contradiction named, and the numbers that would settle it.
- **C.** The AP lead's view, as she does the work every day and knows it best.
- **D.** An average of the two, so that both stakeholders feel heard in the readout.

**3.** Which discovery evidence counts for step 21? *Choose one.*

- **A.** Two conversations with real people, or classmates playing the case pack's cards, labelled as such.
- **B.** One long conversation with Claude playing both stakeholders from the opening line, with the transcript committed.
- **C.** The prospect's website and annual report, summarized by Claude.
- **D.** A survey sent to the prospect's staff, with no conversation needed afterwards.

**4.** Your workflow map gives every step an owner. Which step should stay with a person, whatever the worker can do? *Choose one.*

- **A.** Matching an invoice line to its purchase order line.
- **B.** Drafting a chase message to a warehouse manager for a missing goods receipt.
- **C.** Grouping exceptions by kind for the morning review.
- **D.** Changing a supplier's bank details after a phone call on a known number.

**5.** Why must the baseline be measured before the worker is introduced? *Choose one.*

- **A.** Without it there is nothing to compare the pilot against, and any result can be claimed.
- **B.** The prospect's auditors require a measured baseline in every system that touches supplier payments.
- **C.** The worker's golden set is built from the baseline's measured cases.
- **D.** Baselines are cheaper to measure before the worker is installed.

**6.** When must the success and stop conditions in `OUTCOME-CONTRACT.yaml` be committed? *Choose one.*

- **A.** After the first week of the pilot, so the targets reflect what is realistic.
- **B.** Before any pilot evidence is looked at, with the baseline measured first.
- **C.** At the executive readout, so the director agrees to them in the room.
- **D.** Only if the pilot fails, to explain to the client why it was stopped.

**7.** The pilot's dashboard shows 40 clerks have access to the worker. What does that tell you about adoption? *Choose one.*

- **A.** That adoption is high: 40 people is the whole finance team, and every one of them has signed in.
- **B.** That the outcome target is met, as long as the cost per case is lower.
- **C.** Only access: repeated use, accepted work and the outcome are measured separately.
- **D.** That the worker is ready to be expanded to the Karachi office on the same terms as Lahore.

**8.** Clerks use the worker daily but correct half of its drafts. What does the adoption plan say to do? *Choose one.*

- **A.** Count the corrections as use: the worker is part of the daily routine.
- **B.** Remove the clerks' ability to edit drafts, so that the worker's output is used as it is written.
- **C.** Treat the correction rate as operator burden, find its cause, and revise before expanding.
- **D.** Stop the pilot at once: a worker that needs corrections has failed.

**9.** The prospect's ERP can be read through a reporting database, but writes need IT's sign-off. Where does this belong? *Choose one.*

- **A.** In `ENTERPRISE-MAP.md`, with the write path, its approver and the manual fallback.
- **B.** Nowhere: the worker only reads, so integration limits don't matter.
- **C.** In the worker's system prompt, so that the model never tries to write to the ERP on its own initiative.
- **D.** In `PRICE.md`, as a reason to charge more for the deployment.

**10.** A clerk reports the worker grouped two different suppliers' invoices as duplicates. What does the field loop require? *Choose one.*

- **A.** A note in the runbook telling clerks to check groupings by hand from now on.
- **B.** A new prompt line telling the model that suppliers' names and tax numbers must match exactly before grouping.
- **C.** Reproduce it, add a case to the golden set, fix it, pass the gate and update the evidence.
- **D.** Nothing, unless the same mistake is reported at least three times.

**11.** The pilot ran on role-played discovery and synthetic invoices. How should `RESULTS.md` present it? *Choose one.*

- **A.** As the expected result for Indus Wholesale once it goes live.
- **B.** As simulation evidence, labelled in every table, with what a real pilot would have to show.
- **C.** As customer validation: the case pack was written to match a real business.
- **D.** Leave it out of the readout: only real data belongs in front of an executive.

**12.** What is the executive readout's job? *Choose one.*

- **A.** To walk the director through every eval report, trace and suite result from steps 2 to 16, one by one.
- **B.** To thank the client's team for their time and summarize the technology and architecture behind the worker.
- **C.** To decide expand, revise or stop from the measured outcome, with the risks that remain.
- **D.** To present the price and ask for the contract to be signed.

**13.** A founder's discovery shows the buyer wants a pilot, but the work differs a lot from one customer to the next. What should `COMMERCIAL.md` conclude? *Choose one.*

- **A.** That the segment is proven: one buyer agreed to a pilot.
- **B.** That every customer should get a separately built worker, priced per seat, so each one fits its own way of working.
- **C.** Nothing yet: commercial conclusions can only be drawn after the third paying customer has signed.
- **D.** Which parts would repeat as bricks and which stay custom, and whether the segment is worth it.

**14.** A founder makes a priced pilot offer, and the buyer says no. How is step 21 graded? *Choose one.*

- **A.** It fails: the commercial ask must be accepted for the step to pass.
- **B.** It passes if the ask was real and the reason for the no is recorded with what it changes.
- **C.** It passes only if the founder lowers the price and asks again until it is accepted.
- **D.** It fails unless the buyer gives a written reason for saying no.

**15.** The pilot meets its targets in Lahore. The director asks to roll out to Karachi next week. What should the readout recommend? *Choose one.*

- **A.** Expand to Karachi at once, as the targets were met and the director agrees.
- **B.** Wait until Karachi's clerks ask for the worker themselves.
- **C.** Rebuild the worker for Karachi first, as each office has its own way of working and its own exceptions to handle.
- **D.** Measure a Karachi baseline first, then expand there as a canary under the same stop rule.

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. C.** Discovery comes before any solution: you can't scope a worker for work you haven't seen. (A) a demo answers a question nobody has asked yet; (B) pricing a worker for an unmapped job guesses the job; (D) model approval matters later; it doesn't tell you what the work is. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome). Read:* [Exceptions and results](https://agentfactory.panaversity.org/automating-repeatable-processes/exceptions-and-results/)

**2. B.** A contradiction is a finding: record it with the data that resolves it, rather than picking a side or blending. (A) the budget owner can still be wrong about how the work runs; (C) she may be right, but the file should show why, with numbers; (D) averaging two claims hides which one is true. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome). Read:* [Exceptions and results](https://agentfactory.panaversity.org/automating-repeatable-processes/exceptions-and-results/)

**3. A.** Discovery needs people who hold the knowledge; role-played evidence is allowed only when labelled as simulation. (B) an AI playing a stakeholder can't reveal what a real one knows; (C) public pages don't show how the work runs inside; (D) a survey can't follow up on a surprising answer. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome). Read:* [9.1 Decide what runs without you, and who does each step](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/fit-the-workflow/)

**4. D.** A changed bank detail is where fraud happens; the prospect's own rule keeps the call and the change with people. (A) matching is checkable work a worker can do with a code check behind it; (B) a draft is a proposal a person can send or not; (C) grouping changes nothing in the world. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome). Read:* [The ladder and the target design](https://agentfactory.panaversity.org/automating-repeatable-processes/the-ladder-and-the-target-design/)

**5. A.** An outcome is a change from a starting point; measured after the fact, the starting point gets guessed. (B) auditors may ask, but the reason is the comparison itself; (C) the golden set tests the worker; the baseline measures the business; (D) cost isn't the reason; honesty of comparison is. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome). Read:* [Exceptions and results](https://agentfactory.panaversity.org/automating-repeatable-processes/exceptions-and-results/)

**6. B.** Conditions written after the data can always be made to fit it; written first, they make the decision honest. (A) targets set after seeing results drift toward the results; (C) agreeing at the readout is agreeing after the fact; (D) a stop rule written after failing isn't a rule. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome). Read:* [A playbook for the next process](https://agentfactory.panaversity.org/automating-repeatable-processes/a-playbook-for-the-next-process/)

**7. C.** Access, repeated use, accepted work and business outcome are separate measures, and only the last is the goal. (A) access counts accounts, not people choosing to use it; (B) cost says nothing about whether anyone uses it; (D) expanding on access alone spreads a tool nobody may use. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome). Read:* [Exceptions and results](https://agentfactory.panaversity.org/automating-repeatable-processes/exceptions-and-results/)

**8. C.** High use with heavy correction means the work moved, not that it shrank; that is a revise signal. (A) use with heavy correction can cost more time than before; (B) taking away the check removes the control, not the errors; (D) one weak measure calls for revision, not a stop, unless a stop condition was hit. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome). Read:* [Exceptions and results](https://agentfactory.panaversity.org/automating-repeatable-processes/exceptions-and-results/)

**9. A.** The brownfield map names each system, who approves access, and what happens when it isn't available. (B) a worker that never writes still needs its read path approved and owned; (C) a prompt asks; the door and IT's approval decide; (D) it may affect cost, but first it is a dependency to map. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome). Read:* [Starting an AI-native services firm](https://agentfactory.panaversity.org/from-skills-to-income/starting-an-ai-native-services-firm/)

**10. C.** Every field failure becomes a case, so the fix is proved and stays proved. (A) a manual check moves the cost to people and proves nothing; (B) a prompt line without a case can't be shown to work or to keep working; (D) a wrong grouping can cause a missed duplicate payment the first time. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome). Read:* [A playbook for the next process](https://agentfactory.panaversity.org/automating-repeatable-processes/a-playbook-for-the-next-process/)

**11. B.** Simulated evidence is useful when labelled; presented as a customer's result, it is a false claim. (A) a simulation can't predict a real client's result; (C) a realistic case pack is still not a customer; (D) labelled simulation is still worth showing, with its limits. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome). Read:* [Sell the work, not the software](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/)

**12. C.** A readout turns evidence into a decision the owner can make in minutes. (A) the evidence pack holds the detail; the readout decides; (B) technology is the least of what an owner needs to decide; (D) a price belongs in the commercial ask, after the decision it rests on. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome). Read:* [A playbook for the next process](https://agentfactory.panaversity.org/automating-repeatable-processes/a-playbook-for-the-next-process/)

**13. D.** A pilot can be custom services or the start of a product; the founder must say which, from the evidence. (A) one yes shows interest, not a repeatable product; (B) separate workers per customer is the cost the bricks exist to avoid; (C) waiting avoids the question the step asks you to answer now. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome). Read:* [Starting an AI-native services firm](https://agentfactory.panaversity.org/from-skills-to-income/starting-an-ai-native-services-firm/)

**14. B.** The step tests making a real ask and learning from the answer, not closing a sale. (A) a no with its reason is evidence; not asking is the failure; (C) discounting until yes teaches the wrong price; (D) the founder records the reason; the buyer owes no document. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome). Read:* [Sell the work, not the software](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/)

**15. D.** An expansion is a new rollout: measure its starting point and keep the same stop rule. (A) targets met in one office don't prove another office's work is the same; (B) waiting for requests isn't a plan; an introduction plan is; (C) rebuilding throws away the bricks the pilot proved. *PCSF-P Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome). Read:* [A playbook for the next process](https://agentfactory.panaversity.org/automating-repeatable-processes/a-playbook-for-the-next-process/)

</details>

## Submission checklist

- [ ] `field/DISCOVERY.md` from two conversations with people (never Claude), contradictions kept, simulation labelled if role-played
- [ ] `field/WORKFLOW.md` with an owner and system of record per step, and at least one step kept with people, with the reason
- [ ] `field/ENTERPRISE-MAP.md` with every system, who approves access, and what happens when it is down
- [ ] `field/OUTCOME-CONTRACT.yaml` committed before the first pilot run, passing its schema, with an interruption budget among its guardrails
- [ ] `field/ADOPTION.md`, and `field/RESULTS.md` generated by `scripts/outcome-report.ts`, with access, use, acceptance, correction burden, interruption burden, outcome and cost reported separately
- [ ] `field/FIELD-LEARNING.md`, each failure traced to an eval case, a fix and a gate
- [ ] `field/EXECUTIVE-READOUT.md` (two pages at most) with one recommendation, and the recorded readout (ten minutes or less) linked in `NOTES.md`
- [ ] Founders: `field/COMMERCIAL.md` with a real ask, the answer and its reason, and what you change
- [ ] Deployed as `bricks-step-21-<part>`, with live URLs in `NOTES.md`
- [ ] **Tenant isolation:** the pilot company sees only its own data, and the cross-tenant suite passes on both adapters
- [ ] **Evals:** the `field` suite passes on both adapters, and every earlier suite passes the gate unchanged
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows your design call on what you measure, committed before the outcome contract, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-21-done` and pushed

## References

- Book: [Automating Repeatable Processes](https://agentfactory.panaversity.org/automating-repeatable-processes/overview/)
- Book: [9.1 Decide what runs without you, and who does each step](https://agentfactory.panaversity.org/managing-ai-workers/work-that-runs-without-you/fit-the-workflow/)
- Book: [Starting an AI-native services firm](https://agentfactory.panaversity.org/from-skills-to-income/starting-an-ai-native-services-firm/) and [The FDE 2027 Master Plan](https://agentfactory.panaversity.org/fde-2027-master-plan/)
- [Field Case Pack: Indus Wholesale](../docs/field-case-pack.md)
- [Worker Bricks](../docs/worker-bricks.md)

---

[← Step 20: Hand It Over](../step-20-hand-it-over/) · [Roadmap](../README.md#roadmap) · [Step 22: Prepare for PCSF-P →](../step-22-prepare-for-pcsf-p/)
