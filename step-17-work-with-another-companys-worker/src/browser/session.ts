/**
 * The browser session (step 9): the allow-list lives in the session, not in
 * a prompt. Every hop of a redirect chain is checked against the company's
 * file (empty by default), and the list changes only by editing that file -
 * never from a model or a duty. The file's schema and its load-time checks
 * live in the contract (src/contracts/browser.ts); this module is the
 * session that enforces it.
 */
import { CompanyBrowserFile } from "../contracts/browser.ts";

export { CompanyBrowserFile };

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
