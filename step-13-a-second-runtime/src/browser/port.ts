/**
 * The browser's port (step 9): what the dispatcher may ask of a browser
 * session. The real session (Browser Run behind the Agents SDK) is bound
 * here by the runtime; without it the browser tools refuse - never a free
 * browser, never a second door. The allow-list is checked by the session
 * itself before any of this runs.
 */

export interface BrowserPort {
  /**
   * Open the company's session on one page and return its statement table,
   * extracted and ready for the statement schema. Page text is untrusted:
   * the caller validates it before anything sees it.
   */
  readStatement(input: { orgId: string; url: string }): Promise<
    | { readonly ok: true; readonly page: unknown }
    | { readonly ok: false; readonly reason: string }
  >;

  /** The portal's own state, read before anything is sent. */
  portalState(input: {
    orgId: string;
    taskId: string;
  }): Promise<{ readonly alreadySubmitted?: { readonly reference: string } }>;

  /** Send the approved advice through the portal's own form. */
  submit(input: {
    orgId: string;
    taskId: string;
    idempotencyKey: string;
  }): Promise<
    | { readonly ok: true; readonly reference: string }
    | { readonly ok: false; readonly reason: string }
  >;
}
