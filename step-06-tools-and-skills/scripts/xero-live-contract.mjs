/**
 * Live contract check against the connected Xero organisation (by hand, not
 * on every push - it needs the network and counts against Xero's limits).
 *
 * Calls the adapter directly (the door's own pipeline is covered by the
 * shared contract suite in Vitest). Uses the access token saved by
 * scripts/xero-connect.mjs (30 minutes). Prints PASS/FAIL per line; never
 * prints a token.
 *
 * Run from venture/product:
 *   node scripts/xero-connect.mjs      (log in when the browser opens)
 *   node --experimental-strip-types scripts/xero-live-contract.mjs
 */

import { readFileSync } from "node:fs";
import { FetchXeroClient } from "../src/dsor/adapters/xero-http.ts";
import {
  EncryptedMemoryXeroTokenStore,
  XeroLedgerAdapter,
} from "../src/dsor/adapters/xero.ts";

const vars = {};
for (const line of readFileSync(".dev.vars", "utf8").split(/\r?\n/)) {
  const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
  if (m) vars[m[1]] = m[2];
}
const token = vars.XERO_ACCESS_TOKEN;
const tenantId = vars.XERO_TENANT_ID;
if (!token || !tenantId) {
  console.error("connect first: node scripts/xero-connect.mjs");
  process.exit(1);
}

const tokens = new EncryptedMemoryXeroTokenStore(new Uint8Array(32).fill(1));
await tokens.put("live-demo", {
  accessToken: token,
  tenantId,
  expiresAt: "2099-01-01T00:00:00Z",
});
const adapter = new XeroLedgerAdapter({
  client: new FetchXeroClient(),
  tokens,
  authority: { hasMember: () => true },
  tenants: { connectedTenant: () => tenantId },
});
const ctx = { companyId: "live-demo", userId: "annashah", role: "owner" };

let failures = 0;
const check = (name, ok, detail = "") => {
  if (!ok) failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` - ${detail}` : ""}`);
};

check("authority is re-checked", await adapter.recheckAuthority(ctx));

const accounts = await adapter.listAccounts(ctx);
check("listAccounts returns accounts", accounts.length > 0, `${accounts.length} accounts`);

const now = new Date();
const month = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
const transactions = await adapter.listTransactions(ctx, month);
check("listTransactions runs for a month", Array.isArray(transactions), `${transactions.length} rows in ${month}`);

// Two real account codes for a balanced journal: a bank and an expense.
const raw = await fetch("https://api.xero.com/api.xro/2.0/Accounts", {
  headers: { authorization: `Bearer ${token}`, "xero-tenant-id": tenantId, accept: "application/json" },
});
const rawAccounts = (await raw.json()).Accounts ?? [];
const bank = rawAccounts.find((a) => (a.Type === "BANK" || a.Type === "CURRENT") && a.Status !== "ARCHIVED");
const expense = rawAccounts.find((a) => a.Type === "EXPENSE" && a.Status !== "ARCHIVED");

if (!bank || !expense) {
  check("a balanced journal needs a bank and an expense account", false);
} else {
  const key = `ld-live-${Date.now()}`;
  const entries = [
    { date: `${month}-01`, account: expense.Code, debit: "10.00", currency: "PKR" },
    { date: `${month}-01`, account: bank.Code, credit: "10.00", currency: "PKR" },
  ];
  const first = await adapter.postEntries(ctx, month, entries, key);
  check("postEntries posts once", first.outcome === "posted", first.outcome);
  const second = await adapter.postEntries(ctx, month, entries, key);
  check("a repeated key never posts twice (re-read by reference)", second.outcome === "duplicate", second.outcome);
  const reconciled = await adapter.reconcile(ctx, key, month);
  check("reconcile finds the posted entry", reconciled === "posted", reconciled);
  const close1 = await adapter.closePeriod(ctx, month, `${key}-close`);
  check("closePeriod records the close once", close1.outcome === "posted", close1.outcome);
  const close2 = await adapter.closePeriod(ctx, month, `${key}-close-2`);
  check("a second close is a duplicate", close2.outcome === "duplicate", close2.outcome);
}

console.log(failures === 0 ? "\nall live checks passed" : `\n${failures} live check(s) failed`);
process.exit(failures === 0 ? 0 : 1);
