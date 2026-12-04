import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { RESOURCES, renderResourcesArticle, withResourcesNav } from "../src/resources.js";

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

function textOf(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<style[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

test("resources copy stays plain and uses official county links only", () => {
  const html = renderResourcesArticle(RESOURCES);
  const text = textOf(html);
  assert.equal(/[\u2013\u2014]/.test(html), false);
  assert.equal(/Gulf of Mexico/i.test(text), false);
  assert.equal(/howtheyspendmytaxes/i.test(text), false);
  assert.match(text, /Dan Curry/);
  assert.match(text, /dan\.curry@mywaltonfl\.gov/);
  assert.match(html, /class="copy-box"/);
  assert.match(html, /Dan Curry &lt;dan\.curry@mywaltonfl\.gov&gt;,\nWarren Whitaker &lt;w\.whitaker@mywaltonfl\.gov&gt;,\nJim Bagby &lt;jim\.bagby@mywaltonfl\.gov&gt;,\nTony Anderson &lt;tony\.anderson@mywaltonfl\.gov&gt;/);
  assert.equal(html.includes("Brad Drake"), false);
  assert.match(text, /\(850\) 835-4860/);
  assert.match(text, /Warren Whitaker/);
  assert.match(text, /Jim Bagby/);
  assert.match(text, /Tony Anderson/);
  assert.equal(/Brad Drake|Drake@/i.test(text), false);
  assert.equal(text.includes("District 3 office"), false);
  assert.equal(text.includes("(850) 892-8474"), false);
  assert.equal(/People the county lists/i.test(text), false);
  assert.match(text, /Members/);
  assert.equal(text.includes("Coming later"), false);
  assert.equal(html.includes('href="#coming-later"'), false);
  assert.equal(html.includes('id="coming-later"'), false);
  assert.equal(text.includes("HOA documents"), false);
  assert.equal(text.includes("County staff contacts"), false);
  assert.match(text, /Meetings and agendas/);
  assert.match(text, /County budget/);
  assert.match(text, /County commissioners/);
  assert.match(text, /Boards and committees/);
  assert.equal(text.includes("Checked against"), false);
  assert.match(text, /Board of County Commissioners/);
  assert.match(text, /Planning Commission/);
  assert.equal(text.includes("BCC Public Workshop"), false);
  assert.equal(text.includes("Special Meeting for Executive Session"), false);
  assert.equal(html.includes("MeetingInformation.aspx?type=41"), false);
  assert.equal(html.includes("MeetingInformation.aspx?type=52"), false);
  assert.equal(text.includes("fewer than three commissioners"), false);
  assert.equal(text.includes("286.011(8)"), false);
  assert.match(html, /https:\/\/walton\.civicweb\.net\/Portal\//);
  assert.match(html, /https:\/\/www\.mywaltonfl\.gov\/260\/Budget-Publications/);
  assert.match(html, /https:\/\/walton\.civicweb\.net\/Portal\/MeetingTypeList\.aspx/);
  assert.match(text, /Zoning Board of Adjustments/);
  assert.equal(text.includes("Zoning Variance Board"), false);
  assert.equal(text.includes("Technical Review Board"), false);
  assert.match(text, /Stephen Schoen/);
  assert.match(text, /Commissioner Appointment - District 3/);
  assert.match(text, /Shae Townsend/);
  assert.equal(text.includes("Thomas Dingledy"), false);
  assert.equal(text.includes("Second county list"), false);
  assert.match(text, /Latilda Hughes/);
  assert.equal(text.includes("John Doe"), false);
  assert.equal(RESOURCES.commissioners.people.length, 4);
});

test("the public resources page and nav stay on this site", async () => {
  const home = await worker.fetch(new Request("https://waltonleaders.org/"));
  const homeHtml = await home.text();
  assert.match(homeHtml, /href="\/resources">Resources<\/a>/);
  assert.match(homeHtml, /id="public-nav-gap"/);
  assert.match(homeHtml, /@media \(min-width: 801px\) \{\s*\.nav \{ width: auto; justify-content: flex-end; gap: 28px; \}/);
  assert.match(homeHtml, /@media \(min-width: 1120px\) \{\s*\.nav \{ gap: 34px; \}/);
  assert.match(homeHtml, /href="\/our-why">Our Why<\/a>/);
  assert.match(homeHtml, /href="#issues">Issues<\/a>/);

  const page = await worker.fetch(new Request("https://waltonleaders.org/resources"));
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.match(html, /<title>Resources · Walton County Business Leaders<\/title>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/waltonleaders\.org\/resources">/);
  assert.match(html, /href="\/resources">Resources<\/a>/);
  assert.match(html, /id="meetings"/);
  assert.match(html, /id="budget"/);
  assert.match(html, /id="commissioners"/);
  assert.match(html, /id="boards"/);
  assert.equal(html.includes('id="coming-later"'), false);
  assert.equal(html.includes("Coming later"), false);
  assert.equal(html.includes("waltonbuildersnetwork.org/resources"), false);
  assert.equal(html.includes("waltontourism.org/resources"), false);

  const json = await worker.fetch(new Request("https://waltonleaders.org/resources.json"));
  assert.equal(json.status, 200);
  assert.match(json.headers.get("content-type"), /application\/json/);
  const data = await json.json();
  assert.equal(data.kind, "walton-county-resources");
  assert.equal(data.commissioners.people.length, 4);

  const tourism = await worker.fetch(new Request("https://waltontourism.org/resources"));
  assert.equal(tourism.status, 404);

  const sitemap = await worker.fetch(new Request("https://waltonleaders.org/sitemap.xml"));
  assert.match(await sitemap.text(), /<loc>https:\/\/waltonleaders\.org\/resources<\/loc>/);
});

test("resources nav does not replace the other header links", () => {
  const sample = '<a href="#about">About</a><a href="/our-why">Our Why</a><a href="#issues">Issues</a><a href="/login/business">Login</a>';
  const next = withResourcesNav(sample);
  assert.match(next, /href="#issues">Issues<\/a>\s*<a href="\/resources">Resources<\/a>/);
  assert.match(next, /href="#about">About<\/a>/);
  assert.match(next, /href="\/our-why">Our Why<\/a>/);
  assert.match(next, /href="\/login\/business">Login<\/a>/);
  assert.equal(withResourcesNav(next), next);
});
