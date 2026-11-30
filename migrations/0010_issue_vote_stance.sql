-- Stance on each issue vote: support or oppose the proposal itself.
-- Defaults to support so existing votes, and the current Worker that
-- inserts rows without a stance column, keep working after this
-- migration is applied.

ALTER TABLE issue_votes ADD COLUMN stance TEXT NOT NULL DEFAULT 'support'
  CHECK (stance IN ('support', 'oppose'));
