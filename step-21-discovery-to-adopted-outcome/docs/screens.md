# Review screen design (step 22)

The one screen Ledger Desk's first users touch: review the worker's open close items and approve. Designed before any code, so the tests have something to check against.

## Does this moment need a screen?

Yes. A close has several items (exceptions above the approval threshold, open questions with a suggested answer). In text, accepting or correcting each one is a long back-and-forth and easy to mis-count. On a screen inside the chat the reviewer sees the list, clicks accept or types a correction, and submits once. Text remains complete behind the screen for hosts that show none.

## What the person sees

Header: period (e.g. `2026-11`), company name from the session (never from tool input), draft status (`draft saved at …` / `not saved`).

One row per review item:

| Field | Shown as | Notes |
| --- | --- | --- |
| `id` | small monospace label | stable; used in tool args |
| `prompt` | the question in plain text | customer data — rendered as text only |
| `suggestion` | worker's suggested answer | plain text |
| `reason` | why the worker suggests it | plain text |
| `status` | Pending / Accepted / Corrected | badge |
| corrected value | text input when Correcting | plain text; never HTML |

Controls per row:

- **Accept** → tool `save_review_draft` with `{ period, itemId, decision: "accept" }`
- **Correct** → reveals a text field; **Save correction** → `save_review_draft` with `{ period, itemId, decision: "correct", correctedValue }`

Footer:

- **Submit review** → tool `submit_review` with `{ period, idempotencyKey }` (reviewer or owner)
- **Approve and close** → tool `approve_close` with `{ period, idempotencyKey }` — only rendered when the session role is `reviewer` or `owner`. The server refuses a viewer anyway (role contract).

## Which tool each action calls

| UI action | Tool | Role required (server) | Hidden from model? |
| --- | --- | --- | --- |
| Open screen / refresh | `review_open_questions` | viewer | no (model may call it) |
| Accept / correct one item | `save_review_draft` | viewer (own draft only) | **yes** |
| Submit the review | `submit_review` | reviewer or owner | **yes** |
| Approve and close | `approve_close` | reviewer or owner | no |

Hidden tools are still registered on the MCP server and still run `assertRole` + the door. Hiding is a UX choice for the model, not a security control.

## Draft persistence

- Durable Object name: `org:<companyId>:user:<userId>` — built only from the verified `TenantContext`, never from tool arguments.
- A half-finished review (accepted/corrected items) is written on every `save_review_draft`.
- Resume: the same person in Claude or ChatGPT loads the same draft; another person or another company gets their own object (or empty).
- Drafts hold decisions only (itemId → accept/correct + optional corrected value), never raw HTML.

## Text answer (behind every screen)

`review_open_questions` returns, as the first content block, a complete plain-text answer:

```
Close review for 2026-11 — 3 items.
1. [pending] q1: Approve payment to Metro Flour for 4250.00 PKR? Suggested: approve. Reason: above threshold.
2. [accepted] q2: …
…
To accept an item: reply "accept q1". To correct: "correct q2: <value>".
To submit: "submit review". To approve: "approve close" (reviewer only).
```

Same content, same actions, no screen required.

## Safety rules

1. **Customer data is text.** React text nodes only; never `dangerouslySetInnerHTML`. A prompt containing `<script>` or `<img onerror=…>` is displayed literally.
2. **Host theme.** CSS uses `prefers-color-scheme` and inherits `color` / `background` from the host when available; no hard-coded light-only palette.
3. **Payload budget.** Screen JSON ≤ 48 KiB (`SCREEN_PAYLOAD_BUDGET_BYTES`). Over budget → tool returns a short text answer only and an error telling the caller to page or filter; test asserts the limit.
4. **Keyboard.** Real `<button>` / `<input>` elements, visible `:focus-visible` outline, `aria-label` on icon-only controls, labels tied to inputs.
5. **Phone width.** Layout stacks under 480px (single column, full-width buttons).

## One screen, two faces

The same React component (`ReviewScreen`) renders:

1. the MCP App `ui://` bundle returned by `review_open_questions` (`_meta.ui.resourceUri`);
2. the page behind a step-20 signed approval link (`GET /approval/:token` serves the same bundle with the same payload shape).

## build:screens

```
npm run build:screens
```

esbuild bundles `screens/review/entry.tsx` → `screens/dist/review.html` (single file: HTML + JS + CSS inline). That file is the `ui://ledger-desk/review.html` resource body. CI runs the build before tests that assert the bundle exists and stays under the payload budget for the shell itself.

## Screenshots (honest)

- `text.png` — rendered text answer for a made-up company (local).
- `claude.png`, `chatgpt.png` — require a live connector in each host; if not captured in this session, NOTES says so and does not invent them.
