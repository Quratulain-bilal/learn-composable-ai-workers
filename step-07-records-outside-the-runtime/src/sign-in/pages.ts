/**
 * The customer door's web sign-in (steps 20/26): one page, no framework.
 * Everything talks to the Better Auth endpoints mounted at /api/auth;
 * the session is a cookie, and the API and MCP connector accept it.
 */

export function signInHtml(next?: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sign in · Ledger Desk</title>
<style>
  :root { color-scheme: light dark; }
  * { box-sizing: border-box; }
  body {
    margin: 0; min-height: 100vh; display: flex; flex-direction: column;
    align-items: center; justify-content: center; gap: 16px;
    font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
    background: #f6f7f9; color: #1a1d21; padding: 24px;
  }
  @media (prefers-color-scheme: dark) {
    body { background: #14171a; color: #e8eaed; }
    .card { background: #1d2126 !important; border-color: #333a42 !important; }
    input { background: #14171a !important; color: #e8eaed !important; border-color: #333a42 !important; }
  }
  .card {
    width: 100%; max-width: 380px; background: #fff; border: 1px solid #e2e5e9;
    border-radius: 12px; padding: 28px 24px;
  }
  h1 { margin: 0 0 4px; font-size: 22px; }
  .sub { margin: 0 0 20px; font-size: 14px; opacity: .75; }
  .tabs { display: flex; gap: 8px; margin-bottom: 16px; }
  .tabs button {
    flex: 1; padding: 8px; border: 1px solid #d0d5db; border-radius: 8px;
    background: transparent; color: inherit; font-size: 14px; cursor: pointer;
  }
  .tabs button.on { background: #1a56db; border-color: #1a56db; color: #fff; }
  label { display: block; font-size: 13px; margin: 10px 0 4px; }
  input {
    width: 100%; padding: 9px 10px; border: 1px solid #d0d5db; border-radius: 8px;
    font-size: 15px; background: #fff; color: inherit;
  }
  .primary {
    width: 100%; margin-top: 16px; padding: 10px; border: 0; border-radius: 8px;
    background: #1a56db; color: #fff; font-size: 15px; cursor: pointer;
  }
  .secondary {
    width: 100%; margin-top: 10px; padding: 10px; border: 1px solid #d0d5db;
    border-radius: 8px; background: transparent; color: inherit; font-size: 15px; cursor: pointer;
  }
  .err { color: #c62828; font-size: 13px; margin-top: 10px; min-height: 18px; }
  .meta { font-size: 14px; line-height: 1.6; word-break: break-all; }
  .meta strong { font-weight: 600; }
  footer { font-size: 13px; opacity: .7; }
  footer a { color: inherit; }
</style>
</head>
<body>
<main class="card">
  <h1>Ledger Desk</h1>
  <p class="sub">Bookkeeping and the monthly close for small businesses.</p>
  <div id="view">
    <!-- Server-rendered first: works even where inline scripts do not run
         (some connector sign-in windows); the script below enhances it. -->
    <form method="post" action="/sign-in">
      ${next ? `<input type="hidden" name="next" value="${next.replace(/"/g, "&quot;")}">` : ""}
      <label for="email">Email</label>
      <input id="email" name="email" type="email" autocomplete="email" required>
      <label for="password">Password</label>
      <input id="password" name="password" type="password" minlength="8" required>
      <button class="primary" type="submit">Sign in</button>
    </form>
  </div>
</main>
<footer>
  <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a> · <a href="/support">Support</a>
</footer>
<script>
(function () {
  var mode = "signin";

  async function call(path, opts) {
    var res = await fetch(path, opts || {});
    var body = null;
    try { body = await res.json(); } catch (e) { /* no body */ }
    return { ok: res.ok, status: res.status, body: body };
  }
  function post(path, data) {
    return call(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(data),
    });
  }
  // better-auth responses are the value itself; tolerate a {data: ...} wrap.
  function pick(x) {
    return x && typeof x === "object" && "data" in x ? x.data : x;
  }
  function message(r) {
    var b = r.body;
    return (b && (b.message || b.error || b.code)) || ("Request failed (" + r.status + ")");
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  async function getSession() {
    var r = await call("/api/auth/get-session");
    if (!r.ok || !r.body) return null;
    var s = pick(r.body);
    return s && s.user ? s : null;
  }

  async function listOrgs() {
    var r = await call("/api/auth/organization/list");
    if (!r.ok) return [];
    var v = pick(r.body);
    return Array.isArray(v) ? v : (v && Array.isArray(v.organizations) ? v.organizations : []);
  }

  function form(fields, buttonLabel) {
    return (
      '<div class="tabs">' +
        '<button data-mode="signin" class="' + (mode === "signin" ? "on" : "") + '">Sign in</button>' +
        '<button data-mode="signup" class="' + (mode === "signup" ? "on" : "") + '">Create account</button>' +
      "</div>" +
      fields +
      '<button class="primary" id="go">' + esc(buttonLabel) + "</button>" +
      '<div class="err" id="err"></div>'
    );
  }

  function bindTabs() {
    Array.prototype.forEach.call(document.querySelectorAll(".tabs button"), function (b) {
      b.onclick = function () {
        mode = b.getAttribute("data-mode");
        authCard();
      };
    });
  }

  function authCard() {
    var fields =
      (mode === "signup" ? '<label for="name">Your name</label><input id="name" autocomplete="name" required>' : "") +
      '<label for="email">Email</label><input id="email" type="email" autocomplete="email" required>' +
      '<label for="password">Password</label><input id="password" type="password" autocomplete="' +
      (mode === "signup" ? "new-password" : "current-password") + '" minlength="8" required>';
    var label = mode === "signup" ? "Create account" : "Sign in";
    document.getElementById("view").innerHTML = form(fields, label);
    bindTabs();
    document.getElementById("go").onclick = async function () {
      var err = document.getElementById("err");
      err.textContent = "";
      var email = document.getElementById("email").value.trim();
      var password = document.getElementById("password").value;
      var path = mode === "signup" ? "/api/auth/sign-up/email" : "/api/auth/sign-in/email";
      var body = { email: email, password: password };
      if (mode === "signup") body.name = document.getElementById("name").value.trim();
      var r = await post(path, body);
      if (!r.ok) { err.textContent = message(r); return; }
      boot();
    };
  }

  function companyCard() {
    document.getElementById("view").innerHTML =
      '<p class="meta">You are signed in. Name your company to continue:</p>' +
      '<label for="company">Company name</label><input id="company" placeholder="e.g. Rehman General Store" required>' +
      '<button class="primary" id="go">Create company</button>' +
      '<button class="secondary" id="out">Sign out</button>' +
      '<div class="err" id="err"></div>';
    document.getElementById("go").onclick = async function () {
      var err = document.getElementById("err");
      err.textContent = "";
      var name = document.getElementById("company").value.trim();
      if (!name) { err.textContent = "Company name is required."; return; }
      var slug =
        name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) +
        "-" + Date.now().toString(36);
      var created = await post("/api/auth/organization/create", { name: name, slug: slug });
      if (!created.ok) { err.textContent = message(created); return; }
      var org = pick(created.body);
      var orgId = org && (org.id || (org.organization && org.organization.id));
      if (!orgId) { err.textContent = "Could not read the new company's id."; return; }
      var act = await post("/api/auth/organization/set-active", { organizationId: orgId });
      if (!act.ok) { err.textContent = message(act); return; }
      boot();
    };
    document.getElementById("out").onclick = signOut;
  }

  async function signOut() {
    await post("/api/auth/sign-out", {});
    boot();
  }

  async function homeCard(session, orgs) {
    var activeId =
      (session.session && session.session.activeOrganizationId) ||
      (session.activeOrganization && session.activeOrganization.id) ||
      null;
    var active = null;
    for (var i = 0; i < orgs.length; i++) {
      if (orgs[i].id === activeId) active = orgs[i];
    }
    if (!active && orgs.length > 0) {
      // Signed in with a company on the account but not active yet: activate it.
      var act = await post("/api/auth/organization/set-active", { organizationId: orgs[0].id });
      if (act.ok) { active = orgs[0]; activeId = orgs[0].id; }
    }
    if (!active) { companyCard(); return; }
    document.getElementById("view").innerHTML =
      '<p class="meta"><strong>Signed in as</strong><br>' + esc(session.user.email) + "</p>" +
      '<p class="meta"><strong>Company</strong><br>' + esc(active.name) + "</p>" +
      '<p class="meta">Your session is a cookie on this browser; the API and the MCP connector accept it.</p>' +
      '<button class="secondary" id="out">Sign out</button>' +
      '<div class="err" id="err"></div>';
    document.getElementById("out").onclick = signOut;
  }

  async function boot() {
    var view = document.getElementById("view");
    view.textContent = "Loading…";
    var session = await getSession();
    if (!session) { authCard(); return; }
    var orgs = await listOrgs();
    await homeCard(session, orgs);
  }

  boot();
})();
</script>
</body>
</html>`;
}
