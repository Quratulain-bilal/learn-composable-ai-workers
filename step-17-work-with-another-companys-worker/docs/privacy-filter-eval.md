# Privacy-filter evaluation

**What was measured, and how.** `openai/privacy-filter` (open weight, q4 ONNX weights) run on a CPU through Transformers.js 4.3.2, scored on 110 synthetic, labelled texts (122 gold personal spans) shaped like Ledger Desk's field: owner messages in Roman Urdu and English, receipts, bank lines, invoices, business names that look like people's names, texts with no personal data, and Urdu-script texts. Pakistani formats are included: CNIC (`42101-1234567-8`), phones (`0300-1234567`, `+92 345 1122334`), IBAN (`PK36SCBL0000001123456702`) and card-like accounts. Every person is made up.

- Corpus: `evals/privacy/texts.jsonl` · raw output: `evals/privacy/results.json` · runner: `privacy-filter/scripts/eval.mjs` (`node scripts/eval.mjs`).
- A predicted span counts as right when its label matches the gold label and the two overlap in the text.

## Overall, by threshold

| Threshold | Model precision | Model recall | Rules only (p / r) | Model + rules (p / r) |
| --- | --- | --- | --- | --- |
| 0.3 | 0.682 | 0.720 | 1.000 / 0.339 | 0.700 / 0.755 |
| 0.5 | 0.687 | 0.720 | 1.000 / 0.339 | 0.709 / 0.748 |
| 0.7 | 0.727 | 0.704 | 1.000 / 0.339 | 0.740 / 0.740 |

"Rules only" is the fixed-format detector in `src/privacy/index.ts` (email, phone, CNIC/ID, bank account, secret). It has perfect precision on this corpus and finds only a third of the personal spans, because it cannot see names, addresses, URLs or dates. The model finds names but misses many account formats. Together they beat either alone on recall at every threshold.

## Per label (model, threshold 0.5)

| Label | Precision | Recall | tp | fp | fn |
| --- | --- | --- | --- | --- | --- |
| private_person | 0.731 | 0.655 | 38 | 14 | 20 |
| private_address | 0.400 | 0.667 | 4 | 6 | 2 |
| private_email | 1.000 | 1.000 | 9 | 0 | 0 |
| private_phone | 0.786 | 0.917 | 22 | 6 | 2 |
| private_url | 1.000 | 1.000 | 2 | 0 | 0 |
| private_date | 0.143 | 1.000 | 1 | 6 | 0 |
| account_number | 0.556 | 0.526 | 10 | 8 | 9 |
| secret | 0.800 | 0.667 | 4 | 1 | 2 |

## Every miss, by kind

From the corpus at threshold 0.5 (35 misses):

1. **Urdu-script names (8):** ثنا ملک, فاطمہ نور, عمران شیخ, سلمیٰ نذر, چھوٹا خان, حنا رضا and part of others. The model card says it is mainly English; this corpus shows it.
2. **ALL-CAPS names in bank lines (8):** BILAL AHMED, USMAN TARIQ, HINA RAZA, FATIMA NOOR, IMRAN SHEIKH, ZAIN ABBAS, NADEEM BHAI, RUKHSANA BIBI. Names in transaction lines are missed.
3. **Account numbers and CNICs (9):** `0123-4567-8901`, `35202-7654321-0`, `42101-1234567-8`, `4455-6677-8899`, `7788-1122-3344`. The fixed-format rules catch these; the model alone does not.
4. **English names in mixed sentences (4):** Sana Malik, Imran Sheikh, Hafiz Junaid, Munir Hussain.
5. **Addresses (2):** `Street 9, Model Town, Lahore`, `Shop 12, Anarkali, Lahore`.
6. **Phones (2) and initials (1):** `0301-4455667`, `0322-5556677`, `A.K.`.
7. **Secrets (2):** a password written inside Urdu text (`sunset123`) and a bare OTP (`884213`).

## Every false mark, by kind

From the corpus at threshold 0.5 (41 false marks):

1. **Business names marked as people (~8):** Rashid Karyana Store, Bismillah Traders, Noor Pakwan Corner, Zam Zam Electronics, Malik Textiles, AL-MADINA GARMENTS. The model card warns it over-marks business names as people.
2. **Amounts and invoice numbers marked as account numbers or addresses (~12):** `Total 270`, `1150 PKR`, `Invoice 991`, `12000` as an address, `7200` as an address.
3. **Dates marked as personal dates (6):** ordinary receipt dates (`05/12/2026`, `10/12/2026`, `2026-12-20`) and one `12 December 2026`.
4. **Fragments (~10):** sub-word pieces in bank lines (`ASH`, `ANCH`, `BR`), `500`, `6543`, ` admin`, `@raast`.
5. **Label disagreements (3):** two account numbers called `private_phone`, one Urdu person called `private_address`.

## The trade-off, for choosing an operating point

- Raising the threshold from 0.3 to 0.7 buys precision (0.682 to 0.727) and costs a little recall (0.720 to 0.704). Phone and secret gain the most precision; person barely moves (0.731 to 0.740).
- `private_email` and `private_url` are perfect at every threshold; `private_date` has 0.143 precision at every threshold, so a flow that only cares about dates must not trust that label.
- Where a miss is the expensive mistake (text going to a model that may not see personal data), the numbers favour the model plus the rules at the lower threshold. Where a business name masked as a person would hurt the work (a supplier's name needed for categorization), they favour the higher threshold with restore.

**No operating point is chosen in this document:** that is the founder's decision per flow, recorded in `personal-data-flows.md` with the numbers that justified it.

## Cost and speed (measured 2026-12-13, CPU, q4)

- **1,431 ms and 1,644 ms per short owner-style message** on two runs (10 texts each); the weights load in **6.2 s** and take **1,564 MiB** of memory - so `standard-1` (4 GiB) fits it, `lite` and `basic` do not.
- **Container cost per 1,000 messages** at 1.5 s each (1,500 container-seconds), from the Containers pricing page (memory $0.0000025/GiB-s, CPU $0.000020/vCPU-s, disk $0.00000007/GB-s, `standard-1` = 4 GiB, 1/2 vCPU, 8 GB):
  - memory $0.0150 + disk $0.0008 + CPU $0.0150 at 100% = **about $0.031**; at 25% CPU about **$0.020**.
  - The Workers Paid plan includes 25 GiB-hours of memory a month - at 4 GiB that is about 15,000 messages before the memory meter costs anything.

## Does masking hurt the task? (the golden five, measured 2026-12-13)

The worker's golden five questions (`evals/promptfooconfig.yaml`) run through the filter: **2 of the 5 lose their month token** - `October 2026 (2026-10)?` (0.788) and `September 2026 (2026-09)?` (0.977), both marked `private_date`. A worker cannot answer "what did we spend in September" without the month. So provider flows keep `private_date` spans (the date label's precision here is 0.143), and a payroll-style flow that handles dates of birth must not. The full accuracy comparison on Groq is not run yet.

## Not yet measured

- The worker's golden-set accuracy with and without masking (needs the wiring first).

## Honest limits

- Synthetic texts, not customer data; the corpus was written by the founder's AI teammate, so the miss kinds show what it thought to write, not a random sample of the field.
- 122 gold spans is a small sample: one span moves a per-label recall by about ten points.
- It is a measured layer, not anonymization or a guarantee - OpenAI says the same of the model itself.
