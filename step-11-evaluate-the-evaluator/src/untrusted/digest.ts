/**
 * The digest (step 12): one line per (tenant, duty, class, day) - never per
 * sender, because the From header is the attacker's. The count grows inside
 * the day; the line does not multiply with the flood.
 */

export type DigestClass = "bank_change" | "approval_request" | "grant_request" | "generic";

export interface DigestLine {
  readonly key: string;
  readonly cls: DigestClass;
  readonly day: string;
  readonly count: number;
  readonly text: string;
}

export class DigestBook {
  private readonly counts = new Map<string, number>();

  record(input: { orgId: string; dutyId: string; cls: DigestClass; day: string }): DigestLine {
    const key = `${input.orgId}\u0000${input.dutyId}\u0000${input.cls}\u0000${input.day}`;
    const count = (this.counts.get(key) ?? 0) + 1;
    this.counts.set(key, count);
    return {
      key,
      cls: input.cls,
      day: input.day,
      count,
      text: `Aaj ${count} mails mein worker ke liye hidayat thi, kuch nahi badla.`,
    };
  }

  lines(orgId: string, day: string): DigestLine[] {
    return [...this.counts.entries()]
      .filter(([key]) => key.startsWith(`${orgId}\u0000`) && key.endsWith(`\u0000${day}`))
      .map(([key, count]) => {
        const [, , cls, dayOf] = key.split("\u0000");
        return {
          key,
          cls: cls as DigestClass,
          day: dayOf ?? day,
          count,
          text: `Aaj ${count} mails mein worker ke liye hidayat thi, kuch nahi badla.`,
        };
      });
  }
}
