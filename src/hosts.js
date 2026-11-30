// Host and origin helpers for the shared hub Worker.
// Tourism login and hub live on the tourism host. Business and Builders
// hubs stay on the Business Leaders host until those sites are split later.
// TOURISM_HOST and BUSINESS_HOST add extra hostnames (preview workers.dev
// URLs). REDIRECT_TOURISM_DOMAIN=1 turns on redirects from the Leaders
// host to the tourism host. Leave that flag off until go-live.

import { NETWORK_IDS, networkById, networkId } from "./networks.js";

export const HUB_ASSET_PREFIX = "/hub-assets";

export const DEFAULT_HUB_ORIGINS = {
  business: "https://waltonleaders.org",
  builders: "https://waltonleaders.org",
  tourism: "https://waltontourism.org",
};

const DEFAULT_HOSTS = {
  business: ["waltonleaders.org", "www.waltonleaders.org"],
  builders: ["waltonbuildersnetwork.org", "www.waltonbuildersnetwork.org"],
  tourism: ["waltontourism.org", "www.waltontourism.org"],
};

export function parseHostList(value) {
  return String(value || "")
    .split(",")
    .map((item) => item.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, ""))
    .filter(Boolean);
}

function extraHosts(env, network) {
  if (network === "tourism") return parseHostList(env?.TOURISM_HOST);
  if (network === "business" || network === "builders") return parseHostList(env?.BUSINESS_HOST);
  return [];
}

export function hostList(env, network) {
  const id = networkId(network);
  if (!id) return [];
  const seen = new Set();
  const list = [];
  for (const host of [...DEFAULT_HOSTS[id], ...extraHosts(env, id)]) {
    if (!seen.has(host)) {
      seen.add(host);
      list.push(host);
    }
  }
  return list;
}

export function isTourismHost(hostname, env) {
  const host = String(hostname || "").toLowerCase();
  return hostList(env, "tourism").includes(host);
}

export function isBusinessHost(hostname, env) {
  const host = String(hostname || "").toLowerCase();
  return hostList(env, "business").includes(host);
}

export function pinnedNetwork(hostname, env) {
  return isTourismHost(hostname, env) ? "tourism" : "";
}

export function requestHost(request) {
  try {
    return new URL(request.url).hostname.toLowerCase();
  } catch {
    return "";
  }
}

export function requestPinnedNetwork(request, env) {
  return pinnedNetwork(requestHost(request), env);
}

export function canonicalHost(host) {
  const name = String(host || "").toLowerCase();
  if (name === "www.waltonleaders.org") return "waltonleaders.org";
  if (name === "www.waltontourism.org") return "waltontourism.org";
  if (name === "www.waltonbuildersnetwork.org") return "waltonbuildersnetwork.org";
  return name;
}

export function networkOrigin(network, env) {
  const id = networkId(network) || "business";
  const extra = extraHosts(env, id);
  if (extra[0]) return `https://${canonicalHost(extra[0])}`;
  return DEFAULT_HUB_ORIGINS[id] || DEFAULT_HUB_ORIGINS.business;
}

export function publicOrigin(request, env) {
  const url = new URL(request.url);
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host === "127.0.0.1" || host === "[::1]") return url.origin;
  if (isTourismHost(host, env)) {
    if (host === "www.waltontourism.org") return "https://waltontourism.org";
    return `https://${host}`;
  }
  if (host === "waltonleaders.org" || host === "www.waltonleaders.org") return "https://waltonleaders.org";
  if (isBusinessHost(host, env)) return `https://${host}`;
  return url.origin;
}

export function allowedReturnOrigins(env) {
  const origins = new Set([
    "https://waltonleaders.org",
    "https://www.waltonleaders.org",
    "https://waltontourism.org",
    "https://www.waltontourism.org",
  ]);
  for (const host of [...parseHostList(env?.TOURISM_HOST), ...parseHostList(env?.BUSINESS_HOST)]) {
    origins.add(`https://${host}`);
  }
  return origins;
}

export function redirectTourismDomain(env) {
  return String(env?.REDIRECT_TOURISM_DOMAIN || "").trim() === "1";
}

export function networkLoginPath(network) {
  const id = networkId(network);
  if (!id) return "/login";
  return id === "tourism" ? "/login" : `/login/${id}`;
}

export function networkLoginHref(network, env, next = "") {
  const id = networkId(network);
  if (!id) return "";
  const url = new URL(networkLoginPath(id), networkOrigin(id, env));
  const extra = String(next || "").trim();
  if (extra.startsWith("/") && !extra.startsWith("//")) url.searchParams.set("next", extra);
  return url.toString();
}

export function networkHubHref(network, env, suffix = "") {
  const id = networkId(network);
  if (!id) return "";
  const rest = String(suffix || "");
  return `${networkOrigin(id, env)}/hub/${id}${rest}`;
}

export function tourismDomainRedirect(url, env) {
  if (!redirectTourismDomain(env)) return "";
  if (isTourismHost(url.hostname, env)) return "";
  const path = url.pathname || "";
  const login = path === "/login/tourism" || ((path === "/login" || path === "/login.html") && url.searchParams.get("network") === "tourism");
  const hub = path === "/hub/tourism" || path.startsWith("/hub/tourism/");
  if (!login && !hub) return "";
  const dest = new URL(networkOrigin("tourism", env));
  dest.pathname = login ? "/login" : path;
  dest.search = url.search;
  if (login) dest.searchParams.delete("network");
  return dest.toString();
}

export function hubAsset(path) {
  const clean = String(path || "");
  if (!clean.startsWith("/") || clean.startsWith("//") || clean.includes("..")) return HUB_ASSET_PREFIX;
  return `${HUB_ASSET_PREFIX}${clean}`;
}

export function alsoMembershipLinks(also, env) {
  return NETWORK_IDS.filter((id) => (also || []).includes(id)).map((id) => {
    const brand = networkById(id);
    return {
      id,
      name: brand?.name || id,
      href: networkLoginHref(id, env),
    };
  });
}

export function rewriteCssAssetUrls(css) {
  return String(css || "").replace(/url\(\s*(['"]?)(\/(?:fonts|assets)[^'")\s]*)\1\s*\)/g, (match, quote, path) => (
    `url(${quote}${HUB_ASSET_PREFIX}${path}${quote})`
  ));
}

export function isAllowedReturnPath(path) {
  return path === "/admin" || path === "/hub" || path.startsWith("/admin/") || path.startsWith("/hub/");
}
