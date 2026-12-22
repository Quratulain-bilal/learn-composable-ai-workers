/**
 * Built ui:// bundle for the dashboard screen (step 38).
 * Produced by `npm run build:screens`; committed so tests and deploys
 * do not need a bundler at runtime.
 *
 * The shell is intentionally tiny: the full React app is appended by the
 * build script after this header. Customer data arrives only as tool
 * results and is rendered by React as text, never as markup.
 */

export const DASHBOARD_UI_URI = "ui://ledger-desk/dashboard.html";

export const DASHBOARD_SHELL_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Ledger Desk dashboard</title>
<style>
  :root { color-scheme: light dark; }
  body {
    margin: 0;
    font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
    background: Canvas;
    color: CanvasText;
  }
  @media (prefers-color-scheme: dark) { body { background: #121212; color: #eee; } }
  @media (prefers-color-scheme: light) { body { background: #fafafa; color: #111; } }
  .wrap { max-width: 44rem; margin: 0 auto; padding: 1rem; }
  @media (max-width: 480px) {
    .wrap { padding: 0.75rem; }
    table { font-size: 0.9em; }
  }
  h1 { font-size: 1.2rem; margin: 0 0 0.25rem; }
  h2 { font-size: 0.95rem; margin: 0 0 0.5rem; text-transform: uppercase; letter-spacing: 0.04em; opacity: 0.8; }
  section {
    border: 1px solid color-mix(in srgb, CanvasText 20%, transparent);
    border-radius: 8px;
    padding: 0.75rem;
    margin: 0.75rem 0;
  }
  table { border-collapse: collapse; width: 100%; }
  th, td { text-align: left; padding: 0.3rem 0.4rem; border-bottom: 1px solid color-mix(in srgb, CanvasText 15%, transparent); vertical-align: top; }
  th { font-weight: 600; }
  .num { font-variant-numeric: tabular-nums; white-space: nowrap; }
  .muted { opacity: 0.75; font-size: 0.9em; }
  .figure { font-size: 1.8rem; font-weight: 700; font-variant-numeric: tabular-nums; }
  .bar { height: 0.6rem; border-radius: 999px; background: #4c6ef5; min-width: 2px; }
  .bar-track { background: color-mix(in srgb, CanvasText 12%, transparent); border-radius: 999px; width: 100%; max-width: 16rem; }
  button, a {
    font: inherit;
    min-height: 2.5rem;
  }
  button.item {
    display: block;
    width: 100%;
    text-align: left;
    background: transparent;
    border: 1px solid color-mix(in srgb, CanvasText 25%, transparent);
    border-radius: 6px;
    padding: 0.5rem 0.6rem;
    margin: 0.35rem 0;
    cursor: pointer;
  }
  button.item:hover { background: color-mix(in srgb, CanvasText 6%, transparent); }
  button:focus-visible, a:focus-visible, input:focus-visible {
    outline: 3px solid #4c6ef5;
    outline-offset: 2px;
  }
  ul { list-style: none; padding: 0; margin: 0; }
  .badge {
    display: inline-block;
    padding: 0.05rem 0.45rem;
    border-radius: 999px;
    font-size: 0.8em;
    border: 1px solid color-mix(in srgb, CanvasText 30%, transparent);
  }
</style>
</head>
<body>
<div id="root" class="wrap" data-screen="dashboard">
  <noscript>This dashboard needs JavaScript, or use the text answer in the chat.</noscript>
</div>
</body>
</html>
`;
