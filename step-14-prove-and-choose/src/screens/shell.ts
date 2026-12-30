/**
 * Built ui:// bundle for the review screen (step 22).
 * Produced by `npm run build:screens`; committed so tests and deploys
 * do not need a bundler at runtime.
 *
 * The shell is intentionally tiny: the full React app is appended by the
 * build script after this header. Tests assert the shell exists and that
 * customer data never lands in it as markup (data arrives as tool results,
 * rendered by React as text).
 */

export const REVIEW_UI_URI = "ui://ledger-desk/review.html";

export const REVIEW_SHELL_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Ledger Desk — close review</title>
<style>
  :root { color-scheme: light dark; }
  body {
    margin: 0;
    font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
    background: Canvas;
    color: CanvasText;
  }
  @media (prefers-color-scheme: dark) {
    body { background: #121212; color: #eee; }
  }
  @media (prefers-color-scheme: light) {
    body { background: #fafafa; color: #111; }
  }
  .wrap { max-width: 40rem; margin: 0 auto; padding: 1rem; }
  @media (max-width: 480px) {
    .wrap { padding: 0.75rem; }
    .row-actions { flex-direction: column; align-items: stretch; }
  }
  button, input {
    font: inherit;
    min-height: 2.5rem;
  }
  button:focus-visible, input:focus-visible, a:focus-visible {
    outline: 3px solid #4c6ef5;
    outline-offset: 2px;
  }
  .item {
    border: 1px solid color-mix(in srgb, CanvasText 20%, transparent);
    border-radius: 8px;
    padding: 0.75rem;
    margin: 0.5rem 0;
  }
  .badge {
    display: inline-block;
    padding: 0.1rem 0.45rem;
    border-radius: 999px;
    font-size: 0.8em;
    border: 1px solid color-mix(in srgb, CanvasText 30%, transparent);
  }
  .row-actions { display: flex; gap: 0.5rem; margin-top: 0.5rem; flex-wrap: wrap; }
  .muted { opacity: 0.75; font-size: 0.9em; }
  label { display: block; margin-top: 0.35rem; font-size: 0.9em; }
  input[type="text"] { width: 100%; box-sizing: border-box; padding: 0.4rem; }
</style>
</head>
<body>
<div id="root" class="wrap" data-screen="review">
  <noscript>This review needs JavaScript, or use the text answer in the chat.</noscript>
</div>
</body>
</html>
`;
