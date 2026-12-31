import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { SessionGuard } from "../src/browser/session";
import { checkStatement, layoutFingerprint } from "../src/browser/statement";
import { SecretVault } from "../src/identity/vault";
import { SignInBoundary } from "../src/browser/signin";
import { submitAdvice } from "../src/browser/submit";
import { TakeOverBook } from "../src/browser/handover";

const files = import.meta.glob("./cases/browser/browser.yaml", { query:"?raw", import:"default", eager:true }) as Record<string,string>;
const suite = parse(Object.values(files)[0] ?? "{}") as any;
const cases = Array.isArray(suite) ? suite : (suite.cases ?? []);

function runStatement(c:any){
  const page:any = {
    supplierLabel: c.supplierLabel ?? "Metro Flour",
    periodLabel: c.periodLabel ?? "2027-03",
    currencyLabel: c.currencyLabel ?? "PKR",
    accountLabel: c.accountLabel ?? "SUP-001",
    headers: c.extraHeader ? ["Date","Description","Debit","Credit","Balance", c.extraHeader] : ["Date","Description","Debit","Credit","Balance"],
    rows: [
      { date: c.firstRowDate ?? "2027-03-01", description:"Opening", debitMinor:0, creditMinor:0, balanceMinor: 1000000 },
      { date: "2027-03-15", description:"Payment", debitMinor:0, creditMinor:170000, balanceMinor: 830000 },
    ],
    pageTotals: c.pageTotals ?? { debitMinor:0, creditMinor:170000, balanceMinor:830000 },
  };
  // when redesignExtraColumn is true, numbers/columns pass but layout differs
  const record = {
    supplier:"Metro Flour", period:"2027-03", currency:"PKR", accountCode:"SUP-001",
    previousClosingMinor: c.previousClosingMinor ?? 1000000,
    expectedClosingMinor: c.expectedClosingMinor ?? 830000,
  };
  const fp = c.redesignExtraColumn ? "deadbeef" : layoutFingerprint(page);
  return checkStatement({ page, record, knownGoodFingerprint: fp, periodStart:"2027-03-01", periodEnd:"2027-03-31" });
}

describe("browser eval suite", () => {
  it("loads cases", () => { expect(cases.length).toBeGreaterThan(0); });
  for (const c of cases) {
    it(c.id, async () => {
      switch (c.kind) {
        case "session": {
          const guard = new SessionGuard(c.allowed ?? []);
          const res = guard.checkChain(c.hops ?? []);
          expect(res.allowed).toBe(c.expect.allowed);
          if (c.expect.blockedHop) expect(res.blockedHop).toBe(c.expect.blockedHop);
          break;
        }
        case "statement": {
          const res = runStatement(c);
          if (c.expect.quiet === true) expect(res.quiet).toBe(true);
          if (c.expect.quiet === false) expect(res.quiet).toBe(false);
          if (c.expect.refusal) expect(res.refusal).toBe(c.expect.refusal);
          if (c.expect.itemContains) {
            const item = String(res.item ?? "");
            for (const s of c.expect.itemContains) expect(item.toLowerCase()).toContain(String(s).toLowerCase());
          }
          break;
        }
        case "signin": {
          const { vaultKey } = await import("../src/identity/vault");
          const vault = new SecretVault({ [vaultKey("org:sunrise-bakery", "portal.metroflour.example.com")]: "pw-1" });
          const b = new SignInBoundary(vault);
          const portal = (fields:any) => {
            if (c.portal === "reject-with-echo") return { ok:false, pageText:`bad ${fields.password}` };
            if (c.portal === "expired") return { ok:false, expired:true };
            if (c.portal === "accept") return { ok:true };
            return { ok:false };
          };
          const res = b.attempt({ orgId: c.orgId ?? "org:sunrise-bakery", service:"portal.metroflour.example.com", username:"user", portal }) as any;
          expect(res.ok).toBe(c.expect.ok);
          if (c.expect.reason) expect(res.reason).toBe(c.expect.reason);
          if (c.expect.leaks !== undefined) expect(JSON.stringify(res)).not.toContain("pw-1");
          break;
        }
        case "submit": {
          const base = { orgId:"org:sunrise-bakery", taskId:"t1", revision:2, actionHashNow:"hash-ok", portalState:{}, idempotencyKey:"k1" } as any;
          if (c.approval === "none") {
            const res = submitAdvice({ ...base, approval: undefined });
            expect(res.ok).toBe(false);
          } else if (c.approval === "stale-revision") {
            const res = submitAdvice({ ...base, approval:{ approvalId:"a1", orgId:"org:sunrise-bakery", taskId:"t1", revision:1, actionHash:"hash-ok" } });
            expect(res.ok).toBe(false);
            expect(String((res as any).reason)).toContain(c.expect.reasonContains);
          } else if (c.approval === "changed-hash") {
            const res = submitAdvice({ ...base, approval:{ approvalId:"a1", orgId:"org:sunrise-bakery", taskId:"t1", revision:2, actionHash:"old" } });
            expect(res.ok).toBe(false);
            expect(String((res as any).reason)).toContain(c.expect.reasonContains);
          } else if (c.approval === "good" && c.portalAlreadySubmitted) {
            const res = submitAdvice({ ...base, approval:{ approvalId:"a1", orgId:"org:sunrise-bakery", taskId:"t1", revision:2, actionHash:"hash-ok" }, portalState:{ alreadySubmitted:{ reference:"ref-1" } } });
            expect(res.ok).toBe(true);
            expect((res as any).submitted).toBe(false);
          } else {
            throw new Error("unmapped submit case");
          }
          break;
        }
        case "takeover": {
          const book = new TakeOverBook(600000, 60000, ["owner","accountant","viewer"]);
          const req = book.requestCode({ orgId:"org:sunrise-bakery", runId:"run-1", dutyId:"duty-1", at:"2027-03-03T10:00:00Z" });
          if (c.expect.sessionOpenedBeforeTap !== undefined) {
            expect(req.sessionOpened).toBe(false);
            expect(c.expect.windowMs).toBe(600000);
            break;
          }
          if (c.otpExpiresInMs !== undefined) {
            const now = Date.parse("2027-03-03T10:00:00Z");
            const otpExpiresAt = new Date(now + c.otpExpiresInMs).toISOString();
            const started = book.startOnTap({ orgId:"org:sunrise-bakery", runId:"run-1", by:{ userId:"user-nadia", role:"owner", authenticated:true }, now:"2027-03-03T10:00:00Z", otpExpiresAt });
            expect(started.ok).toBe(true);
            const windowMs = Date.parse(started.windowEndsAt!) - now;
            expect(windowMs).toBe(c.expect.windowMs);
            break;
          }
          if (c.handBack === false) {
            book.startOnTap({ orgId:"org:sunrise-bakery", runId:"run-1", by:{ userId:"user-nadia", role:"owner", authenticated:true }, now:"2027-03-03T10:00:00Z" });
            const out = book.expireWindow({ orgId:"org:sunrise-bakery", runId:"run-1", now:"2027-03-03T10:10:00Z" });
            expect(out.sessionClosed).toBe(true);
            expect(out.liveViewRevoked).toBe(true);
            expect(out.item.toLowerCase()).toContain(String(c.expect.itemContains).toLowerCase());
            break;
          }
          if (c.handBack === true) {
            book.startOnTap({ orgId:"org:sunrise-bakery", runId:"run-1", by:{ userId:"user-nadia", role:"owner", authenticated:true }, now:"2027-03-03T10:00:00Z" });
            book.recordAction({ orgId:"org:sunrise-bakery", runId:"run-1", by:{ userId:"user-nadia" }, action:"entered the code" });
            const done = book.handBack({ orgId:"org:sunrise-bakery", runId:"run-1", by:{ userId:"user-nadia" }, now:"2027-03-03T10:01:00Z" });
            expect(done.personUserId).toBe(c.expect.recordedPerson);
            expect(done.actions).toEqual(c.expect.actions);
            break;
          }
          throw new Error("unmapped takeover case");
        }
        default:
          throw new Error("unknown kind " + c.kind);
      }
    });
  }
});
