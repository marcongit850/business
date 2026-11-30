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
      return { url: new URL("./cloudflare-email-mock.js", import.meta.url).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const { handleHub } = await import("../src/hub.js");

const NOW = "2026-11-30T14:00:00.000Z";
const ADA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const BEA = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const MARC = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const ISSUE = "11111111-1111-4111-8111-111111111111";
const PRIVATE = "22222222-2222-4222-8222-222222222222";
const OTHER = "33333333-3333-4333-8333-333333333333";
const TOKENS = { admin: "admin-session-token-admin-session-token-123456", ada: "ada-session-token-ada-session-token-12345678", bea: "bea-session-token-bea-session-token-12345678" };
const CSRF = { admin: "admin-csrf", ada: "ada-csrf", bea: "bea-csrf" };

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

async function setup(boardNetworks = "tourism") {
  const db = openHubDb();
  const people = [[ADA, "ada@example.com", "Ada Flagger", "ada"], [BEA, "bea@example.com", "Bea Voter", "bea"], [MARC, "marc@whpinc.com", "Marc", "admin"]];
  for (const [id, email, name, key] of people) {
    await db.prepare("INSERT INTO members (id, email, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?)").bind(id, email, name, NOW, NOW).run();
    await db.prepare("INSERT INTO memberships (member_id, network, role, status, created_at, updated_at) VALUES (?, 'tourism', 'member', 'approved', ?, ?)").bind(id, NOW, NOW).run();
    await db.prepare(`INSERT INTO sessions (id, token_hash, email, csrf_token, expires_at, created_at)
      VALUES (?, ?, ?, ?, '2099-01-01T00:00:00.000Z', ?)`).bind(`sess-${key}`, await sha256(TOKENS[key]), email, CSRF[key], NOW).run();
  }
  const issues = [
    [ISSUE, "tourism", ADA, "Beach access parking cut", "Long private description from Ada with her phone 850-555-0100.", "new"],
    [PRIVATE, "tourism", ADA, "Private draft issue", "Still private.", "new"],
    [OTHER, "business", MARC, "Business issue", "Other network.", "looking"],
  ];
  for (const [id, network, member, title, body, status] of issues) {
    await db.prepare(`INSERT INTO flagged_issues (id, network, member_id, title, body, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).bind(id, network, member, title, body, status, NOW, NOW).run();
  }
  const env = { DB: db, ADMIN_EMAILS: "marc@whpinc.com", ISSUE_BOARD_NETWORKS: boardNetworks };
  return { db, env };
}

function call(env, path, { who = "", method = "GET", form } = {}) {
  const headers = {};
  if (who) headers.cookie = `wl_session=${TOKENS[who]}`;
  let body;
  if (form) {
    headers["content-type"] = "application/x-www-form-urlencoded";
    body = new URLSearchParams({ csrf: CSRF[who], ...form }).toString();
  }
  return handleHub(new Request(`https://waltonleaders.org${path}`, { method, headers, body }), env, ui());
}

async function accept(env, extra = {}) {
  return call(env, `/admin/issues/${ISSUE}/board`, {
    who: "admin",
    method: "POST",
    form: { action: "show", board_title: "Parking at beach accesses", board_line: "County may cut beach parking.", board_summary: "The county may remove parking at two beach accesses.", board_position: "support", status: "looking", ...extra },
  });
}

test("flagged issues stay off the board until an admin accepts them", async () => {
  const { env } = await setup();
  let html = await (await call(env, "/hub/tourism/issues", { who: "bea" })).text();
  assert.match(html, /Issues we(&#39;|')re looking into/);
  assert.match(html, /Nothing is on the board yet/);
  assert.equal(html.includes("Beach access parking cut"), false);
  const res = await accept(env);
  assert.equal(res.status, 303);
  html = await (await call(env, "/hub/tourism/issues", { who: "bea" })).text();
  assert.match(html, /Parking at beach accesses/);
  assert.match(html, /County may cut beach parking\./);
  assert.match(html, /The county may remove parking at two beach accesses\./);
  assert.match(html, /Our position: We support this/);
  assert.match(html, /Looking into it/);
  assert.match(html, /I support this proposal/);
  assert.match(html, /I oppose this proposal/);
  assert.equal(html.includes("Private draft issue"), false);
  assert.equal(html.includes("Business issue"), false);
  for (const secret of ["Ada Flagger", "ada@example.com", "850-555-0100", "Long private description"]) {
    assert.equal(html.includes(secret), false, secret);
  }
  assert.equal(/[\u2013\u2014]/.test(html), false);
  assert.equal(/nonprofit|non-profit/i.test(html), false);
});

test("members can support or oppose a proposal, switch or clear, and never see counts", async () => {
  const { db, env } = await setup();
  await accept(env);
  const vote = (who, stance) => call(env, `/hub/tourism/issues/${ISSUE}/vote`, { who, method: "POST", form: { stance } });
  assert.equal((await vote("bea", "support")).status, 303);
  assert.equal((await vote("ada", "oppose")).status, 303);
  let rows = (await db.prepare("SELECT member_id, stance FROM issue_votes WHERE issue_id = ? ORDER BY member_id").bind(ISSUE).all()).results;
  assert.equal(rows.length, 2);
  assert.equal(rows[0].member_id, ADA);
  assert.equal(rows[0].stance, "oppose");
  assert.equal(rows[1].member_id, BEA);
  assert.equal(rows[1].stance, "support");
  let html = await (await call(env, "/hub/tourism/issues?done=supported", { who: "bea" })).text();
  assert.match(html, /Thanks, you support this proposal\./);
  assert.match(html, /Thanks\. You support this proposal\./);
  assert.match(html, />I support this proposal</);
  assert.match(html, />I oppose this proposal</);
  assert.match(html, /name="stance" value="support"/);
  assert.match(html, /aria-pressed="true"/);
  assert.match(html, /aria-pressed="false"/);
  assert.equal(/\b2 (votes|supporters|members)\b/i.test(html), false);
  assert.equal(html.includes("Support: "), false);
  assert.equal(html.includes("Oppose: "), false);
  assert.equal(html.includes("Bea Voter"), false);
  assert.equal(html.includes("Ada Flagger"), false);
  // Clicking the same stance again clears it.
  const cleared = await vote("bea", "support");
  assert.equal(cleared.status, 303);
  assert.match(cleared.headers.get("location"), /done=cleared/);
  let row = await db.prepare("SELECT stance FROM issue_votes WHERE issue_id = ? AND member_id = ?").bind(ISSUE, BEA).first();
  assert.equal(row, null);
  html = await (await call(env, "/hub/tourism/issues?done=cleared", { who: "bea" })).text();
  assert.match(html, /Your stance was cleared\./);
  assert.equal(html.includes("Thanks, you support this proposal."), false);
  assert.equal((html.match(/aria-pressed="false"/g) || []).length, 2);
  // Clicking the other stance switches it.
  assert.equal((await vote("bea", "oppose")).status, 303);
  row = await db.prepare("SELECT stance FROM issue_votes WHERE issue_id = ? AND member_id = ?").bind(ISSUE, BEA).first();
  assert.equal(row.stance, "oppose");
  html = await (await call(env, "/hub/tourism/issues?done=opposed", { who: "bea" })).text();
  assert.match(html, /Thanks, you oppose this proposal\./);
  assert.equal((await vote("bea", "support")).status, 303);
  row = await db.prepare("SELECT stance FROM issue_votes WHERE issue_id = ? AND member_id = ?").bind(ISSUE, BEA).first();
  assert.equal(row.stance, "support");
  const missing = await vote("bea", "");
  assert.equal(missing.status, 400);
  assert.match(await missing.text(), /Choose whether you support or oppose this proposal\./);
  row = await db.prepare("SELECT stance FROM issue_votes WHERE issue_id = ? AND member_id = ?").bind(ISSUE, BEA).first();
  assert.equal(row.stance, "support");
});

test("private votes stay off issues that are not on the board", async () => {
  const { env } = await setup();
  await accept(env);
  for (const id of [PRIVATE, OTHER]) {
    const res = await call(env, `/hub/tourism/issues/${id}/vote`, { who: "bea", method: "POST", form: { stance: "support" } });
    assert.equal(res.status, 404, id);
  }
  const noCsrf = await handleHub(new Request(`https://waltonleaders.org/hub/tourism/issues/${ISSUE}/vote`, {
    method: "POST",
    headers: { cookie: `wl_session=${TOKENS.bea}`, "content-type": "application/x-www-form-urlencoded" },
    body: "csrf=wrong",
  }), env, ui());
  assert.equal(noCsrf.status, 403);
});

test("private comments go to admin only, with the member's identity", async () => {
  const { db, env } = await setup();
  await accept(env);
  const res = await call(env, `/hub/tourism/issues/${ISSUE}/comment`, { who: "bea", method: "POST", form: { body: "I park there every weekend. SAMPLE comment." } });
  assert.equal(res.status, 303);
  assert.match(res.headers.get("location"), /done=commented/);
  const saved = await db.prepare("SELECT member_id, body FROM issue_comments WHERE issue_id = ?").bind(ISSUE).first();
  assert.equal(saved.member_id, BEA);
  for (const who of ["ada", "bea"]) {
    const html = await (await call(env, "/hub/tourism/issues?done=commented", { who })).text();
    assert.equal(html.includes("I park there every weekend"), false, who);
    assert.match(html, /Send a private comment to admin/);
  }
  const empty = await call(env, `/hub/tourism/issues/${ISSUE}/comment`, { who: "bea", method: "POST", form: { body: "   " } });
  assert.equal(empty.status, 400);
  assert.match(await empty.text(), /Write a comment before you send it\./);
  const admin = await (await call(env, `/admin/issues/${ISSUE}`, { who: "admin" })).text();
  assert.match(admin, /I park there every weekend\. SAMPLE comment\./);
  assert.match(admin, /Bea Voter · bea@example\.com/);
  assert.match(admin, />On the board</);
  assert.match(admin, /value="Parking at beach accesses"/);
  assert.match(admin, /The county may remove parking at two beach accesses\.<\/textarea>/);
  assert.match(admin, /Hide from board/);
});

test("admin sees support and oppose counts, voters per stance, and can sort by most support", async () => {
  const { env } = await setup();
  await accept(env);
  await call(env, `/admin/issues/${PRIVATE}/board`, { who: "admin", method: "POST", form: { action: "show", board_title: "", board_line: "A private draft now on the board.", board_summary: "", board_position: "reviewing", status: "action" } });
  await call(env, `/hub/tourism/issues/${PRIVATE}/vote`, { who: "ada", method: "POST", form: { stance: "support" } });
  await call(env, `/hub/tourism/issues/${ISSUE}/vote`, { who: "bea", method: "POST", form: { stance: "oppose" } });
  await call(env, `/hub/tourism/issues/${ISSUE}/vote`, { who: "admin", method: "POST", form: { stance: "oppose" } });
  const privateDetail = await (await call(env, `/admin/issues/${PRIVATE}`, { who: "admin" })).text();
  assert.match(privateDetail, /Support: 1/);
  assert.match(privateDetail, /Oppose: 0/);
  assert.match(privateDetail, /Members who support this proposal \(admin only\)/);
  assert.match(privateDetail, /Ada Flagger · ada@example\.com/);
  assert.match(privateDetail, /No one has opposed this yet\./);
  const issueDetail = await (await call(env, `/admin/issues/${ISSUE}`, { who: "admin" })).text();
  assert.match(issueDetail, /Support: 0/);
  assert.match(issueDetail, /Oppose: 2/);
  assert.match(issueDetail, /Members who oppose this proposal \(admin only\)/);
  assert.match(issueDetail, /Bea Voter · bea@example\.com/);
  assert.match(issueDetail, /Marc · marc@whpinc\.com/);
  assert.match(issueDetail, /No one has supported this yet\./);
  const list = await (await call(env, "/admin/issues?sort=votes", { who: "admin" })).text();
  assert.match(list, /<th>Support<\/th>/);
  assert.match(list, /<th>Oppose<\/th>/);
  assert.match(list, /<strong>Most support<\/strong>/);
  assert.equal((list.match(/>On the board</g) || []).length, 2);
  // PRIVATE has 1 support and 0 oppose. ISSUE has 0 support and 2 oppose.
  // Most support ranks by support, not by total votes.
  assert.ok(list.indexOf("Private draft issue") < list.indexOf("Beach access parking cut"));
  const member = await (await call(env, "/hub/tourism/issues", { who: "bea" })).text();
  assert.match(member, /Private draft issue/);
  assert.match(member, /In progress/);
  assert.equal(member.includes("Support: "), false);
  assert.equal(member.includes("Oppose: "), false);
  assert.equal(member.includes("Bea Voter"), false);
  const blocked = await call(env, "/admin/issues", { who: "bea" });
  assert.equal(blocked.status, 404);
});

test("admin can edit and hide a board issue", async () => {
  const { env } = await setup();
  await accept(env);
  await call(env, `/admin/issues/${ISSUE}/board`, { who: "admin", method: "POST", form: { action: "save", board_title: "Beach parking", board_line: "County may cut beach parking.", board_summary: "Updated.", board_position: "oppose", status: "closed" } });
  let html = await (await call(env, "/hub/tourism/issues", { who: "bea" })).text();
  assert.match(html, /Beach parking/);
  assert.match(html, /Our position: We oppose this/);
  assert.match(html, /Resolved/);
  await call(env, `/admin/issues/${ISSUE}/board`, { who: "admin", method: "POST", form: { action: "hide", board_title: "Beach parking", board_line: "County may cut beach parking.", board_summary: "Updated.", board_position: "oppose", status: "closed" } });
  html = await (await call(env, "/hub/tourism/issues", { who: "bea" })).text();
  assert.equal(html.includes("Beach parking"), false);
  const vote = await call(env, `/hub/tourism/issues/${ISSUE}/vote`, { who: "bea", method: "POST", form: { stance: "support" } });
  assert.equal(vote.status, 404);
  const list = await (await call(env, "/admin/issues", { who: "admin" })).text();
  assert.match(list, />Hidden</);
});

test("the board is off unless ISSUE_BOARD_NETWORKS lists the network", async () => {
  const { env } = await setup("");
  const board = await call(env, "/hub/tourism/issues", { who: "bea" });
  assert.equal(board.status, 404);
  const home = await (await call(env, "/hub/tourism", { who: "bea" })).text();
  assert.equal(home.includes("/hub/tourism/issues"), false);
  assert.match(home, />Flag a County Issue</);
  const on = await setup("tourism");
  const homeOn = await (await call(on.env, "/hub/tourism", { who: "bea" })).text();
  assert.match(homeOn, /href="\/hub\/tourism\/issues"/);
});

test("deleting a member also clears their board votes, comments, and issues", async () => {
  const { db, env } = await setup();
  await accept(env);
  await call(env, `/hub/tourism/issues/${ISSUE}/vote`, { who: "bea", method: "POST", form: { stance: "support" } });
  await call(env, `/hub/tourism/issues/${ISSUE}/comment`, { who: "bea", method: "POST", form: { body: "SAMPLE note" } });
  await call(env, `/hub/tourism/issues/${ISSUE}/vote`, { who: "ada", method: "POST", form: { stance: "support" } });
  const bea = await call(env, `/admin/members/${BEA}/delete`, { who: "admin", method: "POST", form: { confirm_email: "bea@example.com" } });
  assert.equal(bea.status, 303);
  let row = await db.prepare("SELECT COUNT(*) AS n FROM issue_votes WHERE member_id = ?").bind(BEA).first();
  assert.equal(row.n, 0);
  row = await db.prepare("SELECT COUNT(*) AS n FROM issue_comments WHERE member_id = ?").bind(BEA).first();
  assert.equal(row.n, 0);
  const ada = await call(env, `/admin/members/${ADA}/delete`, { who: "admin", method: "POST", form: { confirm_email: "ada@example.com" } });
  assert.equal(ada.status, 303);
  row = await db.prepare("SELECT COUNT(*) AS n FROM flagged_issues WHERE member_id = ?").bind(ADA).first();
  assert.equal(row.n, 0);
});

test("an accepted business issue never appears on the tourism board", async () => {
  const { db, env } = await setup("tourism,business");
  await accept(env);
  const showBusiness = await call(env, `/admin/issues/${OTHER}/board`, {
    who: "admin",
    method: "POST",
    form: { action: "show", board_title: "Business board issue", board_line: "A business-only board issue.", board_summary: "This belongs on the business board only.", board_position: "support", status: "looking" },
  });
  assert.equal(showBusiness.status, 303);
  const html = await (await call(env, "/hub/tourism/issues", { who: "bea" })).text();
  assert.match(html, /Parking at beach accesses/);
  assert.equal(html.includes("Business board issue"), false);
  assert.equal(html.includes("Business issue"), false);
  const vote = await call(env, `/hub/tourism/issues/${OTHER}/vote`, { who: "bea", method: "POST", form: { stance: "support" } });
  assert.equal(vote.status, 404);
  await db.prepare("INSERT INTO memberships (member_id, network, role, status, created_at, updated_at) VALUES (?, 'business', 'member', 'approved', ?, ?)").bind(BEA, NOW, NOW).run();
  const cross = await call(env, `/hub/business/issues/${ISSUE}/vote`, { who: "bea", method: "POST", form: { stance: "support" } });
  assert.equal(cross.status, 404);
});

test("admin must set a one-line summary, and the description starts from the member text", async () => {
  const { env } = await setup();
  const form = await (await call(env, `/admin/issues/${ISSUE}`, { who: "admin" })).text();
  assert.match(form, /placeholder="One line that states the proposal plainly"/);
  assert.match(form, /Write the title as the proposal itself/);
  assert.match(form, /states the proposal plainly/);
  assert.match(form, /Long private description from Ada with her phone 850-555-0100\.<\/textarea>/);
  assert.match(form, /Still reviewing/);
  assert.match(form, /We support this/);
  assert.match(form, /We oppose this/);
  const missing = await call(env, `/admin/issues/${ISSUE}/board`, {
    who: "admin",
    method: "POST",
    form: { action: "show", board_title: "Parking", board_line: "", board_summary: "Edited for members.", board_position: "reviewing", status: "looking" },
  });
  assert.equal(missing.status, 400);
  assert.match(await missing.text(), /Add a short one-line summary for members\./);
  const bad = await call(env, `/admin/issues/${ISSUE}/board`, {
    who: "admin",
    method: "POST",
    form: { action: "show", board_title: "Parking", board_line: "County may cut beach parking.", board_summary: "Edited for members.", board_position: "nope", status: "looking" },
  });
  assert.equal(bad.status, 400);
  assert.match(await bad.text(), /Choose the network position\./);
  const shown = await call(env, `/admin/issues/${ISSUE}/board`, {
    who: "admin",
    method: "POST",
    form: { action: "show", board_title: "Parking", board_line: "County may cut beach parking.", board_summary: "Edited for members.", board_position: "reviewing", status: "looking" },
  });
  assert.equal(shown.status, 303);
  const html = await (await call(env, "/hub/tourism/issues", { who: "bea" })).text();
  assert.match(html, /County may cut beach parking\./);
  assert.match(html, /Edited for members\./);
  assert.match(html, /Our position: Still reviewing/);
  assert.equal(html.includes("850-555-0100"), false);
  assert.equal(html.includes("Long private description"), false);
  assert.equal(/[\u2013\u2014]/.test(html), false);
});

test("votes inserted without a stance default to support", async () => {
  const { db, env } = await setup();
  await accept(env);
  await db.prepare("INSERT INTO issue_votes (issue_id, member_id, created_at) VALUES (?, ?, ?)").bind(ISSUE, BEA, NOW).run();
  const row = await db.prepare("SELECT stance FROM issue_votes WHERE issue_id = ? AND member_id = ?").bind(ISSUE, BEA).first();
  assert.equal(row.stance, "support");
  const html = await (await call(env, "/hub/tourism/issues", { who: "bea" })).text();
  assert.match(html, /Thanks, you support this proposal\./);
  const admin = await (await call(env, `/admin/issues/${ISSUE}`, { who: "admin" })).text();
  assert.match(admin, /Support: 1/);
  assert.match(admin, /Oppose: 0/);
  assert.match(admin, /Bea Voter · bea@example\.com/);
});
