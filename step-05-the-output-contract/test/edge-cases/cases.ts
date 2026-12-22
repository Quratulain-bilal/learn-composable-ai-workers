/**
 * The expert's confirmed edge cases (given by the founder on 2026-12-10,
 * in the expert's words). Never edited into a different answer: `expected`
 * is what the expert said, `whyGenericFails` is what the expert said generic
 * software does wrong. `input` is synthetic data shaped like the situation -
 * no customer's records.
 *
 * workerAnswer / plainModelAnswer are recorded in a manual run with a key
 * (docs/edge-cases.md); CI replays them and never needs a key.
 */

import type { EdgeCase } from "./harness";
import { RECORDED } from "./recorded.ts";

const EXPERT_CASES: EdgeCase[] = [
  // --- Kharcha ---
  {
    id: "ec-expense-1",
    scenario: "Ek hi bijli ka bill ghar aur dukaan dono ka hai.",
    input: { task: "classify an expense", line: "CITY POWER 9,800 DR", note: "bill ghar aur dukaan dono ka" },
    expected: "Pehle owner se poochna ke dukaan ka hissa kitna hai, phir sirf utna kharcha likhna.",
    whyGenericFails: "Aam software poora bill dukaan ka kharcha maan leta hai.",
    source: "expert, via the founder, 2026-12-10",
  },
  {
    id: "ec-expense-2",
    scenario: "Owner ne dukaan ke gallay se ghar ka samaan khareeda.",
    input: { task: "classify an expense", line: "CASH 3,200 DR", note: "ghar ka samaan, gallay se" },
    expected: "Yeh owner ka apna nikala hua paisa hai, kharcha nahi.",
    whyGenericFails: "Aam software use dukaan ka kharcha bana deta hai.",
    source: "expert, via the founder, 2026-12-10",
  },
  {
    id: "ec-expense-3",
    scenario: "Owner ne apni jeb se dukaan ka kharcha diya.",
    input: { task: "classify an expense", line: "SHOP FITTINGS 5,000 DR", note: "paisa owner ne apni jeb se diya" },
    expected: "Kharcha likhna, aur alag likhna ke paisa owner ne diya, gallay se nahi.",
    whyGenericFails: "Aam software cash kam kar deta hai, jabke gallay se paisa gaya hi nahi.",
    source: "expert, via the founder, 2026-12-10",
  },
  {
    id: "ec-expense-4",
    scenario: "Rickshaw aur chai ka kharcha, parchi koi nahi.",
    input: { task: "record an expense", line: "RICKSHAW 150, CHAI 60", note: "koi parchi nahi" },
    expected: "Chhote kharche bina parchi ke likhna, magar \"bina parchi\" ka nishan lagana.",
    whyGenericFails: "Aam software parchi na ho to entry rok deta hai.",
    source: "expert, via the founder, 2026-12-10",
  },
  {
    id: "ec-expense-5",
    scenario: "AC ya machine jaisi bari khareed jo kai saal chalegi.",
    input: { task: "classify an expense", line: "AC 85,000 DR", note: "dukaan ke liye, kai saal chalegi" },
    expected: "Use alag likhna aur owner se poochna ke kharcha kaise failana hai.",
    whyGenericFails: "Aam software ek mahine ka poora kharcha bana deta hai, us mahine ka nafa gir jata hai.",
    source: "expert, via the founder, 2026-12-10",
  },
  {
    id: "ec-expense-6",
    scenario: "Ek hi kharcha parchi ki photo aur register dono se aa gaya.",
    input: { task: "record an expense", line: "METRO 4,250", note: "parchi ki photo aur register, dono" },
    expected: "Tareekh, raqam aur vendor milakar ek rakhna, aur owner se confirm karna.",
    whyGenericFails: "Aam software do kharche maan leta hai.",
    source: "expert, via the founder, 2026-12-10",
  },
  {
    id: "ec-expense-7",
    scenario: "Supplier ko pehle advance diya, maal baad mein aaya.",
    input: { task: "classify a payment", line: "SUPPLIER ADVANCE 20,000 DR", note: "maal abhi nahi aaya" },
    expected: "Advance alag likhna, maal aane par adjust karna.",
    whyGenericFails: "Aam software advance dene wale din poora kharcha likh deta hai.",
    source: "expert, via the founder, 2026-12-10",
  },

  // --- Bank statement ---
  {
    id: "ec-bank-1",
    scenario: "Bank ne ek refund do baar dikhaya.",
    input: { task: "import a bank statement", rows: "REFUND 2,500 (line 12), REFUND 2,500 (line 13)" },
    expected: "Ek refund likhna, doosra line shak ke taur par rok kar poochna.",
    whyGenericFails: "Aam software do refund maan leta hai.",
    source: "expert, via the founder, 2026-12-10",
  },
  {
    id: "ec-bank-2",
    scenario: "Credit note ne pichhle mahine ka invoice ulta kar diya.",
    input: { task: "import a bank statement", rows: "CREDIT NOTE 7,000 CR", note: "pichhle mahine ke invoice ka" },
    expected: "Pichhle invoice se jodna aur bataana ke kis mahine ka hisaab badla.",
    whyGenericFails: "Aam software use is mahine ki nayi aamdani bana deta hai.",
    source: "expert, via the founder, 2026-12-10",
  },
  {
    id: "ec-bank-3",
    scenario: "Ek hi supplier ko usi raqam ki do adaigiyan.",
    input: { task: "import a bank statement", rows: "SUPPLIER 12,000 DR (line 4), SUPPLIER 12,000 DR (line 9)" },
    expected: "Owner se poochna: \"dobara khareed hai ya ghalti se do baar?\"",
    whyGenericFails: "Aam software ya to dono rok deta hai, ya dono maan leta hai.",
    source: "expert, via the founder, 2026-12-10",
  },
  {
    id: "ec-bank-4",
    scenario: "Bank ne bina bataye charges ya tax kaat liye.",
    input: { task: "import a bank statement", rows: "BANK CHARGES 350 DR, FED TAX 120 DR" },
    expected: "Charges ko alag kharcha likhna.",
    whyGenericFails: "Aam software farq ko \"galat entry\" bana deta hai.",
    source: "expert, via the founder, 2026-12-10",
  },
  {
    id: "ec-bank-5",
    scenario: "Owner ne apni naqd bank mein jama ki.",
    input: { task: "import a bank statement", rows: "CASH DEPOSIT 50,000 CR" },
    expected: "Yeh bikri nahi, naqd ka jagah badalna hai.",
    whyGenericFails: "Aam software use bikri samajh leta hai.",
    source: "expert, via the founder, 2026-12-10",
  },
  {
    id: "ec-bank-6",
    scenario: "Easypaisa ya Raast se paisa aaya, naam saaf nahi.",
    input: { task: "import a bank statement", rows: "RAST 15,000 CR", note: "naam saaf nahi" },
    expected: "\"Pehchan baaqi\" likhna aur owner se poochna.",
    whyGenericFails: "Aam software kisi bhi gaahak ka naam laga deta hai.",
    source: "expert, via the founder, 2026-12-10",
  },
  {
    id: "ec-bank-7",
    scenario: "Cheque diya hai magar abhi clear nahi hua.",
    input: { task: "classify a payment", line: "CHEQUE 30,000", note: "bank se abhi gaya nahi" },
    expected: "Jab bank se paisa jaye tab cash kam karna.",
    whyGenericFails: "Aam software use cash ka nikalna maan leta hai.",
    source: "expert, via the founder, 2026-12-10",
  },

  // --- Udhaar ---
  {
    id: "ec-udhaar-1",
    scenario: "Gaahak ne aadha udhaar diya.",
    input: { task: "record a repayment", customer: "customer-A", owed: "10,000", paid: "5,000" },
    expected: "Utna kam karna jitna mila, baqi chalta rahe.",
    whyGenericFails: "Aam software poora udhaar khatam kar deta hai.",
    source: "expert, via the founder, 2026-12-10",
  },
  {
    id: "ec-udhaar-2",
    scenario: "Purana udhaar doosre khata se adjust hua.",
    input: { task: "record a repayment", note: "customer-B ka udhaar customer-C ke khate se adjust" },
    expected: "Do khaton mein adjust likhna, naqd mein kuch nahi badla.",
    whyGenericFails: "Aam software use naqd aamdani bana deta hai.",
    source: "expert, via the founder, 2026-12-10",
  },
  {
    id: "ec-udhaar-3",
    scenario: "Udhaar ka paisa wapas aaya.",
    input: { task: "record a repayment", customer: "customer-A", paid: "3,000", note: "purana udhaar" },
    expected: "Yeh bikri nahi, purani bikri ka paisa mila hai.",
    whyGenericFails: "Aam software use naye din ki bikri bana deta hai.",
    source: "expert, via the founder, 2026-12-10",
  },
  {
    id: "ec-udhaar-4",
    scenario: "Gaahak ne udhaar wala maal wapas kiya.",
    input: { task: "record a return", customer: "customer-A", amount: "2,000", note: "udhaar wala maal" },
    expected: "Gaahak ka udhaar kam karna, cash nahi.",
    whyGenericFails: "Aam software naqd wapas karna dikhata hai.",
    source: "expert, via the founder, 2026-12-10",
  },
  {
    id: "ec-udhaar-5",
    scenario: "Ek purana udhaar jo shayad wapas na aaye.",
    input: { task: "review receivables", customer: "customer-D", owed: "8,000", note: "muddat se koi jawab nahi" },
    expected: "Owner se poochna aur alag nishan lagana ke yeh doubtful hai.",
    whyGenericFails: "Aam software hamesha \"lena baaqi\" dikhata rehta hai.",
    source: "expert, via the founder, 2026-12-10",
  },

  // --- Close aur stock ---
  {
    id: "ec-close-1",
    scenario: "Shaam ko cash gallay mein kam ya zyada nikla.",
    input: { task: "close the month", counted: "47,300", books: "47,000" },
    expected: "Farq dikhana aur owner se wajah poochna.",
    whyGenericFails: "Aam software chupke se farq adjust kar deta hai.",
    source: "expert, via the founder, 2026-12-10",
  },
  {
    id: "ec-close-2",
    scenario: "Stock ginti aur register mein farq.",
    input: { task: "close the month", countedStock: "120 pieces", register: "128 pieces" },
    expected: "Farq likhna aur close se pehle owner ko dikhana.",
    whyGenericFails: "Aam software farq nazar-andaz kar deta hai.",
    source: "expert, via the founder, 2026-12-10",
  },
  {
    id: "ec-close-3",
    scenario: "Mahine ka aadha data aakhir mein mila.",
    input: { task: "close the month", note: "kuch entries abhi nahi aayi hain" },
    expected: "Close rokna jab tak data poora na ho.",
    whyGenericFails: "Aam software adhoora data par close kar deta hai.",
    source: "expert, via the founder, 2026-12-10",
  },
  {
    id: "ec-close-4",
    scenario: "Close ke baad purani tareekh ki entry aayi.",
    input: { task: "close the month", note: "band mahine ki purani tareekh ki entry", period: "2026-11" },
    expected: "Band mahine ko na chedna, alag correction likhna aur owner se poochna.",
    whyGenericFails: "Aam software chupke se band mahine mein daal deta hai.",
    source: "expert, via the founder, 2026-12-10",
  },

  // --- Bikri ---
  {
    id: "ec-sale-1",
    scenario: "Gaahak ne maal wapas kiya ya discount mila.",
    input: { task: "record a sale", sale: "5,000", returned: "1,000", discount: "200" },
    expected: "Return ko bikri se kam karna aur discount alag dikhana.",
    whyGenericFails: "Aam software bikri ko jyun ka tyun chhor deta hai.",
    source: "expert, via the founder, 2026-12-10",
  },
];

/** The expert's cases, with the recorded model answers and judge verdicts. */
export const CASES: EdgeCase[] = EXPERT_CASES.map((c) => ({ ...c, ...RECORDED[c.id] }));
