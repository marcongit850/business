import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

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

test("the tourism hero seal is served as an image from hub assets", async () => {
  const path = "/hub-assets/assets/networks/walton-county-tourism-network-logo.webp";
  const response = await worker.fetch(new Request(`https://waltontourism.org${path}`));
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") || "", /image\/webp/);
  const bytes = new Uint8Array(await response.arrayBuffer());
  assert.ok(bytes.length > 32);
  assert.equal(String.fromCharCode(...bytes.slice(0, 4)), "RIFF");

  const missing = await worker.fetch(new Request("https://waltontourism.org/assets/networks/walton-county-tourism-network-logo.webp"));
  assert.equal(missing.status, 404);
});
