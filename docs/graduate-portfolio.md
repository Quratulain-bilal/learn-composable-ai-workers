# Your Graduate Portfolio

When you finish step 21, your fork already holds the evidence an employer or a client wants to see. It is spread across twenty-one folders, though, and nobody outside the bootcamp will dig through them. This page shows how to present five pieces of that evidence on one page, `PORTFOLIO.md` at the root of your fork.

The portfolio is optional and isn't graded. It adds no new work, only a summary of what you have built, and it takes two to four hours. Do it after step 21, before or alongside step 22.

## The five pieces

Each piece gets a short section in `PORTFOLIO.md`: a heading, three to five sentences in your own words, one picture or table, and links to the files that prove it.

| Piece | What it shows | Where it is in your fork |
| --- | --- | --- |
| **1. Architecture and evals** | One worker as bricks behind contracts, a regression gate that every change passes, and an evaluator you have tested | `ARCHITECTURE.md`, `src/contracts/`, `OBSERVABILITY.md` with your dashboard, `evals/` with the gate, `calibration.md`, the red-team suite (steps 1 to 11) |
| **2. One worker, two runtimes** | The same worker proved on two runtimes with the same suites, and a runtime chosen per company from evidence | The adapter diff check, `evals/compare.md`, `CHOICE.md` (steps 12 to 14) |
| **3. Workers that work with others** | A second worker in another industry assembled from the bricks by someone else, a handoff inside the company, a partner agent outside it and the worker's own browser, with authority that holds whoever sends the message | `REUSE.md`, the `handoff` and `partner` suites, your agent card (steps 15 to 17) |
| **4. A worker a client can own** | People reached with proved approvals, payments only against mandates and an open pay switch, and a handover someone else ran | The `human` and `commerce` suites, `handover/` with `TRUST.md` and the evidence pack (steps 8 to 20) |
| **5. A pilot and its result** | Discovery with real people, an outcome contract written before the pilot, measured adoption and an executive readout with a recommendation | `field/` and the executive readout (step 21), with the priced ask if you are a founder |

Open the page with two lines: who you are, and the one sentence a reader should remember about your work (for example, "I build AI Workers that a client can switch runtimes on, stop, audit and pay for").

## Rules for what you show

- **Numbers come with their runs.** Write "passed 30 of 30 runs on both runtimes", not "100 percent reliable". The [rule of three](../step-02-the-eval-contract/README.md) applies here too.
- **Simulations are labelled.** Role-played discovery, a classmate's buying agent, the stand-in payment provider and test-mode payments are all fine, as long as you say so.
- **Gaps are stated.** A short "What I haven't proved yet" list makes a reader trust the rest. Take it from your `TRUST.md` and the [crosswalk](standards-and-versions.md#crosswalk-owasp-top-10-for-agentic-applications-2026).
- **Nothing private.** No secrets, no client's real data, no names of real people from discovery without their permission, and no screenshot that shows a key or a customer.
- **Your own words.** You'll be asked about anything on this page in an interview or a sales call. Write it without AI, then use Claude only to check it, the same way you defended your milestones.
- **Credentials as they are.** Name PCSF-P only once you hold it, and never claim a certification or compliance report that you or your client don't have.

## Using it

- **FDE roles.** Lead with piece 5 and then piece 4. Employers hiring forward deployed engineers look first for someone who can take a worker into a client's workflow and show that it was adopted.
- **Founders.** Lead with piece 5, with the priced ask and its answer, then piece 2. Investors and design partners want evidence of demand, then evidence that you aren't locked to one vendor.
