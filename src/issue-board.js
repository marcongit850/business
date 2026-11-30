// Members' issue board. Flagged issues stay private until an admin
// accepts one. Accepted issues show on the board for their network with a
// short title, a one-line summary, a description, the network's position,
// and a status. Members can agree with the network's position once (and
// take it back) and send a private comment to the admins.
//
// Privacy rules:
// - Member queries never select member ids, names, emails, or counts.
// - Vote counts, voters, comment authors, and the person who flagged the
//   issue are returned only by the admin functions.

import { ISSUE_STATUSES } from "./issues.js";
import { NETWORK_IDS } from "./networks.js";
import { cleanLine } from "./text.js";

export const BOARD_TITLE = "Issues we're looking into";
export const BOARD_TITLE_LIMIT = 120;
export const BOARD_LINE_LIMIT = 140;
export const BOARD_SUMMARY_LIMIT = 600;
export const BOARD_LINE_PLACEHOLDER = "One line on what this issue is about";
export const COMMENT_LIMIT = 2000;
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
  return { value: { board_title: title, board_line: line, board_summary: summary, board_position: position, status } };
}

export function validateComment(body) {
  const text = String(body ?? "").replace(/\r\n/g, "\n").trim();
  if (!text) return { error: "Write a comment before you send it." };
  if (text.length > COMMENT_LIMIT) return { error: `Keep the comment under ${COMMENT_LIMIT} characters.` };
  return { value: text };
}

// Member view. Only public board fields plus whether this member voted.
export async function listBoardIssues(db, network, memberId) {
  const result = await db.prepare(
    `SELECT i.id,
        COALESCE(NULLIF(i.board_title, ''), i.title) AS title,
        i.board_line AS line,
        i.board_summary AS summary,
        i.board_position AS position,
        i.status,
        i.accepted_at,
        EXISTS (SELECT 1 FROM issue_votes v WHERE v.issue_id = i.id AND v.member_id = ?) AS voted
     FROM flagged_issues i
     WHERE i.network = ? AND i.board_visible = 1 AND i.status != 'new'
     ORDER BY CASE i.status WHEN 'closed' THEN 1 ELSE 0 END, i.accepted_at DESC, i.created_at DESC`,
  ).bind(memberId, network).all();
  return (result.results || []).map((row) => ({
    id: row.id,
    title: row.title,
    line: row.line || "",
    summary: row.summary || "",
    position: row.position || "reviewing",
    status: row.status,
    voted: Number(row.voted) === 1,
  }));
}

async function boardIssue(db, network, issueId) {
  return db.prepare(
    "SELECT id FROM flagged_issues WHERE id = ? AND network = ? AND board_visible = 1 AND status != 'new'",
  ).bind(issueId, network).first();
}

export async function toggleVote(db, { issueId, network, memberId, now }) {
  if (!(await boardIssue(db, network, issueId))) return { ok: false, status: 404, error: "That issue is not available." };
  const existing = await db.prepare("SELECT 1 AS found FROM issue_votes WHERE issue_id = ? AND member_id = ?").bind(issueId, memberId).first();
  if (existing) {
    await db.prepare("DELETE FROM issue_votes WHERE issue_id = ? AND member_id = ?").bind(issueId, memberId).run();
    return { ok: true, voted: false };
  }
  await db.prepare(
    "INSERT INTO issue_votes (issue_id, member_id, created_at) VALUES (?, ?, ?) ON CONFLICT(issue_id, member_id) DO NOTHING",
  ).bind(issueId, memberId, now).run();
  return { ok: true, voted: true };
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
export async function issueBoardAdmin(db, issueId) {
  const fields = await db.prepare(
    "SELECT board_visible, board_title, board_line, board_summary, board_position, accepted_at FROM flagged_issues WHERE id = ?",
  ).bind(issueId).first();
  const voters = await db.prepare(
    `SELECT v.created_at, m.email, COALESCE(NULLIF(p.name, ''), NULLIF(m.name, ''), m.email) AS display_name
     FROM issue_votes v
     JOIN members m ON m.id = v.member_id
     LEFT JOIN member_profiles p ON p.member_id = m.id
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
  const voterRows = voters.results || [];
  return {
    fields: fields || { board_visible: 0, board_title: "", board_line: "", board_summary: "", board_position: "reviewing", accepted_at: null },
    votes: voterRows.length,
    voters: voterRows,
    comments: comments.results || [],
  };
}

export async function updateBoard(db, issueId, action, input, now) {
  const current = await db.prepare("SELECT id, status, board_visible, accepted_at FROM flagged_issues WHERE id = ?").bind(issueId).first();
  if (!current) return { ok: false, error: "That issue is not available." };
  const willShow = action === "show" || (action === "save" && Number(current.board_visible) === 1);
  const parsed = validateBoardEdit(input, { requireLine: willShow });
  if (parsed.error) return { ok: false, error: parsed.error };
  const { board_title: title, board_line: line, board_summary: summary, board_position: position } = parsed.value;
  let status = parsed.value.status || current.status;
  let visible = Number(current.board_visible) === 1 ? 1 : 0;
  let acceptedAt = current.accepted_at || null;
  if (action === "show") {
    visible = 1;
    if (status === "new") status = "looking";
    if (!acceptedAt) acceptedAt = now;
  } else if (action === "hide") {
    visible = 0;
  } else if (action === "save") {
    if (!visible && current.status === "new") status = "new";
  } else {
    return { ok: false, error: "Choose what to do." };
  }
  await db.prepare(
    `UPDATE flagged_issues SET board_title = ?, board_line = ?, board_summary = ?, board_position = ?, status = ?, board_visible = ?, accepted_at = ?, updated_at = ?
     WHERE id = ?`,
  ).bind(title, line, summary, position, status, visible, acceptedAt, now, issueId).run();
  return { ok: true, visible: visible === 1 };
}

export async function boardCounts(db) {
  const result = await db.prepare(
    `SELECT i.id, i.board_visible, i.accepted_at,
        (SELECT COUNT(*) FROM issue_votes v WHERE v.issue_id = i.id) AS votes,
        (SELECT COUNT(*) FROM issue_comments c WHERE c.issue_id = i.id) AS comments
     FROM flagged_issues i`,
  ).bind().all();
  const map = new Map();
  for (const row of result.results || []) map.set(row.id, {
    votes: Number(row.votes) || 0,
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
