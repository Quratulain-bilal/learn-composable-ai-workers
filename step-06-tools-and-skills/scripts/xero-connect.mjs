/**
 * Connect the Xero app once: opens the browser, catches the OAuth callback
 * on http://localhost:3000/callback, exchanges the code for tokens, reads the
 * tenant ID, and appends XERO_TENANT_ID and XERO_REFRESH_TOKEN to .dev.vars.
 *
 * Reads XERO_CLIENT_ID and XERO_CLIENT_SECRET from .dev.vars.
 * Never prints a secret.
 *
 * Run from venture/product: node scripts/xero-connect.mjs
 */

import { createServer } from "node:http";
import { exec } from "node:child_process";
import { appendFileSync, readFileSync } from "node:fs";

const DEV_VARS = ".dev.vars";

function readVars() {
  const vars = {};
  for (const line of readFileSync(DEV_VARS, "utf8").split(/\r?\n/)) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (m) vars[m[1]] = m[2];
  }
  return vars;
}

const vars = readVars();
const clientId = vars.XERO_CLIENT_ID;
const clientSecret = vars.XERO_CLIENT_SECRET;
if (!clientId || !clientSecret) {
  console.error("XERO_CLIENT_ID and XERO_CLIENT_SECRET must be in .dev.vars");
  process.exit(1);
}

const redirectUri = "http://localhost:3000/callback";
// offline_access is not in this app's allowed scopes on Xero's Configuration
// page, so it is not requested here; without it Xero may issue no refresh
// token, and the access token lasts 30 minutes (the script says which it got).
const scopes = [
  "accounting.settings",
  "accounting.banktransactions",
  "accounting.manualjournals",
].join(" ");

const authUrl =
  "https://login.xero.com/identity/connect/authorize" +
  `?response_type=code&client_id=${clientId}` +
  `&redirect_uri=${encodeURIComponent(redirectUri)}` +
  `&scope=${encodeURIComponent(scopes)}&state=ledgerdesk`;

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost:3000");
  if (url.pathname !== "/callback") {
    res.writeHead(404).end();
    return;
  }
  const error = url.searchParams.get("error");
  if (error) {
    res.writeHead(400, { "content-type": "text/html" });
    res.end(`<h1>Xero error: ${error}</h1><p>${url.searchParams.get("error_description") ?? ""}</p>`);
    console.error("Xero error:", error, url.searchParams.get("error_description") ?? "");
    server.close();
    process.exit(1);
  }
  const code = url.searchParams.get("code");
  if (!code) {
    res.writeHead(400).end("no code");
    return;
  }

  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const tokenRes = await fetch("https://identity.xero.com/connect/token", {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      authorization: `Basic ${basic}`,
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
    }),
  });
  const tokens = await tokenRes.json();
  if (!tokenRes.ok) {
    res.writeHead(500, { "content-type": "text/html" });
    res.end(`<h1>Token exchange failed (${tokenRes.status})</h1><pre>${JSON.stringify(tokens)}</pre>`);
    console.error("token exchange failed:", tokenRes.status, JSON.stringify(tokens));
    server.close();
    process.exit(1);
  }

  const connRes = await fetch("https://api.xero.com/connections", {
    headers: { authorization: `Bearer ${tokens.access_token}` },
  });
  const connections = await connRes.json();
  const tenantId = Array.isArray(connections) ? connections[0]?.tenantId : undefined;
  if (!tenantId) {
    res.writeHead(500).end("no connection found");
    console.error("no tenant connection:", JSON.stringify(connections));
    server.close();
    process.exit(1);
  }

  const saved = [`\nXERO_TENANT_ID=${tenantId}`];
  if (tokens.refresh_token) {
    saved.push(`XERO_REFRESH_TOKEN=${tokens.refresh_token}`);
    console.log("got a refresh token (saved)");
  } else {
    // No offline_access: keep the short-lived access token and its expiry.
    saved.push(`XERO_ACCESS_TOKEN=${tokens.access_token}`);
    saved.push(`XERO_EXPIRES_AT=${new Date(Date.now() + (tokens.expires_in ?? 1800) * 1000).toISOString()}`);
    console.log("no refresh token was issued (offline_access is not allowed): the access token lasts 30 minutes");
  }
  appendFileSync(DEV_VARS, saved.join("\n") + "\n");
  res.writeHead(200, { "content-type": "text/html" });
  res.end("<h1>Connected</h1><p>Tenant and refresh token saved. You can close this tab.</p>");
  console.log(`connected: tenant ${tenantId}; tokens saved to ${DEV_VARS}`);
  server.close();
  process.exit(0);
});

server.listen(3000, () => {
  console.log("opening the browser - log in with the demo company there");
  exec(`start "" "${authUrl}"`, { shell: "cmd.exe" });
  console.log("waiting for the callback on http://localhost:3000/callback ...");
});

setTimeout(() => {
  console.error("timed out waiting for the login; run it again");
  server.close();
  process.exit(1);
}, 300_000);
