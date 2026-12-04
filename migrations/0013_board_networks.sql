-- One flagged issue can show on more than one network board.
-- issue_board_networks is the set of networks that see that same item.
-- Existing issues are placed on the network they already belong to.
-- Votes are one per member per network. A Tourism vote does not count
-- for Business Leaders or Builders. Old votes stay on the issue's network.

CREATE TABLE issue_board_networks (
  issue_id TEXT NOT NULL,
  network TEXT NOT NULL CHECK (network IN ('business', 'builders', 'tourism')),
  PRIMARY KEY (issue_id, network),
  FOREIGN KEY (issue_id) REFERENCES flagged_issues(id)
);

INSERT INTO issue_board_networks (issue_id, network)
SELECT id, network FROM flagged_issues;

CREATE TABLE issue_votes_network (
  issue_id TEXT NOT NULL,
  network TEXT NOT NULL CHECK (network IN ('business', 'builders', 'tourism')),
  member_id TEXT NOT NULL,
  stance TEXT NOT NULL DEFAULT 'support' CHECK (stance IN ('support', 'oppose')),
  created_at TEXT NOT NULL,
  PRIMARY KEY (issue_id, network, member_id),
  FOREIGN KEY (issue_id) REFERENCES flagged_issues(id),
  FOREIGN KEY (member_id) REFERENCES members(id)
);

INSERT INTO issue_votes_network (issue_id, network, member_id, stance, created_at)
SELECT v.issue_id, i.network, v.member_id, v.stance, v.created_at
FROM issue_votes v
JOIN flagged_issues i ON i.id = v.issue_id;

DROP TABLE issue_votes;
ALTER TABLE issue_votes_network RENAME TO issue_votes;

CREATE INDEX idx_issue_votes_member ON issue_votes (member_id);
