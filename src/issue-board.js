// Members' issue board. Flagged issues stay private until an admin
// accepts one. Accepted issues show on the board for their network with a
// short title, a one-line summary, a description, the network's position,
// and a status. Members vote support or oppose on each card and can send a
// private comment to the admins. "Our position" shows where the network
// stands. A member has one vote per card and can change it until the
// voting close date.
//
// Privacy rules:
// - Member queries never select member ids, names, or emails. Members get
//   percentages and a level only after 10 votes are in (or once voting is
//   closed). Until then they do not see the vote count, the real split,
//   names, or a level. The member card says results show after 20% of
//   members' votes are in, and shows a sample graph at 95% support and 5% oppose.
// - Comment authors, vote rows, and the person who flagged the issue
//   are returned only by the admin functions.

import { ISSUE_STATUSES } from "./issues.js";
import { NETWORK_IDS } from "./networks.js";
import { cleanLine } from "./text.js";

export const BOARD_TITLE = "Issue Dashboard";
export const BOARD_TITLE_LIMIT = 120;
export const BOARD_LINE_LIMIT = 140;
export const BOARD_SUMMARY_LIMIT = 600;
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
  return { value: { board_title: title, board_line: line, board_summary: summary, board_position: position, status, vote_support_label: supportLabel, vote_oppose_label: opposeLabel, vote_closes_on: closesOn } };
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
        i.board_position AS position,
        i.status,
        i.accepted_at,
        i.vote_support_label, i.vote_oppose_label, i.vote_closes_on,
        (SELECT v.stance FROM issue_votes v WHERE v.issue_id = i.id AND v.member_id = ?) AS my_stance,
        (SELECT COUNT(*) FROM issue_votes v JOIN memberships ms ON ms.member_id = v.member_id AND ms.network = i.network AND ms.status = 'approved'
           WHERE v.issue_id = i.id AND v.stance = 'support') AS support,
        (SELECT COUNT(*) FROM issue_votes v JOIN memberships ms ON ms.member_id = v.member_id AND ms.network = i.network AND ms.status = 'approved'
           WHERE v.issue_id = i.id AND v.stance = 'oppose') AS oppose
     FROM flagged_issues i
     WHERE i.network = ? AND i.board_visible = 1 AND i.status != 'new'
     ORDER BY i.accepted_at DESC, i.created_at DESC`,
  ).bind(memberId || "", network).all();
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
    "SELECT id FROM flagged_issues WHERE id = ? AND network = ? AND board_visible = 1 AND status != 'new'",
  ).bind(issueId, network).first();
}

// One vote per member per issue. A new vote replaces the old one, so only
// the latest stance counts. Voting stops after the close date.
export async function castVote(db, { issueId, network, memberId, now, stance }) {
  const issue = await db.prepare(
    "SELECT id, vote_closes_on FROM flagged_issues WHERE id = ? AND network = ? AND board_visible = 1 AND status != 'new'",
  ).bind(issueId, network).first();
  if (!issue) return { ok: false, status: 404, error: "That issue is not available." };
  if (votingClosed(issue.vote_closes_on, now)) {
    return { ok: false, status: 403, error: `Voting on this issue closed on ${closeDateLabel(issue.vote_closes_on)}.` };
  }
  const next = voteStance(stance);
  if (!next) return { ok: false, status: 400, error: "Choose one of the two vote buttons." };
  await db.prepare(
    `INSERT INTO issue_votes (issue_id, member_id, stance, created_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(issue_id, member_id) DO UPDATE SET stance = excluded.stance, created_at = excluded.created_at`,
  ).bind(issueId, memberId, next, new Date(now || Date.now()).toISOString()).run();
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
    `SELECT board_visible, board_title, board_line, board_summary, board_position, accepted_at, network, deadline,
        vote_support_label, vote_oppose_label, vote_closes_on
     FROM flagged_issues WHERE id = ?`,
  ).bind(issueId).first();
  const voters = await db.prepare(
    `SELECT v.created_at, v.stance, m.email, COALESCE(NULLIF(p.name, ''), NULLIF(m.name, ''), m.email) AS display_name
     FROM issue_votes v
     JOIN members m ON m.id = v.member_id
     LEFT JOIN member_profiles p ON p.member_id = m.id
     JOIN memberships ms ON ms.member_id = v.member_id AND ms.network = ? AND ms.status = 'approved'
     WHERE v.issue_id = ?
     ORDER BY v.created_at DESC`,
  ).bind(fields?.network || "tourism", issueId).all();
  const comments = await db.prepare(
    `SELECT c.id, c.body, c.created_at, m.email, COALESCE(NULLIF(p.name, ''), NULLIF(m.name, ''), m.email) AS display_name
     FROM issue_comments c
     JOIN members m ON m.id = c.member_id
     LEFT JOIN member_profiles p ON p.member_id = m.id
     WHERE c.issue_id = ?
     ORDER BY c.created_at DESC`,
  ).bind(issueId).all();
  const voterRows = (voters.results || []).map((row) => ({ ...row, stance: voteStance(row.stance) || "support" }));
  const supportVoters = voterRows.filter((row) => row.stance === "support");
  const opposeVoters = voterRows.filter((row) => row.stance === "oppose");
  const eligible = await eligibleCount(db, fields?.network || "tourism");
  const votes = voterRows.length;
  const levelInfo = voteLevel({ support: supportVoters.length, oppose: opposeVoters.length });
  return {
    fields: fields || { board_visible: 0, board_title: "", board_line: "", board_summary: "", board_position: "reviewing", accepted_at: null },
    support: supportVoters.length,
    oppose: opposeVoters.length,
    votes,
    eligible,
    participation: eligible ? votes / eligible : 0,
    leaderShare: levelInfo.leaderShare,
    level: levelInfo.level,
    percents: votePercents(supportVoters.length, opposeVoters.length),
    closed: votingClosed(fields?.vote_closes_on, now),
    supportVoters,
    opposeVoters,
    comments: comments.results || [],
  };
}

export async function updateBoard(db, issueId, action, input, now) {
  const current = await db.prepare("SELECT id, status, board_visible, accepted_at, deadline FROM flagged_issues WHERE id = ?").bind(issueId).first();
  if (!current) return { ok: false, error: "That issue is not available." };
  const willShow = action === "show" || (action === "save" && Number(current.board_visible) === 1);
  const parsed = validateBoardEdit(input, { requireLine: willShow });
  if (parsed.error) return { ok: false, error: parsed.error };
  const { board_title: title, board_line: line, board_summary: summary, board_position: position } = parsed.value;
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
  } else {
    return { ok: false, error: "Choose what to do." };
  }
  await db.prepare(
    `UPDATE flagged_issues SET board_title = ?, board_line = ?, board_summary = ?, board_position = ?, status = ?, board_visible = ?, accepted_at = ?, updated_at = ?,
        vote_support_label = ?, vote_oppose_label = ?, vote_closes_on = ?
     WHERE id = ?`,
  ).bind(title, line, summary, position, status, visible, acceptedAt, now, supportLabel, opposeLabel, closesOn, issueId).run();
  return { ok: true, visible: visible === 1 };
}

export async function boardCounts(db) {
  const result = await db.prepare(
    `SELECT i.id, i.board_visible, i.accepted_at,
        (SELECT COUNT(*) FROM issue_votes v WHERE v.issue_id = i.id AND v.stance = 'support') AS support,
        (SELECT COUNT(*) FROM issue_votes v WHERE v.issue_id = i.id AND v.stance = 'oppose') AS oppose,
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
  await db.prepare("DELETE FROM issue_votes WHERE issue_id = ?").bind(issueId).run();
  await db.prepare("DELETE FROM issue_comments WHERE issue_id = ?").bind(issueId).run();
}
