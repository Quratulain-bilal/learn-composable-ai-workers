-- OpenAI joined the provider catalog (0046's check predates it): the outbound
-- request log must admit every provider the port can call. 0046's inline
-- check was auto-named by PostgreSQL, so it is dropped by that name and
-- re-added with the full set.

alter table outbound_model_requests
  drop constraint if exists outbound_model_requests_provider_check;

alter table outbound_model_requests
  add constraint outbound_model_requests_provider_check
  check (provider in ('workers-ai', 'groq', 'openai'));
