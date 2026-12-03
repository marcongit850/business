-- Voting on the members' issue board. Members vote support or oppose on
-- each card and can change their vote until the close date. Each issue can
-- carry its own button labels, a voting close date (YYYY-MM-DD, Central
-- Time, voting stays open through the end of that day). The involved and
-- formal stance levels (leading side holds 60% or 70% of votes cast) are worked out from the votes when a page loads, so
-- no level is stored. There is no minimum vote count.
-- Existing issue_votes rows (stance added in 0010) are kept as they are.

ALTER TABLE flagged_issues ADD COLUMN vote_support_label TEXT NOT NULL DEFAULT '';
ALTER TABLE flagged_issues ADD COLUMN vote_oppose_label TEXT NOT NULL DEFAULT '';
ALTER TABLE flagged_issues ADD COLUMN vote_closes_on TEXT NOT NULL DEFAULT '';
