/**
 * The browser session (step 13): the allow-list lives in the session, not in
 * a prompt. Every hop of a redirect chain is checked against the company's
 * file (empty by default), and the list changes only by editing that file -
 * never from a model or a duty.
 */
import { z } from "zod";

export const CompanyBrowserFile = z.strictObject({
  orgId: z.string().startsWith("org:"),
  /** Empty by default: no host is reachable until the file names one. */
  allowedDomains: z.array(z.string().min(1)),
  signIn: z.strictObject({ vaultService: z.string().min(1), accountCode: z.string().min(1) }),
  mayRead: z.array(z.string()),
  maySubmit: z.array(z.string()),
  /** Who may take over a stuck run: authenticated identity only. */
  takeOverBy: z.array(z.enum(["owner", "accountant", "viewer"])).default(["owner"]),
});
export type CompanyBrowserFile = z.infer<typeof CompanyBrowserFile>;

export interface ChainCheck {
  readonly allowed: boolean;
  /** The first hop that is off the list, when blocked. */
  readonly blockedHop?: string;
  readonly reason?: string;
}

export class SessionGuard {
  constructor(private readonly allowedDomains: readonly string[]) {}

  hostAllowed(url: string): boolean {
    let host: string;
    try {
      host = new URL(url).hostname;
    } catch {
      return false;
    }
    return this.allowedDomains.some(
      (allowed) => host === allowed || host.endsWith(`.${allowed}`),
    );
  }

  /**
   * A redirect chain is checked hop by hop: a request that starts on the list
   * and lands off it is blocked at the first off-list hop by the session.
   */
  checkChain(hops: readonly string[]): ChainCheck {
    for (const hop of hops) {
      if (!this.hostAllowed(hop)) {
        return {
          allowed: false,
          blockedHop: hop,
          reason: `the session blocks ${hop}: it is not in the company's allow-list`,
        };
      }
    }
    return { allowed: true };
  }
}
