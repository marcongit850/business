import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import {
  renderWhyArticleBody,
  renderWhyWeExistPage,
  WHY_CANONICAL,
  WHY_CTA_BUTTON,
  WHY_CTA_HEADING,
  WHY_CTA_TAGLINE,
  WHY_DESCRIPTION,
  WHY_DOCUMENT_TITLE,
  WHY_TITLE,
} from "../src/why-we-exist.js";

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

const source = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const CSP =
  "default-src 'none'; script-src 'self' 'unsafe-inline' https://*.googletagmanager.com https://*.google-analytics.com https://connect.facebook.net; img-src 'self' https://*.google-analytics.com https://*.googletagmanager.com https://www.facebook.com; style-src 'self' 'unsafe-inline'; font-src 'self'; connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://www.facebook.com https://connect.facebook.net; manifest-src 'self'; worker-src 'self'; form-action 'self'; base-uri 'none'";

function extract(name) {
  const marker = `const ${name} = `;
  const start = source.indexOf(marker);
  assert.notEqual(start, -1, name);
  const jsonStart = start + marker.length;
  let i = jsonStart + 1;
  while (i < source.length) {
    if (source[i] === "\\") {
      i += 2;
      continue;
    }
    if (source[i] === '"') break;
    i += 1;
  }
  return JSON.parse(source.slice(jsonStart, i + 1));
}

function sliceBetween(html, startMark, endMark) {
  const start = html.indexOf(startMark);
  assert.notEqual(start, -1, startMark);
  const end = html.indexOf(endMark, start);
  assert.notEqual(end, -1, endMark);
  return html.slice(start, end);
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function textOf(html) {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

const HOME = extract("HOME");
const JOIN = extract("JOIN");
const page = renderWhyWeExistPage(JOIN);
const article = renderWhyArticleBody();

const HOME_PARAGRAPHS = [
  "Every day, thousands of business owners throughout Walton County get up and go to work. They employ people, serve customers, pay taxes, support local charities, and contribute to the community we all call home.",
  "Meanwhile, local government is making decisions that can directly affect their livelihoods.",
  "And by the time they find out, it may be too late to do anything about it.",
];

test("homepage places Our Why after the hero and before Our Shared Purpose", () => {
  const hero = HOME.indexOf('class="container hero"');
  const section = HOME.indexOf('<section class="why-exist" id="our-why" aria-labelledby="why-exist-heading">');
  const purpose = HOME.indexOf('<section class="purpose" id="about">');
  assert.ok(hero < section && section < purpose);
  assert.equal(HOME.indexOf('class="why-exist"'), HOME.lastIndexOf('class="why-exist"'));
  const block = sliceBetween(HOME, '<section class="why-exist"', '<section class="purpose"');
  assert.equal(block.includes('class="eyebrow">OUR WHY</p>'), true);
  assert.match(block, /<h2 id="why-exist-heading">Because running a business is hard enough without having to constantly watch what local government is doing\.<\/h2>/);
  assert.deepEqual(
    [...block.matchAll(/<p(?: class="[^"]*")?>([\s\S]*?)<\/p>/g)]
      .map((match) => match[1].replace(/<[^>]+>/g, "").replace(/&#39;/g, "'"))
      .filter((item) => item !== "OUR WHY"),
    HOME_PARAGRAPHS,
  );
  assert.match(block, /<a class="button" href="\/our-why">Read Our Why <span aria-hidden="true">→<\/span><\/a>/);
  assert.equal(/[—–]/.test(block), false);
});

test("our why is a public article with the site chrome, meta tags, and exact copy", () => {
  assert.equal(page.includes("<header"), true);
  assert.equal(page.includes("<footer"), true);
  assert.equal(sliceBetween(page, "<header", "</header>"), sliceBetween(JOIN, "<header", "</header>"));
  assert.match(page, /<a class="skip-link" href="#our-why">/);
  assert.match(page, /<title>Our Why · Walton County Business Leaders<\/title>/);
  assert.match(page, new RegExp(`<meta name="description" content="${escapeRegExp(WHY_DESCRIPTION.replace(/'/g, "&#39;"))}">`));
  assert.match(page, /<meta name="robots" content="index, follow">/);
  assert.match(page, /<link rel="canonical" href="https:\/\/waltonleaders\.org\/our-why">/);
  assert.match(page, /<meta property="og:title" content="Our Why · Walton County Business Leaders">/);
  assert.match(page, /<meta property="og:url" content="https:\/\/waltonleaders\.org\/our-why">/);
  assert.match(page, /<meta name="twitter:title" content="Our Why · Walton County Business Leaders">/);
  assert.equal(page.split("<h1>").length - 1, 1);
  assert.match(page, new RegExp(`<h1>${escapeRegExp(WHY_TITLE.replace(/'/g, "&#39;"))}</h1>`));
  assert.match(article, /<h2>Who&#39;s Looking Out for Your Business\?<\/h2>/);
  assert.match(article, /<p class="pull-quote"><strong>And by the time they find out, it may be too late to do anything about it\.<\/strong><\/p>/);
  assert.match(article, /<p class="pull-quote"><strong>We believe they deserve a voice, too\.<\/strong><\/p>/);
  assert.match(article, /<p class="pull-quote"><strong>We LOVE Walton County\.<\/strong><\/p>/);
  assert.match(page, new RegExp(`<h2>${WHY_CTA_HEADING}</h2>`));
  assert.match(page, new RegExp(`<p class="cta-tagline"><strong>${escapeRegExp(WHY_CTA_TAGLINE)}</strong></p>`));
  assert.match(page, new RegExp(`<a class="button" href="/join">${WHY_CTA_BUTTON}</a>`));
  assert.equal(page.includes("www.waltonleaders.org"), false);
  assert.equal(article.includes("www.waltonleaders.org"), false);
  assert.equal(page.includes("waltoncountybusinessleaders.org"), false);
  assert.equal(page.includes("fbq"), false);
  assert.ok(page.includes("G-SFZ02T5TXS"));
  assert.equal(/[—–]/.test(page), false);
  assert.equal(WHY_CANONICAL, "https://waltonleaders.org/our-why");
  assert.equal(WHY_DOCUMENT_TITLE, "Our Why · Walton County Business Leaders");
  assert.ok(textOf(article).includes("Who's Looking Out for Your Business?"));
  assert.ok(textOf(page).includes("GET INVOLVED"));
  assert.ok(textOf(page).includes("Your business. Your community. Your voice."));
});

test("article rendering escapes html", () => {
  const html = renderWhyArticleBody('See <script>alert(1)</script> & "quotes"\n');
  assert.equal(html.includes("<script>"), false);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(html, /&amp;/);
  assert.match(html, /&quot;quotes&quot;/);
});

test("the public route, sitemap, and content security policy include the article without new hosts", async () => {
  assert.match(source, /if \(path === "\/our-why" \|\| path === "\/our-why\.html"\) return html\(request\.method === "HEAD" \? null : WHY_WE_EXIST\);/);
  assert.match(source, /if \(path === "\/why-we-exist" \|\| path === "\/why-we-exist\.html"\) \{/);
  assert.equal(source.split("Content-Security-Policy").length - 1, 1);
  assert.ok(source.includes(`"Content-Security-Policy": "${CSP}"`));

  const response = await worker.fetch(new Request("https://waltonleaders.org/our-why"));
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /text\/html/);
  assert.equal(response.headers.get("content-security-policy"), CSP);
  const html = await response.text();
  assert.match(html, /<h1>Because running a business is hard enough without having to constantly watch what local government is doing\.<\/h1>/);
  assert.match(html, /href="\/"/);
  assert.match(html, /waltonleaders\.org/);
  assert.match(html, /<a class="button" href="\/join">Join Walton County Business Leaders<\/a>/);

  const head = await worker.fetch(new Request("https://waltonleaders.org/our-why", { method: "HEAD" }));
  assert.equal(head.status, 200);
  assert.equal(await head.text(), "");
  assert.equal(head.headers.get("content-security-policy"), CSP);

  const slash = await worker.fetch(new Request("https://waltonleaders.org/our-why/"));
  assert.equal(slash.status, 301);
  assert.equal(slash.headers.get("location"), "https://waltonleaders.org/our-why");

  const legacy = await worker.fetch(new Request("https://waltonleaders.org/why-we-exist"));
  assert.equal(legacy.status, 301);
  assert.equal(legacy.headers.get("location"), "https://waltonleaders.org/our-why");

  const legacyHtml = await worker.fetch(new Request("https://waltonleaders.org/why-we-exist.html"));
  assert.equal(legacyHtml.status, 301);
  assert.equal(legacyHtml.headers.get("location"), "https://waltonleaders.org/our-why");

  const sitemap = await worker.fetch(new Request("https://waltonleaders.org/sitemap.xml"));
  assert.equal(sitemap.status, 200);
  const xml = await sitemap.text();
  assert.match(xml, /<loc>https:\/\/waltonleaders\.org\/our-why<\/loc>/);
  assert.equal(xml.includes("/why-we-exist"), false);
  assert.match(xml, /<loc>https:\/\/waltonleaders\.org\/<\/loc>/);
  assert.match(xml, /<loc>https:\/\/waltonleaders\.org\/join<\/loc>/);

  const home = await worker.fetch(new Request("https://waltonleaders.org/"));
  assert.equal(home.status, 200);
  const homeHtml = await home.text();
  assert.match(homeHtml, /href="\/our-why">Our Why<\/a>/);
  const section = homeHtml.indexOf('id="our-why"');
  const purpose = homeHtml.indexOf('class="purpose"');
  assert.ok(section > -1 && section < purpose);
});

test("loopback http is served without a https redirect", async () => {
  const response = await worker.fetch(new Request("http://127.0.0.1/our-why"));
  assert.equal(response.status, 200);
  assert.equal(await response.text().then((html) => html.includes("Our Why")), true);
});

test("non-loopback http still redirects to https", async () => {
  const response = await worker.fetch(new Request("http://waltonleaders.org/our-why"));
  assert.equal(response.status, 301);
  assert.equal(response.headers.get("Location"), "https://waltonleaders.org/our-why");
});
