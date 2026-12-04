import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { hubFaviconAsset, hubIconPath, networkFromNext } from "../src/hub-favicons.js";
import { renderApplications, renderLogin, renderNetworkHub } from "../src/hub-pages.js";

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

const session = { email: "ada@example.com", csrf: "csrf" };

function iconHref(html) {
  const match = html.match(/<link rel="icon" href="([^"]+)" type="image\/png">/);
  assert.ok(match, "missing favicon link");
  return match[1];
}

test("member hubs and login use the network favicon", () => {
  const hub = { session, admin: false, top: [], resources: [], stories: [] };
  assert.equal(iconHref(renderNetworkHub({ ...hub, network: "business" })), "/hub-assets/favicon.png");
  assert.equal(iconHref(renderNetworkHub({ ...hub, network: "builders" })), "/hub-assets/favicon-builders.png");
  assert.equal(iconHref(renderNetworkHub({ ...hub, network: "tourism" })), "/hub-assets/favicon-tourism.png");
  assert.equal(iconHref(renderLogin({ network: "builders" })), "/hub-assets/favicon-builders.png");
  assert.equal(iconHref(renderLogin({ network: "tourism" })), "/hub-assets/favicon-tourism.png");
  assert.equal(iconHref(renderLogin({ network: "business", next: "/hub/tourism" })), "/hub-assets/favicon.png");
  assert.equal(iconHref(renderLogin({ next: "/hub/builders/profile" })), "/hub-assets/favicon-builders.png");
  assert.equal(iconHref(renderLogin({ next: "/hub/tourism" })), "/hub-assets/favicon-tourism.png");
  assert.equal(iconHref(renderLogin({ next: "https://waltontourism.org/hub/tourism/issues" })), "/hub-assets/favicon-tourism.png");
  assert.equal(iconHref(renderLogin({ next: "/admin" })), "/hub-assets/favicon.png");
  assert.equal(iconHref(renderLogin({})), "/hub-assets/favicon.png");
  assert.equal(iconHref(renderApplications({ session, rows: [], status: "" })), "/hub-assets/favicon.png");
});

test("a next URL identifies a hub network and nothing else", () => {
  assert.equal(networkFromNext("/hub/builders"), "builders");
  assert.equal(networkFromNext("/hub/builders/issues"), "builders");
  assert.equal(networkFromNext("/hub/business"), "business");
  assert.equal(networkFromNext("https://waltonleaders.org/hub/tourism?sent=1"), "tourism");
  assert.equal(networkFromNext("/hub"), "");
  assert.equal(networkFromNext("/hub/"), "");
  assert.equal(networkFromNext("/admin"), "");
  assert.equal(networkFromNext("/hub/staff"), "");
  assert.equal(networkFromNext(""), "");
  assert.equal(hubIconPath({ next: "/hub/builders" }), "/favicon-builders.png");
  assert.equal(hubIconPath({ network: "tourism", next: "/hub/builders" }), "/favicon-tourism.png");
  assert.equal(hubIconPath({}), "/favicon.png");
});

test("hub favicon bytes match the committed pngs and stay off the public site", async () => {
  for (const [path, file] of [
    ["/favicon-builders.png", "favicon-builders.png"],
    ["/favicon-tourism.png", "favicon-tourism.png"],
  ]) {
    const asset = hubFaviconAsset(path);
    const bytes = readFileSync(new URL(`../assets/hub-favicons/${file}`, import.meta.url));
    assert.equal(asset.type, "image/png");
    assert.equal(Buffer.compare(Buffer.from(asset.bytes), bytes), 0, path);
    assert.equal(bytes[0], 0x89);
    assert.equal(bytes.readUInt32BE(16), 192);
    assert.equal(bytes.readUInt32BE(20), 192);
    const response = await worker.fetch(new Request(`https://waltonleaders.org/hub-assets${path}`));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-type"), "image/png");
    assert.equal(response.headers.get("cache-control"), "public, max-age=86400");
    const body = Buffer.from(await response.arrayBuffer());
    assert.equal(Buffer.compare(body, bytes), 0);
    const head = await worker.fetch(new Request(`https://waltontourism.org/hub-assets${path}`, { method: "HEAD" }));
    assert.equal(head.status, 200);
    assert.equal(head.headers.get("content-type"), "image/png");
    assert.equal((await head.arrayBuffer()).byteLength, 0);
  }
  assert.equal(hubFaviconAsset("/favicon.png"), null);
  for (const path of ["/", "/join"]) {
    const page = await worker.fetch(new Request(`https://waltonleaders.org${path}`));
    const html = await page.text();
    assert.match(html, /<link rel="icon" href="\/favicon.png" type="image\/png">/);
    assert.equal(html.includes("favicon-builders.png"), false, path);
    assert.equal(html.includes("favicon-tourism.png"), false, path);
  }
});
