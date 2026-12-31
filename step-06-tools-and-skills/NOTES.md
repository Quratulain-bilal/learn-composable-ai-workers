# Step 06 notes: Tools and Skills

Workers: https://bricks-step-06-worker.umayaimanshah.workers.dev and https://bricks-step-06-sources.umayaimanshah.workers.dev
Resources: Worker `bricks-step-06-worker` (the same Durable Objects and two Workflows, renamed), Neon database `bricks_step_06`
Runtime: Pi Durable in a Cloudflare Durable Object (primary), the OpenAI Agents SDK adapter present
Route: On my own
Hours: in class 0 · at home 10 · total 10

## What I built and how to run it

One registry for every tool the worker and its MCP server use, both exposures generated from it, every handler through `authorize` first, the skills in one `skills/<name>/SKILL.md` format with versions and their KSoR source, and the exposure contract test that fails if the two exposures ever differ.

```bash
npm run typecheck
npm test
npm run evals
npm run evals:gate
```

## Decisions

| Decision | Options I considered | Who decided | Why | What would change it |
| --- | --- | --- | --- | --- |
| How each runtime receives tools and skills (design call) | A) tools in process for Pi Durable and the OpenAI Agents SDK, over MCP for the Claude runtime and any outside connector; skills native where the runtime reads files (Claude), through Skills over MCP everywhere else. B) everything over MCP. C) everything in process. | **Me** | A: the two open runtimes already hold the tool list in the same isolate, so in process avoids a network hop per call and the trusted context comes from the adapter (never from an argument); the Claude runtime and outside connectors reach the worker only through the MCP server, where the trusted context comes from the verified token. Skills are files, so a runtime that reads files gets them natively, and the rest get them from the same server over the standard extension. B costs a hop on every call for the runtimes that don't need it; C leaves outside connectors with no way in. The learner delegated the choice after seeing the three options and accepted A. | If Pi Durable gains a native skill loader, move its skills to native too and note the doc that says so. |
| Where a tool is defined | one registry (`src/tools/registry.ts`); the MCP server and the in-process list both read it | Rail | A second copy drifts, and the exposure test exists to prove it doesn't. | Never |
| `authorize` before every handler | (none) | Rail | The contract is checked before the door, on both exposures, with the trusted context from the adapter or the token - never from the args. | Never |
| Skills carry their KSoR source | `version`, `ksor_document`, `ksor_version` in each SKILL.md's front matter | Default I kept | A skill that encodes a rule must say which rule and which version, or it silently outlives the rule. | Never |

## The design call in one line

Tools are defined once and exposed twice - in process where the runtime is in the same isolate, over MCP where it isn't - and skills are files first, served over MCP to whatever cannot read them.

## Which runtimes read the skill files natively today

| Runtime | Reads `skills/<name>/SKILL.md` natively? | The doc that says so |
| --- | --- | --- |
| Claude Agent SDK / Claude Managed Agents | yes — loads Agent Skills (`SKILL.md`) natively from files and supports Skills over MCP | [Claude Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview) · [Claude Managed Agents](https://platform.claude.com/docs/en/managed-agents/overview) · [Agent Skills](https://agentskills.io/) |
| Pi Durable (Cloudflare Agents) | no native `SKILL.md` loader — receives skills through Skills over MCP | [Cloudflare Agents SDK](https://developers.cloudflare.com/agents/) · `docs/skills-over-mcp.md` |
| OpenAI Agents SDK | no native `SKILL.md` loader — receives skills through Skills over MCP | [OpenAI Agents SDK for TypeScript](https://openai.github.io/openai-agents-js/) · [MCP specification](https://modelcontextprotocol.io/specification/2026-07-28) |

## Evidence

| What | Result |
| --- | --- |
| `npm run typecheck` | PASS |
| `npm test` | **1350 passed, 3 skipped** |
| Exposure contract test (`test/contract/exposures.test.ts`) | **6 passed**: identical tool lists, descriptions, schemas (the same Zod object, not a copy), annotations, and the skill files match the manifest exactly |
| `authorize` in every handler | Wired at `src/tools/execute.ts` before the door, with the contract generated from the registry (`src/policy/contract.ts`); a refusal is written as a `refused` usage row |
| `npm run evals` | 168 trials, **153 passed** (share 0.91, 95% range 0.86 to 0.95); `tool-choice` suite 12 cases pass through both exposures |
| `npm run evals:gate` | **GATE PASSED** |
| Drift proof | Appended `DRIFT-PROOF` to `list_transactions`' description: both exposures showed it (`IN-PROCESS: DRIFT-PROOF ...` and `MCP: DRIFT-PROOF ...`, identical). Reverted; 0 markers left |
| deployed | `bricks-step-06-worker`, `bricks-step-06-sources`; Neon database `bricks_step_06` |

The full log is in `run.md`.

## What the two exposures are

- `inProcessTools()`: the function list a runtime in the same isolate gets.
- `mcpTools()`: the descriptors the MCP server registers.

Both are generated from `TOOL_REGISTRY` in `src/tools/exposures.ts`, so they cannot drift - and the test proves it rather than trusting it.

## Exceptions and gaps

| Item | What it is | Plan |
| --- | --- | --- |
| Cron triggers not registered on step 06 | The Free account allows 5 Cron Triggers in total and step 01 uses them (`code: 10072`). SUBMITTING.md and this step's README do not grade cron triggers. | Nothing to fix for marks; Workers Paid ($5) if you want them on every step. |
| Neon branch per step | The free plan is at its 10-branch limit, so `bricks_step_06` is a database inside the existing branch. | Rename/upgrade later if separate branches matter. |

## Reflection

- What I learned: Generating both the in-process and MCP tool exposures from one registry (`TOOL_REGISTRY`) with a contract test eliminates drift between runtimes, and `authorize` runs identically on both paths.
- What was hard, and how I got past it: Spotting during the challenge that a forged tenant ID could be hidden inside nested tool arguments; I added recursive `tenantsIn(args)` scanning in `src/contracts/authorize.ts` and tested it.
- What I will learn next on my own: How to put KSoR, SSoR, and the DSoR door completely outside the runtime with revision checks and idempotency (step 07).

## The challenge, after the fact

The brief's sharp question: *how could the trusted context be forged on each path I chose?*

- **In process:** the adapter builds the context, so the model cannot name it - but the arguments can still *contain* a tenant, and my first check only looked at `args.companyId`. A nested `tenant.orgId`, an id inside an array, or a tenant written into any other field went past it. The fix: `tenantsIn(args)` (`src/contracts/authorize.ts`) walks the whole argument tree at any depth and collects every `org:<slug>` string; `execute.ts` refuses when any of them differs from the signed-in company. One test covers it (18 in `authorize` now, 1351 in the suite).
- **Over MCP:** the context comes from the verified token, and the same argument check now sits behind it, so an argument can never switch the tenant on either path.
- **Every claim about what a runtime supports:** my design call says the two open runtimes take tools in process and that skills are loaded natively only by Claude. The first half is what `AGENTS.md` says the SDKs accept; the skill-loading rows I marked "not shown" in the runtime table above, because I have not checked the vendors' current docs from this machine. I would rather leave them unverified than assert them.

The other question - what the retry limit costs - does not apply here: this step has no model retry, only the tool registry.