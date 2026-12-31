# Does It Pay? (Part III — Composable Bricks Edition)

> Redone from Part II for the composable bricks architecture: **both workers** (Ledger Desk bookkeeping & Shifa Physio clinic billing), **both runtimes** (`pi-durable` & `openai-agents`), **inference doubled**, **break-even**, and an honest verdict grounded in `handover/PRICE.md`, `CHOICE.md`, and Step 15 reuse measurements. All live production billing figures are clearly labelled as **estimates / simulation** until a real paid pilot runs (Step 21).

## 1. Unit Economics per Accepted Outcome (Both Workers, Both Runtimes)

| Worker | Runtime Adapter | Est. Cost / Attempt | Acceptance Rate | Est. Cost / Accepted Outcome | Idle Cost (Quiet Day) | Proposed Price | Variable Contribution |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Ledger Desk** (Sunrise Bakery) | `pi-durable` | $0.12 (est.) | 90% | **$0.133** | Near-zero (DO alarm sleep) | $8.00 / close + $49/mo | **$7.867 / close** |
| **Ledger Desk** (Crescent canary) | `openai-agents` | $0.15 (est., context resend on wake) | 90% | **$0.167** | $0 compute; per-wake tokens | $8.00 / close + $49/mo | **$7.833 / close** |
| **Shifa Physio** (Clinic billing) | `pi-durable` | $0.14 (est., panel claim + remittance) | 88% | **$0.159** | Near-zero (DO alarm sleep) | $10.00 / claim cycle + $69/mo | **$9.841 / cycle** |

*Sources: `handover/PRICE.md`, `CHOICE.md`, Step 14 `evals/compare.md`, Step 15 `REUSE.md` (~89% shared brick reuse).*

## 2. Stress Tests: Inference Doubled & Acceptance Drop (-5 Points)

| Scenario | Ledger Desk (`pi-durable`) | Ledger Desk (`openai-agents`) | Shifa Physio (`pi-durable`) | Still Positive Contribution? |
| --- | --- | --- | --- | --- |
| Baseline (90% / 88% acc.) | $0.133 / close | $0.167 / close | $0.159 / cycle | Yes ($7.83–$9.84) |
| Acceptance drops 5 points (85% / 83%) | $0.141 / close | $0.176 / close | $0.169 / cycle | Yes |
| **Inference cost doubled (2×)** at baseline acc. | $0.267 / close | $0.333 / close | $0.318 / cycle | Yes ($7.67–$9.68) |
| **Inference doubled (2×) + 5-pt acceptance drop** | $0.282 / close | $0.353 / close | $0.337 / cycle | Yes — model inference is not the margin killer; **human support/rework time** is |

## 3. Fixed Platform Cost & Break-Even

- **Shared platform fixed cost (estimated):** Cloudflare Workers Paid ($5/mo base + usage), Neon DB ($19/mo scale tier), monitoring/evals (~$15/mo), and founder/FDE maintenance (~$200/mo allocated across fleet) ≈ **$240/mo** baseline fixed overhead.
- **Revenue per active customer (30 closes/mo at $8 + $49 platform):** $289/mo gross − ~$4/mo variable inference ≈ **$285/mo contribution per Ledger Desk customer** (~$365/mo per Shifa Physio clinic).
- **Break-even:** **1 paying customer** covers raw cloud/API infrastructure (~$40/mo); **2–3 paying customers** cover allocated ongoing maintenance (~$240–$500/mo); building the second vertical worker (Shifa Physio) took ~4 hours (~89% brick reuse vs ~100+ hours for the first), dropping new-vertical payback from months to **< 1 paid month**.

## 4. Verdict

**Verdict: Promising on unit economics, but "does not pay yet" in real cash (0 live paying customers — simulation/estimated numbers only).**

- **Why it can pay:** Reusing ~89% of tested bricks across Ledger Desk and Shifa Physio keeps marginal inference tiny ($0.13–$0.35 even when doubled) and lets a customer pick `pi-durable` or `openai-agents` without rewriting governance.
- **What still decides whether it actually pays:** Real customer acceptance rate and human support/exception hours in the field pilot (Step 21). If a pilot client accepts outcomes at >=85% with <1 hour/month of support, the business pays clearly; if support exceeds 3 hours/customer/month, price or automation scope must be revised before scaling.
