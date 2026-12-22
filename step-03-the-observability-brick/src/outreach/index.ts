/**
 * Outreach for the chosen channel (step 41): drafts each batch from a tracker
 * that holds IDs only, on a schedule, and waits for the founder's approval
 * before anything is sent. Contact details (names, numbers) never enter the
 * repo or the worker - the founder fills them in from a private file when
 * sending.
 *
 * OutreachBook is the logic (testable in memory); OutreachDO persists it.
 */

export interface OutreachContact {
  contactId: string;
  segment: string;
  experiment: string;
  status: "new" | "sent" | "replied" | "closed";
  touches: number;
  lastTouch: string; // YYYY-MM-DD or ""
}

export interface BatchMessage {
  contactId: string;
  segment: string;
  experiment: string;
  /** 1 = first message, 2 and 3 = the follow-ups. */
  touch: number;
  text: string;
}

export interface OutreachBatch {
  id: string;
  createdOn: string;
  status: "pending" | "approved" | "sent";
  messages: BatchMessage[];
}

/** First message plus at most two follow-ups, then stop. */
export const MAX_TOUCHES = 3;
const FOLLOW_UP_AFTER_DAYS = 7;
const BATCH_CAP = 10;

// ---------------------------------------------------------------------------
// The tracker: IDs only, and the parser refuses anything that looks personal.
// ---------------------------------------------------------------------------

const HEADER = ["contact_id", "segment", "experiment", "status", "touches", "last_touch"];

/** A field that looks like a name, email or phone number is refused. */
function looksPersonal(value: string): boolean {
  return value.includes("@") || value.includes("+") || /\d{7,}/.test(value);
}

export function parseTracker(
  csv: string,
): { ok: true; contacts: OutreachContact[] } | { ok: false; error: string } {
  const lines = csv.split(/\r?\n/).filter((l) => l.trim() !== "");
  if (lines.length === 0) return { ok: false, error: "empty tracker" };
  const header = (lines[0] ?? "").split(",");
  if (header.join(",") !== HEADER.join(",")) {
    return { ok: false, error: `tracker header must be ${HEADER.join(",")}` };
  }
  const contacts: OutreachContact[] = [];
  for (const line of lines.slice(1)) {
    const [contactId, segment, experiment, status, touches, lastTouch] = line.split(",");
    if (!contactId || !segment || !experiment) {
      return { ok: false, error: `a tracker row needs contact_id, segment and experiment: ${line}` };
    }
    if (status !== "new" && status !== "sent" && status !== "replied" && status !== "closed") {
      return { ok: false, error: `unknown status '${status}' for ${contactId}` };
    }
    for (const field of [contactId, segment, experiment]) {
      if (looksPersonal(field)) {
        return { ok: false, error: `the tracker holds IDs only; '${field}' looks personal` };
      }
    }
    const n = Number(touches ?? 0);
    if (!Number.isInteger(n) || n < 0 || n > MAX_TOUCHES) {
      return { ok: false, error: `touches for ${contactId} must be 0-${MAX_TOUCHES}` };
    }
    contacts.push({
      contactId,
      segment,
      experiment,
      status,
      touches: n,
      lastTouch: lastTouch ?? "",
    });
  }
  return { ok: true, contacts };
}

// ---------------------------------------------------------------------------
// Messages: generic, approved by the founder, personalized outside Git.
// ---------------------------------------------------------------------------

const TEMPLATES: Record<string, { first: string; followUp: string }> = {
  "experiment-01": {
    first:
      "Assalam o alaikum! Main Ledger Desk se hoon. Aap jaise bookkeepers ke liye offer: do dukanon ka monthly close hum karte hain, review aap karte hain - 30 din free, koi commitment nahi. 15 minute ki ek call kaafi hai. Kab available hain?",
    followUp:
      "Reminder: pichhle message ka jawab nahi mila, to dobara likh rahi hoon - 30 din ka free close offer (2 dukanein) abhi khula hai. Interest na ho to bata dein, main dobara nahi likhungi.",
  },
  "experiment-02": {
    first:
      "Assalam o alaikum! Ledger Desk se ek offer: aap apne clients ke close hum par chhor dein, final review aapke paas rahe. Aapke liye free reviewer seat. Ek demo kar lein?",
    followUp:
      "Dobara likh rahi hoon: free reviewer seat + close ka kaam hum par - offer abhi khula hai. Jawab dein to call set kar lein.",
  },
  "experiment-03": {
    first:
      "Assalam o alaikum! [Owner] ne aapka number diya - unke dukan ka close humne kiya tha aur ab aap ke doosre dukanon ke liye bhi dikhana chahte hain. 15 minute ka demo?",
    followUp:
      "Ek reminder: Ledger Desk ka demo abhi bhi khula hai - 15 minute, koi commitment nahi. Agar interest nahi hai to bata dein.",
  },
};

const GENERIC = {
  first: "Assalam o alaikum! Main Ledger Desk se hoon - chhoti dukanon ka monthly close aur hisaab ke sawal. Ek chhota demo kar lein?",
  followUp: "Reminder: pichhla message - Ledger Desk ka demo offer abhi khula hai. Interest na ho to bata dein.",
};

/**
 * Step 48: a message per segment. The segment wins over the experiment when
 * both are known; the experiment template is the fallback.
 */
const SEGMENT_TEMPLATES: Record<string, { first: string; followUp: string }> = {
  "shop-owner": {
    first:
      "Assalam o alaikum! Ledger Desk: aap ki dukaan ka mahina hum close karke dete hain - nafa, naqd aur udhaar exact numbers mein, aur close aap ka accountant sign karta hai. Ek dukaan ka close free karke dikhayein?",
    followUp:
      "Reminder: dukaan ke close ka free offer abhi khula hai - ek mahina, koi commitment nahi. Interest na ho to bata dein.",
  },
  bookkeeper: {
    first:
      "Assalam o alaikum! Ledger Desk se ek offer bookkeepers ke liye: aap ke clients ke close hum par chhor dein, final review aapke paas rahe. Aapke liye free reviewer seat. Ek demo kar lein?",
    followUp:
      "Dobara likh rahi hoon: free reviewer seat + close ka kaam hum par - offer abhi khula hai. Jawab dein to call set kar lein.",
  },
  "accounting-firm": {
    first:
      "Assalam o alaikum! Ledger Desk: chhoti dukanon ka close aur review, ek firm ke liye - SSO, har client ka alag tenant, aur Xero jaisi system se connection. 20 minute ki ek demo?",
    followUp:
      "Reminder: firm ke liye Ledger Desk demo ka offer abhi khula hai - SSO, client isolation, sandbox. Interest na ho to bata dein.",
  },
};

function templateFor(segment: string, experiment: string, touch: number): string {
  const t = SEGMENT_TEMPLATES[segment] ?? TEMPLATES[experiment];
  if (touch === 1) return t?.first ?? GENERIC.first;
  return t?.followUp ?? GENERIC.followUp;
}

// ---------------------------------------------------------------------------
// The book: due touches, one pending batch at a time, approval, sending.
// ---------------------------------------------------------------------------

function daysBetween(from: string, to: string): number {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.floor((b - a) / 86_400_000);
}

export interface OutreachSnapshot {
  contacts: OutreachContact[];
  batches: OutreachBatch[];
}

export class OutreachBook {
  private contacts = new Map<string, OutreachContact>();
  private batches: OutreachBatch[] = [];
  private sequence = 0;

  /** Merge tracker rows in; existing state (touches, replies) wins. */
  seed(contacts: OutreachContact[]): number {
    let added = 0;
    for (const c of contacts) {
      if (!this.contacts.has(c.contactId)) {
        this.contacts.set(c.contactId, { ...c });
        added += 1;
      }
    }
    return added;
  }

  /** Which touch is due today for this contact, or null. */
  dueTouch(contact: OutreachContact, today: string): number | null {
    if (contact.status === "replied" || contact.status === "closed") return null;
    if (contact.touches >= MAX_TOUCHES) return null;
    if (contact.touches === 0) return 1;
    if (!contact.lastTouch) return null; // sent but unknown date: never guess
    return daysBetween(contact.lastTouch, today) >= FOLLOW_UP_AFTER_DAYS
      ? contact.touches + 1
      : null;
  }

  /**
   * Draft the week's batch. One pending batch at a time: if the last batch is
   * still waiting for approval, nothing new is drafted.
   */
  draft(today: string): OutreachBatch | null {
    const last = this.batches[this.batches.length - 1];
    if (last && last.status !== "sent") return null;
    const messages: BatchMessage[] = [];
    const ids = [...this.contacts.keys()].sort();
    for (const id of ids) {
      if (messages.length >= BATCH_CAP) break;
      const c = this.contacts.get(id);
      if (!c) continue;
      const touch = this.dueTouch(c, today);
      if (touch === null) continue;
      messages.push({
        contactId: c.contactId,
        segment: c.segment,
        experiment: c.experiment,
        touch,
        text: templateFor(c.segment, c.experiment, touch),
      });
    }
    if (messages.length === 0) return null;
    this.sequence += 1;
    const batch: OutreachBatch = {
      id: `B-${today.replace(/-/g, "")}-${this.sequence}`,
      createdOn: today,
      status: "pending",
      messages,
    };
    this.batches.push(batch);
    return batch;
  }

  latestBatch(): OutreachBatch | null {
    return this.batches[this.batches.length - 1] ?? null;
  }

  /** The founder approves a batch after reading it; approval is the send gate. */
  approve(batchId: string): OutreachBatch | null {
    const b = this.batches.find((x) => x.id === batchId);
    if (!b || b.status !== "pending") return null;
    b.status = "approved";
    return b;
  }

  /** After the founder sends it: count the touch, start the follow-up clock. */
  markSent(batchId: string, today: string): OutreachBatch | null {
    const b = this.batches.find((x) => x.id === batchId);
    if (!b || b.status !== "approved") return null;
    for (const m of b.messages) {
      const c = this.contacts.get(m.contactId);
      if (!c) continue;
      c.touches += 1;
      c.lastTouch = today;
      c.status = "sent";
    }
    b.status = "sent";
    return b;
  }

  markReplied(contactId: string): boolean {
    const c = this.contacts.get(contactId);
    if (!c) return false;
    c.status = "replied";
    return true;
  }

  snapshot(): OutreachSnapshot {
    return {
      contacts: [...this.contacts.values()].map((c) => ({ ...c })),
      batches: this.batches.map((b) => ({ ...b, messages: b.messages.map((m) => ({ ...m })) })),
    };
  }

  hydrate(snapshot: OutreachSnapshot): void {
    this.contacts = new Map(snapshot.contacts.map((c) => [c.contactId, { ...c }]));
    this.batches = snapshot.batches.map((b) => ({ ...b, messages: b.messages.map((m) => ({ ...m })) }));
    this.sequence = this.batches.length;
  }
}
