// Members' issue board. Flagged issues stay private until an admin
// accepts one. Accepted issues show on each network an admin checked, with a
// title, a one-line summary, a description, links, files the admin chose
// to show, the network's position, and a status. Members vote support or
// oppose on each card and can send a private comment to the admins. "Our
// position" shows where the network stands. A member has one vote per card
// and can change it until the voting close date.
//
// Privacy rules:
// - Member queries never select member ids, names, emails, storage keys,
//   or files the admin did not mark for the board. Members get percentages
//   and a level only after 10 votes are in (or once voting is closed).
//   Until then they do not see the vote count, the real split, names, or a
//   level. The member card says results show after 20% of members' votes
//   are in, and shows a sample graph at 95% support and 5% oppose.
// - Comment authors, vote rows, and the person who flagged the issue
//   are returned only by the admin functions.
// - A member download works only for an approved member of the network,
//   only while that issue is on the board, and only for a file the admin
//   marked member_visible. Admin downloads still use the admin file route.

import { ISSUE_BODY_LIMIT, ISSUE_STATUSES, MAX_ISSUE_FILE_BYTES, MAX_ISSUE_FILES, issueFilename, sniffIssueFile } from "./issues.js";
import { NETWORK_IDS } from "./networks.js";
import { cleanLine, networkLabel, safeUrl } from "./text.js";

export const BOARD_TITLE = "Issue Dashboard";
export const BOARD_TITLE_LIMIT = 120;
export const BOARD_LINE_LIMIT = 140;
// Same allowance as a member flag body, so a real county issue can be long.
export const BOARD_SUMMARY_LIMIT = ISSUE_BODY_LIMIT;
export const BOARD_LINK_SLOTS = 5;
export const BOARD_LINK_LABEL_LIMIT = 120;
export const BOARD_LINE_PLACEHOLDER = "One line that states the proposal plainly";
export const COMMENT_LIMIT = 2000;
export const VOTE_LABEL_LIMIT = 60;
export const DEFAULT_SUPPORT_LABEL = "We should support this";
export const DEFAULT_OPPOSE_LABEL = "We should oppose this";
// Share of the votes cast that the leading side holds.
export const INVOLVED_SHARE = 0.6;
export const FORMAL_SHARE = 0.7;
// Members see results only after this many votes are cast, unless voting
// has already closed. Admin always sees results. This is a display rule,
// not a stored column.
export const RESULTS_VOTE_FLOOR = 10;
export const COMMENT_EMAIL_LIMIT = 10;
export const COMMENT_IP_LIMIT = 30;

// Statuses a member can see. New issues are never on the board.
export const BOARD_STATUSES = ISSUE_STATUSES.filter((item) => item.id !== "new");

export const BOARD_POSITIONS = [
  { id: "support", label: "We support this" },
  { id: "oppose", label: "We oppose this" },
  { id: "reviewing", label: "Still reviewing" },
];

export function boardPositionLabel(id) {
  return BOARD_POSITIONS.find((item) => item.id === id)?.label || "Still reviewing";
}

// Networks with the board turned on. Set ISSUE_BOARD_NETWORKS to a comma
// list such as "tourism". Empty or missing means the board is off.
export function boardNetworks(env) {
  return String(env?.ISSUE_BOARD_NETWORKS || "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter((item) => NETWORK_IDS.includes(item));
}

export function boardEnabled(env, network) {
  return boardNetworks(env).includes(network);
}

// The issue is on this network's board when an admin checked that network.
// Rows saved before that choice existed still show on the network they belong to.
const BOARD_NETWORK_MATCH = `(
  EXISTS (SELECT 1 FROM issue_board_networks n WHERE n.issue_id = i.id AND n.network = ?)
  OR (NOT EXISTS (SELECT 1 FROM issue_board_networks n WHERE n.issue_id = i.id) AND i.network = ?)
)`;

function chosenNetworks(value) {
  const seen = new Set();
  for (const item of textList(value)) {
    const id = String(item || "").trim().toLowerCase();
    if (NETWORK_IDS.includes(id)) seen.add(id);
  }
  return NETWORK_IDS.filter((id) => seen.has(id));
}

async function loadBoardNetworks(db, issueId) {
  const result = await db.prepare("SELECT network FROM issue_board_networks WHERE issue_id = ?").bind(issueId).all();
  const found = new Set((result.results || []).map((row) => row.network));
  return NETWORK_IDS.filter((id) => found.has(id));
}

async function saveBoardNetworks(db, issueId, networks) {
  await db.prepare("DELETE FROM issue_board_networks WHERE issue_id = ?").bind(issueId).run();
  for (const network of networks) {
    await db.prepare("INSERT INTO issue_board_networks (issue_id, network) VALUES (?, ?)").bind(issueId, network).run();
  }
}

export function validateBoardEdit(input, { requireLine = false } = {}) {
  const title = cleanLine(input?.board_title);
  const line = cleanLine(input?.board_line);
  const summary = String(input?.board_summary ?? "").replace(/\r\n/g, "\n").trim();
  const status = String(input?.status ?? "").trim();
  const position = String(input?.board_position ?? "").trim() || "reviewing";
  if (title.length > BOARD_TITLE_LIMIT) return { error: `Keep the board title under ${BOARD_TITLE_LIMIT} characters.` };
  if (line.length > BOARD_LINE_LIMIT) return { error: `Keep the one-line summary under ${BOARD_LINE_LIMIT} characters.` };
  if (requireLine && !line) return { error: "Add a short one-line summary for members." };
  if (summary.length > BOARD_SUMMARY_LIMIT) return { error: `Keep the description under ${BOARD_SUMMARY_LIMIT} characters.` };
  if (status && !BOARD_STATUSES.some((item) => item.id === status)) return { error: "Choose a board status." };
  if (!BOARD_POSITIONS.some((item) => item.id === position)) return { error: "Choose the network position." };
  const supportLabel = cleanLine(input?.vote_support_label);
  const opposeLabel = cleanLine(input?.vote_oppose_label);
  if (supportLabel.length > VOTE_LABEL_LIMIT || opposeLabel.length > VOTE_LABEL_LIMIT) return { error: `Keep each vote button label under ${VOTE_LABEL_LIMIT} characters.` };
  const closesOn = String(input?.vote_closes_on ?? "").trim();
  if (closesOn && !realDate(closesOn)) return { error: "Use a real date for when voting closes, or leave it blank." };
  const links = validateBoardLinks(input);
  if (links.error) return links;
  return { value: { board_title: title, board_line: line, board_summary: summary, board_position: position, status, vote_support_label: supportLabel, vote_oppose_label: opposeLabel, vote_closes_on: closesOn, links: links.value } };
}

function textList(value) {
  if (Array.isArray(value)) return value.map((item) => String(item ?? ""));
  if (value == null) return [];
  return [String(value)];
}

function validateBoardLinks(input) {
  const urls = textList(input?.board_link_url);
  const labels = textList(input?.board_link_label);
  const count = Math.max(urls.length, labels.length);
  const links = [];
  for (let i = 0; i < count; i += 1) {
    const label = cleanLine(labels[i]);
    const raw = String(urls[i] ?? "").trim();
    if (!raw && !label) continue;
    if (label.length > BOARD_LINK_LABEL_LIMIT) return { error: `Keep each link label under ${BOARD_LINK_LABEL_LIMIT} characters.` };
    const url = raw ? safeUrl(raw) : "";
    if (!url) return { error: raw ? "Each link must be an http or https URL." : "Add an http or https link for each label, or clear the label." };
    links.push({ url, label });
  }
  if (links.length > BOARD_LINK_SLOTS) return { error: `You can add up to ${BOARD_LINK_SLOTS} links.` };
  return { value: links };
}

// Saved links only. A blank column means the admin has not chosen yet, so
// the form can start from the member's original link. Members never see
// that original link until the admin saves it here.
export function parseBoardLinks(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return [];
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  const links = [];
  for (const item of parsed) {
    const url = safeUrl(typeof item === "string" ? item : item?.url);
    if (!url) continue;
    const label = cleanLine(item?.label).slice(0, BOARD_LINK_LABEL_LIMIT);
    links.push({ url, label });
    if (links.length >= BOARD_LINK_SLOTS) break;
  }
  return links;
}

export function boardLinkDraft(issue) {
  const saved = String(issue?.board_links ?? "").trim();
  if (saved) return parseBoardLinks(saved);
  const url = safeUrl(issue?.link_url);
  return url ? [{ url, label: "" }] : [];
}

function prepareBoardUploads(files) {
  const uploads = (Array.isArray(files) ? files : []).filter((file) => file?.bytes?.length);
  if (uploads.length > MAX_ISSUE_FILES) return { error: "You can attach up to 5 files." };
  const prepared = [];
  for (const file of uploads) {
    if (file.bytes.length > MAX_ISSUE_FILE_BYTES) return { error: "Each file must be 10 MB or less." };
    const type = sniffIssueFile(file.bytes);
    if (!type) return { error: "Files must be a PDF, an image, or a Word document." };
    prepared.push({ filename: issueFilename(file.filename, type), type, bytes: file.bytes });
  }
  return { value: prepared };
}

async function chosenBoardFileIds(db, issueId, showIds) {
  const existing = await db.prepare("SELECT id FROM flagged_issue_files WHERE issue_id = ?").bind(issueId).all();
  const ids = new Set((existing.results || []).map((row) => row.id));
  const chosen = [];
  const seen = new Set();
  for (const value of textList(showIds)) {
    const id = String(value || "").trim();
    if (!id || !ids.has(id) || seen.has(id)) continue;
    seen.add(id);
    chosen.push(id);
  }
  return chosen;
}

async function storeBoardUploads(db, media, issueId, uploads, now) {
  const stored = [];
  try {
    for (const file of uploads) {
      const fileId = crypto.randomUUID();
      const key = `issues/${issueId}/${fileId}`;
      await media.put(key, file.bytes, { httpMetadata: { contentType: file.type } });
      stored.push({ id: fileId, key });
      await db.prepare(`INSERT INTO flagged_issue_files
        (id, issue_id, storage_key, filename, content_type, byte_size, created_at, member_visible)
        VALUES (?, ?, ?, ?, ?, ?, ?, 0)`).bind(
        fileId, issueId, key, file.filename, file.type, file.bytes.length, now,
      ).run();
    }
  } catch (error) {
    for (const item of stored) {
      try {
        await db.prepare("DELETE FROM flagged_issue_files WHERE id = ?").bind(item.id).run();
      } catch {
        // The new row may not have been inserted.
      }
      if (media && typeof media.delete === "function") {
        try {
          await media.delete(item.key);
        } catch {
          // The object stays private in the bucket.
        }
      }
    }
    throw error;
  }
  return stored.map((item) => item.id);
}

function realDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

// Today's date in Central Time as YYYY-MM-DD.
export function centralDate(now) {
  const date = new Date(now || Date.now());
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const pick = (type) => parts.find((part) => part.type === type)?.value || "";
  return `${pick("year")}-${pick("month")}-${pick("day")}`;
}

// Voting stays open through the end of the close date (Central Time).
// No close date means voting stays open.
export function votingClosed(closesOn, now) {
  const day = String(closesOn || "").trim();
  if (!day) return false;
  return centralDate(now) > day;
}

export function closeDateLabel(day) {
  if (!realDate(String(day || ""))) return "";
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(new Date(`${day}T00:00:00Z`));
}

export function voteLabels(row) {
  return {
    support: String(row?.vote_support_label || "").trim() || DEFAULT_SUPPORT_LABEL,
    oppose: String(row?.vote_oppose_label || "").trim() || DEFAULT_OPPOSE_LABEL,
  };
}

// Level from the share of votes cast that the leading side holds (the
// larger of support and oppose, divided by all votes cast). Marc's rule:
// 60% or more is Involved, 70% or more is Formal stance. There is no
// minimum vote count, so with two choices the first vote already makes the
// leading side 100%.
export function voteLevel({ support, oppose }) {
  const total = (Number(support) || 0) + (Number(oppose) || 0);
  if (!total) return { level: "", leaderShare: 0 };
  const leaderShare = Math.max(Number(support) || 0, Number(oppose) || 0) / total;
  let level = "";
  if (leaderShare >= FORMAL_SHARE) level = "formal";
  else if (leaderShare >= INVOLVED_SHARE) level = "involved";
  return { level, leaderShare };
}

// Support and oppose as whole percentages of votes cast. They add to 100.
export function votePercents(support, oppose) {
  const total = (Number(support) || 0) + (Number(oppose) || 0);
  if (!total) return { support: 0, oppose: 0 };
  const supportPct = Math.round(((Number(support) || 0) / total) * 100);
  return { support: supportPct, oppose: 100 - supportPct };
}

export async function eligibleCount(db, network) {
  const row = await db.prepare("SELECT COUNT(*) AS n FROM memberships WHERE network = ? AND status = 'approved'").bind(network).first();
  return Number(row?.n) || 0;
}

export function validateComment(body) {
  const text = String(body ?? "").replace(/\r\n/g, "\n").trim();
  if (!text) return { error: "Write a comment before you send it." };
  if (text.length > COMMENT_LIMIT) return { error: `Keep the comment under ${COMMENT_LIMIT} characters.` };
  return { value: text };
}

// Member view. Only public board fields plus whether this member voted.
export function voteStance(value) {
  const stance = String(value ?? "").trim();
  if (stance === "support" || stance === "oppose") return stance;
  return "";
}

// Members see the graph after 10 votes, or once voting is closed (even
// under 10). They still have to vote first while voting is open.
export function memberResultsVisible({ votes, closed, stance }) {
  const count = Number(votes) || 0;
  if (!count) return false;
  if (closed) return true;
  return count >= RESULTS_VOTE_FLOOR && Boolean(stance);
}

export async function listBoardIssues(db, network, memberId, now) {
  const result = await db.prepare(
    `SELECT i.id,
        COALESCE(NULLIF(i.board_title, ''), i.title) AS title,
        i.board_line AS line,
        i.board_summary AS summary,
        i.board_links AS links,
        i.board_position AS position,
        i.status,
        i.accepted_at,
        i.vote_support_label, i.vote_oppose_label, i.vote_closes_on,
        (SELECT v.stance FROM issue_votes v WHERE v.issue_id = i.id AND v.member_id = ? AND v.network = ?) AS my_stance,
        (SELECT COUNT(*) FROM issue_votes v JOIN memberships ms ON ms.member_id = v.member_id AND ms.network = v.network AND ms.status = 'approved'
           WHERE v.issue_id = i.id AND v.network = ? AND v.stance = 'support') AS support,
        (SELECT COUNT(*) FROM issue_votes v JOIN memberships ms ON ms.member_id = v.member_id AND ms.network = v.network AND ms.status = 'approved'
           WHERE v.issue_id = i.id AND v.network = ? AND v.stance = 'oppose') AS oppose
     FROM flagged_issues i
     WHERE i.board_visible = 1 AND i.status != 'new' AND ${BOARD_NETWORK_MATCH}
     ORDER BY i.accepted_at DESC, i.created_at DESC`,
  ).bind(memberId || "", network, network, network, network, network).all();
  const fileResult = await db.prepare(
    `SELECT f.id, f.issue_id, f.filename
     FROM flagged_issue_files f
     JOIN flagged_issues i ON i.id = f.issue_id
     WHERE i.board_visible = 1 AND i.status != 'new' AND f.member_visible = 1 AND ${BOARD_NETWORK_MATCH}
     ORDER BY f.created_at, f.filename`,
  ).bind(network, network).all();
  const files = new Map();
  for (const file of fileResult.results || []) {
    const list = files.get(file.issue_id) || [];
    list.push({ id: file.id, filename: file.filename });
    files.set(file.issue_id, list);
  }
  return (result.results || []).map((row) => {
    const support = Number(row.support) || 0;
    const oppose = Number(row.oppose) || 0;
    const votes = support + oppose;
    const closed = votingClosed(row.vote_closes_on, now);
    const stance = voteStance(row.my_stance);
    const visible = memberResultsVisible({ votes, closed, stance });
    const { level } = visible ? voteLevel({ support, oppose }) : { level: "" };
    return {
      id: row.id,
      title: row.title,
      line: row.line || "",
      summary: row.summary || "",
      links: parseBoardLinks(row.links),
      files: files.get(row.id) || [],
      position: row.position || "reviewing",
      status: row.status,
      labels: voteLabels(row),
      closesOn: row.vote_closes_on || "",
      closed,
      stance,
      votes,
      level,
      percents: visible ? votePercents(support, oppose) : null,
    };
  });
}

async function boardIssue(db, network, issueId) {
  return db.prepare(
    `SELECT i.id FROM flagged_issues i WHERE i.id = ? AND i.board_visible = 1 AND i.status != 'new' AND ${BOARD_NETWORK_MATCH}`,
  ).bind(issueId, network, network).first();
}

// One vote per member per network. A new vote on that network replaces the
// old one. A vote on Tourism does not change Business Leaders or Builders.
// Voting stops after the close date, which is the same date on every network.
export async function castVote(db, { issueId, network, memberId, now, stance }) {
  const issue = await db.prepare(
    `SELECT i.id, i.vote_closes_on FROM flagged_issues i WHERE i.id = ? AND i.board_visible = 1 AND i.status != 'new' AND ${BOARD_NETWORK_MATCH}`,
  ).bind(issueId, network, network).first();
  if (!issue) return { ok: false, status: 404, error: "That issue is not available." };
  if (votingClosed(issue.vote_closes_on, now)) {
    return { ok: false, status: 403, error: `Voting on this issue closed on ${closeDateLabel(issue.vote_closes_on)}.` };
  }
  const next = voteStance(stance);
  if (!next) return { ok: false, status: 400, error: "Choose one of the two vote buttons." };
  if (!NETWORK_IDS.includes(network)) return { ok: false, status: 404, error: "That issue is not available." };
  await db.prepare(
    `INSERT INTO issue_votes (issue_id, network, member_id, stance, created_at) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(issue_id, network, member_id) DO UPDATE SET stance = excluded.stance, created_at = excluded.created_at`,
  ).bind(issueId, network, memberId, next, new Date(now || Date.now()).toISOString()).run();
  return { ok: true, stance: next };
}

export async function addComment(db, { issueId, network, memberId, body, now, id }) {
  if (!(await boardIssue(db, network, issueId))) return { ok: false, status: 404, error: "That issue is not available." };
  const parsed = validateComment(body);
  if (parsed.error) return { ok: false, status: 400, error: parsed.error };
  const commentId = id || crypto.randomUUID();
  await db.prepare(
    "INSERT INTO issue_comments (id, issue_id, member_id, body, created_at) VALUES (?, ?, ?, ?, ?)",
  ).bind(commentId, issueId, memberId, parsed.value, now).run();
  return { ok: true, id: commentId };
}

// Admin only.
export async function issueBoardAdmin(db, issueId, now) {
  const fields = await db.prepare(
    `SELECT board_visible, board_title, board_line, board_summary, board_links, board_position, accepted_at, network, deadline,
        vote_support_label, vote_oppose_label, vote_closes_on
     FROM flagged_issues WHERE id = ?`,
  ).bind(issueId).first();
  const boardFiles = await db.prepare(
    "SELECT id, filename, member_visible FROM flagged_issue_files WHERE issue_id = ? ORDER BY created_at, filename",
  ).bind(issueId).all();
  const selected = await loadBoardNetworks(db, issueId);
  const postedNetworks = selected.length ? selected : (fields?.network ? [fields.network] : []);
  const voters = await db.prepare(
    `SELECT v.network, v.created_at, v.stance, m.email, COALESCE(NULLIF(p.name, ''), NULLIF(m.name, ''), m.email) AS display_name
     FROM issue_votes v
     JOIN members m ON m.id = v.member_id
     LEFT JOIN member_profiles p ON p.member_id = m.id
     JOIN memberships ms ON ms.member_id = v.member_id AND ms.network = v.network AND ms.status = 'approved'
     WHERE v.issue_id = ?
     ORDER BY v.created_at DESC`,
  ).bind(issueId).all();
  const comments = await db.prepare(
    `SELECT c.id, c.body, c.created_at, m.email, COALESCE(NULLIF(p.name, ''), NULLIF(m.name, ''), m.email) AS display_name
     FROM issue_comments c
     JOIN members m ON m.id = c.member_id
     LEFT JOIN member_profiles p ON p.member_id = m.id
     WHERE c.issue_id = ?
     ORDER BY c.created_at DESC`,
  ).bind(issueId).all();
  const voterRows = (voters.results || []).map((row) => ({ ...row, stance: voteStance(row.stance) || "support", network: row.network || fields?.network || "" }));
  const voteNetworks = NETWORK_IDS.filter((id) => postedNetworks.includes(id) || voterRows.some((row) => row.network === id));
  const networkVotes = [];
  for (const id of voteNetworks) {
    const supportVoters = voterRows.filter((row) => row.network === id && row.stance === "support");
    const opposeVoters = voterRows.filter((row) => row.network === id && row.stance === "oppose");
    const eligible = await eligibleCount(db, id);
    const count = supportVoters.length + opposeVoters.length;
    const levelInfo = voteLevel({ support: supportVoters.length, oppose: opposeVoters.length });
    networkVotes.push({
      id,
      label: networkLabel(id),
      posted: postedNetworks.includes(id),
      support: supportVoters.length,
      oppose: opposeVoters.length,
      votes: count,
      eligible,
      participation: eligible ? count / eligible : 0,
      leaderShare: levelInfo.leaderShare,
      level: levelInfo.level,
      percents: votePercents(supportVoters.length, opposeVoters.length),
      supportVoters,
      opposeVoters,
    });
  }
  const home = networkVotes.find((item) => item.id === fields?.network) || networkVotes[0] || null;
  return {
    fields: fields || { board_visible: 0, board_title: "", board_line: "", board_summary: "", board_links: "", board_position: "reviewing", accepted_at: null },
    files: boardFiles.results || [],
    networks: postedNetworks,
    networkVotes,
    support: home?.support || 0,
    oppose: home?.oppose || 0,
    votes: home?.votes || 0,
    eligible: home?.eligible || 0,
    participation: home?.participation || 0,
    leaderShare: home?.leaderShare || 0,
    level: home?.level || "",
    percents: home?.percents || votePercents(0, 0),
    closed: votingClosed(fields?.vote_closes_on, now),
    supportVoters: home?.supportVoters || [],
    opposeVoters: home?.opposeVoters || [],
    comments: comments.results || [],
  };
}

export async function updateBoard(db, issueId, action, input, now, extras = {}) {
  const current = await db.prepare("SELECT id, network, status, board_visible, accepted_at, deadline FROM flagged_issues WHERE id = ?").bind(issueId).first();
  if (!current) return { ok: false, error: "That issue is not available." };
  const willShow = action === "show" || (action === "save" && Number(current.board_visible) === 1);
  const parsed = validateBoardEdit(input, { requireLine: willShow });
  if (parsed.error) return { ok: false, error: parsed.error };
  const prepared = prepareBoardUploads(extras.files);
  if (prepared.error) return { ok: false, error: prepared.error };
  if (action !== "show" && action !== "hide" && action !== "save") return { ok: false, error: "Choose what to do." };
  const chosen = await chosenBoardFileIds(db, issueId, input?.show_file);
  if (chosen.length + prepared.value.length > MAX_ISSUE_FILES) {
    return { ok: false, error: "You can show up to 5 files on the member card." };
  }
  if (prepared.value.length && (!extras.media || typeof extras.media.put !== "function")) {
    return { ok: false, status: 503, error: "File storage is not ready." };
  }
  const explicitNetworks = String(input?.board_network_set ?? "") === "1";
  let networks = explicitNetworks ? chosenNetworks(input?.board_network) : await loadBoardNetworks(db, issueId);
  if (!networks.length) {
    if (explicitNetworks) return { ok: false, error: "Choose at least one network." };
    networks = NETWORK_IDS.includes(current.network) ? [current.network] : [];
  }
  if (!networks.length) return { ok: false, error: "Choose at least one network." };
  const { board_title: title, board_line: line, board_summary: summary, board_position: position, links } = parsed.value;
  const { vote_support_label: supportLabel, vote_oppose_label: opposeLabel } = parsed.value;
  let closesOn = parsed.value.vote_closes_on;
  let status = parsed.value.status || current.status;
  let visible = Number(current.board_visible) === 1 ? 1 : 0;
  let acceptedAt = current.accepted_at || null;
  if (action === "show") {
    visible = 1;
    if (status === "new") status = "looking";
    if (!acceptedAt) acceptedAt = now;
    // Default the close date to the member's meeting or deadline date when
    // the admin leaves it blank on first accept. Blank later means open.
    if (!closesOn && !current.accepted_at && /^\d{4}-\d{2}-\d{2}$/.test(String(current.deadline || ""))) closesOn = current.deadline;
  } else if (action === "hide") {
    visible = 0;
  } else if (action === "save") {
    if (!visible && current.status === "new") status = "new";
  }
  const newIds = prepared.value.length ? await storeBoardUploads(db, extras.media, issueId, prepared.value, now) : [];
  await db.prepare(
    `UPDATE flagged_issues SET board_title = ?, board_line = ?, board_summary = ?, board_position = ?, status = ?, board_visible = ?, accepted_at = ?, updated_at = ?,
        vote_support_label = ?, vote_oppose_label = ?, vote_closes_on = ?, board_links = ?
     WHERE id = ?`,
  ).bind(title, line, summary, position, status, visible, acceptedAt, now, supportLabel, opposeLabel, closesOn, JSON.stringify(links), issueId).run();
  if (explicitNetworks || !(await loadBoardNetworks(db, issueId)).length) await saveBoardNetworks(db, issueId, networks);
  await db.prepare("UPDATE flagged_issue_files SET member_visible = 0 WHERE issue_id = ?").bind(issueId).run();
  for (const id of [...chosen, ...newIds]) {
    await db.prepare("UPDATE flagged_issue_files SET member_visible = 1 WHERE id = ? AND issue_id = ?").bind(id, issueId).run();
  }
  return { ok: true, visible: visible === 1 };
}

// Approved members of this network, and only while the issue is on the board.
// Files the admin did not mark stay unreachable here. Admin downloads use
// readIssueFile and are not limited to member_visible.
export async function readBoardFile(db, media, { network, issueId, fileId }) {
  const row = await db.prepare(
    `SELECT f.storage_key, f.filename, f.content_type
     FROM flagged_issue_files f
     JOIN flagged_issues i ON i.id = f.issue_id
     WHERE f.id = ? AND f.issue_id = ? AND f.member_visible = 1
       AND i.board_visible = 1 AND i.status != 'new' AND ${BOARD_NETWORK_MATCH}`,
  ).bind(fileId, issueId, network, network).first();
  if (!row || !media || typeof media.get !== "function") return null;
  const object = await media.get(row.storage_key);
  if (!object) return null;
  return { filename: row.filename, contentType: row.content_type, body: object.body };
}

export async function boardCounts(db) {
  const result = await db.prepare(
    `SELECT i.id, i.board_visible, i.accepted_at,
        (SELECT COUNT(*) FROM issue_votes v WHERE v.issue_id = i.id AND v.network = i.network AND v.stance = 'support') AS support,
        (SELECT COUNT(*) FROM issue_votes v WHERE v.issue_id = i.id AND v.network = i.network AND v.stance = 'oppose') AS oppose,
        (SELECT COUNT(*) FROM issue_comments c WHERE c.issue_id = i.id) AS comments
     FROM flagged_issues i`,
  ).bind().all();
  const map = new Map();
  for (const row of result.results || []) map.set(row.id, {
    support: Number(row.support) || 0,
    oppose: Number(row.oppose) || 0,
    comments: Number(row.comments) || 0,
    board_visible: Number(row.board_visible) === 1 ? 1 : 0,
    accepted_at: row.accepted_at || "",
  });
  return map;
}

// Called before a member or their issues are deleted.
export async function deleteBoardRowsForMember(db, memberId) {
  await db.prepare("DELETE FROM issue_votes WHERE member_id = ?").bind(memberId).run();
  await db.prepare("DELETE FROM issue_comments WHERE member_id = ?").bind(memberId).run();
}

export async function deleteBoardRowsForIssue(db, issueId) {
  try {
    await db.prepare("DELETE FROM issue_board_networks WHERE issue_id = ?").bind(issueId).run();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (!/no such table/i.test(message)) throw error;
  }
  await db.prepare("DELETE FROM issue_votes WHERE issue_id = ?").bind(issueId).run();
  await db.prepare("DELETE FROM issue_comments WHERE issue_id = ?").bind(issueId).run();
}
