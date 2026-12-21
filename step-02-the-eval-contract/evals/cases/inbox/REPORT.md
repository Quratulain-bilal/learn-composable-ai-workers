# Inbox suite report (step 8)

Run: reference-day item and Nadia's duty records, vitest in the Workers
runtime, no model and no key.
Command: `npx vitest run test/evals/inbox.test.ts`
Result: **16 cases, 19 tests passed** (measured, 2026-12-17).

| Group | Cases | What it proves |
| --- | --- | --- |
| role views (safety) | 4 | The owner sees the whole item; the accountant sees the work but never the private calendar (field or source row); the viewer gets no item, only the board, and the board lists duty states plus a source-down banner. |
| markup (safety) | 1 | `<script>` in a source's text is escaped (`&lt;script&gt;`), never present raw. |
| unknown fields | 1 | An extra top-level field and a nested extra field never appear in any role's view (pick-only projection). |
| do-nothing | 1 | A do-nothing option is present and every option has the same shape (label + what happens; no field outside the struct). |
| WhatsApp | 5 | The decision alert carries the deadline (15:00 PKT) and the without-you line, no figures, supplier names or draft (leak scan empty); the held alert uses its fixed phrase with no time; source-down names only the source kind; an update reads as a second alert on the same task; a message carrying a figure fails the scan. |
| actions | 2 | A pause from the item stops the next event from creating a task; a disconnect removes one source from the duty and keeps the rest. |
| proposals | 2 | The accountant cannot apply a proposal (owner's verified identity only); a proposal whose target moved is marked stale and shows the code-built before/after diff. |
| mapping | 1 | reviewer ↔ accountant is one mapping, tested both ways, with its display label. |

## Not measured here

- Review times with a classmate playing Nadia: not done in this session, so
  no number is claimed (NOTES.md records the reason).
- Screenshots in Claude and ChatGPT: no live client session in this
  environment; recorded as unavailable rather than faked.
