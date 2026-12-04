import assert from "node:assert/strict";
import { timingSafeEqual } from "node:crypto";
import { registerHooks } from "node:module";
import test from "node:test";
import { ADMIN_LIST_PAGE_SIZE } from "../src/hub-pages.js";
import { formatWhen } from "../src/text.js";
import { openHubDb } from "./d1.js";

if (typeof crypto.subtle.timingSafeEqual !== "function") {
  Object.defineProperty(crypto.subtle, "timingSafeEqual", {
    value: (left, right) => timingSafeEqual(Buffer.from(left), Buffer.from(right)),
    configurable: true,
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
const ADMIN_TOKEN = "admin-session-token-admin-session-token-123456";
const ADMIN_CSRF = "admin-csrf-token";
const HARBOR = "33333333-3333-4333-8333-333333333333";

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

function envFor(db) {
  return {
    DB: db,
    ADMIN_EMAILS: "marc@whpinc.com",
    MAILERLITE_API_KEY: "",
    MAILERLITE_GROUP_MASTER: "master-group",
    MAILERLITE_GROUP_BUSINESS: "business-group",
    MAILERLITE_GROUP_BUSINESS_APPROVED: "business-approved",
    MAILERLITE_GROUP_BUILDERS: "builders-group",
    MAILERLITE_GROUP_BUILDERS_APPROVED: "builders-approved",
    MAILERLITE_GROUP_TOURISM: "tourism-group",
    MAILERLITE_GROUP_TOURISM_APPROVED: "tourism-approved",
  };
}

function call(env, path, { method = "GET", token = ADMIN_TOKEN, form } = {}) {
  const headers = { cookie: `wl_session=${token}` };
  const init = { method, headers };
  if (form) {
    headers["content-type"] = "application/x-www-form-urlencoded";
    init.body = form.toString();
  }
  return handleHub(new Request(`https://waltonleaders.org${path}`, init), env, ui());
}

function memberId(n) {
  return `11111111-1111-4111-8111-${String(n).padStart(12, "0")}`;
}

function applicationId(n) {
  return `22222222-2222-4222-8222-${String(n).padStart(12, "0")}`;
}

function atMinute(n) {
  return new Date(Date.UTC(2026, 0, 1) + n * 60 * 1000).toISOString();
}

async function session(db) {
  await db.prepare(`INSERT INTO sessions (id, token_hash, email, csrf_token, expires_at, created_at)
    VALUES ('sess-admin', ?, 'marc@whpinc.com', ?, '2099-01-01T00:00:00.000Z', ?)`).bind(await sha256(ADMIN_TOKEN), ADMIN_CSRF, NOW).run();
}

async function member(db, id, email, name) {
  await db.prepare("INSERT INTO members (id, email, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?)").bind(id, email, name, NOW, NOW).run();
}

async function membership(db, id, network) {
  await db.prepare("INSERT INTO memberships (member_id, network, role, status, created_at, updated_at) VALUES (?, ?, 'member', 'approved', ?, ?)").bind(id, network, NOW, NOW).run();
}

async function application(db, { id, network, name, email, status = "pending", submitted }) {
  await db.prepare(`INSERT INTO applications
    (id, network, name, email, submitted_at, source_url, fields_json, status, created_at, referral_code, referrer_member_id)
    VALUES (?, ?, ?, ?, ?, '', '{}', ?, ?, '', '')`).bind(id, network, name, email, submitted, status, submitted).run();
}

function checkboxIds(html) {
  return [...html.matchAll(/name="ids" value="([^"]+)"/g)].map((match) => match[1]);
}

function pager(html) {
  const start = html.indexOf('class="list-pager"');
  assert.notEqual(start, -1);
  return html.slice(start, html.indexOf("</nav>", start));
}

function row(html, id) {
  const at = html.indexOf(id);
  assert.notEqual(at, -1, id);
  const start = html.lastIndexOf("<tr>", at);
  return html.slice(start, html.indexOf("</tr>", at));
}

test("admin lists page 50 rows", () => {
  assert.equal(ADMIN_LIST_PAGE_SIZE, 50);
});

test("the members list searches by name and pages with the network filter and sort", async () => {
  const db = openHubDb();
  const env = envFor(db);
  await session(db);
  const total = ADMIN_LIST_PAGE_SIZE + 2;
  for (let n = 1; n <= total; n += 1) {
    const id = memberId(n);
    const label = String(n).padStart(2, "0");
    await member(db, id, `ada${label}@example.com`, `Ada ${label}`);
    await membership(db, id, "business");
  }
  await member(db, memberId(90), "bea@example.com", "Bea Quiet");
  await membership(db, memberId(90), "tourism");
  await member(db, memberId(91), "ada.tourism@example.com", "Ada Tourism");
  await membership(db, memberId(91), "tourism");
  await member(db, HARBOR, "nick@example.com", "Ned Stored");
  await membership(db, HARBOR, "builders");
  await db.prepare(`INSERT INTO member_profiles (member_id, name, company, role_title, phone, location, website, bio, updated_at)
    VALUES (?, 'Harbor Nick', 'Harbor Co', '', '', '', '', '', ?)`).bind(HARBOR, NOW).run();
  await db.prepare("INSERT INTO login_events (id, email, network, created_at) VALUES ('evt-52', 'ada52@example.com', 'business', ?)").bind(NOW).run();
  await db.prepare("INSERT INTO login_events (id, email, network, created_at) VALUES ('evt-52b', 'ada52@example.com', 'business', ?)").bind("2026-11-16T18:00:00.000Z").run();
  await db.prepare("INSERT INTO login_events (id, email, network, created_at) VALUES ('evt-01', 'ada01@example.com', 'business', ?)").bind("2026-11-14T18:00:00.000Z").run();
  try {
    const all = await call(env, "/admin/members");
    const allHtml = await all.text();
    assert.equal(all.status, 200);
    assert.match(allHtml, /class="name-search">Name<input type="search" name="q" value="" maxlength="80"[^>]*placeholder="Type a name">/);
    assert.match(allHtml, /font-size: 18px; min-height: 48px/);
    assert.match(allHtml, /\.list-pager \.button, \.list-pager \.list-pager-off \{[^}]*min-height: 48px;[^}]*font-size: 18px/);
    assert.match(allHtml, />55 members</);
    assert.match(pager(allHtml), /aria-disabled="true">Previous/);
    assert.equal(pager(allHtml).includes('rel="prev"'), false);
    assert.match(pager(allHtml), /Page 1 of 2/);
    assert.match(pager(allHtml), /rel="next" href="\/admin\/members\?page=2"/);
    assert.equal(allHtml.includes(memberId(51)), false);
    assert.equal(allHtml.includes(memberId(52)), false);
    assert.match(row(allHtml, memberId(1)), /Ada 01/);
    assert.match(row(allHtml, memberId(50)), /Ada 50/);
    const filters = allHtml.slice(allHtml.indexOf('class="filters"'), allHtml.indexOf("</form>"));
    assert.equal(filters.includes('name="page"'), false);
    assert.equal(filters.includes('name="sort"'), false);

    const page2 = await call(env, "/admin/members?page=2");
    const page2Html = await page2.text();
    assert.match(pager(page2Html), /Page 2 of 2/);
    assert.match(pager(page2Html), /rel="prev" href="\/admin\/members"/);
    assert.match(pager(page2Html), /aria-disabled="true">Next/);
    assert.equal(pager(page2Html).includes('rel="next"'), false);
    assert.match(page2Html, />55 members</);
    assert.match(row(page2Html, memberId(51)), /Ada 51/);
    assert.match(row(page2Html, memberId(52)), /Ada 52/);
    assert.match(row(page2Html, memberId(90)), /Bea Quiet/);
    assert.match(row(page2Html, memberId(91)), /Ada Tourism/);
    assert.match(row(page2Html, HARBOR), /Harbor Nick/);
    assert.equal(row(page2Html, HARBOR).includes("Ned Stored"), false);
    assert.equal(page2Html.includes(memberId(1)), false);

    const named = await call(env, `/admin/members?q=${encodeURIComponent("  ADA  ")}&network=business`);
    const namedHtml = await named.text();
    assert.match(namedHtml, /value="ADA"/);
    assert.match(namedHtml, /<option value="business" selected>Business Leaders<\/option>/);
    assert.match(namedHtml, />52 members</);
    assert.match(pager(namedHtml), /Page 1 of 2/);
    assert.match(pager(namedHtml), /rel="next" href="\/admin\/members\?network=business&amp;q=ADA&amp;page=2"/);
    assert.equal(namedHtml.includes(memberId(90)), false);
    assert.equal(namedHtml.includes(memberId(91)), false);
    assert.equal(namedHtml.includes(HARBOR), false);
    const namedPage2 = await call(env, "/admin/members?network=business&q=ada&page=2");
    const namedPage2Html = await namedPage2.text();
    assert.deepEqual([memberId(51), memberId(52)].every((id) => namedPage2Html.includes(id)), true);
    assert.equal(namedPage2Html.includes(memberId(1)), false);
    assert.match(pager(namedPage2Html), /rel="prev" href="\/admin\/members\?network=business&amp;q=ada"/);
    assert.match(namedPage2Html, /href="\/admin\/members\?network=business&amp;q=ada" aria-current="true">Member/);
    assert.match(namedPage2Html, /href="\/admin\/members\?network=business&amp;sort=logins&amp;q=ada">Logins/);

    const byLogins = await call(env, "/admin/members?network=business&q=ada&sort=logins");
    const loginsHtml = await byLogins.text();
    const ids = [...loginsHtml.matchAll(/\/admin\/members\/(11111111-1111-4111-8111-[0-9]{12})/g)].map((match) => match[1]);
    assert.equal(ids[0], memberId(52));
    assert.equal(ids[1], memberId(1));
    assert.match(loginsHtml, /<input type="hidden" name="sort" value="logins">/);
    assert.match(loginsHtml, /value="ada"/);

    const email = await call(env, "/admin/members?q=ada52%40example.com");
    const emailHtml = await email.text();
    assert.match(row(emailHtml, memberId(52)), /Ada 52/);
    assert.equal(emailHtml.includes(memberId(1)), false);
    assert.match(emailHtml, />1 member</);

    const profile = await call(env, "/admin/members?q=harbor");
    const profileHtml = await profile.text();
    assert.match(row(profileHtml, HARBOR), /Harbor Nick/);
    assert.match(profileHtml, />1 member</);
    const stored = await call(env, "/admin/members?q=stored");
    assert.match(await stored.text(), new RegExp(HARBOR));
    const mail = await call(env, "/admin/members?q=nick%40");
    assert.match(row(await mail.text(), HARBOR), /nick@example.com/);

    const tourism = await call(env, "/admin/members?network=tourism&q=ada");
    const tourismHtml = await tourism.text();
    assert.match(row(tourismHtml, memberId(91)), /Ada Tourism/);
    assert.equal(tourismHtml.includes(memberId(1)), false);
    assert.equal(tourismHtml.includes("Bea Quiet"), false);
    assert.match(tourismHtml, />1 member</);

    const none = await call(env, "/admin/members?q=zzzz");
    const noneHtml = await none.text();
    assert.match(noneHtml, /No members match that name\./);
    assert.match(noneHtml, />0 members</);
    assert.match(pager(noneHtml), /Page 1 of 1/);
    const noneNetwork = await call(env, "/admin/members?network=tourism&q=harbor");
    assert.match(await noneNetwork.text(), /No members match that name in this network\./);

    const unsafe = await call(env, `/admin/members?q=${encodeURIComponent("a<b")}`);
    const unsafeHtml = await unsafe.text();
    assert.match(unsafeHtml, /value="a&lt;b"/);
    assert.equal(unsafeHtml.includes('value="a<b"'), false);

    const clamped = await call(env, "/admin/members?network=business&q=ada&page=99");
    const clampedHtml = await clamped.text();
    assert.match(pager(clampedHtml), /Page 2 of 2/);
    assert.match(row(clampedHtml, memberId(52)), /Ada 52/);
    const invalid = await call(env, "/admin/members?page=0&q=");
    assert.match(pager(await invalid.text()), /Page 1 of 2/);
    const word = await call(env, "/admin/members?page=abc");
    assert.match(pager(await word.text()), /Page 1 of 2/);
    assert.equal(/[—–]/.test(allHtml + namedHtml + loginsHtml + noneHtml), false);
  } finally {
    db.close();
  }
});

test("applications keep every row, and name search works with network and status", async () => {
  const db = openHubDb();
  const env = envFor(db);
  await session(db);
  const total = 201;
  for (let n = 1; n <= total; n += 1) {
    const label = String(n).padStart(3, "0");
    await application(db, {
      id: applicationId(n),
      network: "business",
      name: `Queue ${label}`,
      email: `queue${label}@example.com`,
      submitted: atMinute(n),
    });
  }
  try {
    const first = await call(env, "/admin");
    const firstHtml = await first.text();
    assert.equal(first.status, 200);
    assert.match(firstHtml, /class="name-search">Name<input type="search" name="q"/);
    assert.match(firstHtml, /placeholder="Type a name"/);
    assert.equal(checkboxIds(firstHtml).length, ADMIN_LIST_PAGE_SIZE);
    assert.match(row(firstHtml, applicationId(201)), /Queue 201/);
    assert.match(row(firstHtml, applicationId(152)), /Queue 152/);
    assert.equal(firstHtml.includes(applicationId(1)), false);
    assert.equal(firstHtml.includes(applicationId(151)), false);
    assert.match(pager(firstHtml), /Page 1 of 5/);
    assert.match(pager(firstHtml), /rel="next" href="\/admin\?page=2"/);
    assert.match(firstHtml, /aria-disabled="true">Previous/);

    const last = await call(env, "/admin?page=5");
    const lastHtml = await last.text();
    assert.match(pager(lastHtml), /Page 5 of 5/);
    assert.deepEqual(checkboxIds(lastHtml), [applicationId(1)]);
    assert.match(row(lastHtml, applicationId(1)), /Queue 001/);
    assert.match(pager(lastHtml), /rel="prev" href="\/admin\?page=4"/);
    assert.match(lastHtml, /aria-disabled="true">Next/);
    assert.equal(lastHtml.includes("Queue 002"), false);

    const past = await call(env, "/admin?page=9");
    const pastHtml = await past.text();
    assert.match(pager(pastHtml), /Page 5 of 5/);
    assert.match(pastHtml, /Queue 001/);

    await application(db, {
      id: applicationId(300),
      network: "tourism",
      name: "Ada Example",
      email: "ada@example.com",
      submitted: atMinute(300),
    });
    await application(db, {
      id: applicationId(301),
      network: "business",
      name: "Ada Example",
      email: "ada.business@example.com",
      status: "approved",
      submitted: atMinute(301),
    });
    await application(db, {
      id: applicationId(302),
      network: "builders",
      name: "Quiet Person",
      email: "findme@example.com",
      submitted: atMinute(302),
    });
    await application(db, {
      id: applicationId(303),
      network: "business",
      name: "100% Ready",
      email: "percent@example.com",
      submitted: atMinute(303),
    });
    await application(db, {
      id: applicationId(304),
      network: "business",
      name: "Ada_Bee",
      email: "under@example.com",
      submitted: atMinute(304),
    });
    await application(db, {
      id: applicationId(305),
      network: "builders",
      name: "Ada O'Brien",
      email: "obrien@example.com",
      status: "pending",
      submitted: atMinute(305),
    });

    const ada = await call(env, "/admin?network=business&status=pending&q=ada");
    const adaHtml = await ada.text();
    assert.match(adaHtml, /value="ada"/);
    assert.match(adaHtml, /<option value="business" selected>Business Leaders<\/option>/);
    assert.match(adaHtml, /<option value="pending" selected>Pending<\/option>/);
    assert.match(row(adaHtml, applicationId(304)), /Ada_Bee/);
    assert.equal(adaHtml.includes(applicationId(300)), false);
    assert.equal(adaHtml.includes(applicationId(301)), false);
    assert.equal(adaHtml.includes(applicationId(302)), false);
    assert.match(pager(adaHtml), /Page 1 of 1/);

    const partial = await call(env, "/admin?q=ADA%20EX");
    const partialHtml = await partial.text();
    assert.match(row(partialHtml, applicationId(300)), /Ada Example/);
    assert.match(row(partialHtml, applicationId(301)), /Ada Example/);
    assert.equal(partialHtml.includes(applicationId(304)), false);

    const byEmail = await call(env, "/admin?q=findme");
    assert.match(row(await byEmail.text(), applicationId(302)), /Quiet Person/);

    const literalPercent = await call(env, `/admin?q=${encodeURIComponent("%")}`);
    const percentHtml = await literalPercent.text();
    assert.match(row(percentHtml, applicationId(303)), /100% Ready/);
    assert.equal(percentHtml.includes("Queue 001"), false);
    assert.equal(checkboxIds(percentHtml).length, 1);

    const literalUnder = await call(env, `/admin?q=${encodeURIComponent("_")}`);
    const underHtml = await literalUnder.text();
    assert.match(row(underHtml, applicationId(304)), /Ada_Bee/);
    assert.equal(underHtml.includes("Ada Example"), false);

    const apostrophe = await call(env, `/admin?q=${encodeURIComponent("O'Brien")}`);
    const apostropheHtml = await apostrophe.text();
    assert.match(apostropheHtml, /value="O&#39;Brien"/);
    assert.match(row(apostropheHtml, applicationId(305)), /Ada O&#39;Brien/);

    const filteredPage = await call(env, "/admin?q=queue&status=pending&page=5");
    const filteredHtml = await filteredPage.text();
    assert.match(pager(filteredHtml), /Page 5 of 5/);
    assert.match(pager(filteredHtml), /rel="prev" href="\/admin\?status=pending&amp;q=queue&amp;page=4"/);
    assert.equal(pager(filteredHtml).includes('rel="next"'), false);
    assert.match(row(filteredHtml, applicationId(1)), /Queue 001/);
    assert.equal(filteredHtml.includes(applicationId(300)), false);

    const next = pager(await (await call(env, "/admin?network=tourism&status=pending&q=ada")).text());
    assert.match(next, /Page 1 of 1/);
    assert.equal(/[—–]/.test(firstHtml + lastHtml + adaHtml + percentHtml), false);
  } finally {
    db.close();
  }
});

test("bulk approve only includes pending applications on the current page", async () => {
  const db = openHubDb();
  const env = envFor(db);
  await session(db);
  const total = ADMIN_LIST_PAGE_SIZE + 1;
  for (let n = 1; n <= total; n += 1) {
    const label = String(n).padStart(3, "0");
    await application(db, {
      id: applicationId(n),
      network: "business",
      name: `Queue ${label}`,
      email: `queue${label}@example.com`,
      submitted: atMinute(n),
    });
  }
  await application(db, {
    id: applicationId(90),
    network: "tourism",
    name: "Queue Tourism",
    email: "tourism@example.com",
    submitted: atMinute(90),
  });
  try {
    const page1 = await call(env, "/admin?network=business&status=pending&q=queue");
    const page1Html = await page1.text();
    const ids = checkboxIds(page1Html);
    assert.equal(ids.length, ADMIN_LIST_PAGE_SIZE);
    assert.equal(ids.includes(applicationId(1)), false);
    assert.equal(ids.includes(applicationId(90)), false);
    assert.equal(page1Html.includes(applicationId(1)), false);
    assert.match(pager(page1Html), /rel="next" href="\/admin\?network=business&amp;status=pending&amp;q=queue&amp;page=2"/);
    const formStart = page1Html.indexOf('id="bulk-approve"');
    const form = page1Html.slice(formStart, page1Html.indexOf("</form>", formStart));
    assert.match(form, /name="q" value="queue"/);
    assert.match(form, /name="network" value="business"/);
    assert.match(form, /name="status" value="pending"/);
    assert.match(form, /name="page" value=""/);

    const posted = new URLSearchParams();
    posted.set("csrf", ADMIN_CSRF);
    posted.set("network", "business");
    posted.set("status", "pending");
    posted.set("q", "queue");
    for (const id of ids) posted.append("ids", id);
    const page2 = await call(env, "/admin?network=business&status=pending&q=queue&page=2");
    const page2Html = await page2.text();
    assert.deepEqual(checkboxIds(page2Html), [applicationId(1)]);
    assert.match(page2Html, /name="page" value="2"/);
    assert.equal(page2Html.includes(applicationId(90)), false);
    assert.match(pager(page2Html), /Page 2 of 2/);
    assert.match(pager(page2Html), /rel="prev" href="\/admin\?network=business&amp;status=pending&amp;q=queue"/);

    const approved = await call(env, "/admin/applications/bulk-approve", { method: "POST", form: posted });
    assert.equal(approved.status, 303);
    const location = new URL(approved.headers.get("location"), "https://waltonleaders.org");
    assert.equal(location.pathname, "/admin");
    assert.equal(location.searchParams.get("network"), "business");
    assert.equal(location.searchParams.get("status"), "pending");
    assert.equal(location.searchParams.get("q"), "queue");
    assert.equal(location.searchParams.get("page"), null);
    assert.match(location.searchParams.get("notice"), /^Approved 50\./);
    assert.equal((await db.prepare("SELECT status FROM applications WHERE id = ?").bind(applicationId(1)).first()).status, "pending");
    assert.equal((await db.prepare("SELECT status FROM applications WHERE id = ?").bind(applicationId(90)).first()).status, "pending");
    assert.equal((await db.prepare("SELECT status FROM applications WHERE id = ?").bind(applicationId(total)).first()).status, "approved");

    const second = new URLSearchParams();
    second.set("csrf", ADMIN_CSRF);
    second.set("network", "business");
    second.set("status", "pending");
    second.set("q", "queue");
    second.set("page", "2");
    second.append("ids", applicationId(1));
    const again = await call(env, "/admin/applications/bulk-approve", { method: "POST", form: second });
    const againLocation = new URL(again.headers.get("location"), "https://waltonleaders.org");
    assert.equal(againLocation.searchParams.get("page"), "2");
    assert.equal(againLocation.searchParams.get("q"), "queue");
    assert.equal((await db.prepare("SELECT status FROM applications WHERE id = ?").bind(applicationId(1)).first()).status, "approved");
    assert.equal((await db.prepare("SELECT status FROM applications WHERE id = ?").bind(applicationId(90)).first()).status, "pending");
  } finally {
    db.close();
  }
});

test("the members list shows the stored membership date", async () => {
  const db = openHubDb();
  const env = envFor(db);
  await session(db);
  const ada = memberId(1);
  const bea = memberId(2);
  const account = "2026-01-15T18:00:00.000Z";
  const business = "2026-02-02T18:00:00.000Z";
  const tourism = "2026-03-03T18:00:00.000Z";
  const denied = "2025-12-01T18:00:00.000Z";
  const fallback = "2026-01-20T18:00:00.000Z";
  const later = "2026-06-06T18:00:00.000Z";
  const shown = (iso) => `${formatWhen(iso)} CT`;
  await db.prepare("INSERT INTO members (id, email, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?)").bind(ada, "ada@example.com", "Ada Example", account, account).run();
  await db.prepare("INSERT INTO memberships (member_id, network, role, status, created_at, updated_at) VALUES (?, 'business', 'member', 'approved', ?, ?)").bind(ada, business, business).run();
  await db.prepare("INSERT INTO memberships (member_id, network, role, status, created_at, updated_at) VALUES (?, 'tourism', 'member', 'approved', ?, ?)").bind(ada, tourism, tourism).run();
  await db.prepare("INSERT INTO memberships (member_id, network, role, status, created_at, updated_at) VALUES (?, 'builders', 'member', 'denied', ?, ?)").bind(ada, denied, denied).run();
  await db.prepare("INSERT INTO members (id, email, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?)").bind(bea, "bea@example.com", "Bea Quiet", fallback, fallback).run();
  await db.prepare("INSERT INTO memberships (member_id, network, role, status, created_at, updated_at) VALUES (?, 'business', 'member', 'approved', '', ?)").bind(bea, fallback).run();
  try {
    const all = await call(env, "/admin/members");
    const allHtml = await all.text();
    const head = allHtml.slice(allHtml.indexOf("<thead"), allHtml.indexOf("</thead>"));
    assert.match(head, /Networks<\/th><th>Member as of<\/th><th><a class="text-link" href="\/admin\/members\?sort=logins">Logins<\/a>/);
    const adaAll = row(allHtml, ada);
    assert.match(adaAll, /Business Leaders/);
    assert.match(adaAll, /Tourism/);
    assert.equal(adaAll.includes("Builders"), false);
    assert.match(adaAll, new RegExp(`col-label">Member as of</span>${shown(business).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
    assert.equal(adaAll.includes(shown(tourism)), false);
    assert.equal(adaAll.includes(shown(account)), false);
    assert.equal(adaAll.includes(shown(denied)), false);
    assert.match(row(allHtml, bea), new RegExp(shown(fallback).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));

    const businessPage = await call(env, "/admin/members?network=business");
    const businessHtml = await businessPage.text();
    assert.match(row(businessHtml, ada), new RegExp(shown(business).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    assert.match(row(businessHtml, bea), new RegExp(shown(fallback).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    const tourismPage = await call(env, "/admin/members?network=tourism");
    const tourismHtml = await tourismPage.text();
    assert.match(row(tourismHtml, ada), new RegExp(shown(tourism).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    assert.equal(tourismHtml.includes(bea), false);
    assert.equal(tourismHtml.includes(shown(business)), false);

    await db.prepare(`INSERT INTO memberships (member_id, network, role, status, created_at, updated_at)
      VALUES (?, 'business', 'member', 'approved', ?, ?)
      ON CONFLICT(member_id, network) DO UPDATE SET status = 'approved', updated_at = excluded.updated_at`).bind(ada, later, later).run();
    const kept = await db.prepare("SELECT created_at, updated_at FROM memberships WHERE member_id = ? AND network = 'business'").bind(ada).first();
    assert.equal(kept.created_at, business);
    assert.equal(kept.updated_at, later);
    const again = await call(env, "/admin/members?network=business&q=ada");
    const againHtml = await again.text();
    assert.match(row(againHtml, ada), new RegExp(shown(business).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    assert.equal(againHtml.includes(shown(later)), false);

    const applications = await call(env, "/admin");
    assert.equal((await applications.text()).includes("Member as of"), false);
    const empty = await call(env, "/admin/members?network=builders");
    assert.match(await empty.text(), /colspan="6"/);
    assert.equal(/[—–]/.test(allHtml + businessHtml + tourismHtml + againHtml), false);
  } finally {
    db.close();
  }
});
