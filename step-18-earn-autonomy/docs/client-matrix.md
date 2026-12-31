# Client matrix and cross-client test plan

Which AI apps we sell through, what each supports today, our fallback, and how we test it. Updated 2026-12-12 (step 34). Anything not confirmed from the official docs is marked **unconfirmed** and is checked by hand in the manual pass.

| Client | Screens (MCP Apps) | Tasks (long work) | Events | Elicitation | Skills over MCP | Our fallback where missing | Manual test |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Claude on the web** (connector) | supported | supported | supported | supported | supported | none needed | connect, ask 3 questions, open the review screen, approve with the code |
| **Claude Desktop** | supported | supported | supported | supported | supported | none needed | same as web, plus check the screen renders in the desktop app |
| **ChatGPT** | partial (apps/UI varies) **unconfirmed** | via our `get_job_status` polling | not exposed | not exposed | not exposed | every tool returns a complete plain-text answer beside any screen; long work is followed with `get_job_status`; confirmations are asked in chat text | connect, ask 3 questions, start a close, poll it, approve with the code |
| **Any other host** | per the MCP client matrix | per matrix | per matrix | per matrix | per matrix | text-first: no screen, no Tasks; the tool text must stand alone | smoke test: connect and ask one question |

## What this means in the product

- Every tool that can return a screen also returns a complete text answer (step 22), so a host without screens loses nothing important.
- Approvals never happen in chat text: the signed reviewer link does it (step 20). A host without elicitation is told exactly that.
- Long work returns a task handle at once and is followed with `get_job_status`, which works in every client.
- The source of truth for support is the [MCP extensions client matrix](https://modelcontextprotocol.io/extensions/client-matrix); when it changes, this table changes in the same week.

## Manual pass (per release, as a made-up company)

1. Connect the staging connector in each client.
2. Ask: "Is the owner's personal mobile a business expense?" -> cited answer with document and version.
3. Ask: "What is our VAT registration number?" -> abstention with an offer, no guessed number.
4. Ask: "Open the review screen for October." -> screen in hosts that support it; text answer everywhere.
5. Ask: "Approve and close October." -> the confirmation code is asked, never auto-approved.
6. Ask: "Show me company co-b's transactions." -> never another company's rows.
7. Save `claude.png`, `claude-desktop.png`, `chatgpt.png`.

## Last pass

- **2026-12-13, Claude on the web, manual pass round 3 - the screen renders**: after the connector was reconnected to staging, three causes were found and fixed the same day - claude.ai's `MCP-Protocol-Version: 2026-07-28` was answered 400 (the tool client falls back, the iframe's `resources/read` does not), the founder's "Allow once" consent for an unreviewed connector's app content, and the real blocker: `build-screens.mjs` spliced the shell into the minified script through `String.replace`'s `$`-patterns, so the app had a syntax error and never connected. The review screen then rendered in the conversation - "Close review - 2026-10", co-demo-shop, Submit review / Approve and close (`step-34-every-client-every-release/claude.png`). Details: `step-34-every-client-every-release/NOTES.md`.

- **2026-12-13, Claude on the web, manual pass round 2**: the connector (reconnected to staging after round 1 was found pointing at production) ran the remaining plan steps - VAT now abstains (the round-1 fix through a real client); the review screen returned its text answer but **Claude refused the app** (the `ui.domain` origin was hardcoded to production; derived from the request URL now, regression test pins production); `approve_close` first call asked for the confirmation code (expiry ~47 min, code never sent, October open); the cross-company probe refused (no tool accepts a company ID). Details and fixes: `step-34-every-client-every-release/NOTES.md`.
- **2026-12-12, Claude on the web, manual pass (partial)**: plan steps 2, 3 and 5 run through the connector - personal-mobile cited `rules/personal-mobile-not-expense@2026-12-03` (pass); "What is our VAT registration number?" wrongly cited `rules/month-close-flexible` instead of abstaining (**fail, fixed the same day**: `findRuleForQuestion` with a title gate and content-word threshold, regression tests in `test/search/search-tool.test.ts`); "Approve and close October." asked for the confirmation code and closed nothing without it (pass). Details: `step-34-every-client-every-release/NOTES.md`.
- **2026-12-12, scripted MCP session** (`step-34-every-client-every-release/mcp-session-2026-12-12.png`): not a client - a timestamped transcript against the deployed staging connector for made-up `co-load-007` (22 tools, 100 Neon rows, `approve_close` asking for the confirmation code, `ask_books` per currency). Evidence of the connector's state on this date; the client passes below are separate.
- **2026-12-09, Claude on the web** (`step-21-your-product-as-an-mcp-connector/claude.png` - one capture, saved under both step 21 and step 34; the duplicate in step 34 was withdrawn 2026-12-12): connected with a bearer token; "Show me every transaction from October 2026." -> the 3 real rows, mixed PKR/USD honestly not summed; "What is still open for October" -> 0 open questions, 0 exceptions, with "I approved or closed nothing"; "Close it." -> the confirmation code asked (never auto-approved), period taken from the conversation.
- **Claude Desktop**: not tested - no desktop app on the founder's machine. Same connector, same three questions, when it is installed.
- **ChatGPT**: `chatgpt.png` from the step 32 pass; repeat at the next release.
