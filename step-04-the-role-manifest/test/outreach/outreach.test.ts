import { describe, expect, it } from "vitest";
import {
  MAX_TOUCHES,
  OutreachBook,
  parseTracker,
  type OutreachContact,
} from "../../src/outreach/index.ts";

/**
 * Step 41: outreach drafts from an ID-only tracker, on a cadence, and waits
 * for the founder's approval. Nothing here sends anything.
 */

const HEADER = "contact_id,segment,experiment,status,touches,last_touch";

function contact(over: Partial<OutreachContact> = {}): OutreachContact {
  return {
    contactId: "BK-001",
    segment: "bookkeeper",
    experiment: "experiment-01",
    status: "new",
    touches: 0,
    lastTouch: "",
    ...over,
  };
}

describe("the tracker holds IDs only", () => {
  it("parses a valid tracker", () => {
    const r = parseTracker(`${HEADER}\nBK-001,bookkeeper,experiment-01,new,0,\n`);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.contacts).toHaveLength(1);
      expect(r.contacts[0]?.contactId).toBe("BK-001");
    }
  });

  it("refuses an email or phone number in a tracker field", () => {
    for (const bad of ["someone@example.com", "+923001234567", "03001234567"]) {
      const r = parseTracker(`${HEADER}\n${bad},bookkeeper,experiment-01,new,0,\n`);
      expect(r.ok, bad).toBe(false);
    }
  });

  it("refuses a wrong header and an unknown status", () => {
    expect(parseTracker("id,name\nBK-001,someone").ok).toBe(false);
    expect(parseTracker(`${HEADER}\nBK-001,bookkeeper,experiment-01,waiting,0,\n`).ok).toBe(false);
  });
});

describe("drafting on a cadence", () => {
  it("drafts the first touch for new contacts and blocks a second batch until the first is sent", () => {
    const book = new OutreachBook();
    book.seed([contact(), contact({ contactId: "BK-002" })]);
    const first = book.draft("2026-12-10");
    expect(first?.messages).toHaveLength(2);
    expect(first?.messages.every((m) => m.touch === 1)).toBe(true);
    // Still pending: no second batch.
    expect(book.draft("2026-12-11")).toBeNull();
    book.approve(first!.id);
    book.markSent(first!.id, "2026-12-10");
    // Sent today: follow-up waits 7 days.
    expect(book.draft("2026-12-16")).toBeNull();
    const followUp = book.draft("2026-12-17");
    expect(followUp?.messages.every((m) => m.touch === 2)).toBe(true);
  });

  it("stops after two follow-ups (three touches)", () => {
    const book = new OutreachBook();
    book.seed([contact({ touches: MAX_TOUCHES, status: "sent", lastTouch: "2026-01-01" })]);
    expect(book.draft("2026-12-10")).toBeNull();
  });

  it("never drafts for a contact who replied or closed", () => {
    const book = new OutreachBook();
    book.seed([
      contact({ contactId: "A", status: "replied", touches: 1, lastTouch: "2026-01-01" }),
      contact({ contactId: "B", status: "closed", touches: 1, lastTouch: "2026-01-01" }),
    ]);
    expect(book.draft("2026-12-10")).toBeNull();
  });

  it("caps one batch so the founder can read every message", () => {
    const book = new OutreachBook();
    book.seed(Array.from({ length: 15 }, (_, i) => contact({ contactId: `BK-${String(i).padStart(3, "0")}` })));
    expect(book.draft("2026-12-10")?.messages).toHaveLength(10);
  });

  it("a draft message carries no contact details, only the template", () => {
    const book = new OutreachBook();
    book.seed([contact()]);
    const batch = book.draft("2026-12-10");
    const text = batch?.messages[0]?.text ?? "";
    expect(text).not.toContain("@");
    expect(text).not.toMatch(/\d{7,}/);
  });

  it("drafts a message for each segment, in that segment's words (step 48)", () => {
    const book = new OutreachBook();
    book.seed([
      contact({ contactId: "SO-001", segment: "shop-owner" }),
      contact({ contactId: "BK-001", segment: "bookkeeper" }),
      contact({ contactId: "AF-001", segment: "accounting-firm" }),
    ]);
    const batch = book.draft("2026-12-10");
    const textFor = (id: string) => batch?.messages.find((m) => m.contactId === id)?.text ?? "";
    expect(textFor("SO-001")).toMatch(/dukaan/);
    expect(textFor("BK-001")).toMatch(/reviewer seat/);
    expect(textFor("AF-001")).toMatch(/SSO/);
    // Each message still carries no contact details.
    for (const m of batch?.messages ?? []) {
      expect(m.text).not.toContain("@");
      expect(m.text).not.toMatch(/\d{7,}/);
    }
  });
});

describe("approval is the send gate", () => {
  it("approve works only on a pending batch; sent only on an approved one", () => {
    const book = new OutreachBook();
    book.seed([contact()]);
    const batch = book.draft("2026-12-10")!;
    expect(book.markSent(batch.id, "2026-12-10")).toBeNull();
    expect(book.approve(batch.id)?.status).toBe("approved");
    expect(book.approve(batch.id)).toBeNull();
    expect(book.markSent(batch.id, "2026-12-10")?.status).toBe("sent");
  });

  it("survives a restart: the snapshot restores batches and touches", () => {
    const book = new OutreachBook();
    book.seed([contact()]);
    const batch = book.draft("2026-12-10")!;
    book.approve(batch.id);
    book.markSent(batch.id, "2026-12-10");

    const restarted = new OutreachBook();
    restarted.hydrate(book.snapshot());
    expect(restarted.latestBatch()?.status).toBe("sent");
    // Touches survived: next draft would be a follow-up, not a first touch.
    const next = restarted.draft("2026-12-20");
    expect(next?.messages[0]?.touch).toBe(2);
  });
});
