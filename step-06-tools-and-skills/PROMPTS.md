# Step 06 prompts

The prompts I used, in the brief's order. Each is followed by a line on what I had to rewrite and why.

---

**1. Survey the tools and skills**

> Find every tool and every skill, and every place each is defined (server code, in-process lists, runtime tool config, skill files, prompts that describe a tool), and the differences between the copies. Change nothing.

*Rewritten:* my first version only counted the tool names. The brief asks for the *differences between copies*, so I rewrote it to diff the definitions field by field - which is how I found the MCP server and the in-process path already shared `TOOL_REGISTRY`.

---

**2. The design call**

> Write my design call into NOTES.md: for each runtime, tools over MCP or in process, and skills natively or through Skills over MCP, with the reason. Mark it Me, and commit nothing else with it.

*Not rewritten.*

---

**3. The exposure test first, then the registry**

> Write the exposure contract test first: list the tools through both exposures and fail if any name, description, schema, annotation or version differs. Then the registry module and the two generated exposure functions, and remove the other copies.

*Rewritten:* the first test compared names only. A name can match while the schema differs, so I rewrote it to compare the description, the schema (identity, not equality - it must be the same object), and both annotations.

---

**4. The skills in one format**

> Move the skills into `skills/<name>/SKILL.md` with `version`, `ksor_document` and `ksor_version` in the front matter, serve them through Skills over MCP, and extend the exposure test to them. In NOTES.md, list which runtimes read these files natively today, each with the doc that says so.

*Rewritten:* my first front matter had only a name and description. Without the KSoR document and version a skill silently outlives the rule it encodes, so I rewrote it with those three fields and made the test require them.

---

**5. Prove the drift is gone**

> Change one tool's description in the registry, show the change reached both exposures, then revert it.

*Not rewritten* - but the first attempt matched the wrong text and did nothing, so I redid it with the exact sentence.

---

**6. The tool-choice suite, both exposures**

> Build `evals/cases/tool-choice/` with at least 10 cases where the right tool and its key argument are known, including 2 where the right answer is no tool and 2 where a skill must be loaded first. Score them through both exposures and compare the two scores.

*Rewritten:* I first called the model to pick tools. There is no recorded choice to replay without a live run, so I rewrote the suite to score what code can prove now - the tool is in both exposures, its key argument is in the schema, the skill is loaded - and said so in the adapter's header instead of pretending it had run the model.
