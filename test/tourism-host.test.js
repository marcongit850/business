import assert from "node:assert/strict";
import { timingSafeEqual } from "node:crypto";
import { registerHooks } from "node:module";
import test from "node:test";
import { alsoMembershipLinks, hubAsset, isTourismHost, networkLoginHref, publicOrigin, rewriteCssAssetUrls, tourismDomainRedirect } from "../src/hosts.js";
import { renderLogin } from "../src/hub-pages.js";
import { openHubDb } from "./d1.js";

if (typeof crypto.subtle.timingSafeEqual !== "function") {
  Object.defineProperty(crypto.subtle, "timingSafeEqual", {
    value: (left, right) => timingSafeEqual(Buffer.from(left), Buffer.from(right)),
  });
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "cloudflare:email") {
      return { url: new URL("./cloudflare-email-mock.js", import.meta.url).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const { handleHub } = await import("../src/hub.js");

const NOW = "2026-11-30T16:00:00.000Z";
const BEA = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const MEL = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";
const MARC = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const TOKENS = {
  bea: "bea-session-token-bea-session-token-12345678",
  mel: "mel-session-token-mel-session-token-12345678",
  admin: "admin-session-token-admin-session-token-123456",
};
const CSRF = { bea: "bea-csrf", mel: "mel-csrf", admin: "admin-csrf" };

function ui() {
  return {
    html: (body) => new Response(body, { headers: { "content-type": "text/html; charset=utf-8" } }),
    text: (status, body) => new Response(body, { status, headers: { "content-type": "text/plain; charset=utf-8" } }),
  };
}

async function sha256(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function setup() {
  const db = openHubDb();
  const people = [
    [BEA, "bea@example.com", "Bea Example", "bea"],
    [MEL, "mel@example.com", "Mel Example", "mel"],
    [MARC, "marc@whpinc.com", "Marc", "admin"],
  ];
  for (const [id, email, name, key] of people) {
    await db.prepare("INSERT INTO members (id, email, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?)").bind(id, email, name, NOW, NOW).run();
    await db.prepare(`INSERT INTO sessions (id, token_hash, email, csrf_token, expires_at, created_at)
      VALUES (?, ?, ?, ?, '2099-01-01T00:00:00.000Z', ?)`).bind(`sess-${key}`, await sha256(TOKENS[key]), email, CSRF[key], NOW).run();
  }
  const memberships = [
    [BEA, "tourism"],
    [MEL, "tourism"],
    [MEL, "business"],
    [MEL, "builders"],
    [MARC, "business"],
  ];
  for (const [id, network] of memberships) {
    await db.prepare("INSERT INTO memberships (member_id, network, role, status, created_at, updated_at) VALUES (?, ?, 'member', 'approved', ?, ?)").bind(id, network, NOW, NOW).run();
  }
  const env = { DB: db, ADMIN_EMAILS: "marc@whpinc.com", ISSUE_BOARD_NETWORKS: "tourism" };
  return { db, env };
}

function call(env, path, { who = "", method = "GET", form, host = "waltonleaders.org" } = {}) {
  const headers = {};
  if (who) headers.cookie = `wl_session=${TOKENS[who]}`;
  let body;
  if (form) {
    headers["content-type"] = "application/x-www-form-urlencoded";
    body = new URLSearchParams({ csrf: CSRF[who], ...form }).toString();
  }
  return handleHub(new Request(`https://${host}${path}`, { method, headers, body }), env, ui());
}

test("tourism login on the tourism host is tourism only", async () => {
  const { env } = await setup();
  const page = await (await call(env, "/login", { host: "waltontourism.org" })).text();
  assert.match(page, /Sign in to Walton County Tourism Network/);
  assert.match(page, /action="\/login\/tourism"/);
  assert.equal(page.includes("Choose a network"), false);
  assert.equal(page.includes("Walton County Business Leaders"), false);
  assert.equal(page.includes("Walton County Builders Network"), false);
  const business = await call(env, "/login/business", { host: "waltontourism.org" });
  assert.equal(business.status, 404);
  const builders = await call(env, "/login/builders", { host: "waltontourism.org" });
  assert.equal(builders.status, 404);
});

test("the tourism host only serves the tourism hub", async () => {
  const { env } = await setup();
  const home = await call(env, "/hub", { who: "bea", host: "waltontourism.org" });
  assert.equal(home.status, 303);
  assert.equal(new URL(home.headers.get("location")).pathname, "/hub/tourism");
  const tourism = await call(env, "/hub/tourism", { who: "bea", host: "waltontourism.org" });
  assert.equal(tourism.status, 200);
  const html = await tourism.text();
  assert.equal(html.includes("You also belong to"), false);
  const business = await call(env, "/hub/business", { who: "bea", host: "waltontourism.org" });
  assert.equal(business.status, 404);
});

test("a multi-network member cannot open another hub on the tourism host", async () => {
  const { env } = await setup();
  const blocked = await call(env, "/hub/business", { who: "mel", host: "waltontourism.org" });
  assert.equal(blocked.status, 404);
  const builders = await call(env, "/hub/builders", { who: "mel", host: "waltontourism.org" });
  assert.equal(builders.status, 404);
  const html = await (await call(env, "/hub/tourism", { who: "mel", host: "waltontourism.org" })).text();
  assert.match(html, /You also belong to/);
  assert.match(html, /href="https:\/\/waltonleaders.org\/login\/business"/);
  assert.match(html, /href="https:\/\/waltonleaders.org\/login\/builders"/);
  assert.equal(html.includes('href="/hub/business"'), false);
  assert.match(html, /Sign in on each site to open that hub/);
  assert.match(html, /href="\/hub-assets\/styles.css"/);
});

test("admin works on the tourism host", async () => {
  const { env } = await setup();
  const res = await call(env, "/admin", { who: "admin", host: "waltontourism.org" });
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /Applications/);
});

test("leaders tourism paths stay put until the redirect flag is on", async () => {
  const { env } = await setup();
  const login = await call(env, "/login/tourism");
  assert.equal(login.status, 200);
  assert.match(await login.text(), /Sign in to Walton County Tourism Network/);
  const hub = await call(env, "/hub/tourism", { who: "bea" });
  assert.equal(hub.status, 200);
  const on = { ...env, REDIRECT_TOURISM_DOMAIN: "1" };
  const bouncedLogin = await call(on, "/login/tourism");
  assert.equal(bouncedLogin.status, 303);
  assert.equal(bouncedLogin.headers.get("location"), "https://waltontourism.org/login");
  const bouncedHub = await call(on, "/hub/tourism", { who: "bea" });
  assert.equal(bouncedHub.status, 303);
  assert.equal(bouncedHub.headers.get("location"), "https://waltontourism.org/hub/tourism");
});

test("preview host names pin tourism and rewrite switcher links", async () => {
  const { env } = await setup();
  const preview = {
    ...env,
    TOURISM_HOST: "tourism-domain-preview.example.workers.dev",
    BUSINESS_HOST: "leaders-domain-preview.example.workers.dev",
    REDIRECT_TOURISM_DOMAIN: "1",
  };
  assert.equal(isTourismHost("tourism-domain-preview.example.workers.dev", preview), true);
  const html = await (await call(preview, "/hub/tourism", { who: "mel", host: "tourism-domain-preview.example.workers.dev" })).text();
  assert.match(html, /href="https:\/\/leaders-domain-preview.example.workers.dev\/login\/business"/);
  assert.match(html, /href="https:\/\/leaders-domain-preview.example.workers.dev\/login\/builders"/);
  const bounced = await call(preview, "/login/tourism", { host: "leaders-domain-preview.example.workers.dev" });
  assert.equal(bounced.status, 303);
  assert.equal(bounced.headers.get("location"), "https://tourism-domain-preview.example.workers.dev/login");
  const origin = publicOrigin(new Request("https://tourism-domain-preview.example.workers.dev/login"), preview);
  assert.equal(origin, "https://tourism-domain-preview.example.workers.dev");
});

test("host helpers keep asset prefixes and login links on the right domain", () => {
  assert.equal(hubAsset("/styles.css"), "/hub-assets/styles.css");
  assert.equal(hubAsset("/assets/networks/logo.png"), "/hub-assets/assets/networks/logo.png");
  assert.equal(networkLoginHref("tourism"), "https://waltontourism.org/login");
  assert.equal(networkLoginHref("business"), "https://waltonleaders.org/login/business");
  const links = alsoMembershipLinks(["business"], {});
  assert.equal(links[0].href, "https://waltonleaders.org/login/business");
  const css = rewriteCssAssetUrls("body{background:url(/fonts/cormorant.ttf)}");
  assert.match(css, /url\(\/hub-assets\/fonts\/cormorant\.ttf\)/);
  assert.equal(tourismDomainRedirect(new URL("https://waltonleaders.org/login/tourism"), {}), "");
  assert.equal(
    tourismDomainRedirect(new URL("https://waltonleaders.org/login/tourism"), { REDIRECT_TOURISM_DOMAIN: "1" }),
    "https://waltontourism.org/login",
  );
  const chooser = renderLogin({ env: { REDIRECT_TOURISM_DOMAIN: "1" } });
  assert.match(chooser, /href="https:\/\/waltontourism.org\/login"/);
  assert.match(chooser, /href="\/login\/business"/);
  assert.equal(/[\u2013\u2014]/.test(chooser), false);
});
