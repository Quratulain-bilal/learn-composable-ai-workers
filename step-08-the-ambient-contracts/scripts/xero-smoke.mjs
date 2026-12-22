/**
 * One live call to the connected Xero organisation, to prove the tokens work.
 * Prints only counts and account names - never a token.
 * Run from venture/product: node scripts/xero-smoke.mjs
 */

import { readFileSync } from "node:fs";

const vars = {};
for (const line of readFileSync(".dev.vars", "utf8").split(/\r?\n/)) {
  const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
  if (m) vars[m[1]] = m[2];
}
const token = vars.XERO_ACCESS_TOKEN;
const tenant = vars.XERO_TENANT_ID;
if (!token || !tenant) {
  console.error("connect first: node scripts/xero-connect.mjs");
  process.exit(1);
}

const res = await fetch("https://api.xero.com/api.xro/2.0/Accounts", {
  headers: {
    authorization: `Bearer ${token}`,
    "xero-tenant-id": tenant,
    accept: "application/json",
  },
});
console.log("status:", res.status);
if (!res.ok) {
  console.log(await res.text());
  process.exit(1);
}
const body = await res.json();
const accounts = body.Accounts ?? [];
console.log("accounts:", accounts.length);
console.log(accounts.slice(0, 5).map((a) => `${a.Code ?? "-"} ${a.Name} (${a.Type})`).join("\n"));
