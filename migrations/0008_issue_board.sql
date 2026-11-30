-- Members' issue board. An admin accepts a flagged issue to show it on
-- the board for its network. Members can support an issue once and send
-- a private comment to the admins. Vote counts, voters, comment authors,
-- and the person who flagged the issue are admin only. Never select them
-- in a member page query.

ALTER TABLE flagged_issues ADD COLUMN board_visible INTEGER NOT NULL DEFAULT 0 CHECK (board_visible IN (0, 1));
ALTER TABLE flagged_issues ADD COLUMN board_title TEXT NOT NULL DEFAULT '';
ALTER TABLE flagged_issues ADD COLUMN board_summary TEXT NOT NULL DEFAULT '';
ALTER TABLE flagged_issues ADD COLUMN accepted_at TEXT;

CREATE INDEX idx_flagged_issues_board ON flagged_issues (network, board_visible, accepted_at DESC);

CREATE TABLE issue_votes (
  issue_id TEXT NOT NULL,
  member_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (issue_id, member_id),
  FOREIGN KEY (issue_id) REFERENCES flagged_issues(id),
  FOREIGN KEY (member_id) REFERENCES members(id)
);

CREATE INDEX idx_issue_votes_member ON issue_votes (member_id);

CREATE TABLE issue_comments (
  id TEXT PRIMARY KEY,
  issue_id TEXT NOT NULL,
  member_id TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (issue_id) REFERENCES flagged_issues(id),
  FOREIGN KEY (member_id) REFERENCES members(id)
);

CREATE INDEX idx_issue_comments_issue ON issue_comments (issue_id, created_at);
CREATE INDEX idx_issue_comments_member ON issue_comments (member_id);
