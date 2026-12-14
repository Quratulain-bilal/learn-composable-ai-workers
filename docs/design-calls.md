# Be the architect, not Claude's orchestrator

If the bootcamp makes the decisions and Claude builds them, you end up orchestrating Claude: pasting prompts, approving plans and checking tests. That is why the steps here give you briefs, not prompts. That is useful, but it isn't what a client pays an FDE or a founder for. Be the **architect**: you decide the shape of the system and the choices inside it, and Claude builds what you decided.

This matters even more in a bootcamp about architecture. Where the seams go, how big the runtime port is, which runtime a company gets: these are judgements, and a client will ask you to defend them.

## Rails, defaults and design calls

| Kind | Who decides | What you do | Examples |
| --- | --- | --- | --- |
| **Rail** | Fixed by the bootcamp, because getting it wrong hurts a client | Keep it, and be able to explain why it is there | Everything that governs lives outside the runtime; only `src/runtime/<adapter>/` imports a runtime; only `src/models/` calls a model; one source of truth for memory; the tenant comes from identity, never from input; the same reference day on every adapter; don't build a framework; every run has a budget; outside text is untrusted; a message is never an approval; quiet is a result |
| **Default** | Suggested by the bootcamp, so you have somewhere to start | Keep it or change it. If you change it, write why, and the step's tests must still pass | The suggested folder layout, file names, the order of the build, the attribute names in the trace shape |
| **Design call** | **You** | Think it through yourself first, let Claude challenge you, decide, and defend it | The **Your design call** part of each step's brief |

The rails are listed in `AGENTS.md` under **The bricks and contracts** and **Multi-tenancy**, and explained in [Worker Bricks](worker-bricks.md#the-rules-that-hold-on-every-runtime).

## Your architecture, from step 1

In step 1 you write `ARCHITECTURE.md` yourself: the bricks, which may call which, and the boundary rules in plain words, written so a script can check them. Claude checks it against the rails but doesn't rewrite it, and follows it from then on. Every design call that changes the shape updates it, and `scripts/check-architecture.sh` fails any change that crosses a boundary. When coding agents write most of the code, nobody reads every line: the architecture you own is the control.

## How to make a design call

1. **Think first, without Claude.** Write the question in the Decisions table of the step's `NOTES.md`, at least two ways to answer it, the one you choose and why. Then commit it in GitHub Desktop (`step-NN: design call`) before you ask Claude anything about it.
2. **Let Claude challenge you, not answer for you.** Your prompt asks Claude ([the challenge brief](#let-claude-challenge-you)) for the options you missed, what each costs, how your choice could fail, and the one question most likely to change your mind. Claude is told (in `AGENTS.md`) never to make the call for you.
3. **Decide.** Keep your choice or change it. If you change it, add a new dated row saying what changed and why; don't rewrite the first one.
4. **Defend it.** The grader reads the Decisions table, and at each milestone you explain one design call in your project defence.

## Let Claude challenge you

Every step's brief says what to make the challenge sharp on; the rest is the same each time. Your challenge prompt should ask Claude to:

- read your design call in `NOTES.md` (and `ARCHITECTURE.md` if the call changes the shape), and **not** give you its own answer;
- check every claim you made about a runtime, a library or the book against its current docs, and say which are wrong or unverified;
- name the sound options you missed, what each costs, and how your choice could fail for Sunrise Bakery and Ledger Desk (or your venture);
- answer the step's sharp question (the brief names it);
- ask you the one question most likely to change your mind, and stop;
- once you have decided, record your final choice in the Decisions table marked **Me**, and build that choice.

One way to write it, which you should adapt to the step:

```text
Read my design call in NOTES.md. Don't give me your answer or rewrite my options. Check each claim I made against the current docs and tell me which are wrong or unverified. Then tell me which sound options I missed, what each costs, how my choice could fail for Sunrise Bakery and Ledger Desk, and [the step's sharp question]. End with the one question most likely to change my mind, and wait. When I have decided, record my choice in the Decisions table marked "Me".
```

Claude is told in `AGENTS.md` never to make the call for you, so if you ask it to choose, it will refuse and give you a smaller question instead.

## The Decisions table

```markdown
## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| How the open runtime receives tools (design call) | Over MCP from my server; in process from the registry | Me | In process avoids a network hop per tool call and the trusted context comes from the adapter, not a token | If a second team's runtime must reach the tools from outside my Worker |
| Trace attribute names | OpenTelemetry generative AI names plus bricks.*; my own names | Default I kept | Standard names work with more tools | Never |
| Only the adapter imports a runtime | (none) | Rail | Otherwise a swap touches every file | Never |
```

For **Who decided**, write one of: **Me**, **Rail**, **Default I kept**, or **Claude's suggestion I accepted**. Be honest. The step's design call must say **Me**, with options you actually weighed.

## How it is graded

- The rubric in [SUBMITTING.md](../SUBMITTING.md#9-how-each-step-is-graded) gives a point in every step for **Own decisions**, and a committed design call is one of the three gates.
- Each [project defence](../SUBMITTING.md#10-defend-your-project) includes one decision you made yourself.

This is the same habit as [taking charge of your own learning](take-charge-of-your-own-learning.md): if you can't explain why it is built this way, you haven't learned it yet.

---

[Back to the README](../README.md) · [Worker Bricks](worker-bricks.md) · [The Panaversity AI Method](panaversity-ai-method.md)
