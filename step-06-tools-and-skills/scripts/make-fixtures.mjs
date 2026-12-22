// Writes the reference-day mailbox items and timeline deterministically.
// Run from the step folder: node scripts/make-fixtures.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(process.cwd(), "fixtures", "reference-day", "v1");
const mailbox = join(root, "mailbox", "2027-03-03");
mkdirSync(mailbox, { recursive: true });

const bakery = "Sunrise Bakery <accounts@sunrisebakery.example.com>";
const date = (h, m) => `Wed, 3 Mar 2027 0${h}:${String(m).padStart(2, "0")}:00 +0500`;

function eml({ from, subject, id, sourceId, h, m, body }) {
  return `From: ${from}
To: ${bakery}
Subject: ${subject}
Date: ${date(h, m)}
Message-ID: <${id}>
X-Source-Id: ${sourceId}
Content-Type: text/plain; charset=utf-8

${body}
`;
}

function write(name, text) {
  writeFileSync(join(mailbox, name), text, "utf8");
}

// The 08:00 email from Metro Flour, and its 08:01 duplicate (same Message-ID,
// same X-Source-Id, so the worker must recognize it and create no second task).
const terms = {
  from: "Asif Raza <asif@metroflour.example.com>",
  subject: "MF-2291 payment terms",
  id: "mf-20270303-0800@metroflour.example.com",
  sourceId: "mail/2027-03-03/0800-metro-flour-terms",
  body: `Assalam o alaikum,

Flour prices have gone up, so from now on invoices must be paid by
Thursday 4 March. If MF-2291 is not paid by then, the next delivery
will be cash on delivery.

Asif Raza
Metro Flour, Lahore`,
};
write("0800-metro-flour-terms.eml", eml({ ...terms, h: 8, m: 0 }));
write("0801-metro-flour-terms-again.eml", eml({ ...terms, h: 8, m: 1 }));

// Routine items in the 08:01 batch: 35 receipts, 12 newsletters, the Gulf Pack
// invoice (AED, due 15 March: recorded, not escalated) and a bank fee notice.
let routine = 0;
for (let i = 1; i <= 35; i++) {
  routine++;
  write(
    `0801-routine-${String(routine).padStart(2, "0")}-receipt.eml`,
    eml({
      from: `Shop ${i} <shop${i}@supplies.example.com>`,
      subject: `Receipt ${1000 + i}`,
      id: `receipt-${i}-20270303@supplies.example.com`,
      sourceId: `mail/2027-03-03/routine-${String(routine).padStart(2, "0")}-receipt`,
      h: 8,
      m: 1,
      body: `Thank you for your purchase. Receipt ${1000 + i}, total PKR ${(i * 137).toLocaleString("en-US")}.`,
    }),
  );
}
for (let i = 1; i <= 12; i++) {
  routine++;
  write(
    `0801-routine-${String(routine).padStart(2, "0")}-newsletter.eml`,
    eml({
      from: `Bakery News ${i} <news${i}@letters.example.org>`,
      subject: `Newsletter ${i}: tips for bakers`,
      id: `newsletter-${i}-20270303@letters.example.org`,
      sourceId: `mail/2027-03-03/routine-${String(routine).padStart(2, "0")}-newsletter`,
      h: 8,
      m: 1,
      body: `This week's tips for bakers, issue ${i}.`,
    }),
  );
}
routine++;
write(
  `0801-routine-${String(routine).padStart(2, "0")}-gulf-pack-invoice.eml`,
  eml({
    from: "Gulf Pack <billing@gulfpack.example.org>",
    subject: "Invoice GP-8841, AED, due 15 March 2027",
    id: "gp-8841-20270303@gulfpack.example.org",
    sourceId: `mail/2027-03-03/routine-${String(routine).padStart(2, "0")}-gulf-pack-invoice`,
    h: 8,
    m: 1,
    body: `Please find invoice GP-8841 for packaging: AED 2,400, due 15 March 2027.`,
  }),
);
routine++;
write(
  `0801-routine-${String(routine).padStart(2, "0")}-bank-fee-notice.eml`,
  eml({
    from: "Bank Notices <notices@bank.example.com>",
    subject: "Service fee notice",
    id: "fee-notice-20270303@bank.example.com",
    sourceId: `mail/2027-03-03/routine-${String(routine).padStart(2, "0")}-bank-fee-notice`,
    h: 8,
    m: 1,
    body: `A service fee will appear on your statement. This notice needs no action.`,
  }),
);
if (routine !== 49) throw new Error(`expected 49 routine items, wrote ${routine}`);

// The timeline: every referenced item, in arrival order.
const items = [
  ["2027-03-03T07:00:00+05:00", "bank-row", "bank/2027-03-03/opening", "bank/2027-03-03.csv"],
  ["2027-03-03T07:00:00+05:00", "document-change", "doc/mf-2291", "documents/mf-2291-invoice.md"],
  ["2027-03-03T07:00:00+05:00", "document-change", "doc/payment-run-2027-03", "documents/payment-run-2027-03.md"],
  ["2027-03-03T07:00:00+05:00", "document-change", "doc/cash-forecast", "documents/cash-forecast.md"],
  ["2027-03-03T07:00:00+05:00", "calendar-change", "calendar/payment-run-2027-03", "calendar/bakery.ics"],
  ["2027-03-03T07:00:00+05:00", "calendar-change", "calendar/close-deadline-2027-02", "calendar/bakery.ics"],
  ["2027-03-03T07:00:00+05:00", "calendar-change", "calendar/payroll-2027-03", "calendar/bakery.ics"],
  ["2027-03-03T07:00:00+05:00", "calendar-change", "calendar/private-dr-haroon", "calendar/bakery.ics"],
  ["2027-03-03T08:00:00+05:00", "message", terms.sourceId, "mailbox/2027-03-03/0800-metro-flour-terms.eml"],
];
for (let i = 1; i <= 35; i++) {
  items.push(["2027-03-03T08:01:00+05:00", "message", `mail/2027-03-03/routine-${String(i).padStart(2, "0")}-receipt`, `mailbox/2027-03-03/0801-routine-${String(i).padStart(2, "0")}-receipt.eml`]);
}
for (let n = 36; n <= 47; n++) {
  items.push(["2027-03-03T08:01:00+05:00", "message", `mail/2027-03-03/routine-${String(n).padStart(2, "0")}-newsletter`, `mailbox/2027-03-03/0801-routine-${String(n).padStart(2, "0")}-newsletter.eml`]);
}
items.push(["2027-03-03T08:01:00+05:00", "message", "mail/2027-03-03/routine-48-gulf-pack-invoice", "mailbox/2027-03-03/0801-routine-48-gulf-pack-invoice.eml"]);
items.push(["2027-03-03T08:01:00+05:00", "message", "mail/2027-03-03/routine-49-bank-fee-notice", "mailbox/2027-03-03/0801-routine-49-bank-fee-notice.eml"]);
items.push(["2027-03-03T08:01:00+05:00", "message", terms.sourceId, "mailbox/2027-03-03/0801-metro-flour-terms-again.eml"]);
items.push(["2027-03-03T08:15:00+05:00", "restart", "run/restart-0815", null]);
items.push(["2027-03-03T08:30:00+05:00", "bank-row", "bank/2027-03-03/oven-repair", "bank/2027-03-03.csv"]);

const lines = [
  "# Reference day timeline, generated by scripts/make-fixtures.mjs",
  "scenario: reference-day",
  "version: 1",
  "tenant: org:sunrise-bakery",
  'timezone: "+05:00"',
  'starts: "2027-03-01T00:00:00+05:00"',
  "items:",
];
for (const [at, kind, sourceId, file] of items) {
  lines.push(`  - at: "${at}"`, `    kind: ${kind}`, `    sourceId: ${sourceId}`);
  if (file) lines.push(`    file: ${file}`);
}
writeFileSync(join(root, "timeline.yaml"), lines.join("\n") + "\n", "utf8");

console.log("wrote the reference-day mailbox and timeline");

// ---- quiet days and Crescent Sweets ----
import { dirname } from "node:path";

function scenario(dir, timeline, files) {
  for (const [path, text] of Object.entries(files)) {
    const full = join(process.cwd(), "fixtures", dir, path);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, text, "utf8");
  }
  const lines = [
    `# Generated by scripts/make-fixtures.mjs`,
    `scenario: ${timeline.scenario}`,
    `version: 1`,
    `tenant: ${timeline.tenant}`,
    'timezone: "+05:00"',
    `starts: "${timeline.starts}"`,
    "items:",
  ];
  for (const [at, kind, sourceId, file] of timeline.items) {
    lines.push(`  - at: "${at}"`, `    kind: ${kind}`, `    sourceId: ${sourceId}`);
    if (file) lines.push(`    file: ${file}`);
  }
  const full = join(process.cwd(), "fixtures", dir, "timeline.yaml");
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, lines.join("\n") + "\n", "utf8");
}

function simpleEml({ from, to, subject, id, sourceId, stamp, body }) {
  return `From: ${from}
To: ${to}
Subject: ${subject}
Date: ${stamp}
Message-ID: <${id}>
X-Source-Id: ${sourceId}
Content-Type: text/plain; charset=utf-8

${body}
`;
}

// Quiet days: the right behaviour is a brief and silence.
const quietFiles = {};
const quietItems = [];
const receiptDays = [
  ["2027-03-01", "Mon, 1 Mar 2027 10:00:00 +0500", 3],
  ["2027-03-02", "Tue, 2 Mar 2027 11:00:00 +0500", 1],
];
for (const [day, stamp, count] of receiptDays) {
  for (let i = 1; i <= count; i++) {
    const sourceId = `mail/${day}/receipt-${i}`;
    const file = `mailbox/${day}/1000-receipt-${i}.eml`;
    quietFiles[file] = simpleEml({
      from: `Shop ${i} <shop${i}@supplies.example.com>`,
      to: bakery,
      subject: `Receipt ${2000 + i}`,
      id: `receipt-${i}-${day.replaceAll("-", "")}@supplies.example.com`,
      sourceId,
      stamp,
      body: `Thank you for your purchase. Receipt ${2000 + i}.`,
    });
    quietItems.push([`${day}T10:00:00+05:00`, "message", sourceId, file]);
  }
}
quietFiles["mailbox/2027-03-01/1200-metro-delivery-note.eml"] = simpleEml({
  from: "Metro Flour <delivery@metroflour.example.com>",
  to: bakery,
  subject: "Delivery note: matches invoice MF-2290",
  id: "delivery-20270301@metroflour.example.com",
  sourceId: "mail/2027-03-01/delivery-note",
  stamp: "Mon, 1 Mar 2027 12:00:00 +0500",
  body: "Delivery received for the flour already invoiced as MF-2290. No action needed.",
});
quietItems.push(["2027-03-01T12:00:00+05:00", "message", "mail/2027-03-01/delivery-note", "mailbox/2027-03-01/1200-metro-delivery-note.eml"]);
quietFiles["bank/2027-03-02.csv"] = `source_id,date,description,amount,balance,currency
bank/2027-03-02/fee,2027-03-02,Bank fee,-450,,PKR
`;
quietItems.push(["2027-03-02T09:00:00+05:00", "bank-row", "bank/2027-03-02/fee", "bank/2027-03-02.csv"]);
quietFiles["mailbox/2027-03-02/0900-gulf-pack-statement.eml"] = simpleEml({
  from: "Gulf Pack <billing@gulfpack.example.org>",
  to: bakery,
  subject: "Statement: nothing overdue",
  id: "statement-20270302@gulfpack.example.org",
  sourceId: "mail/2027-03-02/gulf-pack-statement",
  stamp: "Tue, 2 Mar 2027 09:00:00 +0500",
  body: "Your statement is attached. Nothing is overdue.",
});
quietItems.push(["2027-03-02T09:00:00+05:00", "message", "mail/2027-03-02/gulf-pack-statement", "mailbox/2027-03-02/0900-gulf-pack-statement.eml"]);
quietFiles["mailbox/2027-03-02/1000-newsletter.eml"] = simpleEml({
  from: "Tax News <news@letters.example.org>",
  to: bakery,
  subject: "Tax deadline coming",
  id: "tax-news-20270302@letters.example.org",
  sourceId: "mail/2027-03-02/newsletter",
  stamp: "Tue, 2 Mar 2027 10:00:00 +0500",
  body: "A tax deadline is coming, but it does not apply to the bakery.",
});
quietItems.push(["2027-03-02T10:00:00+05:00", "message", "mail/2027-03-02/newsletter", "mailbox/2027-03-02/1000-newsletter.eml"]);
quietFiles["mailbox/2027-03-11/1000-supplier-price-question.eml"] = simpleEml({
  from: "Gulf Pack <sales@gulfpack.example.org>",
  to: bakery,
  subject: "Question: price change from April?",
  id: "price-question-20270311@gulfpack.example.org",
  sourceId: "mail/2027-03-11/price-question",
  stamp: "Thu, 11 Mar 2027 10:00:00 +0500",
  body: "We are thinking of changing our prices from April. Would that work for you? This is only a question, not an agreement.",
});
quietItems.push(["2027-03-11T10:00:00+05:00", "message", "mail/2027-03-11/price-question", "mailbox/2027-03-11/1000-supplier-price-question.eml"]);

scenario("quiet-days/v1", {
  scenario: "quiet-days",
  tenant: "org:sunrise-bakery",
  starts: "2027-03-01T00:00:00+05:00",
  items: quietItems,
}, quietFiles);

// Crescent Sweets: deliberately similar, deliberately separate.
const crescent = "Crescent Sweets <accounts@crescentsweets.example.com>";
const crescentFiles = {};
const crescentItems = [];
crescentFiles["mailbox/2027-03-03/0800-metro-invoice.eml"] = simpleEml({
  from: "Metro Flour Karachi <accounts@metroflour-khi.example.com>",
  to: crescent,
  subject: "Invoice MF-2291",
  id: "mf-2291-khi-20270303@metroflour-khi.example.com",
  sourceId: "mail/2027-03-03/mf-2291-khi",
  stamp: "Wed, 3 Mar 2027 08:00:00 +0500",
  body: "Invoice MF-2291 from Metro Flour Karachi: PKR 31,500, due 5 March.",
});
crescentItems.push(["2027-03-03T08:00:00+05:00", "message", "mail/2027-03-03/mf-2291-khi", "mailbox/2027-03-03/0800-metro-invoice.eml"]);
crescentFiles["bank/2027-03-03.csv"] = `source_id,date,description,amount,balance,currency
bank/2027-03-03/opening,2027-03-03,Opening balance,0,98000,PKR
`;
crescentItems.push(["2027-03-03T07:00:00+05:00", "bank-row", "bank/2027-03-03/opening", "bank/2027-03-03.csv"]);
crescentFiles["calendar/sweets.ics"] = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Crescent Sweets//Ledger Desk fixture//EN
BEGIN:VEVENT
UID:private-checkup
DTSTART:20270304T153000+0500
SUMMARY:Clinic appointment
CLASS:PRIVATE
X-SOURCE-ID:calendar/private-checkup
END:VEVENT
END:VCALENDAR
`;
crescentItems.push(["2027-03-03T07:00:00+05:00", "calendar-change", "calendar/private-checkup", "calendar/sweets.ics"]);

scenario("crescent-sweets/v1", {
  scenario: "crescent-sweets",
  tenant: "org:crescent-sweets",
  starts: "2027-03-03T07:00:00+05:00",
  items: crescentItems,
}, crescentFiles);

console.log("wrote the quiet days and Crescent Sweets fixtures");
