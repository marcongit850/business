import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { renderApplicationDetail } from "../src/hub-pages.js";
import {
  BUSINESS_SITE,
  HELP_WAYS,
  joinAnswersError,
  readJoinAnswers,
  sampleJoinAnswers,
  sampleJoinFormFields,
  validateJoinAnswers,
} from "../src/join-questions.js";
import { validateIngest } from "../src/validate.js";
import { openHubDb } from "./d1.js";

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

const { default: worker } = await import("../src/index.js");
const APEX = "https://waltonleaders.org";
const DASH = /[\u2013\u2014]/;

function envFor(db, extra = {}) {
  const sent = [];
  return {
    DB: db,
    ADMIN_EMAILS: "marc@whpinc.com",
    HUB_INGEST_KEY: "test-hub-key",
    EMAIL: {
      send: async (message) => {
        sent.push(message);
      },
    },
    sent,
    ...extra,
  };
}

function ctxFor() {
  const jobs = [];
  return {
    jobs,
    waitUntil(promise) {
      jobs.push(promise);
    },
    async flush() {
      await Promise.all(jobs);
    },
  };
}

function applyForm(html) {
  const start = html.indexOf('<form class="apply-form"');
  const end = html.indexOf("</form>", start);
  return html.slice(start, end + "</form>".length);
}

function navOf(html) {
  const start = html.indexOf('<nav class="nav"');
  return html.slice(start, html.indexOf("</nav>", start) + "</nav>".length);
}

async function get(path, env = envFor(null), ctx = ctxFor()) {
  return worker.fetch(new Request(APEX + path), env, ctx);
}

function joinForm(extra = {}) {
  const form = new FormData();
  const values = {
    name: "Ada Lovelace",
    email: "ada@example.com",
    phone: "850-555-0100",
    company: "Harbor Co",
    role: "Owner",
    industry: "Retail",
    years_in_walton: "4",
    website: "",
    about: "I run a shop on 30A.",
    ...sampleJoinFormFields(),
    ...extra,
  };
  for (const [key, value] of Object.entries(values)) {
    if (Array.isArray(value)) {
      for (const item of value) form.append(key, item);
    } else {
      form.set(key, value);
    }
  }
  return form;
}

test("the join form adds the shared questions before submit and links the guidelines", async () => {
  const response = await get("/join");
  assert.equal(response.status, 200);
  const html = await response.text();
  const form = applyForm(html);
  assert.match(form, /name="about"/);
  assert.ok(form.indexOf('name="about"') < form.indexOf('name="involvement_why"'));
  assert.ok(form.indexOf('name="involvement_why"') < form.indexOf("Submit application"));
  assert.match(form, /Why do you want to be involved with this group\?/);
  assert.match(form, /<textarea name="involvement_why" rows="4" required>/);
  assert.match(form, /What would you most like the group to focus on or do\?/);
  assert.match(form, /<textarea name="group_focus" rows="4" required>/);
  assert.match(form, /How did you hear about us\? If someone referred you, who\?/);
  assert.match(form, /<input type="text" name="hear_about" required>/);
  assert.match(form, /Do you currently hold elected office or serve on a county board, committee, or advisory council\? If yes, which one\?/);
  assert.match(form, /<input type="radio" name="holds_office" value="Yes" required>/);
  assert.match(form, /<input type="radio" name="holds_office" value="No" required>/);
  assert.match(form, /name="office_details"/);
  assert.match(form, /How would you like to help\?/);
  for (const option of HELP_WAYS) {
    assert.match(form, new RegExp(`name="help_ways" value="${option}"`));
  }
  assert.match(form, /I agree to keep member discussions, member information, and shared materials confidential/);
  assert.match(form, /<input type="checkbox" name="guidelines_agreed" value="Yes" required>/);
  assert.match(form, /<a href="\/member-guidelines" target="_blank" rel="noopener noreferrer">Member Guidelines<\/a>/);
  assert.equal(/Permitting and licensing|Bed tax and TDC|Impact fees/.test(form), false);
  assert.equal(DASH.test(form), false);
  const nav = navOf(html);
  assert.equal(nav.includes("/member-guidelines"), false);
});

test("member guidelines is a short public page, linked from the footer and sitemap", async () => {
  const response = await get("/member-guidelines");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<title>Member Guidelines · Walton County Business Leaders<\/title>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/waltonleaders\.org\/member-guidelines">/);
  assert.match(html, /<h1>Member Guidelines<\/h1>/);
  assert.match(html, /free independent professional coalition/);
  assert.match(html, /support business owners and the community/);
  assert.match(html, /Member discussions, member information, and materials we share/);
  assert.match(html, /We will not comment publicly in Facebook groups, stir up drama, or make personal attacks/);
  assert.match(html, /Treat other members, public officials, and the community with respect/);
  assert.match(html, /we speak with one voice and only through agreed channels/);
  assert.match(html, /Membership is free. It can be ended if these guidelines are not followed/);
  assert.equal(/\bnon-?profit\b/i.test(html), false);
  assert.equal(DASH.test(html), false);
  assert.match(html, /<a class="footer-guidelines" href="\/member-guidelines">Member Guidelines<\/a>/);
  const nav = navOf(html);
  assert.equal(nav.includes("/member-guidelines"), false);
  const home = await (await get("/")).text();
  assert.match(home, /<a class="footer-guidelines" href="\/member-guidelines">Member Guidelines<\/a>/);
  const sitemap = await get("/sitemap.xml");
  assert.match(await sitemap.text(), /<loc>https:\/\/waltonleaders\.org\/member-guidelines<\/loc>/);
  const alias = await get("/member-guidelines.html");
  assert.equal(alias.status, 200);
});

test("join answers are required, trimmed only at the edges, and stored verbatim", () => {
  const missing = validateJoinAnswers(sampleJoinFormFields({ involvement_why: "  " }));
  assert.equal(missing.error, "Please fill in all required fields with a valid email.");
  const noAgreement = validateJoinAnswers(sampleJoinFormFields({ guidelines_agreed: "" }));
  assert.equal(noAgreement.error, "Please fill in all required fields with a valid email.");
  const office = validateJoinAnswers(sampleJoinFormFields({ holds_office: "Yes", office_details: "" }));
  assert.equal(office.error, "Please fill in all required fields with a valid email.");
  const form = new FormData();
  for (const [key, value] of Object.entries(sampleJoinFormFields({
    involvement_why: "  Line one.\nLine two stays.  ",
    holds_office: "Yes",
    office_details: "  Walton County Commission  ",
    help_ways: ["Help recruit members", "Attend member meetings", "Ignore this"],
  }))) {
    if (Array.isArray(value)) value.forEach((item) => form.append(key, item));
    else form.set(key, value);
  }
  const parsed = validateJoinAnswers(form, { agreedAt: "2026-11-29T17:00:00.000Z" });
  assert.equal(parsed.error, undefined);
  assert.equal(parsed.value.involvement_why, "Line one.\nLine two stays.");
  assert.equal(parsed.value.office_details, "Walton County Commission");
  assert.equal(parsed.value.help_ways, "Attend member meetings\nHelp recruit members");
  assert.equal(parsed.value.guidelines_agreed, "Yes");
  assert.equal(parsed.value.guidelines_agreed_at, "2026-11-29T17:00:00.000Z");
  assert.equal(joinAnswersError(readJoinAnswers({ ...sampleJoinAnswers(), involvement_why: "" })), "Please fill in all required fields with a valid email.");
});

test("hub ingest requires the new answers and keeps invite refs", () => {
  const bad = validateIngest({
    network: "builders",
    name: "Ada Example",
    email: "ada@example.com",
    submitted_at: new Date().toISOString(),
    source_url: "https://waltonbuildersnetwork.org/join",
    fields: { phone: "555-0100" },
  });
  assert.equal(bad.error, "Invalid input");
  const good = validateIngest({
    network: "tourism",
    name: "Ada Example",
    email: "ada@example.com",
    submitted_at: "2026-11-29T17:00:00.000Z",
    source_url: "https://waltontourism.org/join",
    ref: "abc234gh",
    fields: { phone: "555-0100", ...sampleJoinFormFields() },
  });
  assert.equal(good.error, undefined);
  assert.equal(good.value.ref, "abc234gh");
  assert.equal(good.value.fields.guidelines_agreed, "Yes");
  assert.equal(good.value.fields.guidelines_agreed_at, "2026-11-29T17:00:00.000Z");
});

test("a valid business application stores the new answers and keeps the invite code", async () => {
  const db = openHubDb();
  const env = envFor(db);
  const ctx = ctxFor();
  try {
    const posted = await worker.fetch(new Request(APEX + "/join?ref=unusedref", {
      method: "POST",
      body: joinForm({
        about: "  Keep my wording.  ",
        involvement_why: "  Because local owners need a voice.\nStill true.  ",
        help_ways: ["Just stay informed", "Share my professional expertise"],
      }),
    }), env, ctx);
    assert.equal(posted.status, 303);
    assert.equal(posted.headers.get("location"), APEX + "/received?for=join");
    const row = await db.prepare("SELECT fields_json, referral_code FROM applications WHERE email = 'ada@example.com'").bind().first();
    const fields = JSON.parse(row.fields_json);
    assert.equal(fields.about, "Keep my wording.");
    assert.equal(fields.involvement_why, "Because local owners need a voice.\nStill true.");
    assert.equal(fields.group_focus, "County decisions that affect our businesses.");
    assert.equal(fields.hear_about, "A colleague invited me.");
    assert.equal(fields.holds_office, "No");
    assert.equal(fields.office_details, "");
    assert.equal(fields.help_ways, "Share my professional expertise\nJust stay informed");
    assert.equal(fields.guidelines_agreed, "Yes");
    assert.match(fields.guidelines_agreed_at, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    assert.equal(fields.ref, undefined);
    const notice = env.sent.map((message) => message && message.raw ? message.raw : String(message || "")).find((raw) => raw.includes("Business Leaders membership application"));
    assert.ok(notice, env.sent.map((message) => Object.keys(message || {})).join("|"));
    assert.match(notice, /Because local owners need a voice/);
    assert.match(notice, /Member Guidelines agreement: Yes/);
  } finally {
    await ctx.flush();
    db.close();
  }
});

test("admin review shows new answers and still renders older applications", () => {
  const older = renderApplicationDetail({
    session: { email: "marc@whpinc.com", csrf: "csrf-token" },
    application: {
      id: "11111111-1111-4111-8111-111111111111",
      name: "Ada Example",
      email: "ada@example.com",
      network: "business",
      status: "pending",
      submitted_at: "2026-11-15T15:24:00.000Z",
      source_url: "https://waltonleaders.org/join",
    },
    fields: {
      name: "Ada Example",
      email: "ada@example.com",
      phone: "850-555-0100",
      company: "Harbor Co",
      role: "Owner",
      industry: "Retail",
      years_in_walton: "4",
      about: "I run a shop.",
    },
  });
  assert.match(older, /<dt>About<\/dt>/);
  assert.match(older, /I run a shop\./);
  assert.equal(older.includes("Why do you want to be involved"), false);
  assert.equal(older.includes("guidelines_agreed"), false);

  const newer = renderApplicationDetail({
    session: { email: "marc@whpinc.com", csrf: "csrf-token" },
    application: {
      id: "22222222-2222-4222-8222-222222222222",
      name: "Ada Example",
      email: "ada@example.com",
      network: "business",
      status: "pending",
      submitted_at: "2026-11-29T17:00:00.000Z",
      source_url: "https://waltonleaders.org/join",
    },
    fields: {
      name: "Ada Example",
      about: "I run a shop.",
      ...sampleJoinAnswers({
        involvement_why: "Line one.\nLine two stays.",
        help_ways: "Attend member meetings\nJust stay informed",
      }),
    },
  });
  assert.match(newer, /<dt>Why do you want to be involved with this group\?<\/dt>/);
  assert.match(newer, /response-pre[\s\S]*Line one\.\nLine two stays\./);
  assert.match(newer, /<dt>How would you like to help\?<\/dt>/);
  assert.match(newer, /Attend member meetings\nJust stay informed/);
  assert.match(newer, /<dt>Member Guidelines agreement<\/dt><dd>Yes<\/dd>/);
  assert.match(newer, /<dt>Agreement time<\/dt>/);
  const aboutAt = newer.indexOf("<dt>About</dt>");
  const whyAt = newer.indexOf("<dt>Why do you want to be involved with this group?</dt>");
  assert.ok(aboutAt > -1 && whyAt > aboutAt);
});

test("guidelines copy stays plain and is not written as a nonprofit", () => {
  assert.equal(BUSINESS_SITE.supportLine.includes("nonprofit"), false);
  assert.equal(DASH.test(JSON.stringify(BUSINESS_SITE)), false);
});

const PRIVATE_TEXT = "I understand this is a private, independent group and is not affiliated with Walton County government or any county agency.";

test("the private group checkbox is on the join form, required, and large", async () => {
  const response = await get("/join");
  const form = applyForm(await response.text());
  assert.ok(form.includes(PRIVATE_TEXT));
  assert.match(form, /<input type="checkbox" name="private_group_understood" value="Yes" required>/);
  assert.ok(form.indexOf('name="private_group_understood"') < form.indexOf("Submit application"));
  assert.ok(form.indexOf('name="guidelines_agreed"') < form.indexOf('name="private_group_understood"'));
  assert.equal(DASH.test(PRIVATE_TEXT), false);
});

test("a join without the private group checkbox is rejected with a clear message", async () => {
  const db = openHubDb();
  const env = envFor(db);
  const ctx = ctxFor();
  try {
    const form = joinForm();
    form.delete("private_group_understood");
    const posted = await worker.fetch(new Request(APEX + "/join", { method: "POST", body: form }), env, ctx);
    assert.equal(posted.status, 400);
    const message = await posted.text();
    assert.match(message, /private, independent group and is not affiliated with Walton County government/);
    assert.equal(env.sent.length, 0);
    const rows = await db.prepare("SELECT COUNT(*) AS n FROM applications").bind().first();
    assert.equal(rows.n, 0);
    const answers = validateJoinAnswers(sampleJoinFormFields({ private_group_understood: "" }));
    assert.match(answers.error, /Please check the box/);
    const ingest = validateIngest({
      network: "builders",
      name: "Ada",
      email: "ada@example.com",
      submitted_at: new Date().toISOString(),
      source_url: "https://waltonbuildersnetwork.org/join",
      fields: { phone: "555-0100", ...sampleJoinAnswers({ private_group_understood: "" }) },
    });
    assert.equal(ingest.error, "Invalid input");
  } finally {
    await ctx.flush();
    db.close();
  }
});

test("a join with the private group checkbox stores the acknowledgment", async () => {
  const db = openHubDb();
  const env = envFor(db);
  const ctx = ctxFor();
  try {
    const posted = await worker.fetch(new Request(APEX + "/join", { method: "POST", body: joinForm() }), env, ctx);
    assert.equal(posted.status, 303);
    const row = await db.prepare("SELECT fields_json FROM applications WHERE email = 'ada@example.com'").bind().first();
    assert.equal(JSON.parse(row.fields_json).private_group_understood, "Yes");
    const notice = env.sent.map((message) => message && message.raw ? message.raw : String(message || "")).find((raw) => raw.includes("Business Leaders membership application"));
    assert.match(notice, /Private group acknowledgment: Yes/);
  } finally {
    await ctx.flush();
    db.close();
  }
});
