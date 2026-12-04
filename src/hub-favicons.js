// Tab icon for the member hub and its login pages.
// Business Leaders keeps /favicon.png, the current public icon, served
// through /hub-assets. Builders and Tourism use their own marks.
// Public marketing pages are not changed here.

import { networkId } from "./networks.js";
import { HUB_FAVICON_FILES } from "./hub-favicon-files.js";

export function hubFaviconPath(network) {
  const id = networkId(network);
  if (id === "builders") return "/favicon-builders.png";
  if (id === "tourism") return "/favicon-tourism.png";
  return "/favicon.png";
}

export function networkFromNext(next) {
  const raw = String(next ?? "").trim();
  if (!raw || raw.length > 500) return "";
  let path = "";
  try {
    path = new URL(raw, "https://waltonleaders.org").pathname;
  } catch {
    return "";
  }
  const match = /^\/hub\/(business|builders|tourism)(?:\/|$)/.exec(path);
  return match ? match[1] : "";
}

export function hubIconPath({ network = "", next = "" } = {}) {
  return hubFaviconPath(networkId(network) || networkFromNext(next));
}

function decodeIcon(encoded) {
  const binary = atob(encoded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function hubFaviconAsset(pathname) {
  const encoded = HUB_FAVICON_FILES[pathname];
  if (!encoded) return null;
  return { type: "image/png", bytes: decodeIcon(encoded) };
}
