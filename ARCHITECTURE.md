# Walton County Business Leaders (network hub): architecture

Last checked against the code on Dec 4, 2026.

## What it does

This repo is the public site for Walton County Business Leaders at https://waltonleaders.org, and the shared member hub used by Business Leaders, the Walton County Builders Network, and the Walton County Tourism Network. The networks are a free independent professional coalition, not a nonprofit.

The public Business Leaders pages live in `src/index.js`. The public Resources page is `/resources`. Its facts live in `src/resources-data.json`, the only copy of that list in this repo. The same Worker serves that file at `https://waltonleaders.org/resources.json` so the Builders and Tourism sites can read it. No new secret, cron, database, or binding. Do not add a `/resources` route on `waltontourism.org` in this Worker. The hub (login, applications, members, flagged issues, the Issue Dashboard, ideas, content, and profiles) lives in `src/hub.js` and `src/hub-pages.js`. Public styles, fonts, and images are loaded from jsDelivr at a pinned commit of this repository, as noted in `README.md`.

## Domains and Worker

- Worker: `business-preview`
- Custom domains in `wrangler.toml`: `waltonleaders.org` and `www.waltonleaders.org`. Canonical is https://waltonleaders.org (www redirects there).
- Tourism hub paths only, also in `wrangler.toml`, on `waltontourism.org` and `www.waltontourism.org`: `/login*`, `/logout`, `/hub*`, `/admin*`, `/api/hub/*`, `/pwa*`, `/sw.js`, `/hub-assets/*`. Do not add a catch-all on those hosts, or this Worker would take over the public tourism site (that site is a separate Worker, `tourism-preview`).
- `REDIRECT_TOURISM_DOMAIN=1` is on, so old Leaders tourism login and hub links redirect to the tourism host.
- workers.dev is enabled on this Worker and should stay noindex.

The Builders public site is a separate repo and Worker. This Worker still serves Builders hub routes on the Leaders host until that split is finished.

## Data and images

- D1 `walton-hub` (id `be08bd25-0a50-4148-ac09-c201b58c6e6d`), binding `DB`. Members, memberships, applications, sessions, flagged issues, the Issue Dashboard vote and comment tables, ideas, points, and related hub rows live here. Migrations are in `migrations/`. Apply new files to this database before the matching Worker code goes live. The hub still loads if a new migration is missing, and the affected form then says the latest migration is needed.
- R2 `walton-hub-media`, binding `HUB_MEDIA`. Private hub files (issue attachments and member media). Not public.
- Issue Dashboard voting (migration `0011_issue_voting.sql`) adds three columns on `flagged_issues`: `vote_support_label`, `vote_oppose_label`, and `vote_closes_on` (a `YYYY-MM-DD` date, or blank). Votes stay in `issue_votes` (one row per member per issue, with `stance` from `0010_issue_vote_stance.sql`). Involved (leading side at 60% of votes cast) and Formal stance (70%) are worked out when a page loads and are not stored. Members see those results only after 10 votes are in, or once voting is closed (even under 10). Admin always sees counts, percentages, and who voted. This 10-vote rule is a display rule, not a database column.
- Issue Dashboard networks (migration `0013_board_networks.sql`) adds `issue_board_networks` (`issue_id`, `network`). One flagged issue can be checked onto any combination of business, builders, and tourism. Existing issues are inserted for the network they already belong to. The title, description, links, files, position, and close date stay on that one row. `issue_votes` is rebuilt so the primary key is (`issue_id`, `network`, `member_id`). Old votes keep the issue's original network. Support, oppose, eligible members, the 60% Involved level, the 70% Formal stance level, and whether voting is closed are worked out per network when a page loads. A member can vote only on a network they are approved in.
- Issue Dashboard details (migration `0012_board_details.sql`) adds `board_links` on `flagged_issues` and `member_visible` on `flagged_issue_files`. `board_links` is JSON text, an array of `{url, label}` http and https links the admin saved for members. Blank means not saved yet (the admin form starts from the member's `link_url`). `[]` means the admin saved no links. `member_visible` is 0 or 1. Existing flag files stay 0 until an admin checks them on the board form. Files an admin attaches there are stored in the same private `walton-hub-media` bucket (`HUB_MEDIA`) and can be marked for members. Approved members of that network download them only while the issue is on the board, at `/hub/<network>/issues/<id>/files/<fileId>`. Admin downloads stay at `/admin/issues/<id>/files/<fileId>` and still include private files. The description members see (`board_summary`) allows 8000 characters, the same as a member flag body. No new bucket or binding.
- `ISSUE_BOARD_NETWORKS` is `business,builders,tourism`, so the Issue Dashboard is on for business, builders, and tourism. The same value is set in `preview/wrangler.toml`, `preview-domain/wrangler.leaders.toml`, and `preview-domain/wrangler.tourism.toml`.

## Secrets and env vars (names only)

Secrets, set with `wrangler secret put`, never through the Cloudflare MCP (that replaces the value with the literal [REDACTED]):

- `HUB_INGEST_KEY`
- `MAILERLITE_API_KEY`

Vars in `wrangler.toml`: `ADMIN_EMAILS`, `REDIRECT_TOURISM_DOMAIN`, `ISSUE_BOARD_NETWORKS`, `TOURISM_HOST` and `BUSINESS_HOST` when used, and the MailerLite group ids (`MAILERLITE_GROUP_MASTER`, `MAILERLITE_GROUP_BUSINESS`, `MAILERLITE_GROUP_BUILDERS`, `MAILERLITE_GROUP_TOURISM`, and the matching `_APPROVED` groups).

Preview-only Workers (`tourism-domain-preview`, and the older `tourism-issues-preview` in `preview/`) use a separate preview D1 and the secret `STAFF_PREVIEW_PASSWORD`. They must never bind `walton-hub` or be deployed as `business-preview` or `tourism-preview`.

## Cron and scheduled jobs

None. There is no scheduled handler and no cron trigger in `wrangler.toml`.

## How it deploys

Merging to `main` publishes through Cloudflare Workers Builds. The build runs `npx wrangler deploy` for `business-preview`. Leave the custom domains and the tourism path routes in `wrangler.toml`. After merge, apply any new D1 migration to `walton-hub` before (or as part of) relying on the new columns. Do not apply preview seed or reset SQL to `walton-hub`.

If a merge does not deploy, start a manual Workers Build on branch `main` with the full 40-character commit sha.

## Known gotchas

- Never set Worker secrets through the Cloudflare MCP.
- Do not add a catch-all route on `waltontourism.org`.
- `preview-domain/` and `preview/` are sample-data previews only. Never point them at `walton-hub`.
- Sign-in mail uses `hello@waltonleaders.org`. Applicant thank-you mail uses each network `hello@` address through the `EMAIL` send_email binding. Do not invent From addresses.
- Do not manually add applicants to the MailerLite Members or Approved groups. Do not approve or deny real applications, or email real applicants, without Marc.
