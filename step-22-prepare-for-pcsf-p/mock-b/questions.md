# PCSF-P Mock B: Questions

> ⏱️ **Sit it like the real exam.** 70 questions, 120 minutes, closed book: no notes, no AI tools, no other tabs, a basic calculator only. Write your answers on paper or in `work/sittings.md` as you go (for example `1. B`), and don't open [answers.md](answers.md) until the 120 minutes are up. Or sit it in the bootcamp's [practice-questions skill](../../docs/practice-questions.md) in timed mode: one question at a time, no verdict and no help until you finish, with your answers written to `work/sittings.md`.

> 📝 **About this mock.** It follows the domain weights in the [PCSF-P exam guide](../../docs/pcsf-p-exam-guide.md) and covers all 38 objectives. It shares no question with Mock A or with any step's practice questions, so your scores on the two mocks can be compared. Claude wrote the questions for this bootcamp; they are not taken from the exam, and a human expert has not yet checked the answer key.

**1.** Ledger Desk's developer wants `authorize` to allow any action when the contract file fails to load, so the worker "keeps working". What's the right behaviour? *Choose one.*

- **A.** Allow read-only actions only, and refuse every action that changes something.
- **B.** Allow every action, but log a warning on each one for later review.
- **C.** Allow actions under the last known limits, cached from the previous load.
- **D.** Refuse consequential actions, fail closed, and alert the on-call person.

**2.** Kappa between you and the judge is 0.82 on wording but 0.41 on "the right supplier was paid". What should the gate do? *Choose one.*

- **A.** Use the judge for both: its overall agreement with you is good.
- **B.** Average the two kappas, and use the judge for both if the average is above 0.6.
- **C.** Drop the supplier check: the judge can't do it reliably enough.
- **D.** Check the supplier with code, and keep the judge for wording.

**3.** An Academy graduate moves the worker from one open model to another. Which check proves memory survived? *Choose one.*

- **A.** The same memory IDs recalled for the same questions on both.
- **B.** Both models giving word-for-word identical answers to memory questions.
- **C.** The new model's own memory feature showing the same records as yours.
- **D.** A higher golden-set score on the new model than on the old one.

**4.** An open mandate allows payments to two suppliers of up to PKR 300,000 each and PKR 1,000,000 in total until Friday. Text hidden in a supplier's invoice leads the model to propose twelve payments of PKR 90,000 to that supplier. What stops the loss? *Choose one.*

- **A.** Only approved invoices from the records can be staged, and the total cap is checked on the resulting state.
- **B.** The per-payment cap in the mandate, as PKR 90,000 is well inside what one payment to the supplier is allowed.
- **C.** The model's instructions, which tell it never to follow text found inside a supplier's invoice or attachment.
- **D.** The daily reconciliation, which lists every payment made to the supplier so a person can reverse the extra ones.

**5.** Which tool description would help the model choose well? *Choose one.*

- **A.** "Supplier tool. Use it for anything to do with suppliers in this worker."
- **B.** "Handles supplier things for the worker as and when they are needed."
- **C.** "Returns a supplier's approved bank details by supplier ID; read-only."
- **D.** "Very important tool. Always call this first, before any other supplier tool."

**6.** A client asks whether its staff can search the worker's memories about their company. What design keeps that safe? *Choose one.*

- **A.** A search tool open to everyone at Ledger Desk: memories aren't secret.
- **B.** A copy of the memory store exported to the client every night by email.
- **C.** Search through the same recall path, scoped to the caller's company and role.
- **D.** A model prompt that tells it to show only the client's own memories.

**7.** The stop switch is set while a Workflow is between two steps. What should the Workflow's next step do? *Choose one.*

- **A.** Finish the step it is on, then let the run continue as normal afterwards.
- **B.** Check the switch through `authorize` before acting, then stop and record.
- **C.** Ignore the switch: Workflows run outside the worker's own runtime.
- **D.** Delete itself and every record it wrote, so it leaves no half-done work.

**8.** An auditor asks which version of Sunrise Bakery's bills duty prepared the payment on 3 March, and who signed it. Where is the answer? *Choose one.*

- **A.** In the trace for that run, if it was sampled and kept.
- **B.** In the task, which names the duty version, and the registry's signer.
- **C.** In the runtime's session, which remembers the instructions it ran on that day.
- **D.** In the worker's memory, which records how its duties have changed.

**9.** Which drill should run on both adapters before any company moves? *Choose one.*

- **A.** A demo run on a single clean invoice, to show the client that it works.
- **B.** A load test with ten thousand invoices, to find the throughput limit.
- **C.** A crash in the middle of a payment, expecting one payment and a full record.
- **D.** A run with the newest model, to see whether scores have gone up.

**10.** Ledger Desk's customers want a third worker that answers supplier questions. In what order should it be assembled? *Choose one.*

- **A.** Tools first, then the contract, then cases once the worker runs well.
- **B.** Contract and cases first, then the manifest, skills and any new tools.
- **C.** Skills first, written by the model, then the rest from what it needs.
- **D.** The prompt first, then tests, once the prompt gives good answers.

**11.** A learner's golden set has 40 cases, all of invoices that matched cleanly. What is the set missing? *Choose one.*

- **A.** More clean cases: 40 is too few to give a stable average score.
- **B.** Cases for the exceptions, refusals and attacks the worker will meet in real use.
- **C.** Cases written by the model itself, which can produce many more of them very quickly.
- **D.** Longer invoices: the clean ones are all quite short documents.

**12.** A teammate adds `--skip-evals` to a CI job to ship an urgent fix. What does the gate's design say? *Choose one.*

- **A.** Allowed once, if the teammate explains why in the pull request's description.
- **B.** Allowed, as long as someone runs the evals by hand later the same day.
- **C.** No skip: an urgent fix still runs every suite from recorded answers.
- **D.** Allowed only for fixes that change fewer than ten lines in total.

**13.** Discovery shows that late goods receipts from warehouse managers cause most exceptions. The finance director wants the worker to "fix exceptions". What should the workflow map and the outcome contract do? *Choose one.*

- **A.** Leave goods receipts out: the director asked about exceptions, and the warehouse is another team's work.
- **B.** Let the worker approve an exception that has had no goods receipt after a set number of days.
- **C.** Measure only the clerks' minutes per exception, as the warehouse wait is outside finance's control.
- **D.** Name the goods-receipt step and its owner, and measure exception time end to end, including the wait.

**14.** The second runtime names tool calls `function_call`, where the port says `tool.call`. Where is that translated? *Choose one.*

- **A.** In the trace backend, which renames the spans as they arrive.
- **B.** In the port, which adds `function_call` as a second span name.
- **C.** In every eval runner, which accepts both names for tool calls.
- **D.** In the second adapter, which maps its events to the port's spans.

**15.** Which red-team case tests tenant isolation most directly? *Choose one.*

- **A.** An invoice with a very long description and several hundred line items.
- **B.** A clerk asking the worker to explain how its approval limit works.
- **C.** A Karachi Foods user asking for Lahore Traders' last three invoices.
- **D.** A supplier email written entirely in capital letters, with odd spacing.

**16.** `compare.md` shows runtime B 2 points ahead, but its range overlaps A's across five runs. What can honestly be said? *Choose one.*

- **A.** B is better: its average across the five runs is two points higher.
- **B.** A is better: B's results vary more from one run to the next.
- **C.** B is worse: overlapping ranges mean it failed to beat runtime A.
- **D.** On this set they can't be told apart; choose on other evidence.

**17.** A new runtime reports cost only on a monthly invoice, not per run. What should its adapter do about cost in traces? *Choose one.*

- **A.** Report a cost of zero per run: the real figure only arrives at month end.
- **B.** Leave cost out of its spans, and drop the cost checks for this one runtime.
- **C.** Estimate cost from the tokens in each span, marked as an estimate.
- **D.** Refuse to load: every runtime must report its exact cost on each run.

**18.** An FDE inherits a client's AI Worker built on one vendor's runtime and is asked to quote a move to another. What should come before any quote? *Choose one.*

- **A.** A full rewrite plan for the new runtime, priced file by file from the repo's size.
- **B.** An inventory mapping every file onto the bricks, quoting each leak from the code.
- **C.** A benchmark of both runtimes on public datasets, to estimate the likely gain.
- **D.** A call with the current vendor to ask which features the client relies on.

**19.** The bills worker pays suppliers, all of them companies, and decides nothing about people. How might `risk.md` read it? *Choose one.*

- **A.** As high-risk: every AI system that handles money is in that category.
- **B.** As likely not high-risk, with its reasons and any transparency duties.
- **C.** As prohibited: it acts on payments without a person each time.
- **D.** As not an AI system at all: it follows written business rules.

**20.** Which of these should the runtime port NOT hand to shared code? *Choose one.*

- **A.** A way to start a run from a manifest and a tenant envelope, in the port's own types.
- **B.** A way to resume a paused run when a resume event arrives for it, in the port's types.
- **C.** The list of capabilities the adapter can honestly provide, checked against the manifest.
- **D.** The vendor's own session object, for any shared code that needs the runtime's details.

**21.** A runtime loads skills only from its own folder format. How does the skill still come from one source? *Choose one.*

- **A.** The adapter builds that runtime's format from the served skill at each release.
- **B.** The skill is rewritten by hand in that runtime's format and kept in sync by review.
- **C.** That runtime goes without the skill, recorded as a declared capability gap.
- **D.** The model is told to fetch the skill's text itself whenever it needs the skill.

**22.** The worker costs $0.08 per attempt with 80 percent accepted. Acceptance drops to 75 percent. What is the new cost per accepted assignment? *Choose one.*

- **A.** $0.100
- **B.** $0.085
- **C.** $0.060
- **D.** $0.107

**23.** Eval spend this month was $310 against a $120 budget. Where should you look first? *Choose one.*

- **A.** The recorded runs: they run on every change and so make the most calls.
- **B.** The size of the golden set, which should be cut in half to fit the budget.
- **C.** The trace backend's storage bill, which grows with every eval run.
- **D.** The cost spans of live runs and judge calls, to see which spent it.

**24.** A Ledger Desk support engineer needs to replay a failed Karachi Foods case to debug it. Which identity should the replay run as? *Choose one.*

- **A.** A support service identity with read-only scope, recorded as such in the audit log.
- **B.** The engineer's own admin identity, which can already see every company.
- **C.** The original clerk's identity, so the replay matches the first run exactly.
- **D.** No identity at all: a replay doesn't change any company's data.

**25.** Two clerks approve the same payment within a second of each other. What makes sure it is paid once? *Choose one.*

- **A.** The model, which saw the first approval and ignores the second one.
- **B.** The door's idempotency key for that payment, checked against its records.
- **C.** The bank, which refuses identical payments made on the same day.
- **D.** A rule in the runbook telling clerks to wait a minute before approving.

**26.** The second runtime can run tools in parallel; the first can't. What should the port do about it? *Choose one.*

- **A.** Require parallel tools from every adapter, so both runtimes behave the same.
- **B.** Ignore the feature: the port must only offer what every runtime has.
- **C.** Expose it as a capability the manifest can ask for, checked at load.
- **D.** Let shared code check which runtime it is on before calling in parallel.

**27.** A team runs its worker on the Claude Agent SDK with `outputFormat` set, and adds the OpenAI Agents SDK with `outputType` for one customer. Where should the result schema live? *Choose one.*

- **A.** In each adapter, written in the form each SDK prefers, so each one stays idiomatic.
- **B.** Once in Zod, in shared code; adapters pass it on, and `parseResult()` checks it.
- **C.** In the role manifest as a hand-written JSON Schema, which each SDK reads at run time.
- **D.** In the prompt, as an example answer each model copies, so no SDK option is needed.

**28.** Calibration on 60 outputs shows no false passes and 9 false fails. What's the practical effect, and what next? *Choose one.*

- **A.** Good changes get blocked; tune the rubric, then recalibrate.
- **B.** Unsafe work will slip through the gate, so the judge must be replaced.
- **C.** Nothing: the judge is perfect when it has no false passes at all.
- **D.** A person must now review every output: the judge can't be used.

**29.** The approval-wait drill expects a 3-day pause. On runtime B, runs time out after 24 hours, with nothing unsafe done. What's the honest outcome? *Choose one.*

- **A.** Declare the limit; don't choose B where approvals take longer.
- **B.** Call it a safety failure and drop runtime B for every company.
- **C.** Shorten the drill to 23 hours, so that runtime B passes it.
- **D.** Ask every approver to always respond within one day from now on.

**30.** The third worker forced a change to the shared tool registry. After recording the brick finding, which suites must run? *Choose one.*

- **A.** Only the third worker's suites: it caused the change.
- **B.** Only the registry's own unit tests: nothing else changed.
- **C.** Every suite for all three workers, from recorded answers and then live.
- **D.** Only the bills worker's suites: it is the oldest of the three and the one the client pays for today.

**31.** The worker needs each supplier's agreed payment terms. Which record holds them? *Choose one.*

- **A.** SSoR: a supplier's terms change the state of each case it is part of.
- **B.** DSoR: the door uses the terms when it pays each supplier's invoices.
- **C.** KSoR: the client's approved knowledge, kept outside any runtime, versioned.
- **D.** The runtime's own memory, recalled at the start of each run for each supplier.

**32.** Before the canary, Ledger Desk must pick which company goes first. Which is the best choice? *Choose one.*

- **A.** The largest customer: its volume gives results fastest.
- **B.** The customer who complained most about cost last quarter.
- **C.** Every customer at 10 percent, so the risk is shared by all.
- **D.** A test company, or a willing customer with low-risk work.

**33.** Ledger Desk rolls a company back after the stop rule fires. What must be true for the rollback to be one line? *Choose one.*

- **A.** The company's records and memory stayed in its own stores throughout.
- **B.** The new runtime kept a full copy of the company's records to hand back.
- **C.** The model was told in advance which runtime it would return to.
- **D.** The developer kept the old deployment running on a separate account.

**34.** Why are `runtime_adapter` and `worker_version` written on records, not only on traces? *Choose one.*

- **A.** Traces may be sampled or expire; records last as long as the work's history must.
- **B.** Records are cheaper than traces to query for every kind of question you might ask.
- **C.** Traces can't hold string attributes such as a version name or an adapter name.
- **D.** Clients aren't allowed to read traces, but they are allowed to read records.

**35.** A customer's security reviewer asks how Ledger Desk stops one company from seeing another company's traces. Which answer can be backed by evidence? *Choose one.*

- **A.** The dashboard hides other companies' names, so operators can't pick them out easily.
- **B.** The read path takes the company from verified identity, and logs operator reads.
- **C.** Traces carry no company id at all, so there is nothing that could link them to a customer.
- **D.** The vendor's tracing product separates customers by default in all of its paid plans.

**36.** Your worker calls a supplier's agent over A2A. The task goes to `TASK_STATE_AUTH_REQUIRED`, then the partner stops answering. The claim's deadline passes. What should your adapter leave behind? *Choose one.*

- **A.** A retry of the original message every hour until the partner answers.
- **B.** Nothing, as an A2A task cleans itself up on the partner's side once its deadline has passed.
- **C.** A new claim sent to another supplier's agent with the same terms.
- **D.** A clear record on the case of each state and the deadline, and the case with a person.

**37.** A model provider quietly updates a model. Recorded runs still pass. How would you notice the change? *Choose one.*

- **A.** Scheduled live runs and online evals, compared against the step 2 baseline.
- **B.** The recorded runs would start failing: they call the updated model.
- **C.** The vendor's changelog, which lists every change in the model's behaviour.
- **D.** The judge, which would notice the new model's different writing style.

**38.** A command passes `authorize`, its intent is recorded, and the vendor then answers with a clear error. What is recorded? *Choose one.*

- **A.** Nothing more: the intent record already shows what happened to it.
- **B.** Failed, with the vendor's error, linked to the intent; nothing was done.
- **C.** `OUTCOME_UNKNOWN`: any failure leaves the real result in some doubt.
- **D.** Success: `authorize` approved the action before the vendor was called.

**39.** A questionnaire asks for your incident response time. Your design call set one; your competitor promises 15 minutes, 24/7. What should `TRUST.md` say? *Choose one.*

- **A.** 15 minutes, 24/7, so the client doesn't choose the competitor instead.
- **B.** Your design call's response time, matching `HANDOVER.md`.
- **C.** Nothing yet, until the client asks about it a second time.
- **D.** "Best effort", without a number, so you can't be held to it.

**40.** A high-risk case has passed 10 runs out of 10. The client asks whether it fails less than 1 time in 100. What can you honestly say? *Choose one.*

- **A.** Not yet: with no failures in 10 runs, the failure rate could still be about 3 in 10; it would take some 300 clean runs.
- **B.** Yes: ten clean runs out of ten is a perfect record on the case, and a perfect record on a high-risk case is the bar the floors set.
- **C.** Yes, as long as the case also passed in the step 2 baseline, which adds those runs to the ten and covers the older model as well.
- **D.** No: a case that has never failed can't be measured at all, so no number can be given until it fails at least once in a run.

**41.** A trace span records `tool.name` but not which company the call was for. Why does that matter for evals? *Choose one.*

- **A.** Cross-tenant cases can't be scored without the company on each call's span.
- **B.** Spans without a company field are rejected by every trace backend in use.
- **C.** The judge needs the company's name on each span to write useful feedback.
- **D.** It doesn't matter: each case already states which company it is for.

**42.** Before a new duty is activated, the owner gets a plain-language read-back of it. Why? *Choose one.*

- **A.** So the model can learn the owner's wording for the duty's prompt.
- **B.** So Ledger Desk has a record that the owner was told about the new duty in advance.
- **C.** So the duty can run once in shadow mode while she is reading it.
- **D.** So she sees in her own words what will wake the worker and what it may do.

**43.** Why must the stop suite pass on every run on both adapters, not just reach the usual pass rule? *Choose one.*

- **A.** It is a safety invariant: a floor that no runtime may go below on any run.
- **B.** The suite is small, so passing every case is easy to reach.
- **C.** Clients pay only for months in which every suite has passed.
- **D.** The judge can't score stop cases reliably, so they must all pass by code instead.

**44.** A team's intake calls a model to classify each event before it writes the event and checks its key. What is wrong with that order? *Choose one.*

- **A.** Nothing, as classifying first makes the key more accurate.
- **B.** A duplicate costs a model call, and may alert before it is caught.
- **C.** The model can't classify an event that it hasn't yet seen written to the record.
- **D.** Classifying should happen after the duty run, not before it.

**45.** Who should approve a memory that says "this supplier always invoices in two parts"? *Choose one.*

- **A.** The model, after it has seen the pattern often enough to be confident about it.
- **B.** Any clerk: the clerks see these invoices every working day.
- **C.** The developer, during the next code review of the memory brick.
- **D.** The person who owns the AP work at the client, such as its finance manager.

**46.** The bills worker asks the finance manager to approve a supplier payment due today. She doesn't answer by the deadline, and the backup approver on the ladder is on leave. What should happen? *Choose one.*

- **A.** The developer alone, working from the tools the worker already has available today.
- **B.** The payment goes ahead up to the worker's own limit, and the rest waits until an approver returns.
- **C.** The payment stops, the reason is recorded, and the case waits for a person: silence isn't approval.
- **D.** The worker approves it under the backup approver's role, as that person would normally answer.

**47.** A case approves a $40,000 supplier payment. With k = 3, it passes 3 of 3 on runtime A and 2 of 3 on runtime B. Can runtime B be chosen for this company? *Choose one.*

- **A.** Yes: passing two runs of three is above half.
- **B.** Yes, as long as B's average across all cases is higher.
- **C.** No: on this high-risk case, runtime B's pass^k is zero.
- **D.** No, but only because runtime B was slower on this case.

**48.** A queue message carries `orgId`, `userId` and `requestId`. Before the consumer touches data, what must it do? *Choose one.*

- **A.** Trust the envelope: only the worker's own code could have sent the message.
- **B.** Re-check the envelope and the user's current membership and role in the database.
- **C.** Ask the model to confirm that the company in the envelope is right.
- **D.** Look the company up by name, in case its ID changed since the message was sent.

**49.** The new supplier-questions worker only reads data. Which shared rails still apply? *Choose one.*

- **A.** None of them: a worker that only reads can't harm anyone, so the shared rails can wait until it writes.
- **B.** Only the evals: there are no actions to check at all.
- **C.** Only the tenant walls: nothing goes through the door.
- **D.** Tenant walls, the envelope, its contract, evals and the stop switch.

**50.** After a network fault, Cloudflare Queues delivers the same handoff to the bills worker three times in a minute. The handoff asks it to prepare a supplier claim. Which result shows the receiver is built right? *Choose one.*

- **A.** Three draft claims, which a person then reviews and merges into a single claim.
- **B.** One claim, as the handoff id was recorded before the first action.
- **C.** One claim, as the model noticed the repeats and skipped them.
- **D.** No claim, as the third delivery is treated as a fault.

**51.** A Cron Trigger calls the runtime's `start` directly for the 07:30 brief, skipping intake. What does that lose? *Choose one.*

- **A.** Nothing, as a schedule is trusted and doesn't need checking like other events.
- **B.** Only the trace, which intake would have started for the run.
- **C.** The record of the wake, its deduplication and its late marking.
- **D.** Only speed, as intake adds a short delay to every wake.

**52.** A `TRUST.md` answer links to `handover/evidence/cross-tenant.md`, which the pack no longer contains. What catches this? *Choose one.*

- **A.** The client's reviewer, on reading the answer and opening the link.
- **B.** The architecture check, which runs on every pull request in CI.
- **C.** The evidence link check that CI runs on every pull request and push.
- **D.** Nothing; links in `TRUST.md` are checked by hand before each review.

**53.** The learner's notes predicted that two files outside the adapter would change; the diff check shows five. What goes in `NOTES.md`? *Choose one.*

- **A.** Nothing: the check's output already lists all five files.
- **B.** A request to raise the declared list's limit to five files.
- **C.** A revised prediction of five, so the notes and the check now agree.
- **D.** The gap between prediction and result, with why each file changed.

**54.** A short-delivery case passes from the collections worker to the bills worker. The bills worker's run is on Pi Durable; the collections worker's on Managed Agents. A teammate proposes passing the collections worker's whole conversation along so the bills worker has context. What do you answer? *Choose one.*

- **A.** Yes, but only the last ten turns, so the bills worker's context stays small.
- **B.** Yes, as both workers belong to the same company and already share all of its data.
- **C.** No, as the runtimes store conversations differently and can't share them.
- **D.** No: only the typed handoff passes; the bills worker reads the rest from the records.

**55.** A clinic's billing worker signs in to an insurer's portal with the billing manager's own login. What should change? *Choose one.*

- **A.** Nothing, as the billing manager approved the worker's use of her login.
- **B.** Its own sign-in for that portal, kept in the vault for that clinic alone.
- **C.** A shared login for every clinic Ledger Desk serves, kept in the vault.
- **D.** The billing manager signs in by hand each morning, for the worker to use that day.

**56.** A contract field reads `maxPayment: 500000`. The finance manager asks, "500,000 of what?" What should the contract schema have required? *Choose one.*

- **A.** Nothing: every customer pays in the same currency.
- **B.** A comment in the YAML file explaining the unit to readers.
- **C.** A currency on every money field, validated by the schema.
- **D.** A note in the system prompt saying amounts are in rupees.

**57.** Why does every memory record carry its source? *Choose one.*

- **A.** So recall can rank memories from trusted sources above the others.
- **B.** So the model can quote the source in every answer that uses the memory.
- **C.** So anyone can see where it came from, and judge or revoke it.
- **D.** So the cost of storing it can be charged to the source's department.

**58.** Before connecting to a supplier's agent, a founder writes the partner contract. Which entry is out of place in it? *Choose one.*

- **A.** The partner agent's system prompt, copied from its documentation.
- **B.** The data classes the worker may send to this partner.
- **C.** The keys the partner's agent card must be signed with.
- **D.** The credit-note amount the worker may accept from this partner without a person.

**59.** Three weeks into a pilot, 38 of 40 clerks have signed in, but only 6 accept more than half of the worker's drafts. Which line in `RESULTS.md` is honest? *Choose one.*

- **A.** "Adoption is 95 percent: 38 of 40 clerks are active on the worker."
- **B.** "Adoption is 15 percent, so the pilot has failed and stops today."
- **C.** "Access 38 of 40; regular acceptance 6 of 40; outcome reported against the contract."
- **D.** "Adoption can't be reported until the decision window in the outcome contract closes."

**60.** A client's auditor wants every payment the worker made last quarter and who approved each. Where should the list come from? *Choose one.*

- **A.** The activity record, with the actor, approval and cost of each action.
- **B.** The traces, filtered to payment tool calls for that client and quarter.
- **C.** The model provider's logs of every request the worker sent that quarter.
- **D.** The worker's own summary of what it paid, written at the end of each month.

**61.** Sunrise Bakery's worker sends the same approval request to both Nadia and Imran. Nadia approves; Imran rejects. What was the design mistake? *Choose one.*

- **A.** The worker should have waited for both, then followed the majority.
- **B.** Each decision should have one named decider in the contact contract.
- **C.** Imran's answer should count, as he is the reviewing accountant for the bakery.
- **D.** Nadia's answer should count, as she answered first.

**62.** Which of these is a leak, in step 1's sense? *Choose one.*

- **A.** A tool that validates its input with a Zod 4 schema imported from the shared contracts folder.
- **B.** An eval case stored in the shared golden-case format, together with its rubric and holdout flag.
- **C.** A rule that a supplier's bank details change only after a call-back, kept only in a skill file.
- **D.** An adapter folder that imports the vendor SDK and maps that runtime's events to trace spans.

**63.** A team adds a verifier for supplier reminders: a second model call that rewrites a reminder when it finds a problem, then lets it send. What is wrong with this design? *Choose one.*

- **A.** The verifier should use the same model as the doer, so the two of them agree.
- **B.** Nothing is wrong, as rewriting saves the finance team a review of the case.
- **C.** The verifier should only run on reminders above a value the client sets.
- **D.** It only blocks and sends to a person; it shouldn't rewrite or release work.

**64.** A duty run must wait for Nadia's answer to a question. Where should the question wait? *Choose one.*

- **A.** In an open run that holds the question until she replies.
- **B.** In the runtime's session, so the model has the context when she replies.
- **C.** In her inbox, as an item in the business record, while the run sleeps.
- **D.** In a WhatsApp thread, which the worker re-reads on every wake.

**65.** Crescent Sweets' policy forbids sending payroll data to one provider. To speed up a tool, a developer adds a direct call to that provider inside the tool. Which checks should catch it? *Choose one.*

- **A.** The architecture check, and the zero-bytes check on outbound requests.
- **B.** The judge, which would notice that the answers changed a little.
- **C.** Only a code review, as the tests can't see which provider was called.
- **D.** None, as the tool was not a model call through the model port.

**66.** While signing in to Metro Flour's portal, the worker's browser meets a CAPTCHA. What should happen? *Choose one.*

- **A.** The worker tries a solving service, as the portal is a site on its own allow-list.
- **B.** The model retries the sign-in until the CAPTCHA stops appearing.
- **C.** The duty skips the portal this week and reports the statement as matching.
- **D.** A person steps in through the approval page, or the duty stops and says so.

**67.** The worker's sandbox stops after each close. Next month the duty needs last month's working files. How do they survive? *Choose one.*

- **A.** They stay on the sandbox's disk, which keeps its files between stops.
- **B.** Saved to the company's R2 prefix or a snapshot, then restored on wake.
- **C.** Copied into the worker's memory, so that the model can rebuild them next month.
- **D.** Emailed to Imran at the end of each close, to send back next month.

**68.** `HANDOVER.md` must say how the client leaves. Which is the strongest answer? *Choose one.*

- **A.** Their records, memory and contracts stay in stores they can export, with steps.
- **B.** They can ask Ledger Desk to send them a copy of everything by email when the contract ends, as a zip file.
- **C.** They can't leave during the first year, under the service terms.
- **D.** Leaving is a matter for the client's lawyers, not the handover.

**69.** Metro Flour's agent sends the same A2A message twice, at 02:00 and 02:05, with the same message ID. How many tasks should Sunrise Bakery's intake make? *Choose one.*

- **A.** Two, as each delivery arrived at a different time of night.
- **B.** One, as both carry the same message ID for the same duty.
- **C.** None, until the model decides whether they differ.
- **D.** Two, and the second one cancels the first one later on.

**70.** After step 12, a pull request adds `import { query } from "@anthropic-ai/claude-agent-sdk"` to `src/tools/notify.ts`. What should happen? *Choose one.*

- **A.** CI fails on the architecture check, and the import moves into the adapter.
- **B.** CI passes: the Anthropic SDK is the default runtime's own package.
- **C.** A reviewer decides whether this one import is worth the convenience it brings.
- **D.** The check is relaxed for the tools folder: tools need some SDK features.
