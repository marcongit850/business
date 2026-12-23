import { ACTION_COPY, HERO_LINE, HERO_PHOTO, HUB_PRIORITIES, IDEA_COPY, clipText, postPlainText, postsForHub, welcomeExcerpt, welcomeHeading } from "./hub-copy.js";
import { HUB_HOME_CSS } from "./hub-home-css.js";
import { HUB_HOME_SCRIPT } from "./hub-home-script.js";
import { emailHref, facebookHref, inviteShare, linkedinHref, smsHref, xHref } from "./hub-share.js";
import { actionEarnText, emptyPoints, POINT_VALUES, POINTS_EARN, pointsBreakdown } from "./points.js";
import { IDEA_BODY_LIMIT, ideaStatusLabel } from "./ideas.js";
import { ISSUE_STATUSES, issueStatusLabel } from "./issues.js";
import { BOARD_LINE_LIMIT, BOARD_LINE_PLACEHOLDER, BOARD_LINK_LABEL_LIMIT, BOARD_LINK_SLOTS, BOARD_POSITIONS, BOARD_STATUSES, BOARD_SUMMARY_LIMIT, BOARD_TITLE, BOARD_TITLE_LIMIT, COMMENT_LIMIT, DEFAULT_OPPOSE_LABEL, DEFAULT_SUPPORT_LABEL, FORMAL_SHARE, INVOLVED_SHARE, RESULTS_VOTE_FLOOR, VOTE_LABEL_LIMIT, boardEnabled, boardLinkDraft, boardPositionLabel, closeDateLabel } from "./issue-board.js";
import { NETWORK_IDS, networkById, networkList } from "./networks.js";
import { PWA_SHORT_NAMES, pwaAppleTouchPath, pwaManifestPath } from "./pwa.js";
import { escapeHtml, externalUrl, formatLoginWhen, formatWhen, isEmail, networkLabel, phoneDisplay, phoneHref, renderMarkdown, safeUrl } from "./text.js";
import { JOIN_ANSWER_KEYS, JOIN_ANSWER_LABELS } from "./join-questions.js";
import { hubIconPath } from "./hub-favicons.js";
import { alsoMembershipLinks, hubAsset, networkLoginHref, redirectTourismDomain } from "./hosts.js";

const CSS = `
.hub-main { padding: 42px 0 88px; }
.hub-main h1 { font-size: clamp(36px, 6vw, 56px); line-height: 1; margin: 8px 0 14px; }
.lede { max-width: 680px; margin-bottom: 22px; }
.hub-nav { margin-left: auto; display: flex; flex-wrap: wrap; gap: 14px 18px; align-items: center; padding: 12px 0; }
.hub-nav form { margin: 0; }
.hub-nav .button, .row-actions .button, .filters .button { padding: 10px 14px; }
.button.secondary { background: transparent; }
.filters, .row-actions { display: flex; flex-wrap: wrap; gap: 12px; align-items: end; margin: 8px 0 22px; }
.filters label, .stack label { display: grid; gap: 6px; font-size: 13px; font-weight: 600; letter-spacing: 0.04em; }
.stack { display: grid; gap: 16px; max-width: 760px; }
.stack input, .stack textarea, .stack select, .filters select, .filters input {
  width: 100%; border: 1px solid var(--line); background: #fff; color: var(--navy);
  font: inherit; font-size: 16px; padding: 12px 14px;
}
.filters .name-search { flex: 1 1 240px; max-width: 420px; font-size: 18px; font-weight: 700; letter-spacing: 0; }
.filters .name-search input { font-size: 18px; min-height: 48px; }
.filters:has(.name-search) .button { min-height: 48px; font-size: 18px; }
.list-pager { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 16px; margin: 18px 0 4px; }
.list-pager-status { margin: 0; font-size: 18px; font-weight: 700; letter-spacing: 0; }
.list-pager .button, .list-pager .list-pager-off {
  display: inline-flex; align-items: center; justify-content: center; box-sizing: border-box;
  min-height: 48px; min-width: 128px; padding: 12px 18px;
  font-size: 18px; font-weight: 700; letter-spacing: 0; text-transform: none; text-decoration: none;
}
.list-pager .list-pager-off { opacity: 0.45; }
.stack textarea { min-height: 140px; resize: vertical; }
.stack textarea.board-description { min-height: 280px; }
.board-link-row { display: grid; gap: 10px; margin: 0 0 12px; }
.board-link-row:last-child { margin-bottom: 0; }
@media (min-width: 800px) {
  .board-link-row { grid-template-columns: 0.8fr 1.2fr; align-items: end; }
}
.stack .board-file-picks { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
.stack .board-file-picks label { display: flex; gap: 8px; align-items: center; font-size: 16px; font-weight: 700; letter-spacing: 0; text-transform: none; }
.stack .board-file-picks input { width: auto; }
.stack .board-network-picks { display: grid; gap: 8px; }
.stack .board-network-picks label { display: flex; gap: 8px; align-items: center; font-size: 16px; font-weight: 700; letter-spacing: 0; text-transform: none; }
.stack .board-network-picks input { width: auto; }
.hub-table { width: 100%; border-collapse: collapse; background: #fff; }
.hub-table th, .hub-table td { text-align: left; padding: 12px 10px; border-bottom: 1px solid var(--line); vertical-align: top; }
.hub-table th { font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; }
.hub-table .col-label { display: none; }
.card { background: #fff; border: 1px solid var(--line); padding: 18px; margin: 0 0 16px; }
.card h2, .card h3 { font-size: 32px; line-height: 1.1; margin-bottom: 8px; }
.meta { color: var(--navy); font-size: 14px; letter-spacing: 0.03em; }
.pill { display: inline-block; border: 1px solid var(--gold); padding: 2px 8px; font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; margin-right: 6px; }
.pill-pending { background: rgba(208, 160, 64, 0.16); }
.pill-approved { background: var(--navy); color: var(--cream); border-color: var(--navy); }
.pill-denied { border-color: rgba(0, 24, 64, 0.25); color: rgba(0, 24, 64, 0.72); }
.notice { border: 1px solid rgba(208, 160, 64, 0.7); background: #fff; padding: 12px 14px; margin: 0 0 18px; }
.prose p, .prose ul, .prose ol, .prose blockquote { margin: 0 0 14px; }
.prose ul, .prose ol { padding-left: 1.2em; }
.prose a, .text-link { text-decoration: underline; text-underline-offset: 3px; }
.prose p.fine-print, .post-card .prose p.fine-print, .post-read .prose p.fine-print {
  font-size: 12px;
  line-height: 1.45;
  font-weight: 400;
  color: #4a5563;
}
.prose p.fine-print a { color: inherit; }
.thumb { width: min(100%, 720px); height: auto; margin: 0 0 16px; }
.grid-2 { display: grid; gap: 18px; }
.preview-banner { background: var(--navy); color: var(--cream); padding: 10px 0; font-size: 14px; }
.field-row { display: grid; gap: 8px; grid-template-columns: 1fr; padding-bottom: 12px; border-bottom: 1px solid var(--line); }
.app-summary { margin: 0 0 18px; }
.app-summary .meta, .app-pills { margin: 0 0 8px; }
.decision-card h2 { font-size: 28px; }
.decision-card .row-actions { margin: 0; }
.response-grid { display: grid; grid-template-columns: 1fr; gap: 0 28px; margin: 0; }
.response-item { min-width: 0; padding: 14px 0; border-bottom: 1px solid var(--line); }
.response-item dt { margin: 0 0 4px; font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--navy); }
.response-item dd { margin: 0; font-size: 17px; line-height: 1.45; white-space: pre-wrap; overflow-wrap: anywhere; }
.response-empty { color: rgba(0, 24, 64, 0.48); font-style: italic; }
.note-list { list-style: none; margin: 0 0 16px; padding: 0; display: grid; gap: 10px; }
.note { background: #fff; border: 1px solid var(--line); border-left: 3px solid var(--gold); padding: 12px 14px; }
.note-body { margin: 6px 0 0; white-space: pre-wrap; line-height: 1.5; overflow-wrap: anywhere; }
.note-heading { margin: 8px 0; font-size: 13px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; }
.site-header { border-top: 4px solid var(--accent, var(--gold)); }
.brand img.seal { border-radius: 50%; object-fit: cover; }
.brand img.tile { border-radius: 0; object-fit: contain; background: #001840; }
.login-choices { display: grid; gap: 12px; max-width: 640px; }
.login-choice { display: flex; align-items: center; gap: 14px; background: #fff; border: 1px solid var(--line); padding: 14px 16px; }
.login-choice img { width: 42px; height: 42px; object-fit: contain; flex: none; }
.login-choice img.seal { border-radius: 50%; object-fit: cover; }
.login-choice img.tile { background: #001840; }
.check-list { display: grid; gap: 10px; margin: 0 0 16px; border: 0; padding: 0; }
.check-list legend { font-size: 13px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; margin-bottom: 4px; }
.check-list label { display: flex; gap: 10px; align-items: flex-start; font-size: 16px; font-weight: 500; letter-spacing: 0; }
.check-list input { width: auto; margin-top: 4px; }
.decision-card .row-actions { display: block; }
.decision-card form { margin: 0 0 12px; }
.decision-card form .button { margin-top: 4px; }
.hub-foot { margin-top: 48px; padding-top: 16px; border-top: 1px solid var(--line); font-size: 14px; }
.hub-foot p { margin: 0 0 8px; }
.hub-foot a { text-decoration: underline; text-underline-offset: 3px; }
.hub-links { display: flex; flex-wrap: wrap; gap: 8px 18px; }
.also-member { color: rgba(0, 24, 64, 0.72); }
.login-notice { margin: 0 0 18px; }
.member-view.hub-main { padding: 18px 0 40px; }
.member-view h1 { margin: 0 0 6px; }
.member-view h2 { margin: 12px 0 6px; font-size: 28px; line-height: 1.1; }
.member-view .notice { margin: 0 0 10px; }
.member-view .card { padding: 8px 12px; margin: 0 0 8px; }
.member-view .stack { gap: 10px; }
.member-view .note-list { margin: 0 0 10px; }
.member-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; margin: 0 0 8px; }
.member-contact { display: flex; flex-wrap: wrap; gap: 4px 14px; margin: 0; font-size: 15px; line-height: 1.4; }
.member-tags { display: flex; flex-wrap: wrap; gap: 4px; margin: 0; }
.member-tags .pill { margin: 0; }
.member-actions { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 4px; }
.member-actions .button { padding: 8px 12px; }
.member-view .button.danger { background: #9b2335; color: #fff; border-color: #9b2335; }
.member-view .button.danger:hover,
.member-view .button.danger:focus-visible { background: #7d1c2b; color: #fff; }
.kv-grid { display: grid; grid-template-columns: 1fr; gap: 0; margin: 0; }
.kv-row { display: grid; grid-template-columns: 1fr; gap: 2px; padding: 5px 0; border-bottom: 1px solid var(--line); }
.kv-grid .kv-row:last-child { border-bottom: 0; }
.member-view dt, .member-view dd { margin: 0; }
.kv-row dt { font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: rgba(0, 24, 64, 0.55); }
.kv-row dd { font-size: 16px; line-height: 1.35; white-space: pre-wrap; overflow-wrap: anywhere; }
.member-missing { margin: 6px 0 0; font-size: 13px; line-height: 1.4; color: rgba(0, 24, 64, 0.55); }
.app-line { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; }
.app-line .meta, .app-line .pill { margin: 0; }
.app-network { font-weight: 700; }
.app-answers { margin-top: 4px; }
.app-answers summary { cursor: pointer; font-size: 13px; font-weight: 700; letter-spacing: 0.04em; }
.member-view details.app-answers:not([open]) > :not(summary) { display: none; }
.app-answers .kv-grid { margin-top: 2px; }
.welcome, .flag-issue, .my-issues { max-width: 760px; }
.welcome {
  background: #fff; border: 1px solid var(--line); border-top: 4px solid var(--accent, var(--gold));
  padding: 20px 18px 6px; margin: 0 0 22px;
}
.welcome h2 { font-size: clamp(28px, 5vw, 40px); line-height: 1.15; margin: 0 0 12px; }
.welcome p { margin: 0 0 14px; font-size: 17px; line-height: 1.55; overflow-wrap: anywhere; }
.flag-issue { margin: 0 0 28px; }
a.flag-button, button.flag-button {
  display: inline-block; max-width: 100%; background: var(--accent, #d0a040); color: #001840;
  border: 1px solid var(--accent, #d0a040); text-decoration: none; font-weight: 700; text-align: center;
}
.flag-note { margin: 10px 0 0; font-size: 15px; line-height: 1.45; }
.my-issues { margin: 0 0 28px; }
.my-issues ul { list-style: none; margin: 0; padding: 0; }
.my-issue {
  display: flex; flex-wrap: wrap; gap: 6px 14px; justify-content: space-between;
  background: #fff; border: 1px solid var(--line); padding: 12px 14px; margin: 0 0 10px;
}
.my-issue-title { font-weight: 700; overflow-wrap: anywhere; }
.issue-body, .idea-text { white-space: pre-wrap; overflow-wrap: anywhere; line-height: 1.5; }
@media (max-width: 800px) {
  .welcome { padding: 16px 14px 2px; }
  .my-issue { display: grid; }
}
@media (min-width: 800px) {
  .grid-2 { grid-template-columns: 1fr 1fr; }
  .field-row { grid-template-columns: 1fr 1.4fr auto; align-items: end; }
  .response-grid { grid-template-columns: 1fr 1fr; }
  .response-wide { grid-column: 1 / -1; }
.response-pre dd { white-space: pre-wrap; }
  .kv-row { grid-template-columns: minmax(148px, 210px) minmax(0, 1fr); column-gap: 16px; align-items: start; }
}
@media (max-width: 800px) {
  body:has(.member-view) .site-header .header-inner { height: auto; min-height: 0; padding: 12px 0; }
  .hub-table thead { display: none; }
  .hub-table .col-label { display: block; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: rgba(0, 24, 64, 0.55); }
  .hub-table, .hub-table tbody, .hub-table tr, .hub-table td { display: block; width: 100%; }
  .hub-table td { border: 0; padding: 4px 0; }
  .hub-table tr { border-bottom: 1px solid var(--line); padding: 12px 0; }
  .site-header .header-inner { flex-direction: column; align-items: flex-start; }
  .hub-nav { width: 100%; margin-left: 0; padding-top: 4px; }
}
.row-select {
  display: inline-flex; align-items: center; gap: 10px; min-width: 44px; min-height: 44px; cursor: pointer;
}
.row-select input { width: 22px; height: 22px; margin: 0; flex: none; }
.clip-label {
  position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden;
  clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0;
}
.select-col { width: 52px; }
.bulk-bar {
  position: sticky; bottom: 0; z-index: 5; margin-top: 12px;
  padding: 12px 0 calc(12px + env(safe-area-inset-bottom));
  background: #f6f3ec; border-top: 1px solid var(--line);
}
.bulk-bar .button { min-height: 44px; padding: 12px 18px; }
.bulk-bar .button:disabled { opacity: 0.55; }
@media (max-width: 800px) {
  .bulk-apply thead { display: block; width: 100%; }
  .bulk-apply thead tr { display: flex; align-items: center; padding: 0; }
  .bulk-apply thead th { display: none; padding: 0; border: 0; }
  .bulk-apply thead th.select-col { display: block; }
  .bulk-apply .select-all-label {
    position: static; width: auto; height: auto; margin: 0; overflow: visible; clip: auto;
    white-space: normal; font-size: 16px; font-weight: 600; letter-spacing: 0; text-transform: none;
  }
}
`;

function alsoLine(also, env) {
  const links = alsoMembershipLinks(also, env).map((item) => `<a href="${escapeHtml(item.href)}">${escapeHtml(item.name)}</a>`);
  if (!links.length) return "";
  const list = links.length === 1 ? links[0] : `${links.slice(0, -1).join(", ")} and ${links[links.length - 1]}`;
  const hint = links.length === 1
    ? "Sign in on that site to open its hub."
    : "Sign in on each site to open that hub.";
  return `<p class="also-member">You also belong to ${list}. ${hint}</p>`;
}

function networkFooter(brand) {
  if (!brand) return "";
  return `<footer class="hub-foot">
    <p class="hub-links"><a href="${escapeHtml(brand.site)}">${escapeHtml(brand.siteLabel)}</a><a href="${escapeHtml(brand.facebook)}" target="_blank" rel="noopener noreferrer">Facebook group</a></p>
  </footer>`;
}

function pwaHead(brand) {
  if (!brand || !PWA_SHORT_NAMES[brand.id]) return "";
  return `<link rel="manifest" href="${pwaManifestPath(brand.id)}">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-title" content="${escapeHtml(PWA_SHORT_NAMES[brand.id])}">
  <link rel="apple-touch-icon" href="${pwaAppleTouchPath(brand.id)}">`;
}

function shell({ title, body, session, admin, network, also, header, mainClass = "", bare = false, env, next = "" }) {
  const brand = network ? networkById(network) : null;
  const mode = header || (brand ? "network" : admin ? "admin" : "plain");
  const adminLinks = admin ? `<a href="/admin">Applications</a><a href="/admin/issues">Flagged issues</a><a href="/admin/ideas">Ideas</a><a href="/admin/members">Members</a><a href="/admin/content">Content</a>` : "";
  const networkAdminLink = admin ? `<a class="admin-link" href="/admin">Admin</a>` : "";
  const logout = session
    ? `<form method="post" action="/logout"><input type="hidden" name="csrf" value="${escapeHtml(session.csrf)}"><button class="button secondary" type="submit">Log out</button></form>`
    : "";
  let links = "";
  let brandHtml = "";
  if (mode === "network" && brand) {
    const href = session ? `/hub/${brand.id}` : brand.site;
    const label = session ? `${brand.name} hub` : `${brand.name} home`;
    brandHtml = `<a class="brand" href="${escapeHtml(href)}" aria-label="${escapeHtml(label)}">
        <img class="${brand.mark}" src="${hubAsset(brand.logo)}" alt="" width="42" height="42">
        <div class="brand-name"><span>${escapeHtml(brand.kicker)}</span>${escapeHtml(brand.title)}</div>
      </a>`;
    const signOut = session
      ? `<form method="post" action="/logout"><input type="hidden" name="csrf" value="${escapeHtml(session.csrf)}"><button class="sign-out" type="submit">Sign out</button></form>`
      : "";
    const resourcesHref = new URL("/resources", brand.site).href;
    const resourcesLink = `<a class="header-link" href="${escapeHtml(resourcesHref)}">Resources</a>`;
    links = session
      ? `<a class="hub-label" href="/hub/${brand.id}">Member Hub</a>${boardEnabled(env, brand.id) ? `<a class="header-link" href="/hub/${brand.id}/issues">Issue Dashboard</a>` : ""}${resourcesLink}<a class="header-link" href="/hub/${brand.id}/profile">Profile</a>${networkAdminLink}${signOut}`
      : "";
  } else if (mode === "admin") {
    brandHtml = `<a class="brand" href="/" aria-label="Walton County Business Leaders home">
        <img src="${hubAsset("/walton-county-business-leaders-logo.png")}" alt="" width="42" height="42">
        <div class="brand-name"><span>Walton County</span>Business Leaders</div>
      </a>`;
    links = session
      ? `<a href="/hub">Hub</a><a href="/hub/profile">Profile</a>${adminLinks}${logout}`
      : `<a href="/login">Login</a>`;
  } else if (mode === "signin") {
    brandHtml = `<a class="brand" href="/login" aria-label="Sign in"><div class="brand-name">Sign in</div></a>`;
  } else {
    brandHtml = `<a class="brand" href="${session ? "/hub" : "/login"}" aria-label="Member hub"><div class="brand-name">Member hub</div></a>`;
    links = session ? `${adminLinks}${logout}` : `<a href="/login">Login</a>`;
  }
  const accent = brand ? ` style="--accent:${brand.accent}" data-network="${brand.id}"` : "";
  const switchLine = mode === "network" ? alsoLine(also, env) : "";
  const main = bare
    ? body
    : `<main id="content" class="container hub-main${mainClass ? ` ${mainClass}` : ""}">${body}${mode === "network" ? networkFooter(brand) : ""}</main>`;
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <meta name="robots" content="noindex, nofollow">
  <meta name="theme-color" content="#f6f3ec">
  <link rel="icon" href="${hubAsset(hubIconPath({ network, next }))}" type="image/png">
  ${pwaHead(brand)}
  <link rel="stylesheet" href="${hubAsset("/styles.css")}">
  <style>${CSS}${HUB_HOME_CSS}</style>
</head>
<body${accent}>
  <a class="skip-link" href="#content">Skip to content</a>
  <header class="site-header">
    <div class="container header-inner">
      ${brandHtml}
      <nav class="hub-nav" aria-label="Account">${links}</nav>
    </div>
    ${switchLine ? `<div class="container header-also">${switchLine}</div>` : ""}
  </header>
  ${main}
</body>
</html>`;
}

export function renderLogin({ network = "", notice = "", next = "", env } = {}) {
  const brand = network ? networkById(network) : null;
  const note = notice ? `<p class="login-notice" role="status">${escapeHtml(notice)}</p>` : "";
  if (!brand) {
    const choices = networkList().map((item) => {
      let href = `/login/${item.id}`;
      if (item.id === "tourism" && redirectTourismDomain(env)) href = networkLoginHref("tourism", env);
      else if (next) href = `/login/${item.id}?next=${encodeURIComponent(next)}`;
      const logo = hubAsset(item.logo);
      return `<a class="login-choice" href="${escapeHtml(href)}"><img class="${item.mark}" src="${logo}" alt="" width="42" height="42"><span>${escapeHtml(item.name)}</span></a>`;
    }).join("");
    return shell({
    env,
      title: "Sign in",
      header: "signin",
      next,
      body: `<p class="eyebrow">Members</p><h1>Sign in</h1>
        <p class="lede">Choose a network. Each one has its own sign-in.</p>
        ${note}
        <div class="login-choices">${choices}</div>`,
    });
  }
  const nextField = next ? `<input type="hidden" name="next" value="${escapeHtml(next)}">` : "";
  return shell({
    env,
    title: `Sign in · ${brand.name}`,
    network: brand.id,
    next,
    body: `<p class="eyebrow">Members</p><h1>Sign in</h1>
      <p class="lede">Sign in to ${escapeHtml(brand.name)}. Enter your email. If that address is approved for this network, a sign-in link is on its way.</p>
      ${note}
      <form class="stack" method="post" action="/login/${brand.id}">
        ${nextField}
        <label>Email <input type="email" name="email" required autocomplete="email"></label>
        <button class="button" type="submit">Email me a sign-in link</button>
      </form>
      <p>Not a member yet? <a class="text-link" href="${escapeHtml(brand.join)}">Request membership</a></p>`,
  });
}

function notice(text) {
  return text ? `<p class="notice" role="status">${escapeHtml(text)}</p>` : "";
}

function imageTag(item) {
  if (!item.image_key) return "";
  return `<img class="thumb" src="/hub/media/${escapeHtml(item.id)}" alt="${escapeHtml(item.image_alt || "")}">`;
}

export function renderItemArticle(item) {
  const link = safeUrl(item.link_url);
  const networkName = networkById(item.network)?.name || networkLabel(item.network);
  return `<article class="card post-read">
    <p class="eyebrow">${escapeHtml(networkName)} · ${escapeHtml(item.type)}</p>
    <h1>${escapeHtml(item.title)}</h1>
    <p class="meta">${item.published_at ? `Published ${escapeHtml(formatWhen(item.published_at))}` : "Draft"}</p>
    ${imageTag(item)}
    ${item.description ? `<p class="lede">${escapeHtml(item.description)}</p>` : ""}
    ${link ? `<p><a class="text-link" href="${escapeHtml(link)}" rel="noopener noreferrer">${escapeHtml(link)}</a></p>` : ""}
    <div class="prose">${renderMarkdown(item.body || "")}</div>
  </article>`;
}

export const WELCOME_COPY = {
  heading: "Welcome. We're glad you're here.",
  opening: "We're a brand new organization, and we're working hard to reach our first 500 members. Thank you for being one of them. This is your member hub. As we grow, we'll use it to share updates, resources, and issue pages with members.",
  networks: {
    business: "Walton County Business Leaders is here so local owners, operators, and executives have a meaningful voice in the decisions shaping our county's future. We are more than a networking organization. We advocate on taxes, fees, regulations, infrastructure, government spending, and economic development, and we work for a stronger business community and a stronger Walton County.",
    builders: "Walton County Builders Network gives the professionals who build, develop, sell, improve, and maintain Walton County a unified voice. We support responsible growth and transparent, consistent, and predictable government processes, and we give industry professionals an organized forum to raise concerns and recommend practical improvements.",
    tourism: "Walton County Tourism Network is an independent advocacy group for businesses that depend on tourism. We promote policies that support a thriving visitor economy, and we advocate for responsible investments, fair regulations, and a strong business environment that benefits residents, visitors, and local businesses alike.",
  },
  closingLead: "We'll share current issues, documents, and our positions here as they're ready. In the meantime, two things help a lot:",
  closing: "We'll share current issues, documents, and our positions here as they're ready. In the meantime, two things help a lot: invite others who belong here, and join the conversation in our Facebook group.",
};

export const FLAG_PROMPT = "Something happening in Walton County that the network should weigh in on? Let us know.";
export const FLAG_THANKS = "Thanks, we'll look into it.";

function welcomeSection(network) {
  const brand = networkById(network);
  const paragraph = WELCOME_COPY.networks[network];
  if (!brand || !paragraph) return "";
  const invite = `<a class="text-link" href="${escapeHtml(brand.join)}">invite others</a>`;
  const facebook = `<a class="text-link" href="${escapeHtml(brand.facebook)}" target="_blank" rel="noopener">our Facebook group</a>`;
  return `<section class="welcome" aria-labelledby="welcome-heading">
    <h2 id="welcome-heading">${escapeHtml(WELCOME_COPY.heading)}</h2>
    <p>${escapeHtml(WELCOME_COPY.opening)}</p>
    <p>${escapeHtml(paragraph)}</p>
    <p>${escapeHtml(WELCOME_COPY.closingLead)} ${invite} who belong here, and join the conversation in ${facebook}.</p>
  </section>`;
}

const FLAG_ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/></svg>`;
const IDEA_ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg>`;
const INVITE_ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.1"/><path d="M4 19c.3-2.8 2.4-4.4 5-4.4s4.7 1.6 5 4.4"/><path d="M17 8v6M14 11h6"/></svg>`;
const PHONE_ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2"/><line x1="11" y1="18.5" x2="13" y2="18.5"/></svg>`;
const SHARE_ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="2.15"/><circle cx="6" cy="12" r="2.15"/><circle cx="18" cy="19" r="2.15"/><path d="M8.05 10.85 15.7 6.4M8.05 13.15 15.7 17.6"/></svg>`;
const FACEBOOK_ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M14 13.5h2.75l.42-2.88H14V8.79c0-.79.22-1.33 1.35-1.33H17.5V4.82A18.3 18.3 0 0 0 14.86 4C12.15 4 10.25 5.66 10.25 8.45v2.17H7.5v2.88h2.75V20h3.75z"/></svg>`;
const LINKEDIN_ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><g transform="translate(4 4) scale(0.0357143)"><path fill="currentColor" d="M100.28 448H7.4V148.9h92.88zM53.79 108.1C24.09 108.1 0 83.5 0 53.8a53.79 53.79 0 0 1 107.58 0c0 29.7-24.1 54.3-53.79 54.3zM447.9 448h-92.68V302.4c0-34.7-.7-79.2-48.29-79.2-48.29 0-55.69 37.7-55.69 76.7V448h-92.78V148.9h89.08v40.8h1.3c12.4-23.5 42.69-48.3 87.88-48.3 94 0 111.28 61.9 111.28 142.3V448z"/></g></svg>`;
const LINKEDIN_URL = "https://www.linkedin.com/company/walton-county-business-leaders";

function earnLine(text) {
  if (!text) return "";
  return `<p class="points-earn">${escapeHtml(text)}</p>`;
}

function actionCard({ href, title, body, icon, primary = false, external = false, earn = "" }) {
  const extra = external ? ` target="_blank" rel="noopener noreferrer"` : "";
  const klass = primary ? "action-card primary" : "action-card";
  return `<a class="${klass}" href="${escapeHtml(href)}"${extra}>
    <span class="action-icon">${icon}</span>
    <h2>${escapeHtml(title)}</h2>
    <p>${escapeHtml(body)}</p>
    ${earnLine(earn)}
  </a>`;
}

function actionButton({ title, body, icon, dialog, extraClass = "", earn = "" }) {
  const klass = extraClass ? `action-card ${extraClass}` : "action-card";
  return `<button type="button" class="${klass}" data-open-dialog="${escapeHtml(dialog)}">
    <span class="action-icon">${icon}</span>
    <h2>${escapeHtml(title)}</h2>
    <p>${escapeHtml(body)}</p>
    ${earnLine(earn)}
  </button>`;
}

function installDialog() {
  return `<dialog id="install-dialog" class="contact-dialog hub-dialog" aria-labelledby="install-dialog-title">
    <div class="contact-dialog-inner">
      <div class="contact-dialog-head">
        <div>
          <p class="eyebrow">Member Hub</p>
          <h2 id="install-dialog-title">${escapeHtml(ACTION_COPY.appTitle)}</h2>
        </div>
        <button type="button" class="contact-close" data-close-dialog>Close</button>
      </div>
      <p>${escapeHtml(ACTION_COPY.appBody)}</p>
      <p class="install-note">On a computer, choose Install if your browser offers it. On a phone, follow the steps for your device.</p>
      <p class="install-actions"><button type="button" class="button" id="install-app-button" hidden>Install</button></p>
      <div class="install-steps-list">
        <section class="install-steps" data-platform="ios">
          <h3>iPhone and iPad</h3>
          <p>Open this page in Safari. On iPhone it must be opened in Safari.</p>
          <ol>
            <li>Tap the Share button.</li>
            <li>Tap Add to Home Screen.</li>
            <li>Tap Add.</li>
          </ol>
        </section>
        <section class="install-steps" data-platform="android">
          <h3>Android</h3>
          <p>Open this page in Chrome.</p>
          <ol>
            <li>Tap the menu (three dots).</li>
            <li>Tap Install app or Add to Home screen.</li>
          </ol>
        </section>
      </div>
    </div>
  </dialog>`;
}

function inviteDialog(network, referralCode = "") {
  const share = inviteShare(network, referralCode);
  if (!share) return "";
  const ios = smsHref("ios", share.message);
  const android = smsHref("android", share.message);
  return `<dialog id="invite-dialog" class="contact-dialog hub-dialog" aria-labelledby="invite-dialog-title">
    <div class="contact-dialog-inner">
      <div class="contact-dialog-head">
        <div>
          <p class="eyebrow">Member Hub</p>
          <h2 id="invite-dialog-title">${escapeHtml(ACTION_COPY.inviteTitle)}</h2>
        </div>
        <button type="button" class="contact-close" data-close-dialog>Close</button>
      </div>
      <p class="invite-message">${escapeHtml(share.message)}</p>
      <div class="share-actions">
        <a class="button secondary" id="invite-text" href="${escapeHtml(android)}" data-ios="${escapeHtml(ios)}" data-android="${escapeHtml(android)}">Text</a>
        <a class="button secondary" href="${escapeHtml(emailHref(share))}">Email</a>
        <a class="button secondary" href="${escapeHtml(facebookHref(share.url))}" target="_blank" rel="noopener">Facebook</a>
        <a class="button secondary" href="${escapeHtml(linkedinHref(share.url))}" target="_blank" rel="noopener">LinkedIn</a>
        <a class="button secondary" href="${escapeHtml(xHref(share))}" target="_blank" rel="noopener">X</a>
        <button type="button" class="button secondary" id="invite-copy" data-url="${escapeHtml(share.url)}">Copy link</button>
        <button type="button" class="button secondary" id="invite-more" data-title="${escapeHtml(share.subject)}" data-text="${escapeHtml(share.message)}" data-url="${escapeHtml(share.url)}" hidden>More</button>
      </div>
      <p id="invite-copied" class="invite-copied" role="status" hidden>Copied</p>
    </div>
  </dialog>`;
}

function socialLinkRow(kind, href, name, done, points) {
  const linkedin = kind === "linkedin";
  const label = done
    ? (linkedin ? "Followed on LinkedIn" : "Followed on Facebook")
    : (linkedin ? "I followed on LinkedIn" : "I followed on Facebook");
  return `<div class="social-row">
      <a class="button secondary" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(name)}</a>
      <span class="social-meta">
        <button type="button" class="follow-button" data-follow="${kind}" data-points="${escapeHtml(String(points))}"${done ? " disabled" : ""}>${escapeHtml(label)}</button>
        <span class="follow-status" data-follow-status role="status"></span>
      </span>
    </div>`;
}

function socialCard(network, points) {
  const brand = networkById(network);
  if (!brand) return "";
  const summary = points || emptyPoints();
  return `<article class="action-card social-card">
    <span class="action-icon">${SHARE_ICON}</span>
    <h2>${escapeHtml(ACTION_COPY.socialTitle)}</h2>
    <p>${escapeHtml(ACTION_COPY.socialBody)}</p>
    ${earnLine(actionEarnText("social"))}
    <div class="social-actions">
      ${socialLinkRow("facebook", brand.facebook, "Facebook", summary.followedFacebook, POINT_VALUES.facebook)}
      ${socialLinkRow("linkedin", brand.linkedin, "LinkedIn", summary.followedLinkedin, POINT_VALUES.linkedin)}
    </div>
  </article>`;
}

function ideaCard(network, session, draft = "") {
  return `<section class="action-card idea-card" id="idea-card" aria-labelledby="idea-heading">
    <div class="idea-copy">
      <span class="action-icon">${IDEA_ICON}</span>
      <h2 id="idea-heading">${escapeHtml(IDEA_COPY.headline)}</h2>
      <p>${escapeHtml(IDEA_COPY.line)}</p>
    </div>
    <form class="idea-form" method="post" action="/hub/${escapeHtml(network)}/idea">
      <input type="hidden" name="csrf" value="${escapeHtml(session?.csrf || "")}">
      <label class="idea-field">
        <textarea name="body" required maxlength="${IDEA_BODY_LIMIT}" placeholder="${escapeHtml(IDEA_COPY.placeholder)}" aria-label="${escapeHtml(IDEA_COPY.placeholder)}">${escapeHtml(draft)}</textarea>
      </label>
      <button class="button" type="submit">${escapeHtml(IDEA_COPY.button)}</button>
    </form>
  </section>`;
}

function pointsPanel(network, session, points) {
  const summary = points || emptyPoints();
  return `<section class="points-panel" id="hub-points" data-network="${escapeHtml(network)}" data-csrf="${escapeHtml(session?.csrf || "")}" data-installed="${summary.installed ? "1" : "0"}" aria-labelledby="points-heading">
    <h2 id="points-heading">Your points: <span data-points-total>${escapeHtml(String(summary.total || 0))}</span></h2>
    <p data-points-breakdown>${escapeHtml(pointsBreakdown(summary))}</p>
    <p>${escapeHtml(POINTS_EARN)}</p>
  </section>`;
}

function prioritySection(network) {
  const block = HUB_PRIORITIES[network];
  if (!block?.items?.length) return "";
  const items = block.items.map(([title, body], index) => `<li class="priority">
    <span class="priority-num" aria-hidden="true">${String(index + 1).padStart(2, "0")}</span>
    <div><h3>${escapeHtml(title)}</h3><p>${escapeHtml(body)}</p></div>
  </li>`).join("");
  return `<section aria-labelledby="priorities-heading">
    <div class="section-heading">
      <p class="eyebrow">What we stand for</p>
      <h2 id="priorities-heading">What we're working on</h2>
      <p class="section-note">${escapeHtml(block.note)}</p>
    </div>
    <ol class="priority-list">${items}</ol>
  </section>`;
}

function postIsLong(item) {
  const body = String(item.body || "");
  const plain = postPlainText(body);
  const description = String(item.description || "").trim();
  return plain.length > 280 || description.length > 280 || body.split("\n").filter((line) => line.trim()).length > 8;
}

function latestCard(item, network) {
  const href = `/hub/${escapeHtml(network)}/${escapeHtml(item.slug)}`;
  const long = postIsLong(item);
  const plain = postPlainText(item.description || item.body || "");
  const excerpt = clipText(plain, 280);
  const link = safeUrl(item.link_url);
  const bodyHtml = long
    ? `${excerpt ? `<p class="excerpt">${escapeHtml(excerpt)}</p>` : ""}<a class="text-link" href="${href}">Read more</a>`
    : `${item.description ? `<p class="excerpt">${escapeHtml(item.description)}</p>` : ""}<div class="prose">${renderMarkdown(item.body || "")}</div>${link ? `<p><a class="text-link" href="${escapeHtml(link)}" rel="noopener noreferrer">Open resource</a></p>` : ""}`;
  return `<article class="post-card">
    ${imageTag(item)}
    <p class="meta">${item.pinned ? `<span class="pill">Pinned</span>` : ""}${item.published_at ? escapeHtml(formatWhen(item.published_at)) : ""}</p>
    <h3><a href="${href}">${escapeHtml(item.title)}</a></h3>
    ${bodyHtml}
  </article>`;
}

function welcomeCard(network) {
  const brand = networkById(network);
  const paragraph = WELCOME_COPY.networks[network];
  if (!brand || !paragraph) return "";
  const excerpt = welcomeExcerpt(paragraph);
  return `<article class="post-card">
    <h3><a href="/hub/${escapeHtml(network)}/welcome">Welcome from ${escapeHtml(brand.name)}</a></h3>
    <p class="excerpt">${escapeHtml(excerpt)}</p>
    <a class="text-link" href="/hub/${escapeHtml(network)}/welcome">Read more</a>
  </article>`;
}

function latestSection(network, posts) {
  const cards = posts.map((item) => latestCard(item, network)).join("");
  const welcome = welcomeCard(network);
  if (!cards && !welcome) return "";
  return `<section class="latest" aria-labelledby="latest-heading">
    <div class="section-heading">
      <p class="eyebrow">Pages and posts</p>
      <h2 id="latest-heading">Latest</h2>
    </div>
    ${cards}${welcome}
  </section>`;
}

function issueSidebar(network, issues, board = false) {
  const rows = (issues || []).length
    ? `<ul class="issue-list">${issues.map((issue) => `<li><span class="my-issue-title">${escapeHtml(issue.title)}</span><span class="meta">${escapeHtml(formatWhen(issue.created_at))} · ${escapeHtml(issueStatusLabel(issue.status))}</span></li>`).join("")}</ul>`
    : `<p class="empty-state">None yet</p>`;
  return `<section class="side-panel">
    <h2>Your flagged issues</h2>
    ${rows}
    <a class="text-link" href="/hub/${escapeHtml(network)}/flag">${escapeHtml(ACTION_COPY.flagLink)}</a>
    ${board ? `<p><a class="text-link" href="/hub/${escapeHtml(network)}/issues">${escapeHtml(BOARD_TITLE)}</a></p>` : ""}
  </section>`;
}

function profileSidebar(network, profile) {
  const name = String(profile?.name || "").trim();
  const company = String(profile?.company || "").trim() || String(profile?.role_title || "").trim();
  return `<section class="side-panel">
    <h2>Your profile</h2>
    ${name ? `<p class="profile-name">${escapeHtml(name)}</p>` : ""}
    ${company ? `<p class="profile-company">${escapeHtml(company)}</p>` : ""}
    <a class="text-link" href="/hub/${escapeHtml(network)}/profile">Edit profile</a>
  </section>`;
}

function contactDialog() {
  return `<div id="contact-dialog" class="contact-dialog" popover>
    <div class="contact-dialog-inner">
      <div class="contact-dialog-head">
        <div>
          <p class="eyebrow">Get in touch</p>
          <h2>Contact us</h2>
        </div>
        <button type="button" class="contact-close" popovertarget="contact-dialog" popovertargetaction="hide">Close</button>
      </div>
      <p>Have a question or want to learn more? Send us a message.</p>
      <form class="contact-form" action="/contact" method="post">
        <label>Name<input type="text" name="name" required autocomplete="name"></label>
        <label>Email<input type="email" name="email" required autocomplete="email"></label>
        <label class="hp-field" aria-hidden="true">Company<input type="text" name="company_fax" tabindex="-1" autocomplete="off"></label>
        <label>Message<textarea name="message" rows="5" required></textarea></label>
        <button class="button" type="submit">Send message</button>
      </form>
    </div>
  </div>`;
}

function memberFooter(brand) {
  if (!brand) return "";
  const block = HUB_PRIORITIES[brand.id];
  if (!block?.tagline) return "";
  return `<footer class="footer member-footer">
    <div class="container">
      <div class="footer-top">
        <p class="closing">${escapeHtml(block.tagline)}</p>
        <button type="button" class="button" popovertarget="contact-dialog">Contact</button>
      </div>
      ${contactDialog()}
      <div class="footer-bottom">
        <span><a href="${escapeHtml(brand.site)}">${escapeHtml(brand.name)}</a> · Walton County, Florida</span>
        <span class="footer-socials">
          <a class="footer-social" href="${escapeHtml(brand.facebook)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(brand.name)} Facebook group">${FACEBOOK_ICON}</a>
          <a class="footer-social" href="${LINKEDIN_URL}" target="_blank" rel="noopener noreferrer" aria-label="Walton County Business Leaders on LinkedIn">${LINKEDIN_ICON}</a>
        </span>
      </div>
    </div>
  </footer>`;
}

export function renderWelcome({ session, admin, network, also = [], env } = {}) {
  const brand = networkById(network);
  const name = brand?.name || networkLabel(network);
  return shell({
    env,
    title: `Welcome from ${name}`,
    session,
    admin,
    network,
    also,
    body: `${welcomeSection(network)}<p><a class="text-link" href="/hub/${escapeHtml(network)}">Back to the hub</a></p>`,
  });
}

export function renderNetworkHub({ session, admin, network, top = [], resources = [], stories = [], posts, also = [], issues = [], flagged = false, idea = false, ideaMessage = "", ideaDraft = "", profile = {}, referralCode = "", points = null, board = false, env } = {}) {
  const brand = networkById(network);
  const name = brand?.name || networkLabel(network);
  const source = Array.isArray(posts) ? posts : [...top, ...resources, ...stories];
  const visible = postsForHub(source, network);
  const displayName = String(profile.name || "").trim();
  const priorities = prioritySection(network);
  const latest = latestSection(network, visible);
  return shell({
    env,
    title: `${name} hub`,
    session,
    admin,
    network,
    also,
    bare: true,
    body: `<div class="member-home" id="content">
      <section class="hub-hero">
        <div class="hub-hero-photo" style="background-image:url('${hubAsset(HERO_PHOTO)}')" role="img" aria-label="South Walton shoreline at sunset"></div>
        <div class="hub-hero-overlay"></div>
        <div class="container hub-hero-inner">
          <div class="hub-hero-copy">
            <p class="eyebrow">Member Hub</p>
            <h1>${escapeHtml(welcomeHeading(displayName))}</h1>
            <p class="hub-hero-sub">${escapeHtml(HERO_LINE)}</p>
          </div>
          ${brand ? `<img class="hub-hero-seal ${brand.mark}" src="${hubAsset(brand.logo)}" alt="${escapeHtml(brand.name)} logo" width="168" height="168">` : ""}
        </div>
      </section>
      <div class="container actions-wrap">
        <div class="action-grid">
          ${actionCard({ href: `/hub/${network}/flag`, title: ACTION_COPY.flagTitle, body: FLAG_PROMPT, icon: FLAG_ICON, primary: true })}
          ${brand ? actionButton({ title: ACTION_COPY.inviteTitle, body: ACTION_COPY.inviteBody, icon: INVITE_ICON, dialog: "invite-dialog", earn: actionEarnText("referral") }) : ""}
          ${socialCard(network, points)}
          ${actionButton({ title: ACTION_COPY.appTitle, body: ACTION_COPY.appBody, icon: PHONE_ICON, dialog: "install-dialog", extraClass: "install-card", earn: actionEarnText("install") })}
        </div>
        ${idea ? notice(IDEA_COPY.thanks) : ""}
        ${ideaMessage ? notice(ideaMessage) : ""}
        ${ideaCard(network, session, ideaDraft)}
        ${pointsPanel(network, session, points)}
      </div>
      <div class="member-main">
        <div class="container hub-layout">
          <div class="hub-col">
            ${flagged ? notice(FLAG_THANKS) : ""}
            ${board ? `<style>${BOARD_CSS}</style>${boardTeaser(network)}` : ""}
            ${priorities}
            ${latest}
          </div>
          <aside class="side-stack">
            ${issueSidebar(network, issues, board)}
            ${profileSidebar(network, profile)}
          </aside>
        </div>
      </div>
      ${memberFooter(brand)}
      ${installDialog()}
      ${brand ? inviteDialog(network, referralCode) : ""}
      <script>${HUB_HOME_SCRIPT}</script>
    </div>`,
  });
}

export function renderMemberItem({ session, admin, item, also = [], network, env } = {}) {
  const shown = network || item.network;
  const name = networkById(shown)?.name || networkById(item.network)?.name || "";
  return shell({
    env,
    title: name ? `${item.title} · ${name}` : item.title,
    session,
    admin,
    network: shown,
    also,
    body: `<p><a class="text-link" href="/hub/${escapeHtml(shown)}">Back to the hub</a></p>${renderItemArticle(item)}`,
  });
}

export function renderProfile({ session, admin, profile, fields, message, network, also = [], env } = {}) {
  const rows = fields.map((field, index) => `<div class="field-row">
    <input type="hidden" name="field_id" value="${escapeHtml(field.id)}">
    <label>Label <input name="field_label" maxlength="60" value="${escapeHtml(field.label)}"></label>
    <label>Value <input name="field_value" maxlength="1000" value="${escapeHtml(field.value)}"></label>
    <label>Remove <input type="checkbox" name="field_remove" value="${index}"></label>
  </div>`).join("");
  const blanks = [0, 1, 2].map(() => `<div class="field-row">
    <input type="hidden" name="field_id" value="">
    <label>Label <input name="field_label" maxlength="60"></label>
    <label>Value <input name="field_value" maxlength="1000"></label>
    <input type="hidden" name="field_remove" value="">
  </div>`).join("");
  const form = (name, label, value, extra = "") => `<label>${label}<input name="${name}" ${extra} value="${escapeHtml(value || "")}"></label>`;
  const brand = network ? networkById(network) : null;
  const action = brand ? `/hub/${brand.id}/profile` : "/hub/profile";
  return shell({
    env,
    title: brand ? `Your profile · ${brand.name}` : "Your profile",
    session,
    admin,
    network,
    also,
    body: `<p class="eyebrow">${brand ? escapeHtml(brand.name) : "Members"}</p><h1>Your profile</h1>
      <p class="lede">This is the record for ${escapeHtml(session.email)}. Email stays as it is for now.</p>
      ${notice(message)}
      <form class="stack" method="post" action="${action}">
        <input type="hidden" name="csrf" value="${escapeHtml(session.csrf)}">
        ${form("name", "Name", profile.name, 'maxlength="120" autocomplete="name"')}
        ${form("company", "Business or company", profile.company, 'maxlength="160" autocomplete="organization"')}
        ${form("role_title", "Role or title", profile.role_title, 'maxlength="120" autocomplete="organization-title"')}
        ${form("phone", "Phone", profile.phone, 'maxlength="40" autocomplete="tel"')}
        ${form("location", "Location", profile.location, 'maxlength="120"')}
        ${form("website", "Website", profile.website, 'maxlength="300" autocomplete="url"')}
        <label>Short bio<textarea name="bio" maxlength="2000">${escapeHtml(profile.bio || "")}</textarea></label>
        <h2>Custom fields</h2>
        <p>Add up to 20 label and value pairs, such as business info or a location detail. Labels can be 60 characters. Values can be 1,000.</p>
        ${rows}${blanks}
        <button class="button" type="submit">Save profile</button>
      </form>`,
  });
}

const RESPONSE_LABELS = {
  name: "Name",
  email: "Email",
  phone: "Phone",
  company: "Company",
  role: "Role",
  industry: "Industry",
  years_in_walton: "Years in Walton",
  website: "Website",
  about: "About",
  trade: "Trade",
  business: "Business",
  seasons: "Seasons",
  ...JOIN_ANSWER_LABELS,
};

const RESPONSE_ORDER = ["name", "email", "phone", "company", "role", "industry", "years_in_walton", "website", "trade", "business", "seasons", "about", ...JOIN_ANSWER_KEYS];

function responseLabel(key) {
  if (RESPONSE_LABELS[key]) return RESPONSE_LABELS[key];
  const words = String(key).replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  if (!words) return "Field";
  return words.split(" ").map((word) => (word ? word.charAt(0).toUpperCase() + word.slice(1) : "")).join(" ");
}

const TRAILING_ANSWERS = new Set(["about", ...JOIN_ANSWER_KEYS]);

function orderedResponses(fields) {
  const entries = Object.entries(fields || {}).filter(([key]) => String(key).trim());
  const known = [];
  const extras = [];
  const trailing = [];
  for (const entry of entries) {
    if (TRAILING_ANSWERS.has(entry[0])) trailing.push(entry);
    else if (RESPONSE_ORDER.includes(entry[0])) known.push(entry);
    else extras.push(entry);
  }
  known.sort((a, b) => RESPONSE_ORDER.indexOf(a[0]) - RESPONSE_ORDER.indexOf(b[0]));
  trailing.sort((a, b) => RESPONSE_ORDER.indexOf(a[0]) - RESPONSE_ORDER.indexOf(b[0]));
  return [...known, ...extras, ...trailing];
}

function responseValue(key, value) {
  const original = value == null ? "" : String(value);
  const trimmed = original.replace(/\r\n/g, "\n").trim();
  if (!trimmed) return `<span class="response-empty">Not provided</span>`;
  const lower = String(key).toLowerCase();
  if (lower === "email") {
    if (!isEmail(trimmed)) return escapeHtml(trimmed);
    return `<a class="text-link" href="mailto:${escapeHtml(trimmed)}">${escapeHtml(trimmed)}</a>`;
  }
  if (lower === "phone") {
    const display = phoneDisplay(trimmed);
    const href = phoneHref(trimmed);
    if (!href) return escapeHtml(display);
    return `<a class="text-link" href="${escapeHtml(href)}">${escapeHtml(display)}</a>`;
  }
  if (lower === "website") {
    const href = externalUrl(trimmed);
    if (!href) return escapeHtml(trimmed);
    return `<a class="text-link" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(trimmed)}</a>`;
  }
  return escapeHtml(trimmed);
}

const WIDE_ANSWERS = new Set(["about", "involvement_why", "group_focus", "hear_about", "help_ways", "office_details", "guidelines_agreed", "guidelines_agreed_at"]);
const PRE_ANSWERS = new Set(["about", "involvement_why", "group_focus", "help_ways"]);

function fieldList(fields) {
  const entries = orderedResponses(fields);
  if (!entries.length) return "<p>No answers were stored.</p>";
  const items = entries.map(([key, value]) => {
    const lower = String(key).toLowerCase();
    const wide = WIDE_ANSWERS.has(lower) ? " response-wide" : "";
    const pre = PRE_ANSWERS.has(lower) ? " response-pre" : "";
    return `<div class="response-item${wide}${pre}"><dt>${escapeHtml(responseLabel(key))}</dt><dd>${responseValue(key, value)}</dd></div>`;
  }).join("");
  return `<dl class="card response-grid">${items}</dl>`;
}

function statusPill(status) {
  const known = status === "pending" || status === "approved" || status === "denied";
  const label = status === "pending" ? "Pending" : status === "approved" ? "Approved" : status === "denied" ? "Denied" : String(status || "");
  const extra = known ? ` pill-${status}` : "";
  return `<span class="pill${extra}">${escapeHtml(label)}</span>`;
}

function renderNoteList(notes) {
  if (!notes?.length) return `<p class="meta">No notes yet.</p>`;
  return `<ol class="note-list">${notes.map((note) => `<li class="note"><p class="meta">${escapeHtml(formatWhen(note.created_at))} · ${escapeHtml(note.author_email || "")}${note.network ? ` · ${escapeHtml(networkLabel(note.network))}` : ""}</p><p class="note-body">${escapeHtml(note.body || "")}</p></li>`).join("")}</ol>`;
}

function sourceLine(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  const href = safeUrl(raw);
  const text = escapeHtml(raw);
  const inner = href ? `<a class="text-link" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${text}</a>` : text;
  return `<p class="meta">Source ${inner}</p>`;
}

function membershipIds(networks) {
  return Array.isArray(networks) ? networks : String(networks || "").split(",").map((item) => item.trim()).filter(Boolean);
}

function extraNetworkLabels(applied, networks) {
  const have = new Set(membershipIds(networks));
  return NETWORK_IDS.filter((id) => id !== applied && have.has(id)).map((id) => networkLabel(id)).filter(Boolean);
}

function approvedNetworkLabels(networks) {
  const have = new Set(membershipIds(networks));
  return NETWORK_IDS.filter((id) => have.has(id)).map((id) => networkLabel(id)).filter(Boolean);
}

function approvedNetworkNote(applied, networks) {
  const members = membershipIds(networks);
  if (members.length && !members.includes(applied)) {
    return `Approved into: ${approvedNetworkLabels(members).join(", ")}`;
  }
  const extras = extraNetworkLabels(applied, members);
  return extras.length ? `Also added: ${extras.join(", ")}` : "";
}

function loginLine(logins = {}) {
  const count = Number(logins.login_count) || 0;
  return `<p class="meta">Logins: ${escapeHtml(String(count))}</p>
        <p class="meta">Last login: ${escapeHtml(formatLoginWhen(logins.last_login_at))}</p>`;
}

function networkMembershipCell(row) {
  const primary = escapeHtml(networkLabel(row.network));
  if (row.status !== "approved") return primary;
  const note = approvedNetworkNote(row.network, row.member_networks);
  if (!note) return primary;
  return `${primary}<div class="meta">${escapeHtml(note)}</div>`;
}

function applicationSelectCell(row) {
  if (row.status !== "pending") return `<td class="select-cell"></td>`;
  return `<td class="select-cell"><label class="row-select"><input type="checkbox" name="ids" value="${escapeHtml(row.id)}"><span class="clip-label">Select ${escapeHtml(row.name || "application")}</span></label></td>`;
}

function bulkApproveScript() {
  return `<script>
(function () {
  var form = document.getElementById("bulk-approve");
  if (!form) return;
  var all = form.querySelector("[data-select-pending]");
  var button = form.querySelector("[data-approve-selected]");
  function pendingBoxes() {
    return Array.prototype.filter.call(form.querySelectorAll('input[name="ids"]'), function (box) {
      return box.type === "checkbox";
    });
  }
  function refresh() {
    var items = pendingBoxes();
    var checked = items.filter(function (box) { return box.checked; }).length;
    if (button) {
      button.disabled = checked === 0;
      button.textContent = checked ? "Approve selected (" + checked + ")" : "Approve selected";
    }
    if (all && !all.disabled) {
      all.checked = items.length > 0 && checked === items.length;
      all.indeterminate = checked > 0 && checked < items.length;
    }
  }
  if (all) {
    all.addEventListener("change", function () {
      var on = all.checked;
      pendingBoxes().forEach(function (box) { box.checked = on; });
      refresh();
    });
  }
  form.addEventListener("change", function (event) {
    var target = event.target;
    if (target && target.name === "ids") refresh();
  });
  form.addEventListener("submit", function (event) {
    var count = pendingBoxes().filter(function (box) { return box.checked; }).length;
    if (!count) {
      event.preventDefault();
      return;
    }
    var noun = count === 1 ? "application" : "applications";
    if (!window.confirm("Approve " + count + " " + noun + "?")) event.preventDefault();
  });
  refresh();
})();
</script>`;
}

export const ADMIN_LIST_PAGE_SIZE = 50;

export function adminListHref(path, { network = "", status = "", sort = "", query = "", page = 1, notice = "" } = {}) {
  const params = new URLSearchParams();
  if (network) params.set("network", network);
  if (status) params.set("status", status);
  if (sort && sort !== "name") params.set("sort", sort);
  if (query) params.set("q", query);
  const pageNumber = Number(page) || 1;
  if (pageNumber > 1) params.set("page", String(pageNumber));
  if (notice) params.set("notice", notice);
  const text = params.toString();
  return text ? `${path}?${text}` : path;
}

function listPager({ path, network = "", status = "", sort = "", query = "", page = 1, pages = 1 }) {
  const totalPages = Math.max(1, Number(pages) || 1);
  const current = Math.min(Math.max(1, Number(page) || 1), totalPages);
  const href = (target) => adminListHref(path, { network, status, sort, query, page: target });
  const previous = current > 1
    ? `<a class="button secondary" rel="prev" href="${escapeHtml(href(current - 1))}">Previous</a>`
    : `<span class="button secondary list-pager-off" aria-disabled="true">Previous</span>`;
  const next = current < totalPages
    ? `<a class="button" rel="next" href="${escapeHtml(href(current + 1))}">Next</a>`
    : `<span class="button list-pager-off" aria-disabled="true">Next</span>`;
  return `<nav class="list-pager" aria-label="Pages">${previous}<p class="list-pager-status">Page ${current} of ${totalPages}</p>${next}</nav>`;
}

export function renderApplications({ session, network, status, rows, mailerNote, message = "", env, query = "", page = 1, pages = 1 } = {}) {
  const option = (value, current, label) => `<option value="${value}"${value === current ? " selected" : ""}>${label}</option>`;
  const pending = rows.some((row) => row.status === "pending");
  const bodyRows = rows.length
    ? rows.map((row) => `<tr>
        ${applicationSelectCell(row)}
        <td data-label="Name"><a class="text-link" href="/admin/applications/${escapeHtml(row.id)}">${escapeHtml(row.name)}</a><div class="meta">${escapeHtml(row.email)}</div></td>
        <td>${networkMembershipCell(row)}</td>
        <td>${escapeHtml(formatWhen(row.submitted_at))}</td>
        <td><span class="pill">${escapeHtml(row.status)}</span></td>
      </tr>`).join("")
    : `<tr><td colspan="5">No applications match these filters.</td></tr>`;
  const selectAll = `<label class="row-select"><input type="checkbox" data-select-pending${pending ? "" : " disabled"}><span class="select-all-label clip-label">Select all pending</span></label>`;
  const pager = listPager({ path: "/admin", network, status, query, page, pages });
  return shell({
    env,
    title: "Applications · Walton County Business Leaders",
    session,
    admin: true,
    body: `<p class="eyebrow">Admin</p><h1>Applications</h1>
      ${notice(message)}
      ${notice(mailerNote)}
      <p class="lede">Join and application forms from Business Leaders, Builders, and Tourism.</p>
      <form class="filters" method="get" action="/admin">
        <label>Network<select name="network">
          ${option("", network, "All networks")}
          ${option("business", network, "Business Leaders")}
          ${option("builders", network, "Builders")}
          ${option("tourism", network, "Tourism")}
        </select></label>
        <label>Status<select name="status">
          ${option("", status, "All statuses")}
          ${option("pending", status, "Pending")}
          ${option("approved", status, "Approved")}
          ${option("denied", status, "Denied")}
        </select></label>
        <label class="name-search">Name<input type="search" name="q" value="${escapeHtml(query || "")}" maxlength="80" autocomplete="off" placeholder="Type a name"></label>
        <button class="button" type="submit">Filter</button>
      </form>
      <form id="bulk-approve" method="post" action="/admin/applications/bulk-approve">
        <input type="hidden" name="csrf" value="${escapeHtml(session.csrf)}">
        <input type="hidden" name="network" value="${escapeHtml(network || "")}">
        <input type="hidden" name="status" value="${escapeHtml(status || "")}">
        <input type="hidden" name="q" value="${escapeHtml(query || "")}">
        <input type="hidden" name="page" value="${Number(page) > 1 ? escapeHtml(String(page)) : ""}">
        <table class="hub-table bulk-apply"><thead><tr><th class="select-col">${selectAll}</th><th>Person</th><th>Network</th><th>Submitted</th><th>Status</th></tr></thead><tbody>${bodyRows}</tbody></table>
        ${pager}
        <div class="bulk-bar"><button class="button" type="submit" data-approve-selected disabled>Approve selected</button></div>
      </form>
      ${bulkApproveScript()}`,
  });
}

function networkChecks(applied, memberNetworks = [], defaultApplied = false) {
  const member = new Set(memberNetworks || []);
  return networkList().map((item) => {
    const isMember = member.has(item.id);
    const checked = isMember || (defaultApplied && item.id === applied);
    const box = `<input type="checkbox" name="networks" value="${item.id}"${checked ? " checked" : ""}>`;
    const note = applied && item.id === applied
      ? ` <span class="meta">Applied network</span>`
      : (isMember ? ` <span class="meta">Member</span>` : "");
    return `<label>${box} ${escapeHtml(item.name)}${note}</label>`;
  }).join("");
}

function networkApproveScript() {
  return `<script>
(function () {
  var form = document.getElementById("approve-networks");
  if (!form) return;
  form.addEventListener("submit", function (event) {
    var boxes = form.querySelectorAll('input[name="networks"]');
    var any = false;
    for (var i = 0; i < boxes.length; i += 1) if (boxes[i].checked) any = true;
    if (any) return;
    event.preventDefault();
    var note = form.querySelector("[data-network-error]");
    if (!note) return;
    note.hidden = false;
    note.textContent = "Select at least one network.";
  });
})();
</script>`;
}

export function renderApplicationDetail({ session, application, fields, notes = [], message, noteDraft = "", notesReady = true, memberNetworks = [], logins = {}, referrerName = "", env } = {}) {
  const applied = networkById(application.network);
  const actions = `<form id="approve-networks" method="post" action="/admin/applications/${escapeHtml(application.id)}/approve">
      <input type="hidden" name="csrf" value="${escapeHtml(session.csrf)}">
      <fieldset class="check-list">
        <legend>Networks</legend>
        <p class="meta">This application is for ${escapeHtml(applied?.name || "this network")}. Keep that network, add others, or uncheck it to approve this person into a different network. Select at least one network. Unchecking a network removes it.</p>
        <p class="notice" data-network-error hidden>Select at least one network.</p>
        ${networkChecks(application.network, memberNetworks, application.status !== "approved")}
      </fieldset>
      <button class="button" type="submit">${application.status === "approved" ? "Save networks" : "Approve"}</button>
    </form>
    ${networkApproveScript()}
    <form method="post" action="/admin/applications/${escapeHtml(application.id)}/deny">
      <input type="hidden" name="csrf" value="${escapeHtml(session.csrf)}">
      <button class="button secondary" type="submit">Deny</button>
    </form>`;
  const network = networkLabel(application.network);
  const approvedNote = application.status === "approved" ? approvedNetworkNote(application.network, memberNetworks) : "";
  const alsoLine = approvedNote ? `<p class="meta">${escapeHtml(approvedNote)}</p>` : "";
  const email = String(application.email || "").trim();
  const emailHtml = isEmail(email)
    ? `<a class="text-link" href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a>`
    : escapeHtml(email);
  const reviewed = application.reviewed_at
    ? `<p class="meta">Reviewed ${escapeHtml(formatWhen(application.reviewed_at))}${application.reviewed_by ? ` by ${escapeHtml(application.reviewed_by)}` : ""}</p>`
    : "";
  return shell({
    env,
    title: `${application.name} · Application`,
    session,
    admin: true,
    body: `<p class="eyebrow">Application</p><h1>${escapeHtml(application.name)}</h1>
      ${notice(message)}
      <div class="app-summary">
        <p class="app-pills">${statusPill(application.status)}${network ? `<span class="pill">${escapeHtml(network)}</span>` : ""}</p>
        ${alsoLine}
        <p class="meta">Submitted ${escapeHtml(formatWhen(application.submitted_at))}</p>
        <p class="meta">${emailHtml}</p>
        ${referrerName ? `<p class="meta">Referred by ${escapeHtml(referrerName)}</p>` : ""}
        ${loginLine(logins)}
        ${reviewed}
        <p class="meta">MailerLite: ${escapeHtml(application.mailerlite_detail || "Not sent yet")}</p>
        ${sourceLine(application.source_url)}
      </div>
      <div class="card decision-card">
        <h2>Review</h2>
        <div class="row-actions">${actions}</div>
      </div>
      <h2>Responses</h2>
      ${fieldList(fields)}
      <h2>Private notes</h2>
      <p class="meta">Only admins can see these notes. Applicants and members never see them. They stay listed on the member page, and approving also adds them to that member's notes.</p>
      ${notesReady ? `${renderNoteList(notes)}
      <form class="stack" method="post" action="/admin/applications/${escapeHtml(application.id)}/notes">
        <input type="hidden" name="csrf" value="${escapeHtml(session.csrf)}">
        <label>Add a note<textarea name="note" maxlength="4000" required>${escapeHtml(noteDraft || "")}</textarea></label>
        <button class="button" type="submit">Save</button>
      </form>` : `<p class="notice">Application notes need the latest database migration before they can be saved.</p>`}`,
  });
}

function memberListHref(network, sort, query) {
  return adminListHref("/admin/members", { network, sort, query });
}

function memberSortLink(label, sort, current, network, query) {
  const href = memberListHref(network, sort, query);
  const currentAttr = sort === current ? ` aria-current="true"` : "";
  return `<a class="text-link" href="${escapeHtml(href)}"${currentAttr}>${escapeHtml(label)}</a>`;
}

function memberCountLabel(count) {
  return count === 1 ? "1 member" : `${count} members`;
}

function memberSinceText(iso) {
  const when = formatWhen(iso);
  return when ? `${when} CT` : "";
}

function memberEmptyMessage(network, query) {
  if (query && network) return "No members match that name in this network.";
  if (query) return "No members match that name.";
  if (network) return "No approved members in this network.";
  return "No approved members yet.";
}

export function renderMembers({ session, rows, sort = "name", network = "", query = "", page = 1, pages = 1, total, message = "", env } = {}) {
  const option = (value, current, label) => `<option value="${value}"${value === current ? " selected" : ""}>${label}</option>`;
  const count = total == null ? rows.length : Number(total) || 0;
  const bodyRows = rows.length
    ? rows.map((row) => `<tr>
        <td><a class="text-link" href="/admin/members/${escapeHtml(row.id)}">${escapeHtml(row.display_name)}</a><div class="meta">${escapeHtml(row.email)}</div></td>
        <td>${row.networks.map((item) => `<span class="pill">${escapeHtml(networkLabel(item))}</span>`).join(" ")}</td>
        <td><span class="col-label">Member as of</span>${escapeHtml(memberSinceText(row.member_since))}</td>
        <td><span class="col-label">Logins</span>${escapeHtml(String(Number(row.login_count) || 0))}</td>
        <td><span class="col-label">Last login</span>${escapeHtml(formatLoginWhen(row.last_login_at))}</td>
        <td><span class="col-label">Points</span>${escapeHtml(String(Number(row.points) || 0))}</td>
      </tr>`).join("")
    : `<tr><td colspan="6">${escapeHtml(memberEmptyMessage(network, query))}</td></tr>`;
  const sortField = sort === "name" ? "" : `<input type="hidden" name="sort" value="${escapeHtml(sort)}">`;
  const pager = listPager({ path: "/admin/members", network, sort, query, page, pages });
  return shell({
    env,
    title: "Members · Walton County Business Leaders",
    session,
    admin: true,
    body: `<p class="eyebrow">Admin</p><h1>Members</h1>
      ${notice(message)}
      <p class="lede">Approved members and the networks on their account. Logins count each successful sign-in. Points are that member's own total.</p>
      <form class="filters" method="get" action="/admin/members">
        <label>Network<select name="network">
          ${option("", network, "All networks")}
          ${option("business", network, "Business Leaders")}
          ${option("builders", network, "Builders")}
          ${option("tourism", network, "Tourism")}
        </select></label>
        <label class="name-search">Name<input type="search" name="q" value="${escapeHtml(query || "")}" maxlength="80" autocomplete="off" placeholder="Type a name"></label>
        ${sortField}
        <button class="button" type="submit">Filter</button>
      </form>
      <p class="meta">${escapeHtml(memberCountLabel(count))}</p>
      <table class="hub-table"><thead><tr><th>${memberSortLink("Member", "name", sort, network, query)}</th><th>Networks</th><th>Member as of</th><th>${memberSortLink("Logins", "logins", sort, network, query)}</th><th>${memberSortLink("Last login", "last", sort, network, query)}</th><th>Points</th></tr></thead><tbody>${bodyRows}</tbody></table>
      ${pager}`,
  });
}

const PROFILE_ROWS = [
  ["name", "Name"],
  ["company", "Business or company"],
  ["role_title", "Role or title"],
  ["phone", "Phone"],
  ["location", "Location"],
  ["website", "Website"],
  ["bio", "Bio"],
];

function sameAccount(session, member) {
  return String(session?.email || "").trim().toLowerCase() === String(member?.email || "").trim().toLowerCase();
}

function profileText(key, value) {
  const raw = String(value ?? "");
  return key === "bio" ? raw.replace(/\r\n/g, "\n").trim() : raw.trim();
}

function profileValueHtml(key, value) {
  const text = profileText(key, value);
  if (!text) return "";
  if (key === "phone") {
    const display = phoneDisplay(text);
    const href = phoneHref(text);
    return href ? `<a class="text-link" href="${escapeHtml(href)}">${escapeHtml(display)}</a>` : escapeHtml(display);
  }
  if (key === "website") {
    const href = externalUrl(text);
    if (!href) return escapeHtml(text);
    return `<a class="text-link" href="${escapeHtml(href)}" target="_blank" rel="noopener">${escapeHtml(text)}</a>`;
  }
  return escapeHtml(text);
}

function kvGrid(rows) {
  if (!rows.length) return "";
  return `<dl class="kv-grid">${rows.map(([label, value]) => `<div class="kv-row"><dt>${escapeHtml(label)}</dt><dd>${value}</dd></div>`).join("")}</dl>`;
}

function memberContact(email, phone) {
  const parts = [];
  const mail = String(email || "").trim();
  if (mail) {
    parts.push(isEmail(mail)
      ? `<a class="text-link" href="mailto:${escapeHtml(mail)}">${escapeHtml(mail)}</a>`
      : escapeHtml(mail));
  }
  const rawPhone = String(phone || "").trim();
  if (rawPhone) {
    const display = phoneDisplay(rawPhone);
    const href = phoneHref(rawPhone);
    parts.push(href
      ? `<a class="text-link" href="${escapeHtml(href)}">${escapeHtml(display)}</a>`
      : escapeHtml(display));
  }
  return parts.length ? `<p class="member-contact">${parts.join("")}</p>` : "";
}

function memberAnswerList(fields) {
  const entries = orderedResponses(fields);
  if (!entries.length) return `<p class="member-missing">No answers were stored.</p>`;
  const rows = entries.map(([key, value]) => [responseLabel(key), escapeHtml(value == null ? "" : String(value))]);
  return `<details class="app-answers"><summary>Answers</summary>${kvGrid(rows)}</details>`;
}

function profileEditor({ action, session, profile, fields }) {
  const rows = (fields || []).map((field, index) => `<div class="field-row">
    <input type="hidden" name="field_id" value="${escapeHtml(field.id)}">
    <label>Label <input name="field_label" maxlength="60" value="${escapeHtml(field.label)}"></label>
    <label>Value <input name="field_value" maxlength="1000" value="${escapeHtml(field.value)}"></label>
    <label>Remove <input type="checkbox" name="field_remove" value="${index}"></label>
  </div>`).join("");
  const blanks = [0, 1, 2].map(() => `<div class="field-row">
    <input type="hidden" name="field_id" value="">
    <label>Label <input name="field_label" maxlength="60"></label>
    <label>Value <input name="field_value" maxlength="1000"></label>
    <input type="hidden" name="field_remove" value="">
  </div>`).join("");
  const form = (name, label, value, extra = "") => `<label>${label}<input name="${name}" ${extra} value="${escapeHtml(value || "")}"></label>`;
  return `<form class="stack" method="post" action="${action}">
    <input type="hidden" name="csrf" value="${escapeHtml(session.csrf)}">
    ${form("name", "Name", profile.name, 'maxlength="120" autocomplete="name"')}
    ${form("company", "Business or company", profile.company, 'maxlength="160" autocomplete="organization"')}
    ${form("role_title", "Role or title", profile.role_title, 'maxlength="120" autocomplete="organization-title"')}
    ${form("phone", "Phone", profile.phone, 'maxlength="40" autocomplete="tel"')}
    ${form("location", "Location", profile.location, 'maxlength="120"')}
    ${form("website", "Website", profile.website, 'maxlength="300" autocomplete="url"')}
    <label>Short bio<textarea name="bio" maxlength="2000">${escapeHtml(profile.bio || "")}</textarea></label>
    <h2>Custom fields</h2>
    <p>Add up to 20 label and value pairs. Labels can be 60 characters. Values can be 1,000.</p>
    ${rows}${blanks}
    <button class="button" type="submit">Save profile</button>
  </form>`;
}

export function renderMemberDetail({ session, member, profile, fields, applications, notes, applicationNotes = [], message, logins = {}, points = null, env } = {}) {
  const filled = [];
  const missing = [];
  for (const [key, label] of PROFILE_ROWS) {
    const html = profileValueHtml(key, profile?.[key]);
    if (html) filled.push([label, html]);
    else missing.push(label);
  }
  const missingLine = missing.length ? `<p class="member-missing">Not provided: ${escapeHtml(missing.join(", "))}</p>` : "";
  const custom = fields.length
    ? `<h2>Custom fields</h2><section class="card">${kvGrid(fields.map((field) => [field.label, escapeHtml(field.value ?? "")]))}</section>`
    : "";
  const apps = applications.length
    ? applications.map((application) => `<section class="card app-card">
        <div class="app-line">
          <span class="app-network">${escapeHtml(networkLabel(application.network) || String(application.network || "Application"))}</span>
          ${statusPill(application.status)}
          <span class="meta">${escapeHtml(formatWhen(application.submitted_at))}</span>
          <a class="text-link" href="/admin/applications/${escapeHtml(application.id)}">Open application</a>
        </div>
        ${memberAnswerList(application.fields)}
      </section>`).join("")
    : `<p class="member-missing">No applications are stored for this email.</p>`;
  const tags = member.networks.map((network) => `<span class="pill">${escapeHtml(networkLabel(network))}</span>`).join("");
  const carried = applicationNotes.length
    ? `<p class="note-heading">From applications</p>${renderNoteList(applicationNotes)}`
    : "";
  const remove = sameAccount(session, member)
    ? ""
    : `<a class="button danger" href="/admin/members/${escapeHtml(member.id)}/delete">Delete member</a>`;
  return shell({
    env,
    title: `${member.display_name} · Member`,
    session,
    admin: true,
    mainClass: "member-view",
    body: `<p class="eyebrow">Member</p><h1>${escapeHtml(member.display_name)}</h1>
      ${notice(message)}
      <div class="member-meta">
        ${memberContact(member.email, profile?.phone)}
        ${tags ? `<div class="member-tags">${tags}</div>` : ""}
      </div>
      ${loginLine(logins)}
      <p class="meta">Points: ${escapeHtml(String((points || emptyPoints()).total || 0))}</p>
      <p class="meta">${escapeHtml(pointsBreakdown(points || emptyPoints()))}</p>
      <div class="member-actions">
        <a class="button" href="/admin/members/${escapeHtml(member.id)}/edit">Edit profile</a>
        ${remove}
      </div>
      <form class="stack" method="post" action="/admin/members/${escapeHtml(member.id)}/networks">
        <input type="hidden" name="csrf" value="${escapeHtml(session.csrf)}">
        <fieldset class="check-list">
          <legend>Networks</legend>
          <p class="meta">Check every network this person should belong to. Unchecking a network removes it.</p>
          ${networkChecks("", member.networks || [], false)}
        </fieldset>
        <button class="button" type="submit">Save networks</button>
      </form>
      <h2>Profile</h2>
      <section class="card">${kvGrid(filled)}${missingLine}</section>
      ${custom}
      <h2>Applications</h2>${apps}
      <h2>Private notes</h2>
      <p class="meta">Only admins can see this. It is not shown in the member hub and it is not sent to MailerLite.</p>
      ${carried}
      <form class="stack" method="post" action="/admin/members/${escapeHtml(member.id)}/notes">
        <input type="hidden" name="csrf" value="${escapeHtml(session.csrf)}">
        <label>Member notes<textarea name="notes" maxlength="10000">${escapeHtml(notes || "")}</textarea></label>
        <button class="button" type="submit">Save notes</button>
      </form>`,
  });
}

export function renderMemberEdit({ session, member, profile, fields, message, env } = {}) {
  return shell({
    env,
    title: `Edit profile · ${member.display_name}`,
    session,
    admin: true,
    mainClass: "member-view",
    body: `<p class="eyebrow">Member</p><h1>Edit profile</h1>
      ${notice(message)}
      <p class="meta">${escapeHtml(member.display_name)}</p>
      ${memberContact(member.email, "")}
      <p class="meta">Email stays as it is. Sign-in uses this address.</p>
      <p class="meta"><a class="text-link" href="/admin/members/${escapeHtml(member.id)}">Back to member</a></p>
      ${profileEditor({
        action: `/admin/members/${escapeHtml(member.id)}/edit`,
        session,
        profile,
        fields,
      })}`,
  });
}

export function renderMemberDelete({ session, member, message, env } = {}) {
  return shell({
    env,
    title: `Delete member · ${member.display_name}`,
    session,
    admin: true,
    mainClass: "member-view",
    body: `<p class="eyebrow">Member</p><h1>Delete member</h1>
      ${notice(message)}
      <p>This removes ${escapeHtml(member.display_name)} (${escapeHtml(member.email)}) from the hub. The profile, network memberships, sign-in sessions, flagged issues, and ideas are deleted. Applications stay on file and are marked denied so they no longer grant membership.</p>
      <p class="meta">Type the email address to confirm. This cannot be undone.</p>
      <form class="stack" method="post" action="/admin/members/${escapeHtml(member.id)}/delete">
        <input type="hidden" name="csrf" value="${escapeHtml(session.csrf)}">
        <label>Email<input name="confirm_email" type="email" autocomplete="off" required value=""></label>
        <button class="button danger" type="submit">Delete member</button>
      </form>
      <p class="meta"><a class="text-link" href="/admin/members/${escapeHtml(member.id)}">Back to member</a></p>`,
  });
}

export function renderContentList({ session, network, status, rows, env } = {}) {
  const option = (value, current, label) => `<option value="${value}"${value === current ? " selected" : ""}>${label}</option>`;
  const bodyRows = rows.length
    ? rows.map((row) => `<tr>
        <td><a class="text-link" href="/admin/content/${escapeHtml(row.id)}">${escapeHtml(row.title)}</a><div class="meta">${escapeHtml(row.slug)}</div></td>
        <td>${escapeHtml(row.type)}</td>
        <td><span class="pill">${escapeHtml(row.status)}</span>${row.pinned ? ` <span class="pill">Pinned</span>` : ""}</td>
        <td>${escapeHtml(formatWhen(row.created_at))}</td>
        <td>${escapeHtml(formatWhen(row.updated_at))}</td>
        <td>${escapeHtml(formatWhen(row.published_at))}</td>
      </tr>`).join("")
    : `<tr><td colspan="6">No items match these filters.</td></tr>`;
  return shell({
    env,
    title: "Content · Walton County Business Leaders",
    session,
    admin: true,
    body: `<p class="eyebrow">Admin</p><h1>Content</h1>
      <p class="lede">Drafts stay private. Members only see published items for a network they belong to.</p>
      <form class="filters" method="get" action="/admin/content">
        <label>Network<select name="network">
          ${option("business", network, "Business Leaders")}
          ${option("builders", network, "Builders")}
          ${option("tourism", network, "Tourism")}
        </select></label>
        <label>Status<select name="status">
          ${option("", status, "All statuses")}
          ${option("draft", status, "Draft")}
          ${option("published", status, "Published")}
        </select></label>
        <button class="button" type="submit">Filter</button>
        <a class="button" href="/admin/content/new?network=${escapeHtml(network)}">New draft</a>
      </form>
      <table class="hub-table"><thead><tr><th>Title</th><th>Type</th><th>Status</th><th>Created</th><th>Updated</th><th>Published</th></tr></thead><tbody>${bodyRows}</tbody></table>`,
  });
}

export function renderContentEditor({ session, item, message, env } = {}) {
  const isNew = !item.id;
  const action = isNew ? "/admin/content" : `/admin/content/${item.id}`;
  const option = (value, current, label) => `<option value="${value}"${value === current ? " selected" : ""}>${label}</option>`;
  const statusLine = isNew
    ? ""
    : `<p class="meta"><span class="pill">${escapeHtml(item.status)}</span> Created ${escapeHtml(formatWhen(item.created_at))} · Updated ${escapeHtml(formatWhen(item.updated_at))}${item.published_at ? ` · First published ${escapeHtml(formatWhen(item.published_at))}` : ""}</p>`;
  const hasImage = Boolean(!isNew && item.image_key);
  const imagePreview = hasImage ? imageTag(item) : "";
  const removeImage = hasImage
    ? `<form method="post" action="/admin/content/${escapeHtml(item.id)}/image/remove"><input type="hidden" name="csrf" value="${escapeHtml(session.csrf)}"><button class="button secondary" type="submit">Remove image</button></form>`
    : "";
  const fileLabel = hasImage ? "Replace image" : "Featured image";
  const publish = isNew
    ? ""
    : `<div class="row-actions">
        <a class="button secondary" href="/admin/content/${escapeHtml(item.id)}/preview">Preview</a>
        <form method="post" action="/admin/content/${escapeHtml(item.id)}/publish"><input type="hidden" name="csrf" value="${escapeHtml(session.csrf)}"><button class="button" type="submit">Publish</button></form>
        <form method="post" action="/admin/content/${escapeHtml(item.id)}/unpublish"><input type="hidden" name="csrf" value="${escapeHtml(session.csrf)}"><button class="button secondary" type="submit">Unpublish</button></form>
        <form method="post" action="/admin/content/${escapeHtml(item.id)}/pin"><input type="hidden" name="csrf" value="${escapeHtml(session.csrf)}"><input type="hidden" name="pinned" value="${item.pinned ? "0" : "1"}"><button class="button secondary" type="submit">${item.pinned ? "Unpin" : "Pin"}</button></form>
        <form method="post" action="/admin/content/${escapeHtml(item.id)}/delete"><input type="hidden" name="csrf" value="${escapeHtml(session.csrf)}"><button class="button secondary" type="submit">Delete</button></form>
      </div>`;
  return shell({
    env,
    title: isNew ? "New draft · Walton County Business Leaders" : `${item.title} · Edit`,
    session,
    admin: true,
    body: `<p class="eyebrow">Content</p><h1>${isNew ? "New draft" : escapeHtml(item.title)}</h1>
      ${notice(message)}
      ${statusLine}
      ${publish}
      <form class="stack" method="post" action="${action}" enctype="multipart/form-data">
        <input type="hidden" name="csrf" value="${escapeHtml(session.csrf)}">
        <label>Network<select name="network" ${isNew ? "" : "disabled"}>
          ${option("business", item.network, "Business Leaders")}
          ${option("builders", item.network, "Builders")}
          ${option("tourism", item.network, "Tourism")}
        </select></label>
        ${isNew ? "" : `<input type="hidden" name="network" value="${escapeHtml(item.network)}">`}
        <label>Type<select name="type">
          ${option("post", item.type, "Post")}
          ${option("page", item.type, "Page")}
          ${option("announcement", item.type, "Announcement")}
          ${option("resource", item.type, "Resource")}
        </select></label>
        <label>Title<input name="title" maxlength="160" required value="${escapeHtml(item.title || "")}"></label>
        <label>Slug<input name="slug" maxlength="80" value="${escapeHtml(item.slug || "")}" placeholder="Leave blank to build one from the title"></label>
        <label>Description<textarea name="description" maxlength="1000">${escapeHtml(item.description || "")}</textarea></label>
        <label>Link<input name="link_url" maxlength="500" value="${escapeHtml(item.link_url || "")}" placeholder="https://example.com"></label>
        <label>Body<textarea name="body" maxlength="20000">${escapeHtml(item.body || "")}</textarea></label>
        <p class="meta">Write plain text or Markdown. Raw HTML is shown as text, not run. A paragraph that starts with Photo: is shown as small print. Start any other paragraph with ^ and a space for the same small print.</p>
        <label>Pin this item<input type="checkbox" name="pinned" value="1"${item.pinned ? " checked" : ""}></label>
        <label>Show on all networks<input type="checkbox" name="share_all" value="1"${item.share_all ? " checked" : ""}></label>
        <p class="meta">Checked items appear in Latest for every network. Leave it unchecked to keep this item on the network above.</p>
        <h2>Featured image</h2>
        ${imagePreview}
        <label>${fileLabel}<input type="file" name="image" accept="image/jpeg,image/png,image/webp"></label>
        <label>Image description<input name="image_alt" maxlength="180" value="${escapeHtml(item.image_alt || "")}"${hasImage ? " required" : ""}></label>
        <button class="button" type="submit">${isNew ? "Save draft" : "Save"}</button>
      </form>
      ${removeImage}`,
  });
}

export function renderPreview({ session, item, env } = {}) {
  const banner = item.status === "published"
    ? "Admin preview. Members of this network can see this published item."
    : "Admin preview. Members cannot see this draft.";
  return shell({
    env,
    title: `Preview · ${item.title}`,
    session,
    admin: true,
    body: `<div class="preview-banner"><div class="container">${escapeHtml(banner)} <a href="/admin/content/${escapeHtml(item.id)}">Back to editor</a></div></div>${renderItemArticle(item)}`,
  });
}

function issueField(label, value) {
  const text = String(value ?? "").trim();
  return `<div class="response-item"><dt>${escapeHtml(label)}</dt><dd>${text ? escapeHtml(text) : `<span class="response-empty">Not provided</span>`}</dd></div>`;
}

export function renderFlagForm({ session, admin, network, also = [], draft = {}, message = "", env } = {}) {
  const brand = networkById(network);
  const name = brand?.name || networkLabel(network);
  const checked = draft.contact_ok ? " checked" : "";
  return shell({
    env,
    title: `${ACTION_COPY.flagTitle} · ${name}`,
    session,
    admin,
    network,
    also,
    body: `<p class="eyebrow">${escapeHtml(name)}</p><h1>${escapeHtml(ACTION_COPY.flagTitle)}</h1>
      <p class="lede">${escapeHtml(FLAG_PROMPT)}</p>
      ${notice(message)}
      <form class="stack" method="post" action="/hub/${escapeHtml(network)}/flag" enctype="multipart/form-data">
        <input type="hidden" name="csrf" value="${escapeHtml(session.csrf)}">
        <label>What's the issue?<input name="title" maxlength="160" required value="${escapeHtml(draft.title || "")}"></label>
        <label>What's happening?<textarea name="body" maxlength="8000" required>${escapeHtml(draft.body || "")}</textarea></label>
        <label>Where is it?<input name="where" maxlength="300" value="${escapeHtml(draft.where_text || "")}" placeholder="Address, road, or countywide"></label>
        <label>Is there a meeting or deadline coming up?<input type="date" name="deadline" value="${escapeHtml(draft.deadline || "")}"></label>
        <label>Links or documents<input name="link_url" maxlength="500" value="${escapeHtml(draft.link_url || "")}" placeholder="https://example.com" inputmode="url"></label>
        <label>Files<input type="file" name="files" multiple accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.docx,application/pdf,image/jpeg,image/png,image/webp,image/gif,application/vnd.openxmlformats-officedocument.wordprocessingml.document"></label>
        <p class="meta">PDF, images, or Word documents. Up to 5 files, 10 MB each.</p>
        <label>How does it affect you or your business?<textarea name="effect" maxlength="4000">${escapeHtml(draft.effect || "")}</textarea></label>
        <fieldset class="check-list">
          <label><input type="checkbox" name="contact_ok" value="1"${checked}> OK to contact me about this</label>
        </fieldset>
        <button class="button" type="submit">Send</button>
      </form>`,
  });
}

export function renderMemberIdeas({ session, rows, message = "", env } = {}) {
  const bodyRows = rows.length
    ? rows.map((row) => `<tr id="idea-${escapeHtml(row.id)}">
        <td><span class="pill">${escapeHtml(networkLabel(row.network))}</span></td>
        <td>${escapeHtml(row.display_name || "")}<div class="meta">${escapeHtml(row.email || "")}</div></td>
        <td>${escapeHtml(formatWhen(row.created_at))} CT</td>
        <td class="idea-text">${escapeHtml(row.body || "")}</td>
        <td>${row.status === "read"
          ? `<span class="pill">Read</span>`
          : `<form method="post" action="/admin/ideas/${escapeHtml(row.id)}/read">
              <input type="hidden" name="csrf" value="${escapeHtml(session.csrf)}">
              <button class="button secondary" type="submit">Mark read</button>
            </form>`}</td>
      </tr>`).join("")
    : `<tr><td colspan="5">No ideas yet.</td></tr>`;
  return shell({
    env,
    title: "Ideas · Walton County Business Leaders",
    session,
    admin: true,
    body: `<p class="eyebrow">Admin</p><h1>Ideas</h1>
      ${notice(message)}
      <p class="lede">Ideas members sent from their network hub.</p>
      <table class="hub-table"><thead><tr><th>Network</th><th>Member</th><th>Date</th><th>Idea</th><th>Status</th></tr></thead><tbody>${bodyRows}</tbody></table>`,
  });
}

export function renderFlaggedIssues({ session, rows, counts = null, sort = "", env } = {}) {
  const board = counts instanceof Map;
  const stat = (row) => (board ? counts.get(row.id) || { support: 0, oppose: 0, comments: 0, board_visible: 0 } : null);
  const sorted = board && sort === "comments"
    ? [...rows].sort((a, b) => (stat(b).comments - stat(a).comments) || String(b.created_at).localeCompare(String(a.created_at)))
    : rows;
  const cols = board ? 8 : 5;
  const bodyRows = sorted.length
    ? sorted.map((row) => {
      const extra = board
        ? `<td><span class="pill">${stat(row).board_visible ? "On the board" : stat(row).accepted_at ? "Hidden" : "Private"}</span></td>
        <td>${stat(row).support} / ${stat(row).oppose}</td>
        <td>${stat(row).comments}</td>`
        : "";
      return `<tr>
        <td><span class="pill">${escapeHtml(networkLabel(row.network))}</span></td>
        <td>${escapeHtml(row.display_name || "")}<div class="meta">${escapeHtml(row.email || "")}</div></td>
        <td><a class="text-link" href="/admin/issues/${escapeHtml(row.id)}">${escapeHtml(row.title)}</a></td>
        <td>${escapeHtml(formatWhen(row.created_at))}</td>
        <td><span class="pill">${escapeHtml(issueStatusLabel(row.status))}</span></td>
        ${extra}
      </tr>`;
    }).join("")
    : `<tr><td colspan="${cols}">No flagged issues yet.</td></tr>`;
  const extraHead = board ? `<th>Board</th><th>Support / Oppose</th><th>Comments</th>` : "";
  const sortLine = board
    ? `<p class="meta">Sort: ${sort === "comments" ? `<a class="text-link" href="/admin/issues">Newest first</a> · <strong>Most comments</strong>` : `<strong>Newest first</strong> · <a class="text-link" href="/admin/issues?sort=comments">Most comments</a>`}</p>`
    : "";
  return shell({
    env,
    title: "Flagged issues · Walton County Business Leaders",
    session,
    admin: true,
    body: `<p class="eyebrow">Admin</p><h1>Flagged issues</h1>
      <p class="lede">Issues members sent from their network hub.${board ? " Vote and comment counts are admin only." : ""}</p>
      ${sortLine}
      <table class="hub-table"><thead><tr><th>Network</th><th>Member</th><th>Title</th><th>Date</th><th>Status</th>${extraHead}</tr></thead><tbody>${bodyRows}</tbody></table>`,
  });
}

export function renderFlaggedIssue({ session, issue, files = [], message = "", board = null, env } = {}) {
  const options = ISSUE_STATUSES.map((item) => `<option value="${item.id}"${item.id === issue.status ? " selected" : ""}>${item.label}</option>`).join("");
  const fileList = files.length
    ? `<ul>${files.map((file) => `<li><a class="text-link" href="/admin/issues/${escapeHtml(issue.id)}/files/${escapeHtml(file.id)}">${escapeHtml(file.filename)}</a></li>`).join("")}</ul>`
    : `<p>No files attached.</p>`;
  const link = safeUrl(issue.link_url);
  const linkHtml = link
    ? `<a class="text-link" href="${escapeHtml(link)}" target="_blank" rel="noopener">${escapeHtml(issue.link_url)}</a>`
    : `<span class="response-empty">Not provided</span>`;
  return shell({
    env,
    title: `${issue.title} · Flagged issue`,
    session,
    admin: true,
    body: `<p class="eyebrow">Flagged issue</p><h1>${escapeHtml(issue.title)}</h1>
      ${notice(message)}
      <p class="meta"><a class="text-link" href="/admin/issues">All flagged issues</a></p>
      <p class="app-pills"><span class="pill">${escapeHtml(networkLabel(issue.network))}</span><span class="pill">${escapeHtml(issueStatusLabel(issue.status))}</span></p>
      <p class="meta">${escapeHtml(issue.display_name || "")} · ${escapeHtml(issue.email || "")}</p>
      <p class="meta">Flagged ${escapeHtml(formatWhen(issue.created_at))}</p>
      <form class="filters" method="post" action="/admin/issues/${escapeHtml(issue.id)}/status">
        <input type="hidden" name="csrf" value="${escapeHtml(session.csrf)}">
        <label>Status<select name="status">${options}</select></label>
        <button class="button" type="submit">Save status</button>
      </form>
      <dl class="response-grid">
        ${issueField("What's the issue?", issue.title)}
        <div class="response-item response-wide"><dt>What's happening?</dt><dd class="issue-body">${escapeHtml(issue.body || "")}</dd></div>
        ${issueField("Where is it?", issue.where_text)}
        ${issueField("Is there a meeting or deadline coming up?", issue.deadline)}
        <div class="response-item"><dt>Links or documents</dt><dd>${linkHtml}</dd></div>
        <div class="response-item response-wide"><dt>How does it affect you or your business?</dt><dd class="issue-body">${String(issue.effect || "").trim() ? escapeHtml(issue.effect) : `<span class="response-empty">Not provided</span>`}</dd></div>
        ${issueField("OK to contact me about this", issue.contact_ok ? "Yes" : "No")}
      </dl>
      <h2>Files</h2>
      ${fileList}
      ${board ? renderBoardAdminPanel({ session, issue, board }) : ""}`,
  });
}

export function renderMessage({ title, message, session, admin, network, also, env } = {}) {
  return shell({
    env,
    title,
    session,
    admin,
    network,
    also,
    body: `<p class="eyebrow">${network && networkById(network) ? escapeHtml(networkById(network).name) : "Members"}</p><h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p>`,
  });
}

export function renderUnavailable(message, env) {
  return shell({
    env,
    title: "Not ready",
    header: "plain",
    body: `<p class="eyebrow">Members</p><h1>Not ready yet</h1><p>${escapeHtml(message)}</p>`,
  });
}

const BOARD_CSS = `
  main.board-page { font-size: 20px; line-height: 1.6; }
  main.board-page h1 { font-size: clamp(38px, 6vw, 54px); }
  main.board-page .lede { font-size: 21px; max-width: 46rem; line-height: 1.55; }
  main.board-page .notice { font-size: 19px; }
  main.board-page h2.board-group { font-size: 32px; margin: 40px 0 0; }
  .board-list { list-style: none; margin: 28px 0 0; padding: 0; display: grid; gap: 24px; }
  .board-item { background: #fff; border: 2px solid rgba(0, 24, 64, 0.14); border-left: 8px solid var(--accent, #001840); border-radius: 14px; padding: 26px 28px; }
  main.board-page .board-item h2 { font-size: 30px; margin: 12px 0 10px; line-height: 1.2; }
  main.board-page .board-item p { font-size: 20px; margin: 0 0 16px; line-height: 1.55; }
  main.board-page .board-status { display: inline-block; font-size: 17px; font-weight: 700; letter-spacing: 0.01em; padding: 6px 16px; border-radius: 999px; background: #eef2f8; color: #001840; }
  main.board-page .board-status.closed { background: #e7f4ea; color: #1d5a2c; }
  main.board-page .board-position { display: inline-block; font-size: 18px; font-weight: 800; letter-spacing: 0.01em; padding: 8px 16px; border-radius: 10px; margin: 0 8px 8px 0; }
  main.board-page .board-position.support { background: #e7f4ea; color: #1d5a2c; }
  main.board-page .board-position.oppose { background: #fdecea; color: #8a1f11; }
  main.board-page .board-position.reviewing { background: #fff4d6; color: #6a4b00; }
  main.board-page .board-line { font-size: 22px; font-weight: 700; margin: 0 0 12px; line-height: 1.35; }
  .board-links { list-style: none; margin: 0 0 16px; padding: 0; display: grid; gap: 8px; }
  main.board-page .board-links a { font-size: 20px; font-weight: 700; overflow-wrap: anywhere; }
  .board-files { margin: 0 0 16px; }
  main.board-page .board-files h3 { font-size: 22px; margin: 0 0 10px; }
  .board-files ul { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 10px; }
  main.board-page .board-files .button { width: auto; max-width: 100%; white-space: normal; overflow-wrap: anywhere; text-align: left; }
  main.board-page .board-item h2 { margin-bottom: 8px; }
  main.board-page .button { font-size: 20px; font-weight: 700; letter-spacing: 0; text-transform: none; min-height: 64px; padding: 18px 26px; border-radius: 12px; cursor: pointer; line-height: 1.2; }
  .board-summary-row { display: flex; flex-wrap: wrap; gap: 14px; margin: 22px 0 0; }
  main.board-page .board-summary-row .board-stat { background: #fff; border: 2px solid rgba(0, 24, 64, 0.14); border-radius: 12px; padding: 14px 22px; font-size: 20px; font-weight: 700; }
  main.board-page .board-summary-row .board-stat strong { font-size: 30px; display: block; line-height: 1.1; }
  main.board-page .board-level { display: inline-block; font-size: 18px; font-weight: 800; padding: 8px 16px; border-radius: 10px; margin: 0 8px 8px 0; }
  main.board-page .board-level.involved { background: #e4eefc; color: #0b3a82; }
  main.board-page .board-level.formal { background: #001840; color: #fff; }
  main.board-page .board-dates { font-size: 19px; font-weight: 700; margin: 0 0 14px; }
  main.board-page .board-dates.closed { color: #8a1f11; }
  .board-split { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; margin-top: 18px; align-items: start; }
  @media (max-width: 820px) { .board-split { grid-template-columns: 1fr; } }
  .board-vote { margin-top: 8px; }
  .board-vote h3 { font-size: 22px; margin: 8px 0 10px; }
  .board-vote form { margin: 0 0 14px; }
  main.board-page .board-vote .button { width: 100%; text-align: left; font-size: 21px; }
  main.board-page .board-vote .button.voted { background: #1d5a2c; border-color: #1d5a2c; color: #fff; }
  main.board-page .board-vote .button.voted.opposed { background: #8a1f11; border-color: #8a1f11; color: #fff; }
  main.board-page .board-vote .button .your-vote { display: block; font-size: 16px; font-weight: 700; margin-top: 2px; }
  main.board-page .board-vote .button[disabled] { opacity: 0.7; cursor: not-allowed; }
  .vote-graph { position: relative; margin-top: 10px; }
  main.board-page .board-item .vote-sample-label { display: inline-block; margin: 0 0 8px; font-size: 16px; font-weight: 800; letter-spacing: 0.04em; color: #6a4b00; background: #fff4d6; border-radius: 8px; padding: 4px 10px; }
  .vote-scale { position: relative; z-index: 2; height: 28px; margin: 0 0 2px; }
  .vote-scale .vote-mark { position: absolute; top: 0; bottom: 0; width: 0; }
  .vote-mark-label { position: absolute; top: 0; font-size: 15px; font-weight: 800; color: #001840; line-height: 1.2; white-space: nowrap; }
  .vote-mark.involved .vote-mark-label { right: 6px; text-align: right; }
  .vote-mark.formal .vote-mark-label { left: 6px; text-align: left; }
  .vote-help { display: inline-block; position: relative; margin-left: 4px; vertical-align: -3px; }
  .vote-help summary {
    display: inline-flex; align-items: center; justify-content: center; position: relative;
    width: 18px; height: 18px; padding: 0; border: 1.5px solid #001840; border-radius: 50%;
    background: #fff; color: #001840; font: inherit; font-size: 12px; font-weight: 800; line-height: 1;
    list-style: none; cursor: pointer;
  }
  .vote-help summary::-webkit-details-marker { display: none; }
  .vote-help summary::marker { content: ""; }
  .vote-help summary::before { content: ""; position: absolute; inset: -8px; }
  .vote-help summary:focus-visible { outline: 2px solid #001840; outline-offset: 2px; }
  .vote-help[open] summary { background: #001840; color: #fff; }
  .vote-help-text {
    display: none; position: absolute; z-index: 3; top: calc(100% + 34px); right: 0;
    width: min(16rem, 56vw); box-sizing: border-box; margin: 0; padding: 10px 12px;
    background: #fff; color: #001840; border: 2px solid #001840; border-radius: 10px;
    box-shadow: 0 8px 24px rgba(0, 24, 64, 0.18);
    font-size: 15px; font-weight: 600; line-height: 1.35; letter-spacing: 0;
    text-align: left; white-space: normal;
  }
  .vote-help-text::before { content: ""; position: absolute; left: 0; right: 0; top: -40px; height: 40px; }
  details.vote-help:hover::details-content,
  details.vote-help:has(summary:focus-visible)::details-content,
  details.vote-help[open]::details-content { display: block; content-visibility: visible; }
  .vote-help:hover .vote-help-text,
  .vote-help:has(summary:focus-visible) .vote-help-text,
  .vote-help[open] .vote-help-text { display: block; }
  .vote-results { margin: 0; padding: 0; list-style: none; display: grid; gap: 14px; }
  main.board-page .vote-results li { font-size: 20px; font-weight: 700; }
  main.board-page .vote-pct { margin: 0 0 6px; }
  .vote-track { position: relative; }
  .vote-bar { background: #e8ecf3; border-radius: 8px; height: 22px; overflow: hidden; }
  .vote-bar span { display: block; height: 100%; background: #1d5a2c; }
  .vote-bar.oppose span { background: #8a1f11; }
  .vote-tick { position: absolute; top: -3px; bottom: -3px; width: 0; border-left: 2px solid #001840; pointer-events: none; }
  @media (max-width: 560px) {
    .vote-scale { height: 46px; }
    .vote-mark-label { font-size: 15px; }
    .vote-mark.involved .vote-mark-label { top: 0; }
    .vote-mark.formal .vote-mark-label { top: 22px; left: auto; right: 0; text-align: right; }
    .vote-mark.involved .vote-help-text { top: 70px; }
    .vote-mark.formal .vote-help-text { top: 48px; }
  }
  main.board-page .board-note { font-size: 18px; color: #4a5563; margin: 10px 0 0; }
  .board-split .board-comment { margin-top: 0; }
  main.board-page .board-comment textarea { width: 100%; min-height: 160px; font-size: 20px; padding: 14px; border-radius: 10px; border: 2px solid rgba(0, 24, 64, 0.3); margin: 10px 0 16px; font-family: inherit; box-sizing: border-box; }
  main.board-page .board-comment label { font-size: 22px; font-weight: 800; display: block; margin-top: 8px; }
  main.board-page .board-comment .button { width: 100%; }
  main.board-page .board-private { font-size: 18px; color: #4a5563; margin: 0 0 8px; }
  main.board-page .board-empty { font-size: 20px; padding: 24px; background: #fff; border-radius: 14px; }
  main.board-page .text-link { font-size: 19px; }
  .board-teaser { margin: 0 0 28px; padding: 26px 28px; background: #fff; border-radius: 14px; border: 2px solid rgba(0, 24, 64, 0.12); }
  .board-teaser h2 { margin-top: 0; font-size: 30px; }
  .board-teaser p { font-size: 20px; line-height: 1.55; }
  .board-teaser .button { font-size: 19px; font-weight: 700; text-transform: none; letter-spacing: 0; min-height: 60px; padding: 16px 26px; }
`;

const BOARD_STATUS_CLASS = { looking: "looking", action: "progress", closed: "closed" };

export function boardTeaser(network) {
  return `<section class="board-teaser" aria-labelledby="board-teaser-title">
    <h2 id="board-teaser-title">${escapeHtml(BOARD_TITLE)}</h2>
    <p>See the county issues members raised that we are working on. Each one states the proposal and shows our position. Vote to say where you stand, see how members are leaning, and share your thoughts with us. Only the admin sees your name, your vote, and your comment.</p>
    <a class="button" href="/hub/${escapeHtml(network)}/issues">Open the Issue Dashboard</a>
  </section>`;
}

function boardVoteButton(network, session, issue, stance, label) {
  const on = issue.stance === stance;
  const votedClass = on ? (stance === "oppose" ? " voted opposed" : " voted") : "";
  const disabled = issue.closed ? " disabled" : "";
  return `<form method="post" action="/hub/${escapeHtml(network)}/issues/${escapeHtml(issue.id)}/vote">
          <input type="hidden" name="csrf" value="${escapeHtml(session.csrf)}">
          <input type="hidden" name="stance" value="${escapeHtml(stance)}">
          <button class="button${votedClass}" type="submit" aria-pressed="${on ? "true" : "false"}"${disabled}>${escapeHtml(label)}${on ? `<span class="your-vote">Your vote</span>` : ""}</button>
        </form>`;
}

function thresholdHelp(label, text) {
  return `<details class="vote-help" name="vote-threshold"><summary aria-label="What ${escapeHtml(label)} means">?</summary><span class="vote-help-text">${escapeHtml(text)}</span></details>`;
}

function voteThresholdMarks() {
  const involved = Math.round(INVOLVED_SHARE * 100);
  const formal = Math.round(FORMAL_SHARE * 100);
  const involvedLabel = `Involved ${involved}%`;
  const formalLabel = `Formal stance ${formal}%`;
  const involvedText = `When ${involved}% or more of the votes cast are on one side, the issue is marked Involved, meaning members are weighing in.`;
  const formalText = `When ${formal}% or more of the votes cast are on one side, the network can take a formal stance and speak at Board of County Commissioners meetings.`;
  const ticks = `<i class="vote-tick involved" style="left:${involved}%"></i><i class="vote-tick formal" style="left:${formal}%"></i>`;
  const scale = `<div class="vote-scale">
        <div class="vote-mark involved" style="left:${involved}%"><div class="vote-mark-label">${involvedLabel}${thresholdHelp(involvedLabel, involvedText)}</div></div>
        <div class="vote-mark formal" style="left:${formal}%"><div class="vote-mark-label">${formalLabel}${thresholdHelp(formalLabel, formalText)}</div></div>
      </div>`;
  return { involved, formal, ticks, scale };
}

// Example split for the sample graph shown while results are still hidden.
// These are not live votes. They add up to 100.
const SAMPLE_SUPPORT_PCT = 95;
const SAMPLE_OPPOSE_PCT = 5;

function voteGraph({ supportLabel, opposeLabel, support, oppose, sample = false }) {
  const marks = voteThresholdMarks();
  const sampleNote = sample ? "Sample. " : "";
  const row = (label, pct, kind) => `<li>
        <p class="vote-pct">${escapeHtml(label)}: ${pct}%</p>
        <div class="vote-track">
          <div class="vote-bar ${kind}" role="img" aria-label="${sampleNote}${escapeHtml(label)} ${pct} percent. Involved at ${marks.involved} percent, Formal stance at ${marks.formal} percent"><span style="width:${pct}%"></span></div>
          ${marks.ticks}
        </div>
      </li>`;
  const sampleLabel = sample ? `<p class="vote-sample-label">SAMPLE</p>` : "";
  return `<div class="vote-graph${sample ? " vote-sample" : ""}">
        ${sampleLabel}${marks.scale}
        <ul class="vote-results">${row(supportLabel, support, "support")}${row(opposeLabel, oppose, "oppose")}</ul>
      </div>`;
}

function boardResults(issue) {
  if (!issue.percents) {
    if (issue.closed) return `<p class="board-note">Voting is closed. No votes were cast.</p>`;
    const votes = Number(issue.votes) || 0;
    if (votes < RESULTS_VOTE_FLOOR) {
      const change = issue.stance ? " You can change your vote until voting closes." : "";
      return `<p class="board-note">Results will show after 20% of our members' votes are in.${change}</p>
        ${voteGraph({ supportLabel: issue.labels.support, opposeLabel: issue.labels.oppose, support: SAMPLE_SUPPORT_PCT, oppose: SAMPLE_OPPOSE_PCT, sample: true })}`;
    }
    return `<p class="board-note">Vote to see how other members are leaning. You can change your vote until voting closes.</p>`;
  }
  const { support, oppose } = issue.percents;
  return `${voteGraph({ supportLabel: issue.labels.support, opposeLabel: issue.labels.oppose, support, oppose })}
        <p class="board-note">Percentages of the votes cast so far. Names and vote counts are never shown.${issue.closed ? "" : " You can change your vote until voting closes."}</p>`;
}

function boardLevelBadge(issue) {
  if (issue.level === "formal") return `<span class="board-level formal">Formal stance: we can speak at County Commission meetings</span>`;
  if (issue.level === "involved") return `<span class="board-level involved">Involved: members are weighing in</span>`;
  return "";
}

function boardDetailLinks(issue) {
  const links = Array.isArray(issue.links) ? issue.links : [];
  if (!links.length) return "";
  return `<ul class="board-links">${links.map((link) => `<li><a class="text-link" href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.label || link.url)}</a></li>`).join("")}</ul>`;
}

function boardDetailFiles(network, issue) {
  const files = Array.isArray(issue.files) ? issue.files : [];
  if (!files.length) return "";
  return `<div class="board-files"><h3>Documents</h3><ul>${files.map((file) => `<li><a class="button secondary" href="/hub/${escapeHtml(network)}/issues/${escapeHtml(issue.id)}/files/${escapeHtml(file.id)}">${escapeHtml(file.filename || "Document")}</a></li>`).join("")}</ul></div>`;
}

function boardLinkRows(issue) {
  const draft = boardLinkDraft(issue);
  const rows = [];
  for (let i = 0; i < BOARD_LINK_SLOTS; i += 1) {
    const link = draft[i] || { url: "", label: "" };
    rows.push(`<div class="board-link-row">
          <label>Link label<input name="board_link_label" maxlength="${BOARD_LINK_LABEL_LIMIT}" value="${escapeHtml(link.label || "")}" placeholder="County agenda"></label>
          <label>Web address<input name="board_link_url" maxlength="500" value="${escapeHtml(link.url || "")}" placeholder="https://" inputmode="url"></label>
        </div>`);
  }
  return rows.join("");
}

function boardNetworkChecks(selected) {
  const picked = new Set(selected || []);
  return `<div class="board-network-picks">${NETWORK_IDS.map((id) => {
    const checked = picked.has(id) ? " checked" : "";
    return `<label><input type="checkbox" name="board_network" value="${id}"${checked}> ${escapeHtml(networkLabel(id))}</label>`;
  }).join("")}</div>`;
}

function boardFilePicks(issue, files) {
  const rows = Array.isArray(files) ? files : [];
  if (!rows.length) return `<p class="meta">No files on this issue yet.</p>`;
  return `<ul class="board-file-picks">${rows.map((file) => {
    const checked = Number(file.member_visible) === 1 ? " checked" : "";
    return `<li><label><input type="checkbox" name="show_file" value="${escapeHtml(file.id)}"${checked}> Show on the member card</label> <a class="text-link" href="/admin/issues/${escapeHtml(issue.id)}/files/${escapeHtml(file.id)}">${escapeHtml(file.filename || "File")}</a></li>`;
  }).join("")}</ul>`;
}

const BOARD_FILE_ACCEPT = ".pdf,.png,.jpg,.jpeg,.webp,.gif,.docx,application/pdf,image/jpeg,image/png,image/webp,image/gif,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

function boardItem(network, session, issue, commentOpen, commentDraft, commentError) {
  const statusClass = BOARD_STATUS_CLASS[issue.status] || "looking";
  const position = issue.position || "reviewing";
  const error = commentError ? `<p class="notice" role="alert">${escapeHtml(commentError)}</p>` : "";
  const closesLabel = closeDateLabel(issue.closesOn);
  const dates = issue.closed
    ? `<p class="board-dates closed">Voting closed on ${escapeHtml(closesLabel)}. Results are shown below.</p>`
    : closesLabel
      ? `<p class="board-dates">Voting is open through ${escapeHtml(closesLabel)}.</p>`
      : `<p class="board-dates">Voting is open.</p>`;
  const formalNote = issue.level === "formal"
    ? `<p class="board-note">At least 70% of the votes cast are on the leading side, so the network can take a formal stance on this and speak at Board of County Commissioners meetings.</p>`
    : "";
  return `<li class="board-item" id="issue-${escapeHtml(issue.id)}">
    <span class="board-position ${escapeHtml(position)}">Our position: ${escapeHtml(boardPositionLabel(position))}</span>
    <span class="board-status ${statusClass}">${escapeHtml(issueStatusLabel(issue.status))}</span>
    ${boardLevelBadge(issue)}
    <h2>${escapeHtml(issue.title)}</h2>
    ${issue.line ? `<p class="board-line">${escapeHtml(issue.line)}</p>` : ""}
    ${issue.summary ? `<p class="issue-body">${escapeHtml(issue.summary)}</p>` : ""}
    ${boardDetailLinks(issue)}
    ${boardDetailFiles(network, issue)}
    ${dates}
    <div class="board-split">
      <div class="board-vote">
        <h3>Where do you stand?</h3>
        ${boardVoteButton(network, session, issue, "support", issue.labels.support)}
        ${boardVoteButton(network, session, issue, "oppose", issue.labels.oppose)}
        ${boardResults(issue)}
        ${formalNote}
      </div>
      <form class="board-comment" method="post" action="/hub/${escapeHtml(network)}/issues/${escapeHtml(issue.id)}/comment">
        <input type="hidden" name="csrf" value="${escapeHtml(session.csrf)}">
        ${error}
        <label for="comment-${escapeHtml(issue.id)}">Share your thoughts with us</label>
        <p class="board-private">Only the admin sees this. Other members never see your comment or your name.</p>
        <textarea id="comment-${escapeHtml(issue.id)}" name="body" maxlength="${COMMENT_LIMIT}" required>${escapeHtml(commentDraft || "")}</textarea>
        <button class="button" type="submit">Send comment</button>
      </form>
    </div>
  </li>`;
}

export function renderIssueBoard({ session, admin, network, also = [], issues = [], message = "", commentFor = "", commentDraft = "", commentError = "", env } = {}) {
  const brand = networkById(network);
  const name = brand?.name || networkLabel(network);
  const cards = (rows) => `<ul class="board-list">${rows.map((issue) => boardItem(network, session, issue, issue.id === commentFor, issue.id === commentFor ? commentDraft : "", issue.id === commentFor ? commentError : "")).join("")}</ul>`;
  const openIssues = issues.filter((issue) => !issue.closed);
  const pastIssues = issues.filter((issue) => issue.closed);
  const list = issues.length
    ? `${openIssues.length ? `<h2 class="board-group">Open for voting</h2>${cards(openIssues)}` : ""}${pastIssues.length ? `<h2 class="board-group">Past issues, voting closed</h2>${cards(pastIssues)}` : ""}`
    : `<p class="board-empty">Nothing is on the board yet. When the admin accepts a flagged county issue, it shows up here.</p>`;
  const openCount = issues.filter((issue) => !issue.closed).length;
  const closedCount = issues.length - openCount;
  const formalCount = issues.filter((issue) => issue.level === "formal").length;
  const summary = issues.length
    ? `<div class="board-summary-row" aria-label="Issues at a glance">
        <div class="board-stat"><strong>${openCount}</strong>Open for voting</div>
        <div class="board-stat"><strong>${closedCount}</strong>Voting closed</div>
        <div class="board-stat"><strong>${formalCount}</strong>Formal stance</div>
      </div>`
    : "";
  return shell({
    env,
    title: `${BOARD_TITLE} · ${name}`,
    session,
    admin,
    network,
    also,
    mainClass: "board-page",
    body: `<style>${BOARD_CSS}</style>
      <p class="eyebrow">${escapeHtml(name)}</p>
      <h1>${escapeHtml(BOARD_TITLE)}</h1>
      <p class="lede">This is where we list county issues members flagged that we are looking into, newest first. Each card states the proposal and shows our position. Vote on each one, change your vote any time until voting closes, and share your thoughts with us. Only the admin sees who voted and what they wrote. Members see percentages only.</p>
      ${summary}
      ${notice(message)}
      ${list}
      <p style="margin-top:32px"><a class="button secondary" href="/hub/${escapeHtml(network)}/flag">${escapeHtml(ACTION_COPY.flagTitle)}</a> <a class="text-link" href="/hub/${escapeHtml(network)}" style="margin-left:14px">Back to the hub</a></p>
      <script>
      document.addEventListener("click", (event) => {
        const target = event.target;
        const help = target && target.closest ? target.closest(".vote-help") : null;
        document.querySelectorAll("details.vote-help[open]").forEach((item) => {
          if (item !== help) item.open = false;
        });
      });
      </script>`,
  });
}

export function renderBoardAdminPanel({ session, issue, board }) {
  const visible = Number(issue.board_visible) === 1;
  const options = BOARD_STATUSES.map((item) => `<option value="${item.id}"${item.id === issue.status ? " selected" : ""}>${item.label}</option>`).join("");
  const position = issue.board_position || "reviewing";
  const positions = BOARD_POSITIONS.map((item) => `<label style="display:block;margin:8px 0;font-weight:700"><input type="radio" name="board_position" value="${item.id}"${item.id === position ? " checked" : ""}> ${escapeHtml(item.label)}</label>`).join("");
  const descriptionValue = String(issue.board_summary || "").trim() || (issue.accepted_at ? "" : String(issue.body || ""));
  const stateLine = visible
    ? `<span class="pill">On the board</span>`
    : issue.accepted_at ? `<span class="pill">Hidden from the board</span>` : `<span class="pill">Private, not on the board</span>`;
  const voterList = (rows, empty) => rows.length
    ? `<ul>${rows.map((row) => `<li>${escapeHtml(row.display_name || "")} · ${escapeHtml(row.email || "")} <span class="meta">${escapeHtml(formatWhen(row.created_at))} CT</span></li>`).join("")}</ul>`
    : `<p>${empty}</p>`;
  const f = issue;
  const supportLabel = String(f.vote_support_label || "").trim();
  const opposeLabel = String(f.vote_oppose_label || "").trim();
  const closesOn = String(f.vote_closes_on || "").trim();
  const memberDate = /^\d{4}-\d{2}-\d{2}$/.test(String(f.deadline || "")) ? f.deadline : "";
  const closeValue = closesOn || (!f.accepted_at ? memberDate : "");
  const closeHint = memberDate
    ? `The member said the meeting or deadline is ${escapeHtml(closeDateLabel(memberDate))}. When you first accept an issue and leave this blank, voting closes on that date.`
    : `No date from the member. If you leave this blank, voting stays open.`;
  const votingState = board.closed ? `Voting closed ${escapeHtml(closeDateLabel(closesOn))}` : closesOn ? `Voting open through ${escapeHtml(closeDateLabel(closesOn))}` : "Voting open, no close date";
  const networkNames = (board.networks || []).map((id) => networkLabel(id)).filter(Boolean).join(", ");
  const networkVotes = (board.networkVotes || []).map((item) => {
    const pct = Math.round((item.participation || 0) * 100);
    const levelPill = item.level === "formal" ? "Formal stance" : item.level === "involved" ? "Involved" : "No votes yet";
    const off = item.posted ? "" : `<p class="meta">Not on this board now. These votes stay on file.</p>`;
    return `<h3>${escapeHtml(item.label)} votes (admin only)</h3>
      ${off}
      <p class="app-pills"><span class="pill">Support: ${item.support} (${item.percents.support}%)</span><span class="pill">Oppose: ${item.oppose} (${item.percents.oppose}%)</span><span class="pill">Voted: ${item.votes} of ${item.eligible} members (${pct}%)</span><span class="pill">${levelPill}</span></p>
      <h3>Members who chose "${escapeHtml(supportLabel || DEFAULT_SUPPORT_LABEL)}" (admin only)</h3>
      ${voterList(item.supportVoters, "No one yet.")}
      <h3>Members who chose "${escapeHtml(opposeLabel || DEFAULT_OPPOSE_LABEL)}" (admin only)</h3>
      ${voterList(item.opposeVoters, "No one yet.")}`;
  }).join("");
  const comments = board.comments.length
    ? `<ul class="admin-comments">${board.comments.map((row) => `<li><p class="meta">${escapeHtml(row.display_name || "")} · ${escapeHtml(formatWhen(row.created_at))} CT</p><p class="issue-body">${escapeHtml(row.body || "")}</p></li>`).join("")}</ul>`
    : `<p>No comments yet.</p>`;
  const primary = visible
    ? `<button class="button" type="submit" name="action" value="save">Save board changes</button>
       <button class="button secondary" type="submit" name="action" value="hide">Hide from board</button>`
    : `<button class="button" type="submit" name="action" value="show">Accept and show on board</button>
       <button class="button secondary" type="submit" name="action" value="save">Save without showing</button>`;
  return `<section class="admin-board" id="board">
      <h2>Members' board</h2>
      <p class="app-pills">${stateLine}<span class="pill">${escapeHtml(networkNames || "No network")}</span><span class="pill">${votingState}</span><span class="pill">Comments: ${board.comments.length}</span></p>
      <p class="meta">Members of each network you check see the board title, the one-line summary, the description, the links, and the files you show, plus our position and the status. Each network's votes are counted on their own. A member can vote only on a network they belong to. They see percentages only, never names or counts.</p>
      <form class="stack" method="post" enctype="multipart/form-data" action="/admin/issues/${escapeHtml(issue.id)}/board">
        <input type="hidden" name="csrf" value="${escapeHtml(session.csrf)}">
        <label>Board title<input name="board_title" maxlength="${BOARD_TITLE_LIMIT}" value="${escapeHtml(issue.board_title || "")}" placeholder="${escapeHtml(issue.title || "")}"></label>
        <p class="meta">Write the title as the proposal itself, so members know what they are supporting or opposing. Leave blank to use the member's title.</p>
        <label>Short summary for members<input name="board_line" maxlength="${BOARD_LINE_LIMIT}" value="${escapeHtml(issue.board_line || "")}" placeholder="${escapeHtml(BOARD_LINE_PLACEHOLDER)}"></label>
        <p class="meta">One line, shown under the title, that states the proposal plainly. Required before the issue can go on the board.</p>
        <label>Description for members<textarea class="board-description" name="board_summary" maxlength="${BOARD_SUMMARY_LIMIT}" rows="12">${escapeHtml(descriptionValue)}</textarea></label>
        <p class="meta">You can write up to ${BOARD_SUMMARY_LIMIT} characters. This starts as the member's original description. Edit it before you show the issue on the board.</p>
        <fieldset style="border:0;padding:0;margin:0">
          <legend style="font-weight:700;margin-bottom:6px">Links for members</legend>
          <p class="meta">Add up to ${BOARD_LINK_SLOTS} links, such as a county agenda. Use an http or https address. The member's link is filled in here until you save this section. Members can click these on the Issue Dashboard. Leave a row blank to skip it.</p>
          ${boardLinkRows(issue)}
        </fieldset>
        <fieldset style="border:0;padding:0;margin:0">
          <legend style="font-weight:700;margin-bottom:6px">Files for members</legend>
          <p class="meta">PDF, images, or Word documents. Up to 5 files on the member card, 10 MB each. Check a file to show it to approved members of a network where this issue is on the board. Unchecked files stay private to admin. Files you attach here are shown on the member card.</p>
          ${boardFilePicks(issue, board.files)}
          <label>Attach files<input type="file" name="board_files" multiple accept="${BOARD_FILE_ACCEPT}"></label>
        </fieldset>
        <fieldset style="border:0;padding:0;margin:0 0 16px">
          <legend style="font-weight:700;margin-bottom:6px">Our position</legend>
          <p class="meta">Members see this label on the board.</p>
          ${positions}
        </fieldset>
        <fieldset style="border:0;padding:0;margin:0 0 16px">
          <legend style="font-weight:700;margin-bottom:6px">Voting</legend>
          <label>Support button label<input name="vote_support_label" maxlength="${VOTE_LABEL_LIMIT}" value="${escapeHtml(supportLabel)}" placeholder="${escapeHtml(DEFAULT_SUPPORT_LABEL)}"></label>
          <label>Oppose button label<input name="vote_oppose_label" maxlength="${VOTE_LABEL_LIMIT}" value="${escapeHtml(opposeLabel)}" placeholder="${escapeHtml(DEFAULT_OPPOSE_LABEL)}"></label>
          <p class="meta">Leave blank to use the standard labels. Change them only when the standard wording would be confusing for this issue.</p>
          <label>Voting closes at the end of<input type="date" name="vote_closes_on" value="${escapeHtml(closeValue)}"></label>
          <p class="meta">Central Time. After this date members cannot vote or change a vote, and results stay visible. ${closeHint}</p>
          <p class="meta">Status levels use the share of votes cast on that network that the leading side holds (the larger of support or oppose, out of all votes on that network): Involved at ${Math.round(INVOLVED_SHARE * 100)}% or more, Formal stance at ${Math.round(FORMAL_SHARE * 100)}% or more. You always see each network's counts and who voted. Members of that network see results only after ${RESULTS_VOTE_FLOOR} votes are in on that network, or once voting is closed.</p>
        </fieldset>
        <fieldset style="border:0;padding:0;margin:0 0 16px">
          <legend style="font-weight:700;margin-bottom:6px">Networks</legend>
          <p class="meta">Show this one issue on Business Leaders, Builders, Tourism, or any combination. The title, description, links, and files stay the same on every network you check. Votes stay separate.</p>
          <input type="hidden" name="board_network_set" value="1">
          ${boardNetworkChecks(board.networks)}
        </fieldset>
        <label>Board status<select name="status">${options}</select></label>
        <div class="board-admin-buttons" style="display:flex;gap:12px;flex-wrap:wrap">${primary}</div>
      </form>
      ${networkVotes}
      <h3>Comments (admin only)</h3>
      ${comments}
    </section>`;
}
