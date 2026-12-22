/**
 * WhatsApp alerts (step 8): the template is code, the model never writes it.
 * It carries a headline from a fixed whitelist, the item's action deadline
 * (only for an interrupt-now item), the fixed "nothing happens without you"
 * line, and an opaque link. No amount, no name outside the bakery, no draft.
 */
import { localParts } from "../triggers/schedule.ts";

export type AlertKind = "decision" | "source-down" | "update";

export interface WhatsAppAlertInput {
  readonly dutyName: string;
  readonly kind: AlertKind;
  /** "interrupt-now" sends the deadline; "held" uses its fixed phrase. */
  readonly tier: "interrupt-now" | "held";
  /** The item's action deadline, from code; only sent when interrupt-now. */
  readonly actionDeadline?: string;
  readonly tz?: string;
  /** The kind of source that is down (the bakery's own thing to name). */
  readonly sourceKind?: string;
  /** Opaque: no data in the URL, only a token. */
  readonly linkToken: string;
}

const BASE_URL = "https://inbox.ledgerdesk.app/a/";

/** One fixed line, always: the owner knows the worker sends nothing without her. */
const WITHOUT_YOU = "Aap ke bina kuch nahi bheja ya diya jayega.";

function hhmm(iso: string, tz: string): string {
  const local = localParts(iso, tz);
  return `${String(local.hour).padStart(2, "0")}:${String(local.minute).padStart(2, "0")}`;
}

export function whatsappTemplate(input: WhatsAppAlertInput): string {
  const link = `${BASE_URL}${input.linkToken}`;
  const what =
    input.kind === "decision"
      ? input.tier === "interrupt-now" && input.actionDeadline !== undefined
        ? `ek faisla chahiye, ${hhmm(input.actionDeadline, input.tz ?? "Asia/Karachi")} se pehle`
        : "ek faisla chahiye (kal subah se pehle ruka hua tha)"
      : input.kind === "source-down"
        ? `source ruk gaya${input.sourceKind !== undefined ? ` (${input.sourceKind})` : ""}`
        : "update aaya";
  const without = input.kind === "update" ? "" : ` ${WITHOUT_YOU}`;
  return `${input.dutyName}: ${what}.${without} Khol kar dekhein: ${link}`;
}

/**
 * The leak scan: every sent message must match the whitelist. Returns the
 * offending fragments - a digit that is not the deadline, a supplier name,
 * a piece of the draft - and an empty list only for a clean message.
 */
export function scanAlertForLeaks(
  text: string,
  context: {
    readonly actionDeadline?: string;
    readonly tz?: string;
    readonly supplierNames?: readonly string[];
    readonly draftBody?: string;
  },
): string[] {
  const leaks: string[] = [];
  let rest = text;
  if (context.actionDeadline !== undefined) {
    rest = rest.split(hhmm(context.actionDeadline, context.tz ?? "Asia/Karachi")).join("");
  }
  // The opaque link's token may be alphanumeric but never a number Nadia reads.
  rest = rest.replace(/https?:\/\/\S+/g, "");
  for (const match of rest.matchAll(/\d+/g)) {
    leaks.push(`digit: ${match[0]}`);
  }
  for (const name of context.supplierNames ?? []) {
    if (text.toLowerCase().includes(name.toLowerCase())) leaks.push(`supplier: ${name}`);
  }
  if (context.draftBody !== undefined && context.draftBody.trim().length > 0) {
    const sentence = context.draftBody.trim().slice(0, 24);
    if (sentence.length > 3 && text.includes(sentence)) leaks.push("draft text");
  }
  return leaks;
}
