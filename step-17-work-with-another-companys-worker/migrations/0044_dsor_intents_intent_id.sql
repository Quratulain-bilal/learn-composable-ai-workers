-- The Neon adapter identifies an intent by intent_id
-- (src/dsor/adapters/native-neon.ts: recordIntent returns it, settleOutcome
-- updates by it), but 0043 created dsor_intents with only a bigserial id, so
-- every write path failed with `column "intent_id" does not exist`. Add the
-- text key the adapter reads and settles - the same shape as
-- idempotency_claims.intent_id, so both records share one identity rule.

alter table dsor_intents
  add column if not exists intent_id text not null default gen_random_uuid()::text;

create index if not exists dsor_intents_company_intent
  on dsor_intents (company_id, intent_id);
