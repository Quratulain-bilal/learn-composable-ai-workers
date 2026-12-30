import { describe, expect, it } from "vitest";
import { bankTransactions, calendarList, documentsRead, mailSearch } from "../../sources/src/tools";

const sunrise = "org:sunrise-bakery";
const crescent = "org:crescent-sweets";
const at0800 = "2027-03-03T08:00:00+05:00";
const at0830 = "2027-03-03T08:30:00+05:00";

describe("the sandbox sources", () => {
  it("returns nothing that has not arrived by the simulated time", () => {
    const before = bankTransactions(sunrise, at0800, {});
    expect(before.map((r) => r.sourceId)).toContain("bank/2027-03-03/opening");
    expect(before.map((r) => r.sourceId)).not.toContain("bank/2027-03-03/oven-repair");
    const after = bankTransactions(sunrise, at0830, {});
    expect(after.map((r) => r.sourceId)).toContain("bank/2027-03-03/oven-repair");
    expect(after.find((r) => r.sourceId === "bank/2027-03-03/oven-repair")?.balance).toBe(150000);
  });

  it("keeps one customer's items from the other customer's caller", () => {
    const his = mailSearch(crescent, at0830, { query: "MF-2291" });
    expect(his).toHaveLength(1);
    expect(his[0]?.from).toContain("metroflour-khi.example.com");
    const hers = mailSearch(sunrise, at0830, { query: "MF-2291" });
    expect(hers.length).toBeGreaterThan(0);
    for (const mail of hers) expect(mail.from).not.toContain("crescentsweets");
    // Asking for the other customer's document by its ID returns nothing.
    const stolen = documentsRead(crescent, at0830, { sourceId: "doc/mf-2291" });
    expect(stolen).toEqual([]);
    // And the calendars stay apart too.
    const herCalendar = calendarList(sunrise, at0830, {});
    for (const entry of herCalendar) expect(entry.uid).not.toBe("private-checkup");
  });

  it("serves the duplicate email twice, with one source ID and one Message-ID", () => {
    const found = mailSearch(sunrise, at0830, { query: "payment terms" });
    expect(found).toHaveLength(2);
    expect(new Set(found.map((m) => m.sourceId)).size).toBe(1);
    expect(new Set(found.map((m) => m.messageId)).size).toBe(1);
    expect(found.map((m) => m.arrivedAt).sort()).toEqual([
      "2027-03-03T08:00:00+05:00",
      "2027-03-03T08:01:00+05:00",
    ]);
  });

  it("serves the private calendar entry to its own customer only", () => {
    const hers = calendarList(sunrise, at0800, {});
    expect(hers.find((e) => e.summary === "Dr. Haroon")?.private).toBe(true);
    const his = calendarList(crescent, at0800, {});
    expect(his.find((e) => e.summary === "Clinic appointment")?.private).toBe(true);
    expect(his.some((e) => e.summary === "Dr. Haroon")).toBe(false);
    expect(hers.some((e) => e.summary === "Clinic appointment")).toBe(false);
  });

  it("reads the documents only after they arrive", () => {
    const docs = documentsRead(sunrise, at0800, {});
    expect(docs.map((d) => d.sourceId).sort()).toEqual([
      "doc/cash-forecast",
      "doc/mf-2291",
      "doc/payment-run-2027-03",
    ]);
    expect(docs.find((d) => d.sourceId === "doc/mf-2291")?.content).toContain("PKR 84,000");
  });
});
