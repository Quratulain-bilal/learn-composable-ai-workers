# Deletion

What happens when a customer asks us to delete its data (step 30). The stores are listed in `stores.md`.

## How a customer asks

1. The owner writes to us from the company's linked number or signed-in account (or ends the subscription).
2. We run `scripts/delete-company.ts <companyId>` (or `delete-conversation.ts <companyId> <conversationId>` for one chat) against the customer's stores.
3. We send the customer the lineage record (a JSON file under `venture/evidence/deletion/`) that says what was deleted from where and what was verified.

## What deletion covers (stores we own)

- **Postgres rows** (usage, feedback, and the platform tables): deleted by `company_id` as the RLS role.
- **Case files (SSoR)**: the personal content of each record is erased in place; the record's shape, the matter, its decisions and their IDs stay. An **erasure record** is appended to each matter saying what was erased, when and at whose request.
- **Review drafts, worker conversation objects, coordinator state**: the Durable Object storage is deleted.
- **Phone links**: the company's numbers are unlinked.
- **Receipt files**: every object under the company's `org:<orgId>/` prefix.
- **API keys**: revoked (refused at once) and removed with the company.

## What deletion does NOT cover (honest limits)

- **AI Gateway logs**: account-level by default. We can set log retention and purge them from the dashboard, but we cannot delete one company's requests by key until we add tenant metadata to gateway requests.
- **Worker observability logs**: kept by the platform for its retention window. We keep customer text out of our log lines, but old logs age out on the platform's schedule.
- **Model providers (Groq, Workers AI)**: prompts and answers sent for inference may be kept under the provider's own terms. We cannot delete their copies.
- **The messaging platform (Meta/WhatsApp)**: it keeps copies of messages exchanged through it under its own terms.
- **Records a law or contract requires us to keep**: bookkeeping and tax records (invoices, ledger entries, audit evidence) are kept for the period the customer's jurisdiction requires, then deleted. We state the period and the reason in the lineage record; a qualified local adviser confirms it per country (`docs/founding-across-borders.md`).
- **Backups**: a database backup may hold the data until it expires; we keep backups for a short window and say so.

## Proof

Every run writes a lineage record with, per store: the key, the action, how many items were deleted and whether the store was verified afterwards (`verified: true` only when a re-read found nothing). The run's overall `verified` is true only when every store passed.

## Status of the run in this step

The scripts and the core are tested (`test/deletion.test.ts`) and were run on a made-up demo company against the local stand-in stores, printing the lineage and the verification. Running them on a Neon branch of staging needs the staging credentials and is recorded as debt, not claimed as done.
