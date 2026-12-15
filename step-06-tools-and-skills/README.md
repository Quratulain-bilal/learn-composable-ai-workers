# Step 06: Tools and Skills That Travel

The worker's hands and its know-how must work on any runtime. In this step you give every tool one definition in a **tool registry** (name, description, Zod input and output, annotations, the role it needs, and its code) and expose that one definition two ways: over MCP, for runtimes that reach tools through MCP, and in process, for a runtime that calls them as functions. Then you make your skills portable: each `SKILL.md` names the KSoR document and version it encodes, and reaches a runtime natively where the runtime loads skills, or through Skills over MCP where it doesn't. A contract test proves both exposures list the same tools and skills.

> 🧾 **Ledger Desk's ask:** Last month a fix to the "cash on payday" tool reached the MCP connector Nadia uses in Claude but not the worker's 07:30 brief, and she saw two different payday balances on the same morning. Ledger Desk wants one definition of every tool and every skill, wherever it runs, whether Nadia asks or a duty wakes the worker.

> 🏁 **Meet or beat Duet and Dots:** Both products reach thousands of apps through the vendor's own catalog. Your tools are one registry, served over MCP, an open standard, and in process. Any runtime can use them, and every tool is granted per duty.

> 🎓 **In a class?** This step is part of **class 4 of 17**, with step 7. Open the [class 4 workspace](../docs/classes/class-04.md) for the day's plan and the brief. In class: work items 1 and 2. At home: work items 3 to 6, the run evidence, the practice questions and `NOTES.md`. Studying on your own? Follow the step as written and submit once at the end ([semester edition](../docs/semester-edition.md)).

## Learn first

- [40.1 A worker made of bricks](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/ai-workers-from-bricks/a-worker-made-of-bricks/). What a brick and its studs are, and the worker's parts in four layers.
- [17.1 How does an AI app ask a connector for help?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/mcp-in-one-picture/). MCP in one picture.
- [17.2 How does the model pick the right tool?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/a-tool-is-its-description/). A tool is its description, on every runtime.
- [22.4 Which tools can the worker see, and where does each call run?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/tools-and-where-each-call-runs/). In-process tools and MCP tools on an SDK.
- [16.7 One skill, three bundles](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/one-skill-three-bundles/). The same skill packaged for different hosts.
- [23.6 Which parts of my plugin can a hosted worker use?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/what-travels/). What travels to a hosted runtime and what doesn't.

**Official docs:**

- [MCP tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools). Tool definitions, structured output and annotations.
- [Agent Skills specification](https://agentskills.io/specification). The `SKILL.md` format every runtime reads.
- [MCP extensions](https://modelcontextprotocol.io/extensions/overview). Where Skills over MCP is defined, and its client support.
- [Building Effective AI Agents](https://assets.claude.com/60433f5575ffbd2e55712e1ddb6d2bdb7bada56b.pdf) (Anthropic guide; optional). Its tool advice: paginate, filter and truncate, and cap what one tool returns (it suggests about 25,000 tokens) so a result never floods the worker's context.

## Why this step matters

Two copies of a tool drift. Two copies of a skill drift faster, because nobody tests prose. If a runtime swap means re-writing tools and skills for the new runtime, you haven't got a brick, you've got a second product.

## The brick: tools and skills

- **What it is.** A tool registry with one entry per tool, and a `skills/` folder of `SKILL.md` files with versions.
- **Why a worker needs it as a brick.** Every runtime needs the worker's hands and know-how, but each takes them in a different shape. One source with thin exposures keeps them identical.
- **The contract.** Each registry entry is a Zod 4 object (name, description, input and output schemas, `readOnlyHint` and `destructiveHint`, the role it needs, the handler). The MCP exposure and the in-process exposure are generated from it, and every handler calls `authorize` from step 4 first. Each skill's front matter names its version and the KSoR document and version it encodes.
- **What stays runtime-specific.** How a runtime is given the tools (an MCP server address, or a list of functions) and whether it loads skills natively. That translation goes in the adapter in step 12, not here.

## What you will learn

- Define a tool once and expose it over MCP and in process without copying it
- Keep skills in one format with versions and their KSoR source
- Prove two exposures are identical with a contract test
- Make your own design call about how each runtime will receive tools and skills

## What you will build

- `src/tools/registry.ts`: every tool your worker and MCP server use, defined once. Your MCP server's tools are generated from it (`createMcpHandler`, standard MCP only) and so is an in-process list for runtimes that call functions.
- Every handler calls `authorize(action, trustedContext)` before it acts. The trusted context reaches an MCP tool from the verified token, and an in-process tool from the adapter, never from the arguments.
- `skills/<name>/SKILL.md` for each skill, with `version`, `ksor_document` and `ksor_version` in the front matter, served through Skills over MCP by your server and readable as plain files by a runtime that loads skills itself.
- `tests/contract/exposures.test.ts`: lists tools and skills through both exposures and fails if any name, description, schema, annotation or version differs.
- Deployed as `bricks-step-06-<part>` on `bricks-step-06`.

## Key concepts

- **Tool registry**: the single source of every tool's definition and code.
- **Exposure**: one way a runtime receives tools: over MCP, or in process.
- **Skills over MCP**: an MCP extension that serves skills from a server, so any MCP client can use them.
- **Exposure contract test**: a test that both exposures of the registry are identical.

## Prerequisites

- [Step 5](../step-05-the-output-contract/)

## Build it from the brief

> 🧭 **A brief, not prompts.** This step tells you what to achieve and the shape it must have, not what to type. Write your own prompts from it ([how](../docs/writing-your-own-brief.md)), keep every prompt you send in `PROMPTS.md`, and work with the [Panaversity AI Method](../docs/panaversity-ai-method.md). Finish with the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step).

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 5 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-06-<part>`, a Neon branch `bricks-step-06` from `bricks-step-05`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 5.

### The goal

Every tool and skill defined once, reaching any runtime by either path (over MCP or in process) with nothing lost on the way, and proof that the model chooses the same tools whichever path it gets.

### The architecture

- `src/tools/registry.ts`: one Zod 4 entry per tool (name, description, `z.object` input and output schemas, `readOnlyHint` and `destructiveHint`, the role it needs, the handler). The MCP exposure (`createMcpHandler`, standard MCP only) and an in-process list are generated from it, and every other copy is removed.
- Every handler calls `authorize` first. The trusted context reaches an MCP tool from the verified token and an in-process tool from the caller, never from the arguments.
- `skills/<name>/SKILL.md` in the Agent Skills format, with `version`, `ksor_document` and `ksor_version` in the front matter, served through Skills over MCP (per-company skills only to that company, list and read results with `cacheScope: "private"`, as in Part II's MCP server) and readable as plain files by a runtime that loads skills itself.
- `tests/contract/exposures.test.ts`: lists tools and skills through both exposures and fails on any difference in name, description, schema, annotation or version.

### The rails

- One definition per tool and per skill.
- Every handler calls `authorize` first, on both paths.
- Standard MCP only; no client-specific APIs.
- What a runtime supports is checked in its current docs, never guessed.

### Your design call: how each runtime receives tools and skills

Yours: for each runtime on the [list](../docs/worker-bricks.md#which-runtime-from-which-program), including the one you will add in step 13, whether it gets tools over MCP or in process, and skills natively or through Skills over MCP, and why. Think about latency, what the runtime supports today, and where the trusted context comes from on each path. Write the call in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-06: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp for this call: have Claude check every claim you made about what a runtime supports against its current official docs, and tell you how the trusted context could be forged on each path you chose.

### The work, in order

1. Find every tool and skill and every place each is defined (server code, in-process lists, the runtime's own tool configuration, skill files, prompts that describe a tool), and the differences between copies.
2. Make your design call.
3. The exposure test first, then the registry; remove the other copies.
4. Move the skills into the shared format and serve them; extend the exposure test to skills. In `NOTES.md`, list which runtimes read these files natively today, each with the doc that says so.
5. Prove the drift is gone: change one tool's description in the registry, show the change reached both exposures, then revert it.
6. Build the `tool-choice` eval suite below and run it through both exposures.

### Evidence to commit

The registry and both exposures, `skills/`, the exposure test, `evals/cases/tool-choice/` with both exposures' results, the drift experiment and runtime list in `NOTES.md`, and `PROMPTS.md`.

## Acceptance: tests and evals

**Tests**

- The exposure contract test for tools and skills.
- `authorize` runs first in every handler, on both exposures.

**Evals: the `tool-choice` suite** (`evals/cases/tool-choice/`)

- At least 10 cases where the right tool (and its key arguments) is known, including at least 2 where the right answer is no tool and 2 where a skill must be loaded first. Scored by code from the trace: the tools called, in order, with their key arguments.
- Run twice, once with the tools over MCP and once in process. The two scores match within the tolerance in your step 2 design call, and any case that differs is explained in `NOTES.md`.
- The gate passes.

## Practice questions

> 📝 **Practice for PCSF-P.** Fifteen scenario questions on what this step builds, in the style of the PCSF-P exam (Panaversity Certified Startup Founders Professional), enough to cover the step's key ideas. Answer each on your own first, in about two minutes, before you see its answer: on your own with the answers at the end, or with the practice-questions skill. They were written for this bootcamp and won't appear on the exam or in the mocks, and they aren't graded or part of the submission checklist. Note your score in `NOTES.md`, and for every miss read the lesson the answer names. Each answer names the PCSF-P domain and objective it practises. You can also answer them with the [practice-questions skill](../docs/practice-questions.md): ask it for `practice questions for step 6` and it shows one question at a time, waits for your answer, then marks it from the key and explains it, gives you the `Practice:` and `Missed:` lines for `NOTES.md`, and offers the book's own quiz questions for this step's lessons. In a class, practice questions are home work.

**1.** A developer improves `match_invoice`'s description in the MCP server but forgets the copy in the Agent SDK's in-process tool list. Runs on the Agent SDK keep picking the wrong tool. What prevents this? *Choose one.*

- **A.** Copy every change to both lists by hand, with a checklist item for it in each pull request.
- **B.** Treat the MCP list as the source, and regenerate the in-process list each time a release ships.
- **C.** Shorten both descriptions to one line each, so there is less text that can drift between them.
- **D.** Define each tool once in a registry, generate both exposures from it, and test that they match.

**2.** Where does `authorize` run for a tool that is exposed both over MCP and in process? *Choose one.*

- **A.** In the MCP server's middleware only, since in-process calls come from code the team already trusts.
- **B.** First in the handler, with the trusted context from the token over MCP and from the adapter in process.
- **C.** In the adapter only, since the adapter sits between the model and every tool call it makes.
- **D.** In the model's instructions, given that the model is what decides which tool to call in the first place.

**3.** Why does each `SKILL.md` in this bootcamp name `ksor_document` and `ksor_version` in its front matter? *Choose one.*

- **A.** So anyone can see which approved rule a skill encodes, and update it when that rule changes.
- **B.** So the runtime loads the KSoR document instead of the skill whenever both of them are available.
- **C.** So the model can cite the skill's own file path as the source when it explains an answer.
- **D.** So the skill is loaded only for companies that have bought the KSoR add-on for their plan.

**4.** A runtime a learner adds in step 13 can't load `SKILL.md` files itself, but it can connect to MCP servers. How does it get the worker's skills? *Choose one.*

- **A.** Paste every skill into its system prompt, so that runtime has all of them in front of it on every run.
- **B.** Rewrite each skill as a tool, as a runtime that can't load skills is only able to call functions.
- **C.** Through Skills over MCP, which serves the same skill files from your server to any MCP client.
- **D.** Leave skills out for that runtime, and rely on what the model already knows about bookkeeping.

**5.** Crescent Sweets' own skill appears in Sunrise Bakery's skill list, because a shared cache stored one company's list response. What is the fix? *Choose one.*

- **A.** Serve per-company skills only to their company, and cache caller-dependent results as private.
- **B.** Prefix each per-company skill with its company's name, so that each model picks only its own.
- **C.** Turn off caching for every skill, shared or per company, so each list is built fresh on every call.
- **D.** Tell the model not to use skills meant for other companies whenever it lists the skills.

**6.** Step 6's exposure contract test lists tools and skills through both exposures. What does it compare? *Choose one.*

- **A.** Only the names; after all, a model picks its tools by name and never reads the rest of the entry.
- **B.** The answers the model gives through each exposure, compared from a set of recorded runs.
- **C.** The latency of each exposure, so whichever one is faster becomes the default for every runtime.
- **D.** The name, description, schemas, annotations and version of every tool and skill.

**7.** The registry marks `pay_supplier` with `destructiveHint: true`. Why set annotations in the registry rather than per exposure? *Choose one.*

- **A.** Read-only tools run faster, since a tool with the hint set skips its database transaction.
- **B.** `authorize` can then skip every read-only tool, since those need no check before they run.
- **C.** Every exposure then carries the same hints, so clients treat the tool the same way.
- **D.** The model can't call a destructive tool at all until the user types the tool's exact name.

**8.** On the Claude Agent SDK, where does an in-process tool's code run when the model calls it? *Choose one.*

- **A.** On Anthropic's servers, given that the SDK sends each tool's code along to the model to run.
- **B.** In your own process, next to your code, so it reaches your systems only through the door.
- **C.** In the model provider's sandbox, which has network access to your database by default.
- **D.** In the MCP client, which forwards each call on to the nearest MCP server it can find.

**9.** After a swap, the new runtime picks `search_invoices` when it should pick `get_invoice` far more often than the old one did, with the same descriptions. What should the learner do first? *Choose one.*

- **A.** Read both traces, then improve the shared description and rerun the golden set on both.
- **B.** Write a second description used only by the new runtime, tuned to how its model reads tools.
- **C.** Add a line to the new runtime's system prompt saying which of the two tools to use when.
- **D.** Remove `search_invoices`, so the new runtime has fewer similar tools to choose between.

**10.** A team moves its plugin's parts to a hosted runtime: two skills, a connector, and a hook that blocks writes to closed accounting periods. The hosted runtime runs skills and connectors but not hooks. What happens to the hook's check? *Choose one.*

- **A.** It stays in the plugin, as a hook that doesn't run still documents the rule for reviewers.
- **B.** It becomes a sentence in one of the skills, so the worker reads the rule whenever that skill loads.
- **C.** It is dropped; after all, the hosted sandbox already keeps the worker away from closed periods.
- **D.** It moves into `authorize` or the door, where it holds whichever runtime calls the tool.

**11.** A team defines its tools once for MCP and again as in-process functions for a second runtime. What does step 6 replace this with? *Choose one.*

- **A.** One tool registry that both exposures read, with a test that they match.
- **B.** MCP only: every runtime can reach an MCP server over the network.
- **C.** Two copies kept in sync by a reviewer who compares them before each release.
- **D.** In-process tools only: they avoid the network cost of MCP calls.

**12.** What does the exposure contract test check? *Choose one.*

- **A.** That every tool responds within the latency budget on both runtimes.
- **B.** That both exposures offer identical tool names, schemas and annotations.
- **C.** That the model picks the right tool for each golden case on both runtimes.
- **D.** That each tool's code has been reviewed by a person before it is exposed.

**13.** A learner rewrites a tool's description and the `tool-choice` suite drops from 96 to 81 percent. What does that tell them? *Choose one.*

- **A.** The suite is broken: a change to a description shouldn't affect the model at all.
- **B.** The model is getting worse, so the learner should switch to a newer model.
- **C.** The description is part of the prompt, and the new wording misleads the model.
- **D.** The runtime cached the old description, so the learner should restart it.

**14.** Why does step 6 serve skills over MCP rather than copy them into each runtime's own skill folder? *Choose one.*

- **A.** Skills over MCP lets any MCP client use one copy, so runtimes don't drift.
- **B.** Skills over MCP is faster to load than a skill folder on every runtime.
- **C.** Runtime skill folders can't hold scripts, so skills with code must use MCP.
- **D.** Skills over MCP lets the model edit a skill during a run and save it back.

**15.** Which tool annotation matters most for a tool that marks an invoice as paid? *Choose one.*

- **A.** `readOnlyHint: true`, so clients show it without asking anyone first.
- **B.** `destructiveHint: true`, so clients know it changes data and can confirm.
- **C.** `openWorldHint: false`, so the model believes it can't reach other systems.
- **D.** No annotation: `authorize` already decides whether it may run.

### Answers

<details>
<summary>Open the answers only after you have answered them all</summary>

**1. D.** One definition with thin exposures keeps a tool identical on every runtime, and the exposure contract test catches drift. (A) a checklist relies on someone remembering, which is exactly what failed here; (B) between releases the two lists still differ, and the tests run on the stale one; (C) shorter descriptions still drift, and they make tool choice worse on every runtime. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures). Read:* [17.2 How does the model pick the right tool?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/a-tool-is-its-description/)

**2. B.** Every handler checks first on both paths, and on neither path does the context come from the arguments. (A) in-process calls are still the model's choices, so they need the same check; (C) an adapter adds no rules, and an MCP call from another client never passes through it; (D) an instruction is a request; the check has to run in code the model can't skip. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures). Read:* [22.4 Which tools can the worker see, and where does each call run?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/tools-and-where-each-call-runs/)

**3. A.** A skill is know-how drawn from approved knowledge; naming the source and version makes it checkable and keeps it current. (B) the skill is still what the runtime loads; the fields record where it came from; (C) answers cite approved knowledge by document and version, not a skill's file path; (D) the fields say what the skill encodes; who may load it is decided elsewhere. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures). Read:* [16.7 One skill, three bundles](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/one-skill-three-bundles/)

**4. C.** Skills over MCP lets any MCP client use the same skills, so there is still one copy of each. (A) every skill then sits in every run's context, and it is a second copy that can drift; (B) turning know-how into tools changes what it is and creates a second copy to keep in sync; (D) the worker then behaves differently on that runtime, which the golden set will show. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures). Read:* [23.6 Which parts of my plugin can a hosted worker use?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/what-travels/)

**5. A.** Per-company skills are listed and served only to their company, and caller-dependent results use a private cache scope. (B) a name is a hint to the model; the other company's skill is still served; (C) it hides the bug at a cost, but the list itself still isn't filtered by company; (D) an instruction doesn't stop the data reaching the wrong company. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures). Read:* [17.1 How does an AI app ask a connector for help?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/mcp-in-one-picture/)

**6. D.** Anything a runtime reads must match across exposures, or the same worker behaves differently on two runtimes. (A) models read descriptions and schemas to choose and fill tools (book 17.2); (B) answers depend on the model; the test checks the definitions, which don't; (C) speed is a design call; the contract test is about whether the two are identical. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures). Read:* [22.4 Which tools can the worker see, and where does each call run?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/tools-and-where-each-call-runs/)

**7. C.** Annotations are part of the definition, so each exposure inherits them and none can forget. (A) hints tell clients how to treat a tool; they don't change how the handler runs; (B) every handler calls `authorize`; reading the wrong company's data is still a breach; (D) a hint asks the client to confirm; nothing makes the user type a name. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures). Read:* [17.2 How does the model pick the right tool?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/a-tool-is-its-description/)

**8. B.** The model only chooses the call; an in-process tool runs in your program (book 22.4). (A) the SDK sends the tool's definition, never its code; (C) that describes a hosted sandbox tool, not an in-process tool, and a sandbox's network starts closed; (D) in-process tools don't use MCP at all; that is what makes them in process. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures). Read:* [22.4 Which tools can the worker see, and where does each call run?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/tools-and-where-each-call-runs/)

**9. A.** A tool is its description on every runtime; fix it once in the registry and measure on both. (B) two descriptions are two definitions, and the exposure contract test exists to stop that; (C) that puts tool choice in one runtime's prompt, a rule only one runtime has; (D) it hides the problem by taking a tool away from both runtimes. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures). Read:* [17.2 How does the model pick the right tool?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/a-tool-is-its-description/)

**10. D.** Skills and connectors travel; a check a hook made must move somewhere every route passes through. (A) a hook that never runs enforces nothing; (B) that turns a rule enforced in code into advice the model may skip; (C) a sandbox limits where code runs, not which accounting periods a tool may write. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures). Read:* [23.6 Which parts of my plugin can a hosted worker use?](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/what-travels/)

**11. A.** One source of every tool's definition and code; each exposure is generated from it and tested. (B) some runtimes take tools in process, and forcing MCP may not fit them; (C) a reviewer misses drift that a test catches every time; (D) dropping MCP loses the clients that connect over it. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures). Read:* [22.4 Which tools can the worker see, and where does each call run?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/tools-and-where-each-call-runs/)

**12. B.** Both exposures must offer the model exactly the same tools, or runtimes behave differently. (A) latency is measured in traces, not by the exposure test; (C) tool choice is the `tool-choice` eval suite's job; (D) review is process; the test checks the two exposures are the same. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures). Read:* [22.4 Which tools can the worker see, and where does each call run?](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/tools-and-where-each-call-runs/)

**13. C.** A tool's description is how the model chooses; changing it changes behaviour. (A) the model reads descriptions to choose, so the suite is doing its job; (B) nothing about the model changed; the description did; (D) a caching guess skips the obvious cause the suite points at. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures). Read:* [17.2 How does the model pick the right tool?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/a-tool-is-its-description/)

**14. A.** One served copy means one version of each skill, whatever runtime reads it. (B) speed isn't the reason; one source of truth is; (C) skill folders can hold scripts on runtimes that support them; (D) a worker editing its own skills mid-run is exactly what release control prevents. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures). Read:* [16.7 One skill, three bundles](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/one-skill-three-bundles/)

**15. B.** Annotations tell clients what a tool does; a write that can't be undone should say so. (A) marking a write as read-only is false and removes a client's chance to confirm; (C) this hint describes reach, not that the tool changes a payment; (D) `authorize` decides permission; annotations inform the client, and both matter. *PCSF-P Domain 3, Tools, Skills, Records and Memory (3.1 One Tool Registry, Two Exposures). Read:* [17.2 How does the model pick the right tool?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/a-tool-is-its-description/)

</details>

## Submission checklist

- [ ] `src/tools/registry.ts` is the only definition of every tool, with both exposures generated from it
- [ ] Skills in `skills/` with version and KSoR source, served through Skills over MCP
- [ ] The exposure contract test passes, and the drift experiment is shown in `NOTES.md`
- [ ] `NOTES.md` lists which runtimes load skills natively today, each with its doc link
- [ ] **Tenant isolation:** a per-company skill is listed and served only to that company, and the trusted context on each exposure comes from identity, not arguments; the cross-tenant suite passes on `bricks-step-06`
- [ ] **Evals:** the `tool-choice` suite run through both exposures, with matching scores or every difference explained, and the gate passes
- [ ] **Your prompts:** `PROMPTS.md` holds the prompts you wrote from the brief, in order, with a line on each one you had to rewrite and why
- [ ] **Decisions:** the Decisions table in `NOTES.md` shows your design call, committed before the code that builds it, with who decided each choice ([how](../docs/design-calls.md))
- [ ] **Reflection** ([how](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect)): what you learned, what was hard and how you got past it, what you will learn next on your own
- [ ] Tagged `step-06-done` and pushed

## References

- Book: [Chapter 16, Skills and Plugins](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/), [Chapter 17, Building Connectors](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/)
- Part I [step 10, Skills over MCP](https://github.com/panaversity/learn-mcp/tree/main/step-10-skills-over-mcp)

---

[← Step 5: The Output Contract](../step-05-the-output-contract/) · [Roadmap](../README.md#roadmap) · [Step 7: Records Outside the Runtime →](../step-07-records-outside-the-runtime/)
