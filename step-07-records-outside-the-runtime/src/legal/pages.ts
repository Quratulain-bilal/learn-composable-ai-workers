/**
 * Public pages the directories require (privacy, terms, support). The text
 * comes from venture/docs/security/security-page.md and venture/docs/terms.md;
 * they are drafts until a lawyer reviews them, and the page says so.
 */

const STYLE = `body{font:16px/1.6 system-ui,sans-serif;max-width:44rem;margin:3rem auto;padding:0 1rem}
h1{font-size:1.5rem}h2{font-size:1.1rem;margin-top:1.5rem}a{color:#1b5e20}
.draft{background:#fff0d1;color:#6b4600;padding:.5rem .75rem;border-radius:.5rem}`;

function page(title: string, body: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title} - Ledger Desk</title><style>${STYLE}</style></head><body>${body}<p><a href="/plans">Plans</a> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a> · <a href="/support">Support</a></p></body></html>`;
}

export function privacyHtml(): string {
  return page(
    "Privacy",
    `<h1>Privacy at Ledger Desk</h1>
<p class="draft">Draft - a lawyer reviews this before it is final.</p>
<h2>Who can see your data</h2>
<p>Only the people your company gave a role (owner, reviewer, viewer). Each company is separate: a shop's books are never mixed with another shop's - we prove it with tests that try to cross them.</p>
<h2>Where it lives</h2>
<p>The application runs on Cloudflare Workers; the database is Neon (Postgres). Receipts and policies are stored per company under the company's own prefix. AI models are reached through our server, never directly by your browser.</p>
<h2>Encryption</h2>
<p>HTTPS/TLS everywhere; at rest, provided by Cloudflare and Neon.</p>
<h2>How long we keep it</h2>
<p>Chat drafts 30 days, feedback 1 year, usage records 400 days, audit log 2 years, bookkeeping records and receipts 7 years (what tax law requires). After that it is deleted automatically; you can ask us to delete sooner (records the law requires stay for their period).</p>
<h2>What we never do</h2>
<p>We do not sell your data. Your company's records are never used to answer another company's question, and are never put into another customer's answer.</p>
<h2>Deleting your data</h2>
<p>Ask from your signed-in account. We delete your company's data from every store we own, keep an append-only record of what was deleted and where, and send you that record.</p>
<h2>Who else processes it</h2>
<p>Cloudflare, Neon, our model providers and the messaging platform - each sees only what its job needs, under its own terms.</p>
<h2>Reporting a problem</h2>
<p>Open a private security report on our GitHub repository or use <a href="/support">Support</a>. We aim to answer within two business days. Please do not post a vulnerability publicly before we reply.</p>`,
  );
}

export function termsHtml(): string {
  return page(
    "Terms",
    `<h1>Terms of service</h1>
<p class="draft">Draft - a lawyer reviews this before it is final.</p>
<h2>1. What we do</h2>
<p>Ledger Desk keeps a shop's books: records expenses, answers questions about them, and runs a monthly close that a person reviews and signs. It is software - not an accountant - and it does not file your taxes.</p>
<h2>2. Your job</h2>
<p>Give us correct information, keep your own records backed up, review and sign each close, and keep your sign-in details safe.</p>
<h2>3. What you pay</h2>
<p>As on your order form: a monthly base, a fee for each accepted close, extras by band. Rejected or unsigned closes are not billed. Invoices are due in 14 days; 7 days past due, new closes and writes pause - reading your books never stops.</p>
<h2>4. Your data</h2>
<p>It is yours. We keep it separated per company, never sell it, and delete it on request (see <a href="/privacy">Privacy</a>).</p>
<h2>5. Disputes</h2>
<p>Tell us within 14 days of an invoice if a result was wrong. If we agree, you get a credit and the result is marked rejected. If we disagree, we say why in writing.</p>
<h2>6. Availability and changes</h2>
<p>We post problems on our status page. We tell you 30 days before a change that raises your price.</p>
<h2>7. Ending</h2>
<p>Either side, 30 days' notice. Misuse may end an account with notice and a chance to fix.</p>
<h2>8. Liability</h2>
<p>Within what the law allows: our total liability for a month is no more than what you paid in the three months before the claim. We are not liable for decisions you make from figures you did not check.</p>
<h2>9. Governing law</h2>
<p>The law and courts of the Provider's registered country (to be completed with the lawyer).</p>`,
  );
}

export function supportHtml(): string {
  return page(
    "Support",
    `<h1>Support</h1>
<p>Email us at <a href="mailto:support@ledgerdesk.example">support@ledgerdesk.example</a> or open a private issue on our GitHub repository.</p>
<p>We aim to answer within two business days.</p>
<p>For security reports, please do not post publicly before we reply - see <a href="/privacy">Privacy</a>.</p>
<p>Is the service up? <a href="https://quratulain-bilal.github.io/learn-ai-native-startup/">Status page</a></p>`,
  );
}
