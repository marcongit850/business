import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

export function openHubDb(options = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON;");
  const files = options.migrations || [
    "0001_hub.sql",
    "0002_application_notes.sql",
    "0003_flagged_issues.sql",
    "0004_content_share_all.sql",
    "0005_login_events.sql",
    "0006_referrals_points.sql",
    "0007_member_ideas.sql",
    "0008_issue_board.sql",
    "0009_board_position.sql",
    "0010_issue_vote_stance.sql",
    "0011_issue_voting.sql",
    "0012_board_details.sql",
    "0013_board_networks.sql",
  ];
  for (const file of files) {
    db.exec(readFileSync(new URL(`../migrations/${file}`, import.meta.url), "utf8"));
  }
  return {
    prepare(sql) {
      return {
        bind(...params) {
          const stmt = db.prepare(sql);
          return {
            async first() {
              return stmt.get(...params) ?? null;
            },
            async all() {
              return { results: stmt.all(...params) };
            },
            async run() {
              const info = stmt.run(...params);
              return { meta: { changes: info.changes } };
            },
          };
        },
      };
    },
    exec(sql) {
      db.exec(sql);
    },
    close() {
      db.close();
    },
  };
}
