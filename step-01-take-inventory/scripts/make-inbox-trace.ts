/**
 * Renders trace.png for step 8 (the inbox) and writes the raw points to
 * traces/step08-inbox.json.
 *
 *   node --experimental-transform-types scripts/make-inbox-trace.ts
 *
 * One reference-day item projected for each role, and the WhatsApp alert that
 * goes with it. No model is called.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { projectItem, Role, type InboxItem } from "../src/inbox/roles.ts";
import { scanAlertForLeaks, whatsappTemplate } from "../src/inbox/whatsapp.ts";

const item: InboxItem = {
  state: "waiting",
  headline: "Metro Flour ne Thursday tak payment maanga hai",
  deadline: "2027-03-03T10:00:00.000Z",
  changedLine: "oven repair 60,000 debit; purane options withdraw",
  options: [
    { id: "pay-thursday", label: "Thursday ko pay karein", balanceAfter: 126000, payrollVerdict: "covered", whatHappens: "15:00 cut-off se pehle" },
    { id: "ask-friday", label: "Friday terms maangein", balanceAfter: 210000, payrollVerdict: "covered", whatHappens: "drafted reply" },
    { id: "do-nothing", label: "Kuch nahi karna", whatHappens: "Metro ka jumla: cash on delivery" },
  ],
  sources: [
    { sourceId: "mail/0800", text: "Pay by Thursday" },
    { sourceId: "calendar/private", text: "Dr. Haroon", privateTo: "owner" },
  ],
  draft: { recipient: "Asif Raza, Metro Flour", body: "Hum Thursday pay kar denge." },
  history: ["08:00 khula", "08:30 revision"],
  privateCalendar: "Dr. Haroon, 11:00",
};

const roles = ["owner", "accountant", "viewer"] as const;
const points = roles.map((role) => {
  const projected = projectItem(item, Role.parse(role));
  return {
    role,
    fields: projected ? Object.keys(projected).length : 0,
    hasPrivateCalendar: projected ? "privateCalendar" in projected : false,
    hasDraft: projected ? "draft" in projected : false,
    itemShown: projected !== null,
  };
});

const alert = whatsappTemplate({
  dutyName: "Watch bills",
  kind: "decision",
  tier: "interrupt-now",
  actionDeadline: "2027-03-03T10:00:00Z",
  linkToken: "tok0paque",
});
const leaks = scanAlertForLeaks(alert, {
  actionDeadline: "2027-03-03T10:00:00Z",
  supplierNames: ["Metro Flour"],
  draftBody: "Hum Thursday pay kar denge.",
});

mkdirSync("traces", { recursive: true });
writeFileSync(
  join("traces", "step08-inbox.json"),
  JSON.stringify({ points, alert, leaks }, null, 2) + "\n",
);

const width = 720;
const rowH = 56;
const top = 72;
const height = top + points.length * rowH + 64;
const rows = points
  .map((p, i) => {
    const y = top + i * rowH;
    return `
    <text x="16" y="${y + 18}" font-family="monospace" font-size="14" fill="#222">${p.role}</text>
    <rect x="120" y="${y + 6}" width="${p.fields * 34}" height="16" fill="#0e7490"/>
    <text x="${120 + p.fields * 34 + 8}" y="${y + 19}" font-family="monospace" font-size="12" fill="#333">${p.fields} fields${p.itemShown ? "" : " (status board only)"}</text>
    <text x="480" y="${y + 19}" font-family="monospace" font-size="12" fill="#333">private ${p.hasPrivateCalendar ? "yes" : "no"} · draft ${p.hasDraft ? "yes" : "no"}</text>`;
  })
  .join("\n");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
  <rect width="${width}" height="${height}" fill="#fafaf9"/>
  <text x="16" y="24" font-family="sans-serif" font-size="16" font-weight="bold" fill="#111">Step 8 - one item, three roles, one projection</text>
  <text x="16" y="42" font-family="sans-serif" font-size="12" fill="#555">Sunrise Bakery, 2027-03-03. Raw points: traces/step08-inbox.json</text>
  <text x="16" y="60" font-family="sans-serif" font-size="12" fill="#555">WhatsApp: ${alert.replace(/&/g, "&amp;").replace(/</g, "&lt;")} (leaks: ${leaks.length})</text>
  ${rows}
</svg>`;

await sharp(Buffer.from(svg)).png().toFile("trace.png");
console.log("wrote traces/step08-inbox.json and trace.png");
for (const p of points) console.log(p.role, `fields=${p.fields}`, `private=${p.hasPrivateCalendar}`, `draft=${p.hasDraft}`);
console.log("whatsapp:", alert);
console.log("leaks:", leaks);
