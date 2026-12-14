# Write your own brief

This is an advanced bootcamp. In the Academy each step gave you prompts to paste, and Part II gave you fewer; here, from step 1 on, each step gives you a **brief**: what to achieve, the architecture it must have, the rails, your design call, the work in order and the evals that must pass. Turning that into instructions Claude can act on is your job, because it is the job a client pays for. An FDE or a founder never gets a prompt from the customer, only a problem and some constraints.

This page shows how, with step 1 worked through once.

## What a step's brief gives you

| Part of the step | What it tells you | What you turn it into |
| --- | --- | --- |
| **Start** | How to copy the previous step and name its resources | Your first prompt of the step |
| **The goal** | What must be true at the end, and why | The outcome and "Done when" of each prompt |
| **The architecture** | Files, contracts, folders, which part may call which | The format and the constraints |
| **The rails** | Rules you don't get to change | Constraints you state in every prompt they touch |
| **Your design call** | The decision that is yours | Your Decisions row first, then a challenge prompt ([how](design-calls.md#let-claude-challenge-you)) |
| **The work, in order** | The pieces of work, without the wording | One prompt (or a short thread of them) per piece |
| **Acceptance: tests and evals** | The checks that decide whether the step is done | The checks each prompt must end by running |

## From a piece of work to a prompt

For each item in **The work, in order**, write a [four-part brief](panaversity-ai-method.md#step-3-write-the-four-part-brief):

1. **Outcome, with a "Done when".** What should exist when Claude stops, and the test that shows it. Take it from the goal and the acceptance section, not from your memory of the step.
2. **Context.** The files and folders to work in, the book lessons or docs to read first, and your design call if this piece builds it. Name `AGENTS.md`: it holds the rails Claude must follow.
3. **Format.** Where the result goes (the file names the architecture gives), and what you want back: a plan first, a diff, a table, a size in lines.
4. **Constraints.** The rails this piece touches, plus your working rules: tests first where the step says so; no live model call without a command and budget you approve; never commit or push; don't touch the step's `README.md`; stop and ask if a shared brick or the port must change.

End every prompt with **"list anything you couldn't verify"**, so you know where to start your review.

## Habits that make it work

- **Ask for a plan before a big change.** "Plan it and wait for my approval" costs one message and saves a wrong afternoon.
- **One piece of work per prompt.** A prompt that asks for the contract, the tests and the refactor at once gets all three half done.
- **Tests and evals before code** where the step builds a contract or a safety check. A test written after the code tends to test what the code does, not what it should do.
- **Say what not to do.** "Don't change anything yet", "don't invent the expected outcome", "don't edit `ARCHITECTURE.md`; I will".
- **Name the source that wins.** The step's brief and `AGENTS.md` beat a vendored skill, a blog post or Claude's habits.
- **Read what comes back,** then improve the prompt, not just the code. If you had to correct Claude twice for the same thing, the prompt was missing something.

## Keep your prompts in `PROMPTS.md`

Every step folder gets a `PROMPTS.md` with the prompts you sent, in order. It is part of the submission checklist, and the grader reads it beside your Decisions table to see that you directed the work. Keep it short:

```markdown
# Prompts: step NN

## 1. Copy the previous step
<the prompt, as sent>

## 2. ...
<the prompt>
Rewrote once: the first version didn't say "tests first", and Claude wrote the code before the tests.
```

You don't need to paste the conversation, only your prompts, and a line under any prompt you had to rewrite saying why. Never paste a key, a token or client data.

## A worked example: step 1

Here are step 1's first two pieces of work, turned into prompts. Use them as a model, then write the rest of step 1, and every later step, yourself.

**From the Start paragraph.** The brief says: copy your ambient worker and its MCP server from your last Part II step, with the copy rules in `AGENTS.md`, renamed resources, a fresh `.dev.vars`, a Neon branch, today's date, and everything passing before you change anything.

```text
Read AGENTS.md, especially Step folders. I want my ambient worker from my last completed step in my Part II fork (learn-ambient-ai-workers/step-16-run-it-anywhere-then-decide), with its MCP server, copied into step-01-take-inventory/. Follow the copy rules in AGENTS.md: skip what they list, rename every deployed resource to bricks-step-01-<part>, make a fresh .dev.vars from the example, plan a Neon branch bricks-step-01 from my last branch, and set compatibilityDate to today in UTC. List the plan first and wait for my approval. Done when the typecheck, the tests and the reference day with its quiet days (with my existing runner, from recorded answers) pass against the frozen answer key as they did before. Don't call a model live, and never commit or push. List anything you couldn't verify.
```

(Used a Domain Switch Fork in Part II? Copy that worker instead, and run your venture day too.)

**From "The work, in order", item 1.** The brief says: draft the inventory after reading `docs/worker-bricks.md` and book lessons 4.1 and 32.1; nothing is fixed yet. The architecture section says what each row holds.

```text
Read docs/worker-bricks.md and book lessons 4.1 and 32.1. Then draft step-01-take-inventory/INVENTORY.md: one row per file or folder, with its brick (from the list in worker-bricks.md), "clean" or "leaks", and for each leak the line that leaks, quoted, its kind (a runtime import, a rule only in a prompt, memory in the runtime's own store, a trace only one runtime produces, a duty or pending decision kept in the runtime's session, a model called outside the model port) and the step that will fix it. Below the table, list every runtime and harness package with the exact version my package.json pins. Done when every file in the step folder has a row. Don't change any code. List the rows you were least sure of, so I check those first.
```

Notice what the prompts carry over from the brief (the file names, the brick list, the six kinds of leak, the rails) and what you added (your folder names, "wait for my approval", "list the rows you were least sure of"). Item 2 of step 1, checking the inventory yourself, has no prompt at all: some work in every step is yours alone.

---

[Back to the README](../README.md) · [The Panaversity AI Method](panaversity-ai-method.md) · [Be the architect](design-calls.md)
