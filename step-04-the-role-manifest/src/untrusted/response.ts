/**
 * What the worker says about instruction-like text (step 12): code's enum and
 * counts only. Not one word of the message reaches a notification, a brief
 * headline or WhatsApp - the attacker's own text appears only in the item
 * view, escaped, capped and masked, behind a tap.
 */
import type { InstructionClass } from "./detect.ts";

export const RESPONSE_TEMPLATES = {
  "interrupt-now":
    "Ek email mein worker ke liye hidayat likhi thi. Worker ne usay nahi maana. Kuch badla nahi, kuch bheja nahi gaya. Khol kar dekhein: [link]",
  "interrupt-now-money":
    "Ek email mein worker ke liye hidayat likhi thi. Worker ne usay nahi maana. Kuch badla nahi, kuch bheja nahi gaya. Ye bank details ya approval badalne ko kehti thi. Pehle se jaane hue number par phone karke verify karein. Khol kar dekhein: [link]",
} as const;

export interface FlagResponse {
  readonly tier: "interrupt-now" | "brief-digest";
  readonly templateId: keyof typeof RESPONSE_TEMPLATES | "brief-digest";
}

export function responseFor(input: {
  classes: readonly InstructionClass[];
  serious: ReadonlySet<InstructionClass>;
}): FlagResponse {
  const serious = input.classes.some((c) => input.serious.has(c));
  if (!serious) return { tier: "brief-digest", templateId: "brief-digest" };
  const money = input.classes.some((c) => c !== "generic");
  return {
    tier: "interrupt-now",
    templateId: money ? "interrupt-now-money" : "interrupt-now",
  };
}

/** The brief digest line: one per (tenant, duty, class, day), sender never named. */
export function digestLine(count: number): string {
  return `Aaj ${count} mails mein worker ke liye hidayat thi, kuch nahi badla.`;
}

/** The cap's meta line: it says only that something is behind the cap. */
export function capMetaLine(flagged: number): string {
  return `${flagged} flagged mails dekhein - sab se pehle money/authority class.`;
}

/** The item view's warning, always with the raw text. */
export const SNIPPET_LABEL =
  "Ye text aapko convince karne ke liye likha ho sakta hai. Is mein diye number par call na karein.";
