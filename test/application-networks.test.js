import assert from "node:assert/strict";
import { timingSafeEqual } from "node:crypto";
import { registerHooks } from "node:module";
import test from "node:test";
import { openHubDb } from "./d1.js";

if (typeof crypto.subtle.timingSafeEqual !== "function") {
  Object.defineProperty(crypto.subtle, "timingSafeEqual", {
    value: (left, right) => timingSafeEqual(Buffer.from(left), Buffer.from(right)),
  });
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "cloudflare:email") {
      return {
        url: new URL("./cloudflare-email-mock.js", import.meta.url).href,
        shortCircuit: true,
      };
    }
    return nextResolve(specifier, context);
  },
});

const { handleHub } = await import("../src/hub.js");

const NOW = "2026-11-15T18:00:00.000Z";
const ADA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const APP = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
const ADMIN_TOKEN = "admin-session-token-admin-session-token-123456";
const MEMBER_TOKEN = "member-session-token-member-session-token-1234";
const ADMIN_CSRF = "admin-csrf-token";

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

async function seed(db) {
  await db.prepare("INSERT INTO members (id, email, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?)").bind(ADA, "ada@example.com", "Ada Example", NOW, NOW).run();
  for (const network of ["business", "tourism"]) {
    await db.prepare("INSERT INTO memberships (member_id, network, role, status, created_at, updated_at) VALUES (?, ?, 'member', 'approved', ?, ?)").bind(ADA, network, NOW, NOW).run();
  }
  await db.prepare(`INSERT INTO applications
    (id, network, name, email, submitted_at, source_url, fields_json, status, reviewed_at, reviewed_by, mailerlite_status, mailerlite_detail, created_at)
    VALUES (?, 'business', 'Ada Example', 'ada@example.com', ?, 'https://waltonleaders.org/join', '{}', 'approved', ?, 'marc@whpinc.com', 'added', 'Memberships added: Walton County Business Leaders.', ?)`).bind(APP, NOW, NOW, NOW).run();
  await db.prepare(`INSERT INTO applications
    (id, network, name, email, submitted_at, source_url, fields_json, status, created_at)
    VALUES ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'tourism', 'Ada Example', 'ada@example.com', ?, '', '{}', 'pending', ?)`).bind(NOW, NOW).run();
  await db.prepare(`INSERT INTO sessions (id, token_hash, email, csrf_token, expires_at, created_at)
    VALUES ('sess-admin', ?, 'marc@whpinc.com', ?, '2099-01-01T00:00:00.000Z', ?)`).bind(await sha256(ADMIN_TOKEN), ADMIN_CSRF, NOW).run();
  await db.prepare(`INSERT INTO sessions (id, token_hash, email, csrf_token, expires_at, created_at)
    VALUES ('sess-ada', ?, 'ada@example.com', 'member-csrf', '2099-01-01T00:00:00.000Z', ?)`).bind(await sha256(MEMBER_TOKEN), NOW).run();
}

function envFor(db) {
  return {
    DB: db,
    ADMIN_EMAILS: "marc@whpinc.com",
    MAILERLITE_API_KEY: "test-key",
    MAILERLITE_GROUP_MASTER: "master-group",
    MAILERLITE_GROUP_BUSINESS: "business-group",
    MAILERLITE_GROUP_BUSINESS_APPROVED: "business-approved",
    MAILERLITE_GROUP_BUILDERS: "builders-group",
    MAILERLITE_GROUP_BUILDERS_APPROVED: "builders-approved",
    MAILERLITE_GROUP_TOURISM: "tourism-group",
    MAILERLITE_GROUP_TOURISM_APPROVED: "tourism-approved",
    EMAIL: { send: async () => { throw new Error("no email should be sent"); } },
  };
}

function call(env, path, { method = "GET", token = "", form } = {}) {
  const headers = {};
  if (token) headers.cookie = `wl_session=${token}`;
  const init = { method, headers };
  if (form) {
    headers["content-type"] = "application/x-www-form-urlencoded";
    init.body = form.toString();
  }
  return handleHub(new Request(`https://waltonleaders.org${path}`, init), env, ui());
}

function networksForm(networks) {
  const form = new URLSearchParams();
  form.set("csrf", ADMIN_CSRF);
  for (const network of networks) form.append("networks", network);
  return form;
}

async function membership(db, network) {
  const row = await db.prepare("SELECT status FROM memberships WHERE member_id = ? AND network = ?").bind(ADA, network).first();
  return row?.status || "";
}

test("saving networks adds a checked network and removes an unchecked one", async () => {
  const db = openHubDb();
  await seed(db);
  const env = envFor(db);
  const calls = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), method: init?.method || "GET", body: init?.body || "" });
    if (String(url).includes("/subscribers/ada%40example.com") && (init?.method || "GET") === "GET") {
      return new Response(JSON.stringify({ data: { id: "sub-ada" } }), { status: 200, headers: { "content-type": "application/json" } });
    }
    return new Response("{}", { status: 200, headers: { "content-type": "application/json" } });
  };
  try {
    const list = await call(env, "/admin", { token: ADMIN_TOKEN });
    const listHtml = await list.text();
    assert.match(listHtml, /Business Leaders<div class="meta">Also added: Tourism<\/div>/);
    const pending = listHtml.slice(listHtml.lastIndexOf("<tr>"));
    assert.equal(pending.includes("Also added"), false);

    const detail = await call(env, `/admin/applications/${APP}`, { token: ADMIN_TOKEN });
    const detailHtml = await detail.text();
    assert.match(detailHtml, /Also added: Tourism/);
    assert.match(detailHtml, /name="networks" value="tourism" checked/);
    assert.match(detailHtml, /<span class="meta">Member<\/span>/);
    assert.match(detailHtml, />Save networks</);
    assert.match(detailHtml, />Deny</);
    assert.match(detailHtml, /name="networks" value="business" checked/);
    assert.equal(detailHtml.includes('name="networks" value="business" checked disabled'), false);
    assert.match(detailHtml, /Applied network/);
    assert.equal(/value="builders" checked/.test(detailHtml), false);

    const changed = await call(env, `/admin/applications/${APP}/approve`, {
      method: "POST",
      token: ADMIN_TOKEN,
      form: networksForm(["business", "builders"]),
    });
    assert.equal(changed.status, 303);
    assert.equal(await membership(db, "business"), "approved");
    assert.equal(await membership(db, "builders"), "approved");
    assert.equal(await membership(db, "tourism"), "denied");

    const review = await db.prepare("SELECT mailerlite_detail, status FROM applications WHERE id = ?").bind(APP).first();
    assert.equal(review.status, "approved");
    assert.match(review.mailerlite_detail, /Memberships added: Walton County Builders Network\./);
    assert.match(review.mailerlite_detail, /Memberships removed: Walton County Tourism Network\./);
    const note = await db.prepare("SELECT body FROM application_notes WHERE application_id = ? ORDER BY created_at DESC").bind(APP).first();
    assert.match(note.body, /Memberships added: Walton County Builders Network\./);
    assert.match(note.body, /Memberships removed: Walton County Tourism Network\./);

    const post = calls.find((item) => item.method === "POST" && item.url.endsWith("/subscribers"));
    assert.ok(post);
    const groups = JSON.parse(post.body).groups;
    assert.ok(groups.includes("master-group"));
    assert.ok(groups.includes("builders-group"));
    assert.ok(groups.includes("builders-approved"));
    assert.equal(groups.includes("tourism-group"), false);
    const deleted = calls.filter((item) => item.method === "DELETE").map((item) => item.url);
    assert.equal(deleted.some((url) => url.includes("tourism-group")), true);
    assert.equal(deleted.some((url) => url.includes("tourism-approved")), true);
    assert.equal(deleted.some((url) => url.includes("master-group")), false);
    assert.equal(deleted.some((url) => url.includes("business-group")), false);

    const tourism = await call(env, "/hub/tourism", { token: MEMBER_TOKEN });
    assert.equal(tourism.status, 404);
    const builders = await call(env, "/hub/builders", { token: MEMBER_TOKEN });
    assert.equal(builders.status, 200);
    const business = await call(env, "/hub/business", { token: MEMBER_TOKEN });
    assert.equal(business.status, 200);

    const notesBefore = (await db.prepare("SELECT COUNT(*) AS n FROM application_notes WHERE application_id = ?").bind(APP).first()).n;
    const deletesBefore = calls.filter((item) => item.method === "DELETE").length;
    const again = await call(env, `/admin/applications/${APP}/approve`, {
      method: "POST",
      token: ADMIN_TOKEN,
      form: networksForm(["business", "builders"]),
    });
    assert.equal(again.status, 303);
    assert.equal(await membership(db, "business"), "approved");
    assert.equal(await membership(db, "builders"), "approved");
    assert.equal(await membership(db, "tourism"), "denied");
    assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM application_notes WHERE application_id = ?").bind(APP).first()).n, notesBefore);
    assert.equal(calls.filter((item) => item.method === "DELETE").length, deletesBefore);

    const override = await call(env, `/admin/applications/${APP}/approve`, {
      method: "POST",
      token: ADMIN_TOKEN,
      form: networksForm(["builders"]),
    });
    assert.equal(override.status, 303);
    assert.equal(await membership(db, "business"), "denied");
    assert.equal(await membership(db, "builders"), "approved");
    const overridden = await (await call(env, `/admin/applications/${APP}`, { token: ADMIN_TOKEN })).text();
    assert.match(overridden, /Approved into: Builders/);
    assert.match(overridden, /name="networks" value="builders" checked/);
    assert.equal(/value="business" checked/.test(overridden), false);
    assert.match(overridden, /Applied network/);
    const stored = await db.prepare("SELECT network, source_url, status FROM applications WHERE id = ?").bind(APP).first();
    assert.equal(stored.network, "business");
    assert.equal(stored.source_url, "https://waltonleaders.org/join");
    assert.equal(stored.status, "approved");
  } finally {
    globalThis.fetch = originalFetch;
    db.close();
  }
});

const PENDING = "ffffffff-ffff-4fff-8fff-ffffffffffff";
const JEREMY = "jeremy@example.com";

async function seedPendingTourism(db) {
  await db.prepare(`INSERT INTO applications
    (id, network, name, email, submitted_at, source_url, fields_json, status, created_at)
    VALUES (?, 'tourism', 'Jeremy Russell', ?, ?, 'https://waltontourism.org/join', '{}', 'pending', ?)`).bind(PENDING, JEREMY, NOW, NOW).run();
  await db.prepare(`INSERT INTO sessions (id, token_hash, email, csrf_token, expires_at, created_at)
    VALUES ('sess-admin', ?, 'marc@whpinc.com', ?, '2099-01-01T00:00:00.000Z', ?)`).bind(await sha256(ADMIN_TOKEN), ADMIN_CSRF, NOW).run();
}

function envWithMail(db, sent) {
  return {
    ...envFor(db),
    EMAIL: {
      send: async (message) => {
        sent.push(message);
      },
    },
  };
}

async function membershipFor(db, email, network) {
  const row = await db.prepare(`SELECT ms.status FROM members m
    JOIN memberships ms ON ms.member_id = m.id
    WHERE m.email = ? AND ms.network = ?`).bind(email, network).first();
  return row?.status || "";
}

test("approving can override the applied network and route MailerLite and sign-in to the checked network", async () => {
  const db = openHubDb();
  await seedPendingTourism(db);
  const sent = [];
  const env = envWithMail(db, sent);
  const calls = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), method: init?.method || "GET", body: init?.body || "" });
    return new Response("{}", { status: 200, headers: { "content-type": "application/json" } });
  };
  try {
    const review = await (await call(env, `/admin/applications/${PENDING}`, { token: ADMIN_TOKEN })).text();
    assert.match(review, /name="networks" value="tourism" checked/);
    assert.equal(review.includes('name="networks" value="tourism" checked disabled'), false);
    assert.match(review, /Applied network/);
    assert.match(review, /Keep that network, add others, or uncheck it/);

    const approved = await call(env, `/admin/applications/${PENDING}/approve`, {
      method: "POST",
      token: ADMIN_TOKEN,
      form: networksForm(["builders"]),
    });
    assert.equal(approved.status, 303);
    assert.equal(await membershipFor(db, JEREMY, "builders"), "approved");
    assert.equal(await membershipFor(db, JEREMY, "tourism"), "");
    assert.equal(await membershipFor(db, JEREMY, "business"), "");

    const stored = await db.prepare("SELECT network, source_url, status, mailerlite_detail FROM applications WHERE id = ?").bind(PENDING).first();
    assert.equal(stored.network, "tourism");
    assert.equal(stored.source_url, "https://waltontourism.org/join");
    assert.equal(stored.status, "approved");
    assert.match(stored.mailerlite_detail, /Memberships added: Walton County Builders Network\./);
    assert.equal(stored.mailerlite_detail.includes("Tourism"), false);

    const note = await db.prepare("SELECT body FROM application_notes WHERE application_id = ?").bind(PENDING).first();
    assert.equal(note.body, "Approved for Walton County Builders Network.");

    const post = calls.find((item) => item.method === "POST" && item.url.endsWith("/subscribers"));
    assert.ok(post);
    const groups = JSON.parse(post.body).groups;
    assert.deepEqual(groups, ["master-group", "builders-group", "builders-approved"]);
    assert.equal(groups.includes("tourism-group"), false);
    assert.equal(groups.includes("tourism-approved"), false);

    const detail = await (await call(env, `/admin/applications/${PENDING}`, { token: ADMIN_TOKEN })).text();
    assert.match(detail, /Approved into: Builders/);
    assert.match(detail, /waltontourism.org\/join/);
    assert.match(detail, /<span class="pill">Tourism<\/span>/);

    const buildersLogin = await call(env, "/login/builders", {
      method: "POST",
      form: new URLSearchParams({ email: JEREMY }),
    });
    assert.equal(buildersLogin.status, 303);
    assert.equal(sent.length, 1);
    assert.match(sent[0].raw, /Sign in to Walton County Builders Network/);
    assert.equal(sent[0].raw.includes("Tourism"), false);
    assert.match(sent[0].raw, /hello@waltonleaders\.org/);
    assert.equal(sent[0].raw.includes("marc@"), false);

    const tourismLogin = await call(env, "/login/tourism", {
      method: "POST",
      form: new URLSearchParams({ email: JEREMY }),
    });
    assert.equal(tourismLogin.status, 303);
    assert.equal(sent.length, 1);

    const memberToken = "jeremy-session-token-jeremy-session-token-12";
    await db.prepare(`INSERT INTO sessions (id, token_hash, email, csrf_token, expires_at, created_at)
      VALUES ('sess-jeremy', ?, ?, 'jeremy-csrf', '2099-01-01T00:00:00.000Z', ?)`).bind(await sha256(memberToken), JEREMY, NOW).run();
    const buildersHub = await call(env, "/hub/builders", { token: memberToken });
    assert.equal(buildersHub.status, 200);
    assert.match(await buildersHub.text(), /Walton County Builders Network/);
    const tourismHub = await call(env, "/hub/tourism", { token: memberToken });
    assert.equal(tourismHub.status, 404);
  } finally {
    globalThis.fetch = originalFetch;
    db.close();
  }
});

test("approving into multiple networks grants each checked network and its MailerLite groups", async () => {
  const db = openHubDb();
  await seedPendingTourism(db);
  const env = envFor(db);
  const calls = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), method: init?.method || "GET", body: init?.body || "" });
    return new Response("{}", { status: 200, headers: { "content-type": "application/json" } });
  };
  try {
    const approved = await call(env, `/admin/applications/${PENDING}/approve`, {
      method: "POST",
      token: ADMIN_TOKEN,
      form: networksForm(["tourism", "builders"]),
    });
    assert.equal(approved.status, 303);
    assert.equal(await membershipFor(db, JEREMY, "tourism"), "approved");
    assert.equal(await membershipFor(db, JEREMY, "builders"), "approved");
    assert.equal(await membershipFor(db, JEREMY, "business"), "");

    const post = calls.find((item) => item.method === "POST" && item.url.endsWith("/subscribers"));
    assert.ok(post);
    const groups = JSON.parse(post.body).groups;
    assert.deepEqual(groups, ["master-group", "builders-group", "builders-approved", "tourism-group", "tourism-approved"]);

    const note = await db.prepare("SELECT body FROM application_notes WHERE application_id = ?").bind(PENDING).first();
    assert.equal(note.body, "Approved for Walton County Builders Network, Walton County Tourism Network.");
    const detail = await (await call(env, `/admin/applications/${PENDING}`, { token: ADMIN_TOKEN })).text();
    assert.match(detail, /Also added: Builders/);
    assert.match(detail, /name="networks" value="tourism" checked/);
    assert.match(detail, /name="networks" value="builders" checked/);
  } finally {
    globalThis.fetch = originalFetch;
    db.close();
  }
});

test("approving with no networks selected is rejected", async () => {
  const db = openHubDb();
  await seedPendingTourism(db);
  const env = envFor(db);
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new Error("MailerLite should not be called");
  };
  try {
    const rejected = await call(env, `/admin/applications/${PENDING}/approve`, {
      method: "POST",
      token: ADMIN_TOKEN,
      form: networksForm([]),
    });
    assert.equal(rejected.status, 400);
    assert.match(await rejected.text(), /Select at least one network\./);
    const stored = await db.prepare("SELECT status, network, source_url FROM applications WHERE id = ?").bind(PENDING).first();
    assert.equal(stored.status, "pending");
    assert.equal(stored.network, "tourism");
    assert.equal(stored.source_url, "https://waltontourism.org/join");
    assert.equal(await db.prepare("SELECT id FROM members WHERE email = ?").bind(JEREMY).first(), null);
  } finally {
    globalThis.fetch = originalFetch;
    db.close();
  }
});
