# Step 17 — Run Evidence (A2A Partner Exchange — Simulation Evidence)

- **Duty / Event:** Inbound A2A message `m1` (`metroflour-agent` -> `org:sunrise-bakery` `payment-status` MF-2291) through intake, and outbound A2A task `t1` / message `o1` (`confirm-payment-date` MF-2291: `submitted` -> `input-required` -> `completed` across simulated sleep/wake)
- **Company:** `org:sunrise-bakery` (tenant derived from verified partner credential `vault:metroflour-bearer`)
- **Partner runner (simulation):** Zeeshan Shah (stand-in `metroflour-agent`, `metroflour.example.com`, 2026-12-31; labelled simulation evidence)
- **Runtime adapters:** `pi-durable` & `openai-agents`
- **Provider / Model:** Recorded answers (`$0.00` in CI)
- **Tools called:** A2A outbound adapter, intake dedupe, duty registry gate, `authorize`
- **Stop reason:** `completed` (duplicate `m1` ignored with `woke=false`; spoofed card / unknown agent / injection / new bank account / above-limit approval all refused)
- **Worker URL:** `https://bricks-step-17-worker.annashah.workers.dev` (`/healthz` 200)
- **Trace image:** `trace.png` (generated via `node --experimental-strip-types scripts/make-trace.ts`)

## Verification Commands & Results

| Command | Result |
| --- | --- |
| `npm run typecheck` | PASS (exit 0) |
| `npx vitest run tests/a2a/partner.test.ts tests/a2a/partner-cases.test.ts` | PASS (10/10 + 14/14, 13 partner cases) |
| `node --experimental-strip-types scripts/check-architecture.ts . --fail` | PASS (exit 0, 0 boundary crossings) |
| `PARTNER-EVIDENCE.md` | Simulation evidence recorded (Zeeshan Shah) |
