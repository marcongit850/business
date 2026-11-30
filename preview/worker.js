// Preview-only wrapper for the tourism members' issue board.
// Deployed as the Worker tourism-issues-preview with its own D1 database
// (tourism-issues-preview) full of SAMPLE data. Never deploy this file to
// business-preview, and never point it at walton-hub.
//
// - Every page needs a preview sign-in. The password is the Worker secret
//   STAFF_PREVIEW_PASSWORD. It is never stored in git.
// - The preview sign-in picks a sample member or the sample admin, so no
//   magic-link email is ever sent.
// - Routes that send mail, call MailerLite, or accept applications are
//   turned off.

import site from "../src/index.js";

const ROLES = {
  member: { email: "bea.sample@preview.invalid", label: "Sample member (Bea Sample)", next: "/hub/tourism/issues" },
  flagger: { email: "ada.sample@preview.invalid", label: "Sample member who flagged issues (Ada Sample)", next: "/hub/tourism/issues" },
  admin: { email: "admin.sample@preview.invalid", label: "Admin view", next: "/admin/issues?sort=votes" },
};
const SESSION_MS = 12 * 60 * 60 * 1000;
const LOGIN_LIMIT = 20;

function readCookie(request, name) {
  for (const part of (request.headers.get("Cookie") || "").split(/;\s*/)) {
    const index = part.indexOf("=");
    if (index > 0 && part.slice(0, index) === name) return part.slice(index + 1);
  }
  return "";
}

async function sha256(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function same(left, right) {
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(String(left))),
    crypto.subtle.digest("SHA-256", enc.encode(String(right))),
  ]);
  return crypto.subtle.timingSafeEqual(a, b);
}

function token() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

const HEAD = { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer" };

function loginPage(message = "", status = 200) {
  const options = Object.entries(ROLES).map(([id, role], index) => `<label class="role"><input type="radio" name="role" value="${id}"${index === 0 ? " checked" : ""}> ${role.label}</label>`).join("");
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Preview sign in · Walton County Tourism Network</title><meta name="robots" content="noindex, nofollow"><link rel="stylesheet" href="/styles.css">
<style>body{background:#f6f3ec;color:#001840;font-size:1.2rem;line-height:1.6}main{max-width:640px;margin:40px auto;padding:0 20px}h1{font-size:2.4rem;line-height:1.15}
.role{display:block;padding:14px 16px;margin:10px 0;background:#fff;border:2px solid rgba(0,24,64,.18);border-radius:12px;font-size:1.2rem;cursor:pointer}
input[type=password]{width:100%;font-size:1.25rem;padding:14px;border-radius:10px;border:2px solid rgba(0,24,64,.3);margin:8px 0 18px}
button{font-size:1.25rem;min-height:58px;padding:14px 28px;border-radius:12px;background:#001840;color:#fff;border:0;cursor:pointer}.note{background:#fff3cd;padding:12px 16px;border-radius:10px}</style>
</head><body><main><p class="note">Preview only. Sample data. Nothing here touches the live site.</p><h1>Tourism issues board preview</h1>
${message ? `<p role="alert"><strong>${message}</strong></p>` : ""}
<form method="post" action="/preview-login"><fieldset style="border:0;padding:0"><legend><strong>Open the preview as</strong></legend>${options}</fieldset>
<label for="pw"><strong>Preview password</strong></label><input id="pw" type="password" name="password" autocomplete="current-password" required>
<button type="submit">Open the preview</button></form></main></body></html>`, { status, headers: HEAD });
}

async function limited(db, request) {
  const bucket = `preview-login:${request.headers.get("CF-Connecting-IP") || "unknown"}`;
  const now = Date.now();
  const windowStart = new Date(now - 60 * 60 * 1000).toISOString();
  const row = await db.prepare("SELECT window_start, count FROM rate_limits WHERE bucket = ?").bind(bucket).first();
  if (!row || row.window_start < windowStart) {
    await db.prepare(`INSERT INTO rate_limits (bucket, window_start, count) VALUES (?, ?, 1)
      ON CONFLICT(bucket) DO UPDATE SET window_start = excluded.window_start, count = 1`).bind(bucket, new Date(now).toISOString()).run();
    return false;
  }
  if (row.count >= LOGIN_LIMIT) return true;
  await db.prepare("UPDATE rate_limits SET count = count + 1 WHERE bucket = ?").bind(bucket).run();
  return false;
}

async function previewLogin(request, env) {
  if (request.method !== "POST") return loginPage();
  const configured = String(env.STAFF_PREVIEW_PASSWORD || "");
  if (!configured) return loginPage("The preview password is not set yet.", 503);
  if (await limited(env.DB, request)) return loginPage("Too many tries. Please wait an hour.", 429);
  const form = await request.formData();
  const role = ROLES[String(form.get("role") || "")];
  if (!role || !(await same(String(form.get("password") || ""), configured))) return loginPage("That password did not match.", 401);
  const sessionToken = token();
  const now = new Date();
  await env.DB.prepare(`INSERT INTO sessions (id, token_hash, email, csrf_token, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)`)
    .bind(crypto.randomUUID(), await sha256(sessionToken), role.email, token(), new Date(now.getTime() + SESSION_MS).toISOString(), now.toISOString()).run();
  const headers = new Headers({ Location: new URL(role.next, request.url).toString(), "Cache-Control": "no-store" });
  headers.append("Set-Cookie", `wl_session=${sessionToken}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${SESSION_MS / 1000}`);
  headers.append("Set-Cookie", "wl_network=tourism; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=43200");
  return new Response(null, { status: 303, headers });
}

async function signedIn(request, env) {
  const value = readCookie(request, "wl_session");
  if (!value) return false;
  const row = await env.DB.prepare("SELECT expires_at FROM sessions WHERE token_hash = ?").bind(await sha256(value)).first();
  return Boolean(row && Date.parse(row.expires_at) > Date.now());
}

function blocked(request, path) {
  if (path === "/api/hub/applications" || path === "/login/verify") return true;
  if (request.method !== "POST") return false;
  return path === "/join" || path === "/contact" || path === "/login" || path.startsWith("/login/")
    || path.startsWith("/admin/applications") || path.startsWith("/admin/members") || path.startsWith("/admin/content");
}

const BANNER = `<div style="position:sticky;top:0;z-index:50;background:#fff3cd;color:#001840;font:600 17px/1.4 system-ui,sans-serif;padding:10px 16px;text-align:center;border-bottom:2px solid #e0c36a">Preview with sample data. <a href="/preview-login" style="color:#001840;text-decoration:underline">Switch view</a></div>`;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    const asset = path === "/styles.css" || path.startsWith("/fonts/") || /\.(png|jpe?g|webmanifest|ico)$/.test(path) || path.startsWith("/pwa/");
    if (path === "/preview-login") return previewLogin(request, env);
    if (!asset && !(await signedIn(request, env))) return Response.redirect(new URL("/preview-login", request.url).toString(), 303);
    if (path === "/login" || path.startsWith("/login/")) return Response.redirect(new URL("/preview-login", request.url).toString(), 303);
    if (blocked(request, path)) return new Response("Turned off in the preview.", { status: 403, headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex" } });
    const response = await site.fetch(request, env, ctx);
    const headers = new Headers(response.headers);
    headers.set("X-Robots-Tag", "noindex, nofollow");
    const out = new Response(response.body, { status: response.status, statusText: response.statusText, headers });
    if (!(headers.get("Content-Type") || "").includes("text/html") || typeof HTMLRewriter === "undefined") return out;
    return new HTMLRewriter().on("body", { element(el) { el.prepend(BANNER, { html: true }); } }).transform(out);
  },
};
