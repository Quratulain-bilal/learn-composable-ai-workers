# Restore drill — step 35

**Goal:** prove that production's backup can be restored to a new Neon branch at a point in time, and that the restored data matches (row counts and one company's month).

**Run:** 2026-12-09, by the founder with the AI developer driving the commands (Neon API), against the Ledger Desk Neon project (`bencmark`, region aws-us-east-2), production branch `production` (`br-small-lab-bdmki40d`).

## Honest note on "yesterday"

The drill's target was a point in time from yesterday, but Neon held **no tables at all** until this drill: the product has been running on in-memory stand-ins, and the migrations in `migrations/` had never been applied to the database. There was nothing to restore *from* yesterday. So the drill:

1. applied the migrations (0025, 0026, 0031, 0032 and the new 0033 that adds `duration_ms`),
2. seeded made-up rows (no real people, no customer data),
3. restored to a point in time **after the seed** (`2026-12-09T11:22:00Z`),

and verified the restored branch matches. Once real customer data flows, the same procedure works for any timestamp inside Neon's restore window, including "yesterday".

## What was checked before restoring

- Production branch: `production` (`br-small-lab-bdmki40d`), primary.
- Seeded rows (made-up): `usage_rows` 17 (12 for `co-drill-shop` in the first days of December, 3 for `co-other-shop`, 2 close-job rows), `feedback_items` 2, `documents` 1, `passages` 1, `knowledge_passages` 1, `audit_log` 2, `retention_policy` 3.

## The restore (what was actually done)

1. `POST https://console.neon.tech/api/v2/projects/cold-tooth-13328274/branches` with:

   ```json
   {
     "branch": {
       "name": "restore-drill-2026-12-09",
       "parent_id": "br-small-lab-bdmki40d",
       "parent_timestamp": "2026-12-09T11:22:00Z"
     },
     "endpoints": [{ "type": "read_write" }]
   }
   ```

   `parent_timestamp` is the point-in-time restore: Neon replays the production branch's history to that moment on a new branch. Production is untouched.
2. Result: branch `restore-drill-2026-12-09` (`br-long-scene-bdgk16jg`) with endpoint `ep-solitary-block-bdffpans`, connection URI returned in the response.
3. Connected to the restored branch and re-ran the same counts.

In the Neon Console the same thing is: Project → Branches → `production` → **Restore** → pick the timestamp → create.

## Result: restored branch matches production exactly

| Table | Production (after seed) | Restored branch |
| --- | --- | --- |
| usage_rows | 17 | 17 |
| feedback_items | 2 | 2 |
| documents | 1 | 1 |
| passages | 1 | 1 |
| knowledge_passages | 1 | 1 |
| audit_log | 2 | 2 |
| retention_policy | 3 | 3 |

**One company's month:** `co-drill-shop` rows in 2026-12-01..07 = **12**, same min/max dates on both. Per-company split also matches: `co-drill-shop` 14, `co-other-shop` 3.

**Conclusion:** point-in-time restore works end to end and the restored data is verifiable against the source.

## Housekeeping

- The restored branch is kept as evidence for now; delete it when done: Console → Branches → `restore-drill-2026-12-09` → Delete (or `DELETE /projects/.../branches/br-long-scene-bdgk16jg`).
- The Neon API key used for this drill lives only outside the repo and should be revoked after the drill (Console → Account settings → API keys → Revoke).
- Repeat this drill before each launch gate; it is the same procedure for "yesterday" once data is live.
