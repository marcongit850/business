-- Longer member-facing details on the Issue Dashboard.
-- board_links is JSON text: an array of {url, label} the admin saved.
-- Blank means the admin has not saved links yet. The form then starts
-- from the member's original link_url. "[]" means the admin saved no links.
-- member_visible marks a flagged_issue_files row that approved members of
-- that network may download while the issue is on the board. Existing
-- files stay private (0) until an admin includes them. Bytes stay in the
-- private walton-hub-media bucket. No new bucket.

ALTER TABLE flagged_issues ADD COLUMN board_links TEXT NOT NULL DEFAULT '';

ALTER TABLE flagged_issue_files ADD COLUMN member_visible INTEGER NOT NULL DEFAULT 0 CHECK (member_visible IN (0, 1));
