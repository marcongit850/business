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

function pdfBytes(extra = "hello") {
  return new Uint8Array(Buffer.from(`%PDF-1.4 ${extra}`));
}

function docxBytes() {
  return new Uint8Array(Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.from("word/document.xml")]));
}

function memoryMedia() {
  const objects = new Map();
  return {
    objects,
    async put(key, bytes, options) {
      objects.set(key, { bytes, type: options?.httpMetadata?.contentType || "" });
    },
    async get(key) {
      const item = objects.get(key);
      return item ? { body: item.bytes } : null;
    },
    async delete(key) {
      objects.delete(key);
    },
  };
}

function postBoard(env, fields, { files = [], who = "admin", issue = ISSUE } = {}) {
  const data = new FormData();
  data.set("csrf", CSRF[who]);
  for (const [key, value] of Object.entries(fields)) {
    if (Array.isArray(value)) {
      for (const item of value) data.append(key, String(item ?? ""));
    } else if (value != null) data.set(key, String(value));
  }
  for (const file of files) data.append("board_files", file);
  return handleHub(new Request(`https://waltonleaders.org/admin/issues/${issue}/board`, {
    method: "POST",
    headers: { cookie: `wl_session=${TOKENS[who]}` },
    body: data,
  }), env, ui());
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
  assert.match(html, /Issue Dashboard/);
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
  assert.match(html, /Share your thoughts with us/);
  assert.match(html, />Send comment</);
  assert.equal(html.includes("I support this proposal"), false);
  assert.equal(html.includes("I oppose this proposal"), false);
  assert.equal(html.includes("Just leave a comment"), false);
  assert.equal(html.includes("Private draft issue"), false);
  assert.equal(html.includes("Business issue"), false);
  for (const secret of ["Ada Flagger", "ada@example.com", "850-555-0100", "Long private description"]) {
    assert.equal(html.includes(secret), false, secret);
  }
  assert.equal(/[\u2013\u2014]/.test(html), false);
  assert.equal(/nonprofit|non-profit/i.test(html), false);
});

test("members can send a required comment and never see counts or other comments", async () => {
  const { db, env } = await setup();
  await accept(env);
  const comment = (who, body) => call(env, `/hub/tourism/issues/${ISSUE}/comment`, { who, method: "POST", form: { body } });
  const empty = await comment("bea", "   ");
  assert.equal(empty.status, 400);
  assert.match(await empty.text(), /Write a comment before you send it\./);
  const res = await comment("bea", "I park there every weekend. SAMPLE comment.");
  assert.equal(res.status, 303);
  assert.match(res.headers.get("location"), /done=commented/);
  const saved = await db.prepare("SELECT member_id, body FROM issue_comments WHERE issue_id = ?").bind(ISSUE).first();
  assert.equal(saved.member_id, BEA);
  assert.equal(saved.body, "I park there every weekend. SAMPLE comment.");
  let html = await (await call(env, "/hub/tourism/issues?done=commented", { who: "bea" })).text();
  assert.match(html, /Thanks\. Your comment was sent to the admin\./);
  assert.match(html, /Share your thoughts with us/);
  assert.match(html, />Send comment</);
  assert.equal(html.includes("I park there every weekend"), false);
  assert.equal(html.includes("I support this proposal"), false);
  assert.equal(html.includes("I oppose this proposal"), false);
  assert.equal(html.includes("Support: "), false);
  assert.equal(html.includes("Oppose: "), false);
  assert.equal(html.includes("Comments:"), false);
  assert.equal(html.includes("Bea Voter"), false);
  assert.equal(html.includes("Ada Flagger"), false);
  html = await (await call(env, "/hub/tourism/issues", { who: "ada" })).text();
  assert.equal(html.includes("I park there every weekend"), false);
  assert.equal(html.includes("Bea Voter"), false);
});

test("private comments stay off issues that are not on the board", async () => {
  const { env } = await setup();
  await accept(env);
  for (const id of [PRIVATE, OTHER]) {
    const res = await call(env, `/hub/tourism/issues/${id}/comment`, { who: "bea", method: "POST", form: { body: "SAMPLE comment." } });
    assert.equal(res.status, 404, id);
  }
  const noCsrf = await handleHub(new Request(`https://waltonleaders.org/hub/tourism/issues/${ISSUE}/comment`, {
    method: "POST",
    headers: { cookie: `wl_session=${TOKENS.bea}`, "content-type": "application/x-www-form-urlencoded" },
    body: "csrf=wrong&body=SAMPLE",
  }), env, ui());
  assert.equal(noCsrf.status, 403);
});

test("private comments go to admin only, with the member's name, date, and text", async () => {
  const { env } = await setup();
  await accept(env);
  const res = await call(env, `/hub/tourism/issues/${ISSUE}/comment`, { who: "bea", method: "POST", form: { body: "I park there every weekend. SAMPLE comment." } });
  assert.equal(res.status, 303);
  const admin = await (await call(env, `/admin/issues/${ISSUE}`, { who: "admin" })).text();
  assert.match(admin, /Comments: 1/);
  assert.match(admin, /Comments \(admin only\)/);
  assert.match(admin, /Bea Voter · .* CT/);
  assert.match(admin, /I park there every weekend\. SAMPLE comment\./);
  assert.match(admin, /Support: 0 \(0%\)/);
  assert.match(admin, />On the board</);
  assert.match(admin, /value="Parking at beach accesses"/);
  assert.match(admin, /The county may remove parking at two beach accesses\.<\/textarea>/);
  assert.match(admin, /Hide from board/);
});

test("admin sees comment counts, each comment, and can sort by most comments", async () => {
  const { env } = await setup();
  await accept(env);
  await call(env, `/admin/issues/${PRIVATE}/board`, { who: "admin", method: "POST", form: { action: "show", board_title: "", board_line: "A private draft now on the board.", board_summary: "", board_position: "reviewing", status: "action" } });
  await call(env, `/hub/tourism/issues/${PRIVATE}/comment`, { who: "ada", method: "POST", form: { body: "Ada note on the private draft." } });
  await call(env, `/hub/tourism/issues/${ISSUE}/comment`, { who: "bea", method: "POST", form: { body: "Bea note on parking." } });
  await call(env, `/hub/tourism/issues/${ISSUE}/comment`, { who: "admin", method: "POST", form: { body: "Admin note on parking." } });
  const privateDetail = await (await call(env, `/admin/issues/${PRIVATE}`, { who: "admin" })).text();
  assert.match(privateDetail, /Comments: 1/);
  assert.match(privateDetail, /Comments \(admin only\)/);
  assert.match(privateDetail, /Ada Flagger · .* CT/);
  assert.match(privateDetail, /Ada note on the private draft\./);
  const issueDetail = await (await call(env, `/admin/issues/${ISSUE}`, { who: "admin" })).text();
  assert.match(issueDetail, /Comments: 2/);
  assert.match(issueDetail, /Bea Voter · .* CT/);
  assert.match(issueDetail, /Bea note on parking\./);
  assert.match(issueDetail, /Marc · .* CT/);
  assert.match(issueDetail, /Admin note on parking\./);
  const list = await (await call(env, "/admin/issues?sort=comments", { who: "admin" })).text();
  assert.match(list, /<th>Comments<\/th>/);
  assert.equal(list.includes("<th>Support</th>"), false);
  assert.equal(list.includes("<th>Oppose</th>"), false);
  assert.match(list, /<strong>Most comments<\/strong>/);
  assert.equal((list.match(/>On the board</g) || []).length, 2);
  // PRIVATE has 1 comment. ISSUE has 2 comments. Most comments ranks by comment count.
  assert.ok(list.indexOf("Beach access parking cut") < list.indexOf("Private draft issue"));
  const member = await (await call(env, "/hub/tourism/issues", { who: "bea" })).text();
  assert.match(member, /Private draft issue/);
  assert.match(member, /In progress/);
  assert.equal(member.includes("Support: "), false);
  assert.equal(member.includes("Oppose: "), false);
  assert.equal(member.includes("Comments:"), false);
  assert.equal(member.includes("Bea Voter"), false);
  assert.equal(member.includes("Bea note on parking."), false);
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
  const comment = await call(env, `/hub/tourism/issues/${ISSUE}/comment`, { who: "bea", method: "POST", form: { body: "SAMPLE comment." } });
  assert.equal(comment.status, 404);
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
  await call(env, `/hub/tourism/issues/${ISSUE}/comment`, { who: "bea", method: "POST", form: { body: "SAMPLE note" } });
  await call(env, `/hub/tourism/issues/${ISSUE}/comment`, { who: "ada", method: "POST", form: { body: "Ada sample note" } });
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
  const vote = await call(env, `/hub/tourism/issues/${OTHER}/comment`, { who: "bea", method: "POST", form: { body: "SAMPLE comment." } });
  assert.equal(vote.status, 404);
  await db.prepare("INSERT INTO memberships (member_id, network, role, status, created_at, updated_at) VALUES (?, 'business', 'member', 'approved', ?, ?)").bind(BEA, NOW, NOW).run();
  const cross = await call(env, `/hub/business/issues/${ISSUE}/comment`, { who: "bea", method: "POST", form: { body: "SAMPLE comment." } });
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
  await db.prepare("INSERT INTO issue_votes (issue_id, network, member_id, created_at) VALUES (?, 'tourism', ?, ?)").bind(ISSUE, BEA, NOW).run();
  const row = await db.prepare("SELECT stance FROM issue_votes WHERE issue_id = ? AND member_id = ?").bind(ISSUE, BEA).first();
  assert.equal(row.stance, "support");
  const admin = await (await call(env, `/admin/issues/${ISSUE}`, { who: "admin" })).text();
  assert.match(admin, /Support: 1 \(100%\)/);
});

const vote = (env, who, stance, issue = ISSUE) => call(env, `/hub/tourism/issues/${issue}/vote`, { who, method: "POST", form: { stance } });
const dash = async (env, who) => (await call(env, "/hub/tourism/issues", { who })).text();

const INVOLVED_HELP = "When 60% or more of the votes cast are on one side, the issue is marked Involved, meaning members are weighing in.";
const FORMAL_HELP = "When 70% or more of the votes cast are on one side, the network can take a formal stance and speak at Board of County Commissioners meetings.";

function assertThresholdHelp(html) {
  assert.match(html, /class="vote-mark-label">Involved 60%<details class="vote-help" name="vote-threshold"><summary aria-label="What Involved 60% means">\?<\/summary>/);
  assert.match(html, /class="vote-mark-label">Formal stance 70%<details class="vote-help" name="vote-threshold"><summary aria-label="What Formal stance 70% means">\?<\/summary>/);
  assert.equal(html.includes(INVOLVED_HELP), true);
  assert.equal(html.includes(FORMAL_HELP), true);
  assert.match(html, /details\.vote-help:hover::details-content/);
  assert.match(html, /\.vote-help:hover \.vote-help-text/);
  assert.match(html, /\.vote-help:has\(summary:focus-visible\) \.vote-help-text/);
  assert.match(html, /\.vote-help\[open\] \.vote-help-text/);
  assert.match(html, /details\.vote-help\[open\]/);
  assert.equal(html.includes('class="vote-scale" aria-hidden="true"'), false);
}

async function addApprovedMembers(db, count) {
  const ids = [];
  for (let i = 0; i < count; i += 1) {
    const id = `eeeeeeee-eeee-4eee-8eee-${String(i + 1).padStart(12, "0")}`;
    await db.prepare("INSERT INTO members (id, email, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?)").bind(id, `voter${i + 1}@example.com`, `Voter ${i + 1}`, NOW, NOW).run();
    await db.prepare("INSERT INTO memberships (member_id, network, role, status, created_at, updated_at) VALUES (?, 'tourism', 'member', 'approved', ?, ?)").bind(id, NOW, NOW).run();
    ids.push(id);
  }
  return ids;
}

async function addVotes(db, issueId, memberIds, stance = "support", network = "tourism") {
  for (const id of memberIds) {
    await db.prepare("INSERT INTO issue_votes (issue_id, network, member_id, stance, created_at) VALUES (?, ?, ?, ?, ?)").bind(issueId, network, id, stance, NOW).run();
  }
}

test("the Issue Dashboard shows two default vote buttons beside the comment box and hides results until 10 votes are in", async () => {
  const { env } = await setup();
  await accept(env);
  const html = await dash(env, "bea");
  assert.match(html, /<title>Issue Dashboard/);
  assert.match(html, />Issue Dashboard</);
  assert.match(html, /We should support this/);
  assert.match(html, /We should oppose this/);
  assert.match(html, /Share your thoughts with us/);
  assert.match(html, />Send comment</);
  assert.match(html, /Results will show after 20% of our members' votes are in\./);
  assert.equal(html.includes("Results will show after 10 votes are in"), false);
  assert.equal(html.includes("so far"), false);
  assert.equal(html.includes("You can change your vote until voting closes."), false);
  assert.equal(html.includes("Vote to see how other members are leaning"), false);
  assert.match(html, /class="vote-sample-label">SAMPLE</);
  assert.match(html, /We should support this: 95%/);
  assert.match(html, /We should oppose this: 5%/);
  assert.match(html, /vote-bar support"[\s\S]*?style="width:95%"/);
  assert.match(html, /vote-bar oppose"[\s\S]*?style="width:5%"/);
  assert.match(html, /Involved 60%/);
  assert.match(html, /Formal stance 70%/);
  assertThresholdHelp(html);
  assert.match(html, /class="vote-tick involved" style="left:60%"/);
  assert.match(html, /class="vote-tick formal" style="left:70%"/);
  assert.equal(html.includes("Involved: members"), false);
  assert.equal(html.includes("Formal stance: we can speak"), false);
  assert.equal(html.includes("Bea Voter"), false);
  assert.equal(html.includes("bea@example.com"), false);
  assert.equal(/[\u2013\u2014]/.test(html), false);
  assert.match(html, /href="\/hub\/tourism\/issues">Issue Dashboard</);
});

test("one vote per member, a new vote replaces the old one, and results stay hidden under 10 votes", async () => {
  const { db, env } = await setup();
  await accept(env);
  let res = await vote(env, "bea", "support");
  assert.equal(res.status, 303);
  assert.match(res.headers.get("location"), /done=voted/);
  await vote(env, "ada", "oppose");
  await vote(env, "admin", "oppose");
  let rows = await db.prepare("SELECT COUNT(*) AS n FROM issue_votes WHERE issue_id = ?").bind(ISSUE).first();
  assert.equal(rows.n, 3);
  let html = await dash(env, "bea");
  assert.match(html, /Results will show after 20% of our members' votes are in\. You can change your vote until voting closes\./);
  assert.equal(html.includes("so far"), false);
  assert.equal(html.includes("3 so far"), false);
  assert.match(html, /class="vote-sample-label">SAMPLE</);
  assert.match(html, /We should support this: 95%/);
  assert.match(html, /We should oppose this: 5%/);
  assert.match(html, /Your vote/);
  assert.match(html, /aria-pressed="true"/);
  assert.equal(html.includes("We should support this: 33%"), false);
  assert.equal(html.includes("We should oppose this: 67%"), false);
  assert.equal(html.includes("Involved: members"), false);
  assert.equal(html.includes("Formal stance: we can speak"), false);
  // change the vote any number of times; only the latest counts
  await vote(env, "bea", "oppose");
  await vote(env, "bea", "support");
  await vote(env, "bea", "oppose");
  rows = await db.prepare("SELECT COUNT(*) AS n FROM issue_votes WHERE issue_id = ?").bind(ISSUE).first();
  assert.equal(rows.n, 3);
  const stance = await db.prepare("SELECT stance FROM issue_votes WHERE issue_id = ? AND member_id = ?").bind(ISSUE, BEA).first();
  assert.equal(stance.stance, "oppose");
  html = await dash(env, "bea");
  assert.match(html, /Results will show after 20% of our members' votes are in\. You can change your vote until voting closes\./);
  assert.equal(html.includes("so far"), false);
  assert.match(html, /We should oppose this: 5%/);
  assert.equal(html.includes("We should oppose this: 100%"), false);
  for (const secret of ["Bea Voter", "bea@example.com", "Ada Flagger", "ada@example.com", "marc@whpinc.com"]) assert.equal(html.includes(secret), false, secret);
  const bad = await vote(env, "bea", "maybe");
  assert.equal(bad.status, 400);
  const other = await vote(env, "bea", "support", OTHER);
  assert.equal(other.status, 404);
});

test("members see percentages and levels only after 10 votes, and a member who has not voted still waits", async () => {
  const { db, env } = await setup();
  await accept(env);
  await vote(env, "bea", "support");
  await vote(env, "ada", "oppose");
  await vote(env, "admin", "oppose");
  const extras = await addApprovedMembers(db, 8);
  await addVotes(db, ISSUE, extras.slice(0, 6), "oppose");
  const { RESULTS_VOTE_FLOOR } = await import("../src/issue-board.js");
  assert.equal(RESULTS_VOTE_FLOOR, 10);
  // 9 votes: still hidden, with the sample graph and no live count
  let html = await dash(env, "bea");
  assert.match(html, /Results will show after 20% of our members' votes are in\./);
  assert.match(html, /You can change your vote until voting closes\./);
  assert.equal(html.includes("so far"), false);
  assert.equal(html.includes("9 so far"), false);
  assert.match(html, /class="vote-sample-label">SAMPLE</);
  assert.match(html, /We should support this: 95%/);
  assert.match(html, /We should oppose this: 5%/);
  assert.equal(html.includes("We should support this: 11%"), false);
  assert.equal(html.includes("We should oppose this: 89%"), false);
  assert.equal(html.includes("Involved: members"), false);
  // 10th vote: real results appear for a member who has voted, and the sample does not
  await addVotes(db, ISSUE, extras.slice(6, 7), "oppose");
  html = await dash(env, "bea");
  assert.match(html, /We should support this: 10%/);
  assert.match(html, /We should oppose this: 90%/);
  assert.match(html, /Involved 60%/);
  assert.match(html, /Formal stance 70%/);
  assertThresholdHelp(html);
  assert.match(html, /class="vote-tick involved" style="left:60%"/);
  assert.match(html, /Formal stance: we can speak at County Commission meetings/);
  assert.equal(html.includes("SAMPLE"), false);
  assert.equal(html.includes("We should support this: 95%"), false);
  assert.equal(html.includes("We should oppose this: 5%"), false);
  assert.equal(html.includes("Results will show after"), false);
  assert.equal(html.includes("10 so far"), false);
  assert.equal(/\d+ so far/.test(html), false);
  for (const secret of ["Bea Voter", "bea@example.com", "Ada Flagger", "Voter 1", "voter1@example.com"]) assert.equal(html.includes(secret), false, secret);
  assert.equal(/10 votes|\b10 of\b/.test(html), false);
  // A member who has not voted still does not see the split, once 10 votes are in.
  await db.prepare("DELETE FROM issue_votes WHERE issue_id = ? AND member_id = ?").bind(ISSUE, ADA).run();
  await addVotes(db, ISSUE, extras.slice(7, 8), "oppose");
  html = await dash(env, "ada");
  assert.match(html, /Vote to see how other members are leaning/);
  assert.equal(html.includes("SAMPLE"), false);
  assert.equal(html.includes(": 95%"), false);
  assert.equal(html.includes(": 5%"), false);
  assert.equal(html.includes('<details class="vote-help"'), false);
  assert.equal(html.includes(INVOLVED_HELP), false);
  assert.equal(html.includes("We should support this: 10%"), false);
  assert.equal(html.includes("We should oppose this: 90%"), false);
  assert.equal(html.includes("Formal stance: we can speak"), false);
  assert.equal(html.includes("Results will show after"), false);
});

test("admin sees who voted which way, with counts, and members do not", async () => {
  const { env } = await setup();
  await accept(env);
  await vote(env, "bea", "support");
  await vote(env, "ada", "oppose");
  const admin = await (await call(env, `/admin/issues/${ISSUE}`, { who: "admin" })).text();
  assert.match(admin, /Support: 1 \(50%\)/);
  assert.match(admin, /Oppose: 1 \(50%\)/);
  assert.match(admin, /Voted: 2 of 3 members/);
  assert.match(admin, /Bea Voter · bea@example\.com/);
  assert.match(admin, /Ada Flagger · ada@example\.com/);
  assert.match(admin, /Voting open, no close date/);
  assert.match(admin, /Formal stance|Involved|No votes yet|Below/);
  const list = await (await call(env, "/admin/issues", { who: "admin" })).text();
  assert.match(list, /<th>Support \/ Oppose<\/th>/);
  assert.equal(admin.includes("SAMPLE"), false);
  assert.equal(admin.includes(": 95%"), false);
  assert.equal(list.includes("SAMPLE"), false);
  const member = await dash(env, "bea");
  assert.match(member, /Results will show after 20% of our members' votes are in\. You can change your vote until voting closes\./);
  assert.equal(member.includes("so far"), false);
  assert.equal(member.includes("2 so far"), false);
  assert.match(member, /class="vote-sample-label">SAMPLE</);
  assert.match(member, /We should support this: 95%/);
  assert.match(member, /We should oppose this: 5%/);
  const waiting = await dash(env, "admin");
  assert.match(waiting, /Results will show after 20% of our members' votes are in\./);
  assert.equal(waiting.includes("You can change your vote until voting closes."), false);
  assert.equal(waiting.includes("so far"), false);
  assert.match(waiting, /class="vote-sample-label">SAMPLE</);
  assert.equal(member.includes("Support: 1"), false);
  assert.equal(member.includes("Voted: 2 of"), false);
  assert.equal(member.includes("Bea Voter"), false);
  assert.equal(member.includes("bea@example.com"), false);
  assert.equal(member.includes("Ada Flagger"), false);
  assert.equal(member.includes("ada@example.com"), false);
});

test("Involved at 60% and Formal stance at 70% of votes cast on the leading side, after 10 votes", async () => {
  const { db, env } = await setup();
  await accept(env);
  await vote(env, "bea", "support");
  const extras = await addApprovedMembers(db, 9);
  // 6 support (bea + 5), 4 oppose: 60% involved
  await addVotes(db, ISSUE, extras.slice(0, 5), "support");
  await addVotes(db, ISSUE, extras.slice(5, 9), "oppose");
  let html = await dash(env, "bea");
  assert.match(html, /Involved: members are weighing in/);
  assert.equal(html.includes("Formal stance: we can speak"), false);
  assert.match(html, /We should support this: 60%/);
  assert.equal(html.includes("SAMPLE"), false);
  assert.equal(html.includes(": 95%"), false);
  // flip 1 oppose to support: 7-3, 70% formal
  await db.prepare("UPDATE issue_votes SET stance = 'support' WHERE issue_id = ? AND member_id = ?").bind(ISSUE, extras[5]).run();
  html = await dash(env, "bea");
  assert.equal(html.includes("Involved: members"), false);
  assert.match(html, /Formal stance: we can speak/);
  assert.match(html, /We should support this: 70%/);
});

test("admin can set custom button labels, and the close date defaults from the member's date", async () => {
  const { db, env } = await setup();
  await db.prepare("UPDATE flagged_issues SET deadline = '2026-12-01' WHERE id = ?").bind(ISSUE).run();
  const form = await (await call(env, `/admin/issues/${ISSUE}`, { who: "admin" })).text();
  assert.match(form, /name="vote_closes_on" value="2026-12-01"/);
  assert.match(form, /placeholder="We should support this"/);
  await accept(env, { vote_support_label: "Keep the parking", vote_oppose_label: "Allow the change", vote_closes_on: "" });
  const saved = await db.prepare("SELECT vote_support_label, vote_oppose_label, vote_closes_on FROM flagged_issues WHERE id = ?").bind(ISSUE).first();
  assert.equal(saved.vote_support_label, "Keep the parking");
  assert.equal(saved.vote_closes_on, "2026-12-01");
  const html = await dash(env, "bea");
  assert.match(html, />Keep the parking</);
  assert.match(html, />Allow the change</);
  assert.equal(html.includes("We should support this"), false);
  const tooLong = await accept(env, { vote_support_label: "x".repeat(61) });
  assert.equal(tooLong.status, 400);
  const badDate = await accept(env, { vote_closes_on: "2026-02-31" });
  assert.equal(badDate.status, 400);
});

test("voting stops after the close date in Central Time, results stay, and no date means open", async () => {
  const { db, env } = await setup();
  await accept(env, { vote_closes_on: "2999-01-01" });
  await vote(env, "bea", "support");
  await vote(env, "ada", "oppose");
  let html = await dash(env, "bea");
  assert.match(html, /Voting is open through Tuesday, January 1, 2999\./);
  await db.prepare("UPDATE flagged_issues SET vote_closes_on = '2020-01-02' WHERE id = ?").bind(ISSUE).run();
  html = await dash(env, "bea");
  assert.match(html, /Voting closed on Thursday, January 2, 2020\. Results are shown below\./);
  // Voting is closed, so results show even though only 2 votes were cast.
  assert.match(html, /We should support this: 50%/);
  assertThresholdHelp(html);
  assert.equal(html.includes("Results will show after"), false);
  assert.equal(html.includes("SAMPLE"), false);
  assert.equal(html.includes(": 95%"), false);
  assert.match(html, /Past issues, voting closed/);
  assert.match(html, /disabled/);
  const late = await vote(env, "admin", "oppose");
  assert.equal(late.status, 403);
  assert.match(await late.text(), /Voting on this issue closed on Thursday, January 2, 2020\./);
  const change = await vote(env, "bea", "oppose");
  assert.equal(change.status, 403);
  const row = await db.prepare("SELECT stance FROM issue_votes WHERE issue_id = ? AND member_id = ?").bind(ISSUE, BEA).first();
  assert.equal(row.stance, "support");
  // a member who never voted still sees the results once voting is closed
  html = await dash(env, "admin");
  assert.match(html, /We should oppose this: 50%/);
  // no close date means voting stays open
  await db.prepare("UPDATE flagged_issues SET vote_closes_on = '' WHERE id = ?").bind(ISSUE).run();
  assert.equal((await vote(env, "admin", "oppose")).status, 303);
});

test("close date is end of day Central, not UTC", async () => {
  const { votingClosed } = await import("../src/issue-board.js");
  // 2026-12-02 03:30 UTC is still Dec 1 in Chicago
  assert.equal(votingClosed("2026-12-01", "2026-12-02T03:30:00.000Z"), false);
  assert.equal(votingClosed("2026-12-01", "2026-12-02T06:30:00.000Z"), true);
  assert.equal(votingClosed("", "2999-01-01T00:00:00.000Z"), false);
});

test("members cannot vote when the network board is off or they are not in the network", async () => {
  const { env } = await setup("");
  assert.equal((await vote(env, "bea", "support")).status, 404);
});

test("admin can save a long description and clickable http links", async () => {
  const { db, env } = await setup();
  await db.prepare("UPDATE flagged_issues SET link_url = ? WHERE id = ?").bind("https://example.com/agenda", ISSUE).run();
  const before = await (await call(env, `/admin/issues/${ISSUE}`, { who: "admin" })).text();
  assert.match(before, /maxlength="8000"/);
  assert.match(before, /name="board_link_url" maxlength="500" value="https:\/\/example.com\/agenda"/);
  assert.equal((before.match(/name="board_link_url"/g) || []).length, 5);
  assert.equal(/[\u2013\u2014]/.test(before), false);

  const ignored = await accept(env);
  assert.equal(ignored.status, 303);
  let member = await (await call(env, "/hub/tourism/issues", { who: "bea" })).text();
  assert.equal(member.includes("example.com/agenda"), false);
  const cleared = await (await call(env, `/admin/issues/${ISSUE}`, { who: "admin" })).text();
  assert.equal(cleared.includes('name="board_link_url" maxlength="500" value="https://example.com/agenda"'), false);

  const prefix = "Line one of the county background.\nLine two stays on its own line. ";
  const body = `${prefix}${"x".repeat(8000 - prefix.length)}`;
  assert.equal(body.length, 8000);
  const saved = await postBoard(env, {
    action: "save",
    board_title: "Parking at beach accesses",
    board_line: "County may cut beach parking.",
    board_summary: body,
    board_position: "support",
    status: "looking",
    board_link_label: ["County agenda", "<img src=x onerror=alert(1)>"],
    board_link_url: ["https://example.com/agenda", "https://example.com/a?b=1&c=2"],
  });
  assert.equal(saved.status, 303);
  member = await (await call(env, "/hub/tourism/issues", { who: "bea" })).text();
  assert.match(member, /Line one of the county background\.\nLine two stays on its own line\./);
  assert.match(member, /href="https:\/\/example.com\/agenda" target="_blank" rel="noopener noreferrer">County agenda</);
  assert.match(member, /href="https:\/\/example.com\/a\?b=1&amp;c=2" target="_blank" rel="noopener noreferrer">&lt;img src=x onerror=alert\(1\)&gt;</);
  assert.equal(member.includes("<img src=x"), false);
  assert.equal(member.includes("850-555-0100"), false);
  assert.equal(/[\u2013\u2014]/.test(member), false);

  const tooLong = await call(env, `/admin/issues/${ISSUE}/board`, {
    who: "admin",
    method: "POST",
    form: {
      action: "save",
      board_title: "Parking at beach accesses",
      board_line: "County may cut beach parking.",
      board_summary: `${body}y`,
      board_position: "support",
      status: "looking",
    },
  });
  assert.equal(tooLong.status, 400);
  assert.match(await tooLong.text(), /Keep the description under 8000 characters\./);
  const stored = await db.prepare("SELECT board_summary, board_links FROM flagged_issues WHERE id = ?").bind(ISSUE).first();
  assert.equal(stored.board_summary, body);

  const badLink = await postBoard(env, {
    action: "save",
    board_title: "Parking at beach accesses",
    board_line: "County may cut beach parking.",
    board_summary: body,
    board_position: "support",
    status: "looking",
    board_link_url: ["javascript:alert(1)"],
    board_link_label: ["Bad"],
  });
  assert.equal(badLink.status, 400);
  assert.match(await badLink.text(), /Each link must be an http or https URL\./);
  member = await (await call(env, "/hub/tourism/issues", { who: "bea" })).text();
  assert.equal(member.includes("javascript:"), false);
  assert.match(member, /County agenda/);

  const labelOnly = await postBoard(env, {
    action: "save",
    board_title: "Parking at beach accesses",
    board_line: "County may cut beach parking.",
    board_summary: body,
    board_position: "support",
    status: "looking",
    board_link_label: ["Missing address"],
    board_link_url: [""],
  });
  assert.equal(labelOnly.status, 400);
  assert.match(await labelOnly.text(), /Add an http or https link for each label/);

  const tooMany = await postBoard(env, {
    action: "save",
    board_title: "Parking at beach accesses",
    board_line: "County may cut beach parking.",
    board_summary: body,
    board_position: "support",
    status: "looking",
    board_link_url: [1, 2, 3, 4, 5, 6].map((n) => `https://example.com/${n}`),
  });
  assert.equal(tooMany.status, 400);
  assert.match(await tooMany.text(), /You can add up to 5 links\./);
});

test("members download only the board files an admin chose to show", async () => {
  const { db, env } = await setup();
  const media = memoryMedia();
  env.HUB_MEDIA = media;
  const privateFile = "44444444-4444-4444-8444-444444444444";
  const otherFile = "55555555-5555-4555-8555-555555555555";
  const privateKey = `issues/${ISSUE}/${privateFile}`;
  await media.put(privateKey, pdfBytes("secret-private"));
  await db.prepare(`INSERT INTO flagged_issue_files
    (id, issue_id, storage_key, filename, content_type, byte_size, created_at)
    VALUES (?, ?, ?, 'private-notes.pdf', 'application/pdf', ?, ?)`).bind(privateFile, ISSUE, privateKey, pdfBytes("secret-private").length, NOW).run();
  await db.prepare(`INSERT INTO flagged_issue_files
    (id, issue_id, storage_key, filename, content_type, byte_size, created_at)
    VALUES (?, ?, ?, 'other.pdf', 'application/pdf', 4, ?)`).bind(otherFile, PRIVATE, `issues/${PRIVATE}/${otherFile}`, NOW).run();

  await accept(env);
  let member = await (await call(env, "/hub/tourism/issues", { who: "bea" })).text();
  assert.equal(member.includes("private-notes.pdf"), false);
  assert.equal(member.includes(privateFile), false);
  const hiddenDownload = await call(env, `/hub/tourism/issues/${ISSUE}/files/${privateFile}`, { who: "bea" });
  assert.equal(hiddenDownload.status, 404);
  const adminDownload = await call(env, `/admin/issues/${ISSUE}/files/${privateFile}`, { who: "admin" });
  assert.equal(adminDownload.status, 200);
  assert.match(adminDownload.headers.get("content-disposition"), /private-notes\.pdf/);
  assert.equal(adminDownload.headers.get("x-content-type-options"), "nosniff");
  assert.equal(Buffer.from(await adminDownload.arrayBuffer()).includes(Buffer.from("secret-private")), true);
  assert.equal((await call(env, `/admin/issues/${ISSUE}/files/${privateFile}`, { who: "bea" })).status, 404);

  const added = await postBoard(env, {
    action: "save",
    board_title: "Parking at beach accesses",
    board_line: "County may cut beach parking.",
    board_summary: "Edited for members.",
    board_position: "support",
    status: "looking",
    show_file: [privateFile, otherFile],
  }, {
    files: [
      new File([pdfBytes("agenda-bytes")], "agenda.pdf", { type: "application/pdf" }),
      new File([docxBytes()], "staff-report.docx", { type: "application/octet-stream" }),
    ],
  });
  assert.equal(added.status, 303, await added.text());
  const visible = await db.prepare("SELECT id, filename, member_visible FROM flagged_issue_files WHERE issue_id = ? ORDER BY filename").bind(ISSUE).all();
  assert.deepEqual(visible.results.map((row) => [row.filename, row.member_visible]), [
    ["agenda.pdf", 1],
    ["private-notes.pdf", 1],
    ["staff-report.docx", 1],
  ]);
  assert.equal((await db.prepare("SELECT member_visible FROM flagged_issue_files WHERE id = ?").bind(otherFile).first()).member_visible, 0);

  member = await (await call(env, "/hub/tourism/issues", { who: "bea" })).text();
  assert.match(member, /Documents/);
  assert.match(member, new RegExp(`href="/hub/tourism/issues/${ISSUE}/files/${privateFile}"`));
  const agenda = visible.results.find((row) => row.filename === "agenda.pdf");
  const report = visible.results.find((row) => row.filename === "staff-report.docx");
  assert.match(member, new RegExp(`href="/hub/tourism/issues/${ISSUE}/files/${agenda.id}">agenda.pdf`));
  assert.equal(member.includes(privateKey), false);
  assert.equal(member.includes("other.pdf"), false);

  const pdf = await call(env, `/hub/tourism/issues/${ISSUE}/files/${agenda.id}`, { who: "bea" });
  assert.equal(pdf.status, 200);
  assert.equal(pdf.headers.get("content-type"), "application/pdf");
  assert.match(pdf.headers.get("content-disposition"), /attachment; filename="agenda\.pdf"/);
  assert.equal(pdf.headers.get("cache-control"), "private, no-store");
  assert.equal(Buffer.from(await pdf.arrayBuffer()).includes(Buffer.from("agenda-bytes")), true);
  const head = await call(env, `/hub/tourism/issues/${ISSUE}/files/${report.id}`, { who: "ada", method: "HEAD" });
  assert.equal(head.status, 200);
  assert.equal(head.headers.get("content-type"), "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
  assert.equal(await head.arrayBuffer().then((buf) => buf.byteLength), 0);

  const signedOut = await call(env, `/hub/tourism/issues/${ISSUE}/files/${agenda.id}`);
  assert.equal(signedOut.status, 303);
  assert.match(signedOut.headers.get("location"), /\/login/);
  assert.equal((await call(env, `/hub/business/issues/${ISSUE}/files/${agenda.id}`, { who: "bea" })).status, 404);
  assert.equal((await call(env, `/hub/tourism/issues/${PRIVATE}/files/${otherFile}`, { who: "bea" })).status, 404);

  const hidden = await postBoard(env, {
    action: "hide",
    board_title: "Parking at beach accesses",
    board_line: "County may cut beach parking.",
    board_summary: "Edited for members.",
    board_position: "support",
    status: "looking",
    show_file: [privateFile, agenda.id, report.id],
  });
  assert.equal(hidden.status, 303);
  assert.equal((await db.prepare("SELECT member_visible FROM flagged_issue_files WHERE id = ?").bind(agenda.id).first()).member_visible, 1);
  assert.equal((await call(env, `/hub/tourism/issues/${ISSUE}/files/${agenda.id}`, { who: "bea" })).status, 404);

  const shown = await postBoard(env, {
    action: "show",
    board_title: "Parking at beach accesses",
    board_line: "County may cut beach parking.",
    board_summary: "Edited for members.",
    board_position: "support",
    status: "looking",
    show_file: [privateFile, agenda.id],
  });
  assert.equal(shown.status, 303);
  member = await (await call(env, "/hub/tourism/issues", { who: "bea" })).text();
  assert.match(member, /agenda\.pdf/);
  assert.equal(member.includes("staff-report.docx"), false);
  assert.equal((await call(env, `/hub/tourism/issues/${ISSUE}/files/${report.id}`, { who: "bea" })).status, 404);
  assert.equal((await call(env, `/admin/issues/${ISSUE}/files/${report.id}`, { who: "admin" })).status, 200);

  const kept = await db.prepare("SELECT COUNT(*) AS n FROM flagged_issue_files WHERE issue_id = ?").bind(ISSUE).first();
  const badType = await postBoard(env, {
    action: "save",
    board_title: "Should not stick",
    board_line: "County may cut beach parking.",
    board_summary: "Edited for members.",
    board_position: "support",
    status: "looking",
    show_file: [privateFile, agenda.id],
  }, { files: [new File([new Uint8Array([0x4d, 0x5a, 0x00, 0x00])], "run.exe")] });
  assert.equal(badType.status, 400);
  assert.match(await badType.text(), /PDF, an image, or a Word document/);
  assert.equal((await db.prepare("SELECT board_title FROM flagged_issues WHERE id = ?").bind(ISSUE).first()).board_title, "Parking at beach accesses");
  assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM flagged_issue_files WHERE issue_id = ?").bind(ISSUE).first()).n, kept.n);

  const tooMany = await postBoard(env, {
    action: "save",
    board_title: "Parking at beach accesses",
    board_line: "County may cut beach parking.",
    board_summary: "Edited for members.",
    board_position: "support",
    status: "looking",
    show_file: [privateFile],
  }, { files: [1, 2, 3, 4, 5].map((n) => new File([pdfBytes(String(n))], `${n}.pdf`, { type: "application/pdf" })) });
  assert.equal(tooMany.status, 400);
  assert.match(await tooMany.text(), /You can show up to 5 files on the member card\./);

  delete env.HUB_MEDIA;
  const noBucket = await postBoard(env, {
    action: "save",
    board_title: "Parking at beach accesses",
    board_line: "County may cut beach parking.",
    board_summary: "Edited for members.",
    board_position: "support",
    status: "looking",
  }, { files: [new File([pdfBytes("nope")], "extra.pdf", { type: "application/pdf" })] });
  assert.equal(noBucket.status, 503);
  assert.match(await noBucket.text(), /File storage is not ready\./);
  assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM flagged_issue_files WHERE filename = 'extra.pdf'").bind().first()).n, 0);
});

test("one issue can show on several networks while each network's votes stay separate", async () => {
  const { db, env } = await setup("business,builders,tourism");
  const media = memoryMedia();
  env.HUB_MEDIA = media;
  const before = await (await call(env, `/admin/issues/${ISSUE}`, { who: "admin" })).text();
  assert.match(before, /name="board_network" value="tourism" checked/);
  assert.equal(before.includes('name="board_network" value="business" checked'), false);
  assert.equal(before.includes('name="board_network" value="builders" checked'), false);
  assert.equal(/[\u2013\u2014]/.test(before), false);

  const shared = await postBoard(env, {
    action: "show",
    board_title: "Shared parking issue",
    board_line: "County may cut beach parking.",
    board_summary: "Shared description for both networks.",
    board_position: "support",
    status: "looking",
    board_network_set: "1",
    board_network: ["tourism", "business"],
  });
  assert.equal(shared.status, 303);
  assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM flagged_issues WHERE board_title = ?").bind("Shared parking issue").first()).n, 1);

  let tourism = await (await call(env, "/hub/tourism/issues", { who: "bea" })).text();
  assert.match(tourism, /Shared parking issue/);
  assert.match(tourism, /Shared description for both networks\./);
  assert.equal((await call(env, "/hub/business/issues", { who: "bea" })).status, 404);

  await db.prepare("INSERT INTO memberships (member_id, network, role, status, created_at, updated_at) VALUES (?, 'business', 'member', 'approved', ?, ?)").bind(BEA, NOW, NOW).run();
  await db.prepare("INSERT INTO memberships (member_id, network, role, status, created_at, updated_at) VALUES (?, 'builders', 'member', 'approved', ?, ?)").bind(ADA, NOW, NOW).run();
  let business = await (await call(env, "/hub/business/issues", { who: "bea" })).text();
  assert.match(business, /Shared parking issue/);
  assert.match(business, /Shared description for both networks\./);
  const builders = await (await call(env, "/hub/builders/issues", { who: "ada" })).text();
  assert.equal(builders.includes("Shared parking issue"), false);

  assert.equal((await call(env, `/hub/tourism/issues/${ISSUE}/vote`, { who: "bea", method: "POST", form: { stance: "support" } })).status, 303);
  assert.equal((await call(env, `/hub/business/issues/${ISSUE}/vote`, { who: "ada", method: "POST", form: { stance: "support" } })).status, 404);
  assert.equal((await call(env, `/hub/business/issues/${ISSUE}/vote`, { who: "bea", method: "POST", form: { stance: "oppose" } })).status, 303);
  const votes = await db.prepare("SELECT network, stance FROM issue_votes WHERE issue_id = ? AND member_id = ? ORDER BY network").bind(ISSUE, BEA).all();
  assert.deepEqual(votes.results.map((row) => [row.network, row.stance]), [["business", "oppose"], ["tourism", "support"]]);

  const admin = await (await call(env, `/admin/issues/${ISSUE}`, { who: "admin" })).text();
  const businessAt = admin.indexOf("Business Leaders votes");
  const tourismAt = admin.indexOf("Tourism votes");
  assert.ok(businessAt >= 0 && tourismAt > businessAt);
  const businessBlock = admin.slice(businessAt, tourismAt);
  const tourismBlock = admin.slice(tourismAt);
  assert.match(tourismBlock, /Support: 1 \(100%\)/);
  assert.match(tourismBlock, /Oppose: 0 \(0%\)/);
  assert.match(tourismBlock, /Voted: 1 of 3 members/);
  assert.match(tourismBlock, /Bea Voter/);
  assert.match(businessBlock, /Support: 0 \(0%\)/);
  assert.match(businessBlock, /Oppose: 1 \(100%\)/);
  assert.match(businessBlock, /Voted: 1 of 1 members/);
  assert.match(businessBlock, /Bea Voter/);

  const revised = await postBoard(env, {
    action: "save",
    board_title: "Shared parking issue, revised",
    board_line: "County may cut beach parking.",
    board_summary: "One description, updated once.",
    board_position: "oppose",
    status: "looking",
    board_network_set: "1",
    board_network: ["tourism", "business"],
  });
  assert.equal(revised.status, 303);
  tourism = await (await call(env, "/hub/tourism/issues", { who: "bea" })).text();
  business = await (await call(env, "/hub/business/issues", { who: "bea" })).text();
  assert.match(tourism, /Shared parking issue, revised/);
  assert.match(business, /Shared parking issue, revised/);
  assert.match(tourism, /One description, updated once\./);
  assert.match(business, /One description, updated once\./);
  assert.match(tourism, /Our position: We oppose this/);
  assert.match(business, /Our position: We oppose this/);
  assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM flagged_issues WHERE id = ?").bind(ISSUE).first()).n, 1);

  const none = await postBoard(env, {
    action: "save",
    board_title: "Should not replace",
    board_line: "County may cut beach parking.",
    board_summary: "One description, updated once.",
    board_position: "oppose",
    status: "looking",
    board_network_set: "1",
    board_network: [],
  });
  assert.equal(none.status, 400);
  assert.match(await none.text(), /Choose at least one network\./);
  assert.match(await (await call(env, "/hub/tourism/issues", { who: "bea" })).text(), /Shared parking issue, revised/);

  const fileId = "44444444-4444-4444-8444-444444444444";
  await media.put(`issues/${ISSUE}/${fileId}`, pdfBytes("shared-file"));
  await db.prepare(`INSERT INTO flagged_issue_files
    (id, issue_id, storage_key, filename, content_type, byte_size, created_at, member_visible)
    VALUES (?, ?, ?, 'shared.pdf', 'application/pdf', ?, ?, 1)`).bind(fileId, ISSUE, `issues/${ISSUE}/${fileId}`, pdfBytes("shared-file").length, NOW).run();
  const businessFile = await call(env, `/hub/business/issues/${ISSUE}/files/${fileId}`, { who: "bea" });
  assert.equal(businessFile.status, 200);
  assert.equal(Buffer.from(await businessFile.arrayBuffer()).includes(Buffer.from("shared-file")), true);
  assert.equal((await call(env, `/hub/tourism/issues/${ISSUE}/files/${fileId}`, { who: "ada" })).status, 200);
  assert.equal((await call(env, `/hub/builders/issues/${ISSUE}/files/${fileId}`, { who: "ada" })).status, 404);
});
