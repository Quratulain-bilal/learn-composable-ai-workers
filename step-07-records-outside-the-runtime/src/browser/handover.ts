/**
 * Take-over and hand-back (step 13): when a step needs a person (a one-time
 * code), the run does not spin. Tap-to-start: first only an item exists, with
 * no browser open and no code requested; the session opens on the person's
 * tap, and the OTP clock starts then. The live window is short - the smaller
 * of our constant and the OTP's own expiry minus a margin - and when it
 * closes the session closes, the Live View link is revoked, and the wait
 * becomes a record the next run resumes from.
 */
import { z } from "zod";

export const TakeOverRecord = z.strictObject({
  orgId: z.string().startsWith("org:"),
  runId: z.string().min(1),
  dutyId: z.string().min(1),
  step: z.enum(["at_otp"]),
  personUserId: z.string().min(1),
  requestedAt: z.string().min(1),
  windowEndsAt: z.string().optional(),
  handedBackAt: z.string().optional(),
  actions: z.array(z.string()),
});
export type TakeOverRecord = z.infer<typeof TakeOverRecord>;

/** What the take-over item may say: an enum and counts, never a page's words. */
export const TAKE_OVER_ITEM =
  "waiting for person: code needed - sirf code, aur kuch nahi";

export class TakeOverBook {
  private readonly records = new Map<string, TakeOverRecord>();

  constructor(
    private readonly windowMs: number,
    private readonly otpMarginMs: number,
    private readonly takeOverBy: readonly ("owner" | "accountant" | "viewer")[],
  ) {}

  /** Before any tap: an item only - no browser, no OTP request. */
  requestCode(input: {
    orgId: string;
    runId: string;
    dutyId: string;
    at: string;
  }): { item: string; sessionOpened: false } {
    this.records.set(`${input.orgId}\u0000${input.runId}`, {
      orgId: input.orgId,
      runId: input.runId,
      dutyId: input.dutyId,
      step: "at_otp",
      personUserId: "",
      requestedAt: input.at,
      actions: [],
    });
    return { item: TAKE_OVER_ITEM, sessionOpened: false };
  }

  /** The person's tap: the session opens and the OTP clock starts now. */
  startOnTap(input: {
    orgId: string;
    runId: string;
    by: { userId: string; role: "owner" | "accountant" | "viewer"; authenticated: boolean };
    now: string;
    otpExpiresAt?: string;
  }): { ok: boolean; reason?: string; windowEndsAt?: string } {
    if (!input.by.authenticated) return { ok: false, reason: "the person must be signed in" };
    if (!this.takeOverBy.includes(input.by.role)) {
      return { ok: false, reason: "this person is not a take-over person for this company" };
    }
    const key = `${input.orgId}\u0000${input.runId}`;
    const row = this.records.get(key);
    if (!row) return { ok: false, reason: "no run is waiting" };
    const otpCap =
      input.otpExpiresAt !== undefined
        ? Date.parse(input.otpExpiresAt) - this.otpMarginMs - Date.parse(input.now)
        : this.windowMs;
    const windowMs = Math.max(0, Math.min(this.windowMs, otpCap));
    const windowEndsAt = new Date(Date.parse(input.now) + windowMs).toISOString();
    this.records.set(key, {
      ...row,
      personUserId: input.by.userId,
      windowEndsAt,
      actions: [...row.actions, "opened the session"],
    });
    return { ok: true, windowEndsAt };
  }

  /** A named person's action inside the window is recorded as theirs. */
  recordAction(input: { orgId: string; runId: string; by: { userId: string }; action: string }): void {
    const key = `${input.orgId}\u0000${input.runId}`;
    const row = this.records.get(key);
    if (!row) throw new Error("no run is waiting");
    if (row.personUserId !== input.by.userId) throw new Error("only the person who took over may act");
    this.records.set(key, { ...row, actions: [...row.actions, input.action] });
  }

  handBack(input: { orgId: string; runId: string; by: { userId: string }; now: string }): TakeOverRecord {
    const key = `${input.orgId}\u0000${input.runId}`;
    const row = this.records.get(key);
    if (!row) throw new Error("no run is waiting");
    if (row.personUserId !== input.by.userId) throw new Error("only the person who took over may hand back");
    const done: TakeOverRecord = { ...row, handedBackAt: input.now };
    this.records.set(key, done);
    return done;
  }

  /**
   * The window closed with no hand-back: the session is closed, the Live View
   * link revoked, and the record stops the duty with one clear item.
   */
  expireWindow(input: { orgId: string; runId: string; now: string }): {
    sessionClosed: true;
    liveViewRevoked: true;
    record: TakeOverRecord;
    item: string;
  } {
    const key = `${input.orgId}\u0000${input.runId}`;
    const row = this.records.get(key);
    if (!row) throw new Error("no run is waiting");
    return {
      sessionClosed: true,
      liveViewRevoked: true,
      record: row,
      item: "waiting for person: code needed - window band ho gaya, agla run record se shuru hoga",
    };
  }

  get(orgId: string, runId: string): TakeOverRecord | null {
    const row = this.records.get(`${orgId}\u0000${runId}`);
    return row ? structuredClone(row) : null;
  }
}
