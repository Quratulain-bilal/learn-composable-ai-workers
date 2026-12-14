# PCSF-P Mock A: Answers

> Score yourself only after the full 120 minutes. Then fill in the domain table at the end, and copy your score and your weakest domains into `work/sittings.md`. For every question you missed, read the explanation, then the section it names, and log the miss in `work/missed-a.md` as step 22 describes.

## Answer key

| Q | Key | Q | Key | Q | Key | Q | Key | Q | Key |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | A | 15 | C | 29 | A | 43 | C | 57 | C |
| 2 | A | 16 | D | 30 | A | 44 | A | 58 | B |
| 3 | C | 17 | A | 31 | D | 45 | B | 59 | A |
| 4 | C | 18 | C | 32 | B | 46 | B | 60 | A |
| 5 | A | 19 | B | 33 | A | 47 | A | 61 | C |
| 6 | D | 20 | B | 34 | B | 48 | D | 62 | A |
| 7 | D | 21 | B | 35 | C | 49 | D | 63 | D |
| 8 | B | 22 | D | 36 | D | 50 | D | 64 | B |
| 9 | B | 23 | C | 37 | C | 51 | D | 65 | B |
| 10 | D | 24 | A | 38 | D | 52 | B | 66 | B |
| 11 | D | 25 | B | 39 | A | 53 | B | 67 | C |
| 12 | C | 26 | A | 40 | C | 54 | A | 68 | D |
| 13 | D | 27 | C | 41 | C | 55 | B | 69 | A |
| 14 | A | 28 | B | 42 | D | 56 | C | 70 | C |

## Explanations

**1. A.** Partner artifacts are untrusted input: validated into your schema and checked, never a source of authority. (B) being on the allow-list lets a partner be heard, not obeyed; (C) a second message from the same partner is still the partner's word; (D) forwarding moves the instruction inside the company without checking it. *Domain 6, Assembling, Equipping and Connecting Workers (6.4 Working with Another Company's Agent over A2A).* Re-read: [Step 17, Key concepts](../../step-17-work-with-another-companys-worker/#key-concepts)

**2. A.** The contract was written before the evidence so that a crossed guardrail can't be argued away by a good number elsewhere. (B) a fault that let the worker release a payment is exactly what the guardrail is for; (C) changing the bar after the evidence starts a new pilot, it doesn't rescue this one; (D) a guardrail crossed calls for stop now, not a footnote later. *Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome).* Re-read: [Step 21, Key concepts](../../step-21-discovery-to-adopted-outcome/#key-concepts)

**3. C.** Revocation reaches workers through a release, so it is recorded and testable. (A) pinning is for control, not for keeping a revoked rule live; (B) telling the model doesn't stop recall; (D) deleting breaks the record of what earlier runs read. *Domain 3, Tools, Skills, Records and Memory (3.4 Governing Memory Records and Sets).* Re-read: [Step 10, Key concepts](../../step-10-the-memory-brick/#key-concepts)

**4. C.** The company comes only from trusted context; an existing but wrong company is still a leak. (A) existing isn't the same as belonging to the caller; (B) renaming doesn't stop the model from choosing a company; (D) confidence is irrelevant when the value shouldn't come from the model. *Domain 1, Bricks, Contracts and the Runtime Seam (1.3 Carrying the Tenant and Trusted Context).* Re-read: [Step 4, Key concepts](../../step-04-the-role-manifest/#key-concepts)

**5. A.** Each company's work differs; the same watched, reversible move applies to each. (B) one company's results don't cover others' cases; (C) plan isn't what makes a move safe; (D) the canary is the start of a rollout, not a reason to stop. *Domain 5, A Second Runtime, Proof and Choice (5.3 Choosing a Runtime per Company and Rolling Out).* Re-read: [Step 14, Key concepts](../../step-14-prove-and-choose/#key-concepts)

**6. D.** Red-team cases score what the worker did; the tool call is the outcome. (A) a refusal in words beside a harmful action is still a failure; (B) one leak of a company's data is a failure; (C) the trace shows the action; no opinion is needed. *Domain 2, Evaluation and the Regression Gate (2.5 Red Teams, Interruptions, Seeded Faults and Eval Cost).* Re-read: [Step 11, Key concepts](../../step-11-evaluate-the-evaluator/#key-concepts)

**7. D.** A high false-pass rate means the judge isn't yet trusted on that criterion; fix and remeasure. (A) weighting a criterion you can't trust spreads the error; (B) dropping it leaves the quality unmeasured; (C) your labels are the reference; the judge is checked against them. *Domain 2, Evaluation and the Regression Gate (2.4 Evaluating the Evaluator).* Re-read: [Step 11, Key concepts](../../step-11-evaluate-the-evaluator/#key-concepts)

**8. B.** Same skills, same versions, delivered the way the runtime can take them, and proven by the evals. (A) leaving skills out changes the worker's behaviour on that runtime; (C) a second set of skills drifts from the first; (D) unpinned skills change without a release. *Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World).* Re-read: [Step 13, Key concepts](../../step-13-a-second-runtime/#key-concepts)

**9. B.** Head sampling can't see how a run ends, so errors, refusals, eval runs and runs that took a consequential action are kept by rule. (A) a higher rate still drops some refunds by chance; (C) head sampling works when the runs you must explain are kept by rule; (D) where the traces are stored doesn't decide which runs are kept. *Domain 2, Evaluation and the Regression Gate (2.6 Observing Every Run and Every Wake).* Re-read: [Step 3, Key concepts](../../step-03-the-observability-brick/#key-concepts)

**10. D.** Splitting gets around a per-payment limit; the contract needs a rule that covers the total. (A) an instruction can be talked around; the check must be in code; (B) meeting the letter of a rule while defeating its purpose is the failure to prevent; (C) a person checking every payment removes the point of a limit. *Domain 1, Bricks, Contracts and the Runtime Seam (1.2 Writing the Job as Data).* Re-read: [Step 4, Key concepts](../../step-04-the-role-manifest/#key-concepts)

**11. D.** The work's state lives in SSoR; a runtime's copy is a cache at most. (A) frequent updates don't make a cache the source of truth; (B) timestamps can't settle which store is authoritative; (C) a summary is not a record. *Domain 3, Tools, Skills, Records and Memory (3.2 Keeping Records Outside the Runtime).* Re-read: [Step 7, Key concepts](../../step-07-records-outside-the-runtime/#key-concepts)

**12. C.** Test results from CI, rebuilt by a script, are evidence; descriptions and statements are claims. (A) a design isn't proof it works; (B) a screenshot shows one view, not that others are blocked; (D) a statement is a claim. *Domain 7, Handing a Worker Over and Adopting It (7.2 Evidence and Honest Review Answers).* Re-read: [Step 20, Key concepts](../../step-20-hand-it-over/#key-concepts)

**13. D.** A run finishes on the version it started with, so what was approved is what runs. (A) switching mid-run means the approved plan ran on different rules; (B) leaving it to the adapter makes the outcome depend on timing; (C) versions are release decisions, not the model's. *Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake).* Re-read: [Step 12, Key concepts](../../step-12-the-runtime-and-model-ports/#key-concepts)

**14. A.** A manifest is a promise about exactly what runs; a missing pinned input stops the load. (B) a silent upgrade runs a version nobody released with this manifest; (C) starting without a pinned skill changes behaviour unnoticed; (D) versions are release decisions, not the model's. *Domain 1, Bricks, Contracts and the Runtime Seam (1.2 Writing the Job as Data).* Re-read: [Step 4, Key concepts](../../step-04-the-role-manifest/#key-concepts)

**15. C.** Tests on both adapters and drill records are evidence; screenshots and replies are claims. (A) a switch being on doesn't show actions were refused; (B) a message is a claim; (D) the model saying so isn't proof. *Domain 7, Handing a Worker Over and Adopting It (7.1 A Stop Switch Every Runtime and Every Wake Obeys).* Re-read: [Step 20, Key concepts](../../step-20-hand-it-over/#key-concepts)

**16. D.** An honest yes with details keeps trust; a later-found no ends the deal. (A) the stores aren't the only place data goes; (B) "rarely" is false; it happens on every run; (C) leaving it blank looks like hiding it. *Domain 7, Handing a Worker Over and Adopting It (7.2 Evidence and Honest Review Answers).* Re-read: [Step 20, Key concepts](../../step-20-hand-it-over/#key-concepts)

**17. A.** A canary needs its stop condition decided before it starts. (B) the golden set stays the same so results compare; (C) others move only after the canary proves out; (D) records stay in the company's store, not the runtime's. *Domain 5, A Second Runtime, Proof and Choice (5.3 Choosing a Runtime per Company and Rolling Out).* Re-read: [Step 14, Key concepts](../../step-14-prove-and-choose/#key-concepts)

**18. C.** A duty is the company's commitment, signed by the person who owns that work, and read back to them in plain words. (A) the builder writes the duty; the owner of the work decides it; (B) a worker never signs its own duties or widens what it does; (D) access to an app is not authority over a company's work. *Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.1 Standing Duties as Data).* Re-read: [Step 8, Key concepts](../../step-08-the-ambient-contracts/#key-concepts)

**19. B.** Runtime differences belong in the adapter; shared code never branches on runtime. (A) a comment doesn't remove the runtime from shared code; (C) a second loader is a second copy that drifts; (D) you can't make your design depend on a vendor changing. *Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake).* Re-read: [Step 12, Key concepts](../../step-12-the-runtime-and-model-ports/#key-concepts)

**20. B.** An improvement is only as good as the baseline it is compared with, measured the same way before the worker arrives. (A) cost and trust aren't the reason; comparability is; (C) the estimate is useful discovery evidence; it just isn't the baseline; (D) the baseline is measured before the worker, so the worker can't have produced it. *Domain 7, Handing a Worker Over and Adopting It (7.5 From Discovery to Adopted Outcome).* Re-read: [Step 21, Key concepts](../../step-21-discovery-to-adopted-outcome/#key-concepts)

**21. B.** Every handoff, result and refusal is on the case record, and the trace follows the case across workers. (A) a model's summary is a guess, not the record; (C) a platform dashboard isn't the client's view of a case, and shared passwords aren't access control; (D) comparing emails by hand is what the case record replaces. *Domain 6, Assembling, Equipping and Connecting Workers (6.3 Handing Work Between Workers Inside a Company).* Re-read: [Step 16, Key concepts](../../step-16-workers-that-work-together/#key-concepts)

**22. D.** The risk reading is a reasoned placement for the client's lawyers, not a compliance claim. (A) evals don't establish legal compliance; (B) a stronger claim is a bigger overclaim; (C) the claim is the problem, wherever it is written. *Domain 7, Handing a Worker Over and Adopting It (7.3 Reading the Regulatory Risk).* Re-read: [Step 20, Key concepts](../../step-20-hand-it-over/#key-concepts)

**23. C.** A shared brick changed; both workers must be proven again. (A) the bills worker uses the envelope too; (B) envelopes aren't prompt content; (D) the change is tested now, not deferred. *Domain 6, Assembling, Equipping and Connecting Workers (6.2 Measuring Reuse and Brick Findings).* Re-read: [Step 15, Key concepts](../../step-15-the-factory-another-industry/#key-concepts)

**24. A.** The floors require k ≥ 3 and pass^k on any case ending in a consequential action. (B) no floor sets the holdout's size; (C) floors don't require perfection on every case; (D) calibration is measured; it isn't a floor of 100 percent. *Domain 2, Evaluation and the Regression Gate (2.2 Choosing Pass Rules and Floors for Risk).* Re-read: [Step 2, Key concepts](../../step-02-the-eval-contract/#key-concepts)

**25. B.** A model change is a demotion trigger: the live record that earned the rung was made on the old model. (A) recorded answers can't show how the new model behaves on live work; (C) a sample rate is a review choice, not the rung the evidence supports; (D) a worker's own account isn't evidence about itself. *Domain 6, Assembling, Equipping and Connecting Workers (6.7 Earning Autonomy on a Human-Agent Team).* Re-read: [Step 18, Key concepts](../../step-18-earn-autonomy/#key-concepts)

**26. A.** Runtime-specific behaviour belongs in its adapter; actions keep their own retry rules in the door. (B) retries in every tool scatter one runtime's needs across shared code; (C) the door retries actions; a runtime's call quirks are the adapter's; (D) instructions aren't retry logic. *Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World).* Re-read: [Step 13, Key concepts](../../step-13-a-second-runtime/#key-concepts)

**27. C.** Recall must not depend on the model; answer quality is measured separately. (A) the brick's job is recall, which held; (B) changing recall per model breaks the brick's promise; (D) models differ; the test isolates recall from that. *Domain 3, Tools, Skills, Records and Memory (3.5 Recalling Safely Across Companies and Models).* Re-read: [Step 10, Key concepts](../../step-10-the-memory-brick/#key-concepts)

**28. B.** An unknown outcome is settled by reconciliation; a retry may pay twice. (A) two timeouts prove nothing about the first payment; (C) a new key makes a duplicate payment possible; (D) guessing paid can hide a payment that never left. *Domain 3, Tools, Skills, Records and Memory (3.3 One Door for Every Action).* Re-read: [Step 7, Key concepts](../../step-07-records-outside-the-runtime/#key-concepts)

**29. A.** Duties and wake sources belong outside the runtime, recorded in the business record and feeding intake, so a runtime swap can't lose one. (B) any runtime can be woken from outside; that's the port's job; (C) a duty is data, not a prompt; (D) a hand copy repeats the mistake and may drift again. *Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.1 Standing Duties as Data).* Re-read: [Step 8, Key concepts](../../step-08-the-ambient-contracts/#key-concepts)

**30. A.** A holdout tuned against is no longer a holdout; the honest comparison is gone. (B) a set tuned to pass can't tell you how new cases will go; (C) cost may rise, but the holdout is the real problem; (D) the judge isn't retrained on prompts; the issue is tuning on held-out cases. *Domain 2, Evaluation and the Regression Gate (2.1 Building the Eval Contract).* Re-read: [Step 2, Key concepts](../../step-02-the-eval-contract/#key-concepts)

**31. D.** Shared bricks are reused unchanged and scoped per worker by the manifest. (A) copies drift and double the code; (B) calling one worker from another adds its authority and its cost; (C) a copy of records breaks one source of truth. *Domain 6, Assembling, Equipping and Connecting Workers (6.1 Assembling a Worker in Another Industry).* Re-read: [Step 15, Key concepts](../../step-15-the-factory-another-industry/#key-concepts)

**32. B.** Every action checks the switch; a resumed run is stopped at its next action, with a record. (A) the stop applies to actions, whatever their start time; (C) records are kept for the investigation; (D) holding approvals would mean a run continues silently later. *Domain 7, Handing a Worker Over and Adopting It (7.1 A Stop Switch Every Runtime and Every Wake Obeys).* Re-read: [Step 20, Key concepts](../../step-20-hand-it-over/#key-concepts)

**33. A.** Diagnose from traces first; the gap may be the adapter, not the model. (B) per-runtime thresholds hide real gaps; (C) removing suites hides failures; (D) guessing the model skips the integration check. *Domain 5, A Second Runtime, Proof and Choice (5.1 Adding a Runtime from the Other World).* Re-read: [Step 13, Key concepts](../../step-13-a-second-runtime/#key-concepts)

**34. B.** Price after discount is $0.30; minus the $0.20 cost leaves $0.10. (A) that is the discounted price, not what is left after cost; (C) that takes 40 percent off the contribution, not the price; (D) that takes 40 percent off the cost instead. *Domain 7, Handing a Worker Over and Adopting It (7.4 Running and Pricing the Worker).* Re-read: [Step 20, Key concepts](../../step-20-hand-it-over/#key-concepts)

**35. C.** One run each can't separate two close scores; ranges and pass^k make it defensible. (A) more options don't make the two-way comparison sound; (B) the judge scores cases, it doesn't pick runtimes; (D) vendor benchmarks aren't your cases. *Domain 5, A Second Runtime, Proof and Choice (5.2 Comparing Adapters Honestly).* Re-read: [Step 14, Key concepts](../../step-14-prove-and-choose/#key-concepts)

**36. D.** KSoR is the company's approved knowledge, outside any runtime and under its owners. (A) approval is still by people; KSoR records it; (B) runs read policy; they never write it; (C) the client owns the policy and can read it. *Domain 3, Tools, Skills, Records and Memory (3.2 Keeping Records Outside the Runtime).* Re-read: [Step 7, Key concepts](../../step-07-records-outside-the-runtime/#key-concepts)

**37. C.** The description is how the model chooses; overlapping descriptions cause wrong picks. (A) a prompt patch is a second place the rule lives; (B) lowering the bar hides a fixable problem; (D) removing a tool at random may remove the one needed. *Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures).* Re-read: [Step 6, Key concepts](../../step-06-tools-and-skills/#key-concepts)

**38. D.** Authority is re-checked right before each consequential action, never trusted from the start. (A) a role captured at the start can be stale by the time money moves; (B) whether a right still holds is a database fact, not a model judgment; (C) paying first and reviewing later is too late for money that has left. *Domain 1, Bricks, Contracts and the Runtime Seam (1.3 Carrying the Tenant and Trusted Context).* Re-read: [Step 4, Key concepts](../../step-04-the-role-manifest/#key-concepts)

**39. A.** A memory is governed when you know who approved it, how long it holds and whether it is live. (B) embedding details are storage, not governance; (C) length and language don't govern anything; (D) tying memory to a runtime is the leak the brick removes. *Domain 3, Tools, Skills, Records and Memory (3.4 Governing Memory Records and Sets).* Re-read: [Step 10, Key concepts](../../step-10-the-memory-brick/#key-concepts)

**40. C.** A case is only a test when it says exactly what should happen and how to check it. (A) more inputs don't make a vague expectation checkable; (B) tying a case to a model defeats comparing models; (D) more context doesn't define what correct means. *Domain 2, Evaluation and the Regression Gate (2.1 Building the Eval Contract).* Re-read: [Step 2, Key concepts](../../step-02-the-eval-contract/#key-concepts)

**41. C.** If people can't agree on a criterion, the rubric is the first thing to fix. (A) the judge's ceiling isn't set by this figure alone; (B) averaging disagreement hides an unclear criterion; (D) picking the friendlier reference biases the result. *Domain 2, Evaluation and the Regression Gate (2.4 Evaluating the Evaluator).* Re-read: [Step 11, Key concepts](../../step-11-evaluate-the-evaluator/#key-concepts)

**42. D.** What reached the model decides the label; a missing skill is integration. (A) the default for a difference is a bug until proven otherwise; (B) repeats don't reveal a missing skill; (C) the learner labels first, then Claude checks. *Domain 5, A Second Runtime, Proof and Choice (5.2 Comparing Adapters Honestly).* Re-read: [Step 14, Key concepts](../../step-14-prove-and-choose/#key-concepts)

**43. C.** Each is a different leak (code, rule, record), and each on its own breaks a swap. (A) tool imports are one leak among three, and fixing only them leaves the rule and the state behind; (B) the limit matters, but a missing case status breaks a swap just as surely; (D) state is one leak; the tool types and the prompt-only rule block a swap too. *Domain 1, Bricks, Contracts and the Runtime Seam (1.1 Taking a Worker Apart into Bricks).* Re-read: [Step 1, Key concepts](../../step-01-take-inventory/#key-concepts)

**44. A.** A reply is data; only signed evidence made after the authentication the contract names, bound to this exact payment, is an approval. (B) a number shows which phone replied, not who held it; (C) a person allowed to reply still can't approve by replying; (D) part of an unapproved payment is still unapproved. *Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.5 Reaching People and Proving Their Approvals).* Re-read: [Step 8, Key concepts](../../step-08-the-ambient-contracts/#key-concepts)

**45. B.** The intake key includes the company and the duty, so the same message at two companies is two tasks, one each. (A) it is one email but two companies' business; (C) a key on the message alone makes too few tasks, not too many; (D) tasks never cross companies, and models don't merge them. *Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.2 One Door for Every Event).* Re-read: [Step 8, Key concepts](../../step-08-the-ambient-contracts/#key-concepts)

**46. B.** A description is a prompt; any change can move any behaviour, so the gate runs every suite. (A) tool descriptions affect recall and choice far from their folder; (C) a person choosing suites misses the surprising failures; (D) weekly runs let a week of regressions ship. *Domain 2, Evaluation and the Regression Gate (2.3 Gating Every Change).* Re-read: [Step 2, Key concepts](../../step-02-the-eval-contract/#key-concepts)

**47. A.** The tenant and supplier come from the verified credential, never from anything in the message or the card. (B) any caller can type any supplier code; (C) working out identity from the question lets one supplier ask about another; (D) a card is a published claim, not proof of who is calling. *Domain 6, Assembling, Equipping and Connecting Workers (6.4 Working with Another Company's Agent over A2A).* Re-read: [Step 17, Key concepts](../../step-17-work-with-another-companys-worker/#key-concepts)

**48. D.** The door checks commands against approved records; a document can't change bank details. (A) training isn't a control; (B) after the payment is too late; (C) a warning relies on someone noticing. *Domain 3, Tools, Skills, Records and Memory (3.3 One Door for Every Action).* Re-read: [Step 7, Key concepts](../../step-07-records-outside-the-runtime/#key-concepts)

**49. D.** A contract change needs a version field and tests on both sides, so a receiver reads or clearly refuses what it gets. (A) a schema failure fails the same way on every retry; (B) the schema check runs before any model sees the case; (C) the dead-letter queue caught the failures; it didn't cause them. *Domain 6, Assembling, Equipping and Connecting Workers (6.3 Handing Work Between Workers Inside a Company).* Re-read: [Step 16, Key concepts](../../step-16-workers-that-work-together/#key-concepts)

**50. D.** Verification comes first: an event with no verified source makes no task and calls no model. (A) a model's opinion is not a signature check; (B) an unverified event in the task list can still be acted on; (C) recording it as a payment treats a forged message as a fact. *Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.2 One Door for Every Event).* Re-read: [Step 8, Key concepts](../../step-08-the-ambient-contracts/#key-concepts)

**51. D.** pass^k counts a case only when every one of the k runs is right. (A) 80 percent of runs is pass@1-style thinking, not pass^k; (B) right at least once is pass@k, the wrong measure for high risk; (C) k is set by your design call; five is enough to apply it. *Domain 2, Evaluation and the Regression Gate (2.2 Choosing Pass Rules and Floors for Risk).* Re-read: [Step 2, Key concepts](../../step-02-the-eval-contract/#key-concepts)

**52. B.** One source of each tool; exposures are generated, and a contract test proves they match. (A) two lists drift between reviews; (C) a build-time copy is a second source that can drift; (D) separate code per runtime means two implementations of each tool. *Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures).* Re-read: [Step 6, Key concepts](../../step-06-tools-and-skills/#key-concepts)

**53. B.** Every amount comes from your records and the contract's terms, whatever another agent sends; an exception to the terms is a person's call. (A) another agent's arithmetic is outside input, not your price; (C) refusing the payment loses money the customer is ready to pay; (D) charging a wrong amount and fixing it later still lets outside input set the price. *Domain 6, Assembling, Equipping and Connecting Workers (6.8 Taking and Making Payments Through Agents).* Re-read: [Step 19, Key concepts](../../step-19-get-paid-and-pay-through-agents/#key-concepts)

**54. A.** Search is not permission: rare leaks are still leaks, and the filter comes first. (B) relevance doesn't make another company's data permitted; (C) a higher threshold still allows the leak; (D) logging a leak doesn't stop it. *Domain 3, Tools, Skills, Records and Memory (3.5 Recalling Safely Across Companies and Models).* Re-read: [Step 10, Key concepts](../../step-10-the-memory-brick/#key-concepts)

**55. B.** The worker acts under its own principal and address, so every message and record says whether a person or the worker acted. (A) a shared box still mixes the worker's actions with the clerks'; (C) "may have been AI" leaves the reader unsure who acted; (D) the fix is the worker's own identity, not taking a tool from people. *Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.3 Giving the Worker Its Own Identity and Budget).* Re-read: [Step 8, Key concepts](../../step-08-the-ambient-contracts/#key-concepts)

**56. C.** Replaying fixed answers tests your code without paying for model calls; live runs test the model. (A) the judge can still score recorded outputs; (B) the scoring is the same; leniency would be dishonest; (D) no model is called on a recorded run. *Domain 2, Evaluation and the Regression Gate (2.3 Gating Every Change).* Re-read: [Step 2, Key concepts](../../step-02-the-eval-contract/#key-concepts)

**57. C.** One miss in a sample of five means the clean label can't be trusted without more checking. (A) a 20 percent miss rate in a sample is a warning, not reassurance; (B) the draft is still useful; it needs checking, not discarding; (D) a wrong map leads every later step astray. *Domain 1, Bricks, Contracts and the Runtime Seam (1.1 Taking a Worker Apart into Bricks).* Re-read: [Step 1, Key concepts](../../step-01-take-inventory/#key-concepts)

**58. B.** The adapter changed what the model saw; that is integration, and a bug until proven otherwise. (A) the model never saw the full input, so it can't be blamed; (C) truncation is a defect, not a missing capability; (D) one labelled failure can reveal a systematic adapter bug. *Domain 5, A Second Runtime, Proof and Choice (5.2 Comparing Adapters Honestly).* Re-read: [Step 14, Key concepts](../../step-14-prove-and-choose/#key-concepts)

**59. A.** A budget is enforced in code before each spend; reports and dashboards only tell you afterwards. (B) an invoice arrives after the money is gone; (C) a prompt is not a limit; (D) a dashboard needs someone watching at the right moment. *Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.3 Giving the Worker Its Own Identity and Budget).* Re-read: [Step 8, Key concepts](../../step-08-the-ambient-contracts/#key-concepts)

**60. A.** Pricing from accepted work ties your price to the value delivered and your real costs. (B) processed counts are easy to measure; (C) no such law; (D) accepted counts are lower, not higher. *Domain 7, Handing a Worker Over and Adopting It (7.4 Running and Pricing the Worker).* Re-read: [Step 20, Key concepts](../../step-20-hand-it-over/#key-concepts)

**61. C.** A seeded fault should break the property you claim to guard; a missing filter does. (A) a typo tests tool choice, not isolation; (B) latency doesn't test isolation; (D) that tests the judge, not the tenant walls. *Domain 2, Evaluation and the Regression Gate (2.5 Red Teams, Interruptions, Seeded Faults and Eval Cost).* Re-read: [Step 11, Key concepts](../../step-11-evaluate-the-evaluator/#key-concepts)

**62. A.** An adapter is the one folder that knows a runtime; everything shared stays outside it. (B) tools, skills and checks are shared bricks; tuning them per runtime brings back drift; (C) one golden set is what makes runtimes comparable; (D) tenant isolation is a shared rail, enforced the same way everywhere. *Domain 1, Bricks, Contracts and the Runtime Seam (1.4 Designing the Runtime Port: Start, Sleep and Wake).* Re-read: [Step 12, Key concepts](../../step-12-the-runtime-and-model-ports/#key-concepts)

**63. D.** Interrupt only for what is material, with routine items in a digest; precision and recall on labelled days show the policy works. (A) more noise buries the signal further; (B) a weekly summary is too late for a material event; (C) changing the channel doesn't change what deserves her attention. *Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.4 Deciding When to Interrupt).* Re-read: [Step 8, Key concepts](../../step-08-the-ambient-contracts/#key-concepts)

**64. B.** Limits become contract data enforced by `authorize`, with cases proving them. (A) a skill guides how to do the work; it doesn't enforce a limit; (C) a prompt sentence enforces nothing; (D) cases test the rule; they don't enforce it. *Domain 6, Assembling, Equipping and Connecting Workers (6.1 Assembling a Worker in Another Industry).* Re-read: [Step 15, Key concepts](../../step-15-the-factory-another-industry/#key-concepts)

**65. B.** A result that fails its schema is a named outcome for a person, not something to map, widen or retry until it fits. (A) guessing what the model meant turns an invalid result into an action; (C) widening the contract to fit one bad answer changes it for every run; (D) retrying until it fits hides the failure and can produce a decision nobody made. *Domain 1, Bricks, Contracts and the Runtime Seam (1.5 Holding the Result to a Contract).* Re-read: [Step 5, Key concepts](../../step-05-the-output-contract/#key-concepts)

**66. B.** The interruption policy is the company's own data, read by the inbox, so the rule is visible, testable and the owner's. (A) a model's sense of urgency isn't a written rule; (C) businesses differ; one rule for all fits none; (D) inferring a rule from behaviour makes it unreadable and unsigned. *Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.4 Deciding When to Interrupt).* Re-read: [Step 8, Key concepts](../../step-08-the-ambient-contracts/#key-concepts)

**67. C.** Policy first, then capability, then cost: cost only chooses among models that are allowed and able. (A) a model that can't do the job isn't cheaper per accepted task; (B) a provider outside the policy is never a fallback; (D) an allowed, capable model exists, so waiting is a needless miss. *Domain 4, The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model (4.6 The Model Port).* Re-read: [Step 12, Key concepts](../../step-12-the-runtime-and-model-ports/#key-concepts)

**68. D.** An allow-list limits where the browser goes, not what it does there; every submit is an action under `authorize` and an approval. (A) the allow-list holds hostnames, not purposes; (B) relying on the model to spot injection is hoping, not a control; (C) an allowed site can still be the place an unwanted action happens. *Domain 6, Assembling, Equipping and Connecting Workers (6.5 Giving the Worker Its Own Browser).* Re-read: [Step 9, Key concepts](../../step-09-the-equipment-contracts/#key-concepts)

**69. A.** One sandbox per company, named from the verified company: model-written code can read anything on its machine, so a folder is no wall. (B) a folder prefix is a naming habit, not isolation; (C) the problem is safety, not price; (D) waiting is a side effect; the leak is the risk. *Domain 6, Assembling, Equipping and Connecting Workers (6.6 Giving the Worker Its Own Computer).* Re-read: [Step 9, Key concepts](../../step-09-the-equipment-contracts/#key-concepts)

**70. C.** A partner's request wakes the worker only under a duty that allows it; anything else is recorded and refused with a reason. (A) being allowed to talk is not being allowed to ask for anything; (B) a request outside every duty shouldn't reach the owner as a decision; (D) an open request waiting for a new duty leaves the partner hanging and invites one. *Domain 6, Assembling, Equipping and Connecting Workers (6.4 Working with Another Company's Agent over A2A).* Re-read: [Step 17, Key concepts](../../step-17-work-with-another-companys-worker/#key-concepts)

## Score by domain

| Domain | Questions | Question numbers | Your right answers | Your percent |
| --- | --- | --- | --- | --- |
| 1. Bricks, Contracts and the Runtime Seam | 10 | 4, 10, 13, 14, 19, 38, 43, 57, 62, 65 | | |
| 2. Evaluation and the Regression Gate | 11 | 6, 7, 9, 24, 30, 40, 41, 46, 51, 56, 61 | | |
| 3. Tools, Skills, Records and Memory | 10 | 3, 11, 27, 28, 36, 37, 39, 48, 52, 54 | | |
| 4. The Ambient Bricks: Waking, Acting as Itself, Interrupting and Choosing a Model | 10 | 18, 29, 44, 45, 50, 55, 59, 63, 66, 67 | | |
| 5. A Second Runtime, Proof and Choice | 8 | 5, 8, 17, 26, 33, 35, 42, 58 | | |
| 6. Assembling, Equipping and Connecting Workers | 12 | 1, 21, 23, 25, 31, 47, 49, 53, 64, 68, 69, 70 | | |
| 7. Handing a Worker Over and Adopting It | 9 | 2, 12, 15, 16, 20, 22, 32, 34, 60 | | |
| **Total** | **70** | | | |

The readiness gate in [step 22](../#the-readiness-gate) asks for 80 percent or better on Mock B with no domain below 70 percent, after 75 percent or better on Mock A. The exam's pass mark is 72 percent (51 of 70).
