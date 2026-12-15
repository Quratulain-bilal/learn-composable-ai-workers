# Your step notes: the layout

Every step's `NOTES.md` uses this layout, so a grader, a classmate or you, weeks later, can find things fast. You write it yourself, in your own words: Claude may help you set up the headings, and records your final design call in the Decisions table, but the answers are yours. Each step's submission checklist says what else its notes must hold (the rows you corrected in the inventory, Ledger Desk's answer, the zero-bytes proof, the drills, the readout link and so on); put each under its own heading.

```markdown
# Step NN notes: <the step's title>

Workers: https://bricks-step-NN-worker.<your-subdomain>.workers.dev, https://bricks-step-NN-connector.<your-subdomain>.workers.dev/mcp   (every Worker this step deployed)
Resources: Neon branch bricks-step-NN, queues, Workflows, Durable Objects, sandboxes, mail routes   (what this step deployed or created)
Runtime: <runtime adapter>, <provider and model>, budget per run <amount>   (from step 13, both runtimes)
Route: Semester edition / On my own   (keep one)
Hours: in class ___ · at home ___ · total ___   (on your own, "in class" means your build sessions)
Defence video: <link>   (steps 9, 14 and 19)

## What I built and how to run it

<a short explanation, in your words: what the step added to the worker and its bricks, and the commands to run it>

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| <this step's design call> (design call) | <at least two> | Me | <why> | <what evidence would change it> |

## Evidence

<where the run evidence is: run.md, trace.png, the eval results (`npm run evals`) and the gate, and from step 13 the run on each runtime>

## Client role-play

<three lines, in the classes that have one: what the client said, what you learned, what you changed>

## AI-free challenge

<one line, in the classes that have one: what you found, and what you couldn't>

## <one heading for anything else the step's checklist asks for in NOTES.md>

## Practice

Practice: 11 of 14 (1 B, 2 D, 3 A, …)
Missed: 4 (4.2, re-read 38.2), 9 (1.4, re-read 40.4)

## Reflection

- What I learned:
- What was hard, and how I got past it:
- What I will learn next on my own:
```

Step 22 keeps a short `NOTES.md` (route, hours, your verdict and the reflection); its evidence is in `work/`.

**Why the route and the hours?** The hours in each step are estimates, and the [semester edition](semester-edition.md) is being piloted. Your hours in class and at home, on your route, tell us which steps are too long.

**Why the Decisions table first?** Your design call is written and committed before you ask Claude about it, so it is the first thing in the notes that you write. A change of mind is a new dated row, never a rewrite ([Design calls](design-calls.md)).

**Why the `Practice:` lines?** The practice questions aren't graded, but the record of what you missed, and the lesson you re-read for each miss, shows you where to revise before the mocks in step 22, whose first work items group your practice results by PCSF-P objective. The [practice-questions skill](practice-questions.md) gives you both lines at the end of a step's questions.

The [work-checker skill](work-checker.md) checks that the Workers' URLs, the runtime, the route and the hours are filled in, that the Decisions table has this step's design call marked **Me** and that it was committed before the code, that the defence link is there where the step needs one, and that the three reflection lines are written. It reports a missing practice record as a reminder, never as a failure.
