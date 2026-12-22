# Skills over MCP - the plan (step 39)

The extension is `io.modelcontextprotocol/skills` (book 20.11-20.13): the server answers `skills/list` and `skills/get`, and each file is read with the ordinary `resources/read` from a `skill://<name>/<path>` address. Every entry carries a manifest: each file's path, size and SHA-256 fingerprint. The AI app checks every file against it, and an approval covers the exact set of fingerprints - any change means every customer approves again, so changes are batched into versions.

## What we serve

| Skill | Kind | Contents | Who approves |
| --- | --- | --- | --- |
| `ledger-desk-business-or-personal` | **Shared** (every customer) | The expert's business-or-personal method from `venture/skills/business-or-personal` (name prefixed so servers cannot collide) | The expert |
| `ledger-desk-company-rules` | **Per company** | That company's chart of accounts, its approval limit in each currency, and its owner's own rules ("fuel is always the van") - built from the company's settings, never from tool input | That company's owner |

Not served: `interview-debrief` - a founder's discovery skill, not the product's method. It stays a founder skill.

## How a version reaches customers

- Each skill has a version (`1`, `2`, ...). A change creates a **draft**; drafts are never listed or served.
- Approval (expert for shared, owner for per-company) records an `approval` entry in the audit log with the version and the manifest hash, and flips the draft to approved.
- Only the latest approved version is served. An approval covers the fingerprints of that version; a new version needs a new approval.

## Private caching (20.11)

Every list or read that depends on the caller is returned with `cacheScope: private` (the per-company list always contains a company skill, so the list is private; a shared skill's files are `public`). The mark is not a lock: the tenant module still checks every request.

## Who may connect (20.13)

The EMA extension needs an identity provider; we do not have one yet, so the same decision is enforced by our own tenant module: each company's owner sets which roles may connect (`connection rules`), and `resolveTenant` refuses a person outside them at sign-in - before any skill or tool runs. The audit log records the refusal reason.

## What works where today (checked against the client matrix)

The extension is Beta. We record what each AI app does in `NOTES.md` and keep a tool fallback: each skill is also offered as a plain tool returning its instructions (no manifest check - the description says so) until AI apps load skills natively.
