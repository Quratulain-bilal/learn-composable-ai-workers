# Step 22: Prepare for PCSF-P

You have built an ambient worker from bricks: duties and intake that wake it, an inbox and a model port, a runtime port it sleeps and wakes through on two runtimes, a second worker in another industry, workers that work together and with another company's agent, a browser on a short leash, earned autonomy, payments against mandates, a handover and a field pilot. This last step gets you ready for **PCSF-P, Panaversity Certified Startup Founders Professional**, the exam for this Part III of the AI-Native Founders Academy. You map the exam's 38 objectives to the work in your fork, find your weak ones from evidence rather than feeling, revise them with the work you already did, build a small scorer for your sittings, and sit two timed 70-question mocks. You finish with a readiness verdict and a booking decision. Nothing is deployed in this step.

> 🧾 **Ledger Desk's ask:** Ledger Desk's larger prospects, Roshan Bakers and Indus Wholesale among them, now ask whether the people who build and hand over their AI workers hold a professional certification. Ledger Desk asks you to sit PCSF-P when your mocks show you are ready, not before.

> 🏁 **Meet or beat Duet and Dots:** The exam tests the judgment behind every meet-or-beat line in this bootcamp: when contracts, runtimes, models and evidence make your worker the better choice for a company, and when they don't.

> 🎓 **In a class?** This step isn't part of a class: you do it at home, on your own, after **class 17 of 17** and its milestone submission. Sit Mock A and Mock B timed, in the practice-questions skill's timed mode or on paper, at least two days apart, and keep `work/`, `PROMPTS.md` and `NOTES.md` as below. Studying on your own? Follow the step as written ([semester edition](../docs/semester-edition.md)).

> ⏱️ **Time.** About 14 to 20 hours: 3 for the map, 6 to 10 for revision, 1 for the scorer, and two 2-hour sittings with their reviews.

> 🧭 **No deploy.** This step adds no code to the worker, creates no Worker, Neon branch or database, and changes nothing in steps 1 to 21. Your work goes in `step-22-prepare-for-pcsf-p/work/` in your fork.

## Learn first

- [The PCSF-P exam guide](../docs/pcsf-p-exam-guide.md). The exam's format, its seven domains and 38 objectives, what is not on it, and how it is scored. Read all of it before anything else.
- [Chapter 40 overview: Composable AI Workers](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/overview/). This bootcamp's own chapter: the worker as bricks, and the one brick you swap.
- [Chapter 38 overview: Ambient AI Workers](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ambient-ai-workers/overview/). The ambient worker this bootcamp takes apart, new in the book.
- [Chapter 39 overview: Model-Independent AI Workers](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/keep-the-worker-change-the-model/overview/). Keep the worker, change the model, new in the book.
- The **Key concepts** and **Practice questions** of steps 1 to 21. The exam tests what you built, so the steps are your syllabus: each objective in the guide names the step that teaches it.
- [Worker Bricks](../docs/worker-bricks.md), especially "What the bricks guarantee, and what you measure", which several domains test.
- [The PCSF-F exam guide](https://github.com/panaversity/learn-ai-native-startup/blob/main/docs/pcsf-f-exam-guide.md). PCSF-P assumes the founder ideas PCSF-F tests (unit economics, the three records, tenancy, and in its Domain 9 the ambient worker and model independence); skim its domains and read any you have forgotten.
- [Take charge of your own learning](../docs/take-charge-of-your-own-learning.md). Revision is where it matters most: you choose what to revise from your own evidence.

## Why this step matters

A professional exam rewards judgment on situations you haven't seen, not recall of the steps you followed. You can only build that judgment from your own work, and you can only spend revision time well if you know, from evidence, where you are weak. A learner who sits the exam on a feeling of readiness usually revises what they already know. This step makes the evidence first and the decision second.

## The trap to avoid

Retaking a mock until you pass it. A mock you have seen measures memory, not judgment. Each mock is sat once, under exam conditions, and your misses are revised from the steps, never by re-reading the mock's answers until they stick. If you fail the gate on Mock B, you revise and then sit the exam later; you don't sit Mock B again and call it ready.

## The readiness gate

You are ready to book PCSF-P when both of these hold, in order:

1. **Mock A at 75 percent or better** (53 of 70), sat under exam conditions after your revision.
2. **Mock B at 80 percent or better** (56 of 70), with **no domain below 70 percent**, sat at least two days after Mock A and after you have revised every Mock A miss.

The exam's pass mark is 72 percent (51 of 70). The gate sits above it on purpose: a mock you have revised for is easier than an exam you haven't seen.

## What you will learn

- Read an exam blueprint and map every objective to evidence in your own work
- Find weak objectives from scores and misses, not feeling
- Revise by explaining your own design calls without AI, the way the exam asks
- Build a scorer that turns a sitting into domain percentages
- Sit a timed exam at pace, then decide honestly whether to book

## What you will build

- `work/objectives.md`: all 38 objectives, each with the file in your fork that shows it, your first rating, and your score on that objective's practice questions.
- `work/revision.md`: your revision plan by objective, and the explanations you wrote without AI.
- `work/score.ts` with its test: reads a mock's `answers.md` and your answers, and prints your score per domain and whether the gate holds.
- `work/sittings.md`, `work/missed-a.md`, `work/missed-b.md`: your two sittings, every miss with its cause and what you revised.
- `work/booking.md`: your verdict and booking decision.

## Key concepts

- **Blueprint**: the exam's list of domains, their weights and their objectives; it tells you where the 70 questions will come from.
- **Objective map**: each objective linked to the evidence in your fork that shows you can do it.
- **Readiness gate**: the scores that must hold before you book, set above the pass mark.
- **Miss log**: each wrong answer with its cause (didn't know, misread, fell for a distractor, ran out of time) and the revision it led to.
- **Pace**: about 1 minute 40 seconds per question; a sitting that runs out of time loses marks it had earned.

## Outline

1. Read the exam guide and map the 38 objectives to your fork.
2. Score each step's practice questions by objective to find your weak ones.
3. Revise weak objectives by explaining your own design calls without AI.
4. Build the scorer.
5. Sit Mock A, score it, log and revise every miss.
6. Sit Mock B, score it, apply the gate.
7. Decide, and book or plan the next sitting.

## Prerequisites

- [Step 21](../step-21-discovery-to-adopted-outcome/), and the steps before it built and tagged. You can start the map and the revision while step 21 is in review.
- [The main README](../README.md)

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep them in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Claude may help you plan, build the scorer and challenge your explanations; it must never open, quote or summarise the mocks before you sit them, and it never sits them for you.

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)) and work inside `step-22-prepare-for-pcsf-p/`. Create `work/`.

### The goal

An honest verdict on your readiness for PCSF-P, built from evidence: every objective mapped to your own work, your weak ones found and revised, and two timed mocks scored by your own scorer against the gate.

### The rails

- **Mocks are sat once, closed book.** No notes, no AI, no other tabs, 120 minutes, a basic calculator only. Don't open a mock's `answers.md` until its time is up, and don't let Claude open either mock before you have sat it. The one exception is the bootcamp's [practice-questions skill](../docs/practice-questions.md) in its timed mode: it shows one question at a time, word for word, gives no verdict or help until you finish, and writes your answers to `work/sittings.md` for your scorer.
- **Revision comes from the steps, not the mocks.** A miss sends you to the step and section its explanation names.
- **Explanations without AI.** For each weak objective, write the explanation yourself first; only then may Claude challenge it.
- **No changes to the worker.** This step touches only `work/` and `PROMPTS.md`.

### Your design call: your revision plan

You decide how to split your revision hours across the objectives, from your evidence: your ratings, your practice-question scores by objective, and the domain weights in the guide. Write the split and your reasons in `work/revision.md` before you start revising. Claude may challenge it (for example, an objective you rated strong but scored badly on); it doesn't choose for you.

### The work, in order

1. **Map the objectives.** For each of the 38 objectives in the guide, name the file in your fork that shows it (a manifest, a suite, a check, a `CHOICE.md`, a runbook), rate yourself 1 to 3, and say why.
2. **Score the practice questions by objective.** Sit every step's practice questions again without looking at the answers, then group your results by the PCSF-P objective each answer names. Any objective under 70 percent, or rated 1, is weak.
3. **Revise.** For each weak objective, re-read the step's Key concepts and brief, then write in `work/revision.md`, without AI: what the rule or brick is, why it exists, the design call you made in your fork and what you would change now. Then ask Claude to challenge each explanation with a case you haven't seen.
4. **Build the scorer.** `work/score.ts` reads a mock's answer key and domain table from its `answers.md`, and your answers from `work/sittings.md`, and prints right answers and percent per domain, the total, and whether the gate holds for that mock. Test it on a made-up sitting whose result you worked out by hand.
5. **Sit Mock A** ([questions](mock-a/questions.md)) under exam conditions, on paper or in the practice-questions skill's timed mode (`mock a`). Score it with your scorer. Log every miss in `work/missed-a.md` with its cause, and revise each from the step its explanation names.
6. **Sit Mock B** ([questions](mock-b/questions.md)) at least two days later, the same way. Score it and log misses in `work/missed-b.md`.
7. **Decide.** In `work/booking.md`: the gate, met or not; your weakest domain on each mock; and either your booking date or a dated plan for what you will revise before you sit the exam.

### Evidence to commit

Everything in `work/`, your prompts in `PROMPTS.md`, and a short `NOTES.md` with your verdict.

## Testing targets

- `work/score.ts` passes its test on a hand-worked sitting, and its result for your Mock A sitting matches a count by hand.
- Every one of the 38 objectives appears in `work/objectives.md` with a file in your fork, not a step README.
- Every miss in both miss logs has a cause and a revision.
- `work/booking.md` states the gate result in numbers.

## Submission checklist

- [ ] `work/objectives.md` maps all 38 objectives to evidence in your fork, with a rating and a practice-question score for each
- [ ] `work/revision.md`: your revision plan (your design call, written before revising) and an explanation written without AI for every weak objective
- [ ] `work/score.ts` with its test, passing
- [ ] Mock A and Mock B sat once each, under exam conditions, scored in `work/sittings.md`, with every miss logged and revised
- [ ] `work/booking.md`: the gate met or not, in numbers, and your booking date or revision plan
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote, in order, and no prompt asked Claude to open a mock before you sat it
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-22-done` and pushed

This step is graded pass or fail on the evidence in `work/`. Your mock scores don't decide the grade; an honest verdict does.

## References

- [The PCSF-P exam guide](../docs/pcsf-p-exam-guide.md)
- [Mock A](mock-a/questions.md) and [Mock B](mock-b/questions.md)
- [Worker Bricks](../docs/worker-bricks.md)

---

[← Step 21: From Discovery to Adopted Outcome](../step-21-discovery-to-adopted-outcome/) · [Roadmap](../README.md#roadmap)
