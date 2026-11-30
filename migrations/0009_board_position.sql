-- Network position and a short one-line summary for issues on the
-- members' board. The position defaults to still reviewing. Vote counts
-- stay admin only.

ALTER TABLE flagged_issues ADD COLUMN board_position TEXT NOT NULL DEFAULT 'reviewing'
  CHECK (board_position IN ('support', 'oppose', 'reviewing'));
ALTER TABLE flagged_issues ADD COLUMN board_line TEXT NOT NULL DEFAULT '';
