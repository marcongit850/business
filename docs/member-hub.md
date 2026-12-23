# Member hub

The Worker on waltonleaders.org stores join requests from three networks, signs members in with magic links, and serves a private hub. Builders and Tourism post applications to this Worker. They do not read the database directly.

## Create the database and media bucket

From this directory, logged in to the Cloudflare account that owns `business-preview`:

```bash
npx wrangler d1 create walton-hub
```

If Wrangler asks to add the binding, decline. Copy the `database_id` it prints into `wrangler.toml`, replacing `00000000-0000-4000-8000-000000000000`. The binding name stays `DB` and the database name stays `walton-hub`.

```bash
npx wrangler r2 bucket create walton-hub-media
```

The bucket is private. Do not add a public r2.dev domain. The Worker serves images only after it checks the viewer.

Apply the schema to the remote database:

```bash
npx wrangler d1 migrations apply walton-hub --remote
```

Run that again after new migration files land. `migrations/0002_application_notes.sql` adds private application notes. Do not skip it, or the application page cannot load notes. `migrations/0003_flagged_issues.sql` adds flagged issues and their file records. Apply it before members use Flag a County Issue. The hub still loads without it. Saving an issue then says the migration is needed. `migrations/0004_content_share_all.sql` adds a checkbox so one published item can show in Latest on every network. Without it, items still publish on the network they were saved for, and the editor says the migration is needed if that box was checked. `migrations/0005_login_events.sql` stores one row each time a magic-link sign-in creates a session. The admin members list, member page, and application page show the count and the last sign-in in Central Time. Sign-in still works before this migration is applied. Those fields show 0 and Never until the table exists. `migrations/0006_referrals_points.sql` adds a referral code per member per network, stores the referrer on each application, and adds `points_events`. Points are one total per member: 10 for being approved (welcome bonus), 10 when someone they referred is approved, 5 once for installing the app, and 2 each for following on Facebook and LinkedIn, once per network. The same file backfills the welcome bonus for members who are already approved. That backfill is safe to run again. The hub still loads before this migration is applied. Invite links then use the plain join page, new applications are saved without a referrer, and points show as 0. `migrations/0007_member_ideas.sql` adds `member_ideas` for the idea card on each network hub. Apply it before members use that card. The hub still loads without it. Saving an idea then says the migration is needed. Ideas do not award points. `migrations/0008_issue_board.sql` adds the members' issue board: board fields on `flagged_issues`, plus `issue_votes` and `issue_comments`. The board stays off until `ISSUE_BOARD_NETWORKS` names a network, and the hub still loads without this migration. `migrations/0009_board_position.sql` adds the network's position and a required one-line summary for issues on the board. Apply it before admins accept new issues onto the board. The hub still loads without it. Saving board fields then says the migration is needed. `migrations/0010_issue_vote_stance.sql` adds a stance column on `issue_votes` so a member can support or oppose the proposal itself. Existing votes default to support. The current Worker, which inserts votes without a stance column, keeps working after this migration is applied. Apply it before the new support and oppose buttons go live. The hub still loads without it. Saving a stance then says the migration is needed. `migrations/0011_issue_voting.sql` adds per issue vote button labels and a voting close date on `flagged_issues`. Apply it before the Issue Dashboard voting goes live. The Issue Dashboard says it needs the latest migration until then. `migrations/0012_board_details.sql` adds `board_links` on flagged issues and `member_visible` on flagged issue files. Apply it before admins save a long description, agenda links, or files for members. Until then the Issue Dashboard says it needs the latest migration. Existing flag files stay private until an admin includes them on the board. Files stay in the private `walton-hub-media` bucket. No new bucket. `migrations/0013_board_networks.sql` lets one issue show on more than one network and stores each network's votes separately. Apply it with 0012. Existing issues stay on the network they already belong to until an admin checks more.

Local preview:

```bash
npx wrangler d1 migrations apply walton-hub --local
node scripts/seed-demo.mjs
npx wrangler dev
```

`scripts/seed-demo.mjs` writes clearly fake rows into the local database only.

`npx wrangler deploy` checks that the D1 id and the R2 bucket exist. Replace the placeholder id and create the bucket before merging, or the Workers Build will fail and the previous version of the site will keep running. Secrets can be missing after a successful deploy: the public site still loads, and hub pages say the database or MailerLite is not ready.

## Secrets and vars

Secrets, set in the Cloudflare account, not in git:

- `HUB_INGEST_KEY`
- `MAILERLITE_API_KEY`

```bash
npx wrangler secret put HUB_INGEST_KEY
npx wrangler secret put MAILERLITE_API_KEY
```

Vars already named in `wrangler.toml`:

- `ADMIN_EMAILS`
- `MAILERLITE_GROUP_MASTER`
- `MAILERLITE_GROUP_BUSINESS`
- `MAILERLITE_GROUP_BUILDERS`
- `MAILERLITE_GROUP_TOURISM`
- `MAILERLITE_GROUP_BUSINESS_APPROVED`
- `MAILERLITE_GROUP_BUILDERS_APPROVED`
- `MAILERLITE_GROUP_TOURISM_APPROVED`

The MailerLite group ids are set in `wrangler.toml`. `MAILERLITE_API_KEY` stays a secret and is not in git.

`ADMIN_EMAILS` is a comma-separated list. It is `marc@whpinc.com` for the current solo admin. There is no password and no broader role editor yet. The `memberships.role` column is there so a later per-network editor grant can be stored without a new table.

## MailerLite

In MailerLite, create these groups:

- One master group for every approved person, any network
- Business Leaders
- Builders
- Tourism
- Business Leaders approved
- Builders approved
- Tourism approved

Copy each group's id into the matching var. On approval the Worker adds the person to the account (the single subscriber list), the master group, that network's group, and that network's approved group. One person can be in several. Approval still completes if `MAILERLITE_API_KEY` is missing, and the application page says `MailerLite not configured`.

For each approved group, add an automation that sends when a subscriber joins the group. Set that automation's from name and from address in MailerLite. Paste the matching approval message from `docs/welcome-emails.md`. The Worker does not choose a from address for these MailerLite messages.

Deny does not remove someone from MailerLite.

## Sign-in email

Cloudflare Email Sending is onboarded for waltonleaders.org. Sign-in mail is sent from hello@waltonleaders.org. The display name, subject, and body use the network the member is signing in to.

Join and contact notices still go to marc@whpinc.com. Their Reply-To is the person who wrote in, so that address can be answered directly.

Magic links go to the member's own address. `wrangler.toml` sets `allowed_sender_addresses` to hello@waltonleaders.org, hello@waltonbuildersnetwork.org, hello@waltontourism.org, and marc@2911studio.com. It does not set `destination_address`, so the binding can mail any recipient from those addresses. Reply-To on a sign-in link is hello@waltonleaders.org. The message includes a plain text part and an HTML part.

A stored application also emails the applicant a thank-you from that network's hello@ address. See `docs/welcome-emails.md`.

The login page always answers `If that email is approved, a link is on its way.` Requests are limited to 5 per email and 20 per IP address each hour. Tokens are stored as SHA-256 hashes, expire after 15 minutes, and work once. The session cookie is `HttpOnly`, `Secure`, and `SameSite=Lax`.

## Ingest

Builders and Tourism send:

`POST https://waltonleaders.org/api/hub/applications`

Header: `X-Hub-Key: <HUB_INGEST_KEY>`

```json
{
  "network": "builders",
  "name": "Ada Example",
  "email": "ada@example.com",
  "submitted_at": "2026-11-15T15:00:00.000Z",
  "source_url": "https://waltonbuildersnetwork.org/join",
  "ref": "abcd2345",
  "fields": { "phone": "555-0100" }
}
```

`ref` is optional. A missing or unknown code is ignored and the application is still stored. If `ref` is omitted, a string `fields.ref` is used instead. Builders and Tourism already copy every join-form field into `fields`, but their join pages do not read `?ref=` yet, so they need a hidden `ref` input before a personal invite link is stored.

`network` is `builders` or `tourism`. The body must be JSON, at most 64 KB, with string field values. Success is `201` and `{"ok":true,"id":"..."}`. A bad key is `401`. Invalid input is `400`. This is server to server, so the route does not send CORS headers.

## Still left before members can use it

- Replace the D1 placeholder id, create `walton-hub-media`, and apply migrations on the remote database.
- Set `HUB_INGEST_KEY` to the same value the Builders and Tourism workers send.
- Create the MailerLite groups, paste the welcome copy, and set each approved group's from name and from address.
- Set `MAILERLITE_API_KEY`. The group ids are already in `wrangler.toml`.
- In Google Ads, conversion action primary and secondary settings are still changed in the Google Ads interface.

## Network sign-in

Members sign in to one network at a time. Tourism login and the tourism hub are meant to live on waltontourism.org. Business and Builders hubs stay on waltonleaders.org until those sites are split later.

- Business Leaders: https://waltonleaders.org/login/business
- Builders: https://waltonleaders.org/login/builders
- Tourism, after go-live: https://waltontourism.org/login
- Tourism, until go-live: https://waltonleaders.org/login/tourism

Until go-live, leave `REDIRECT_TOURISM_DOMAIN` unset. When that var is `1`, https://waltonleaders.org/login/tourism and https://waltonleaders.org/hub/tourism redirect to the tourism host. The tourism public site should then link to https://waltontourism.org/login. The hub Worker's `wrangler.toml` lists the Leaders custom domains plus path-only routes on waltontourism.org and www.waltontourism.org (`/login*`, `/logout`, `/hub*`, `/admin*`, `/api/hub/*`, `/pwa*`, `/sw.js`, `/hub-assets/*`). Do not add a catch-all on those hosts. A deploy uses that list as the source of truth, so the Leaders custom domains must stay in the file.

`/login?network=builders` opens the same page as `/login/builders`. Plain https://waltonleaders.org/login lists the three networks and does not send a sign-in link. On the tourism host, `/login` is the tourism sign-in only.

After the link is opened, the member lands on that network's hub. `/hub` sends them to the network they last signed in through, or to their earliest approved network, unless the host is pinned to tourism, in which case it stays on the tourism hub. A person in more than one network sees a short line linking to sign-in on each other network's own domain. Sessions stay on the host that issued them.

Admin pages work on every host. Admins can grant or remove networks from the member page as well as from an application.

Approving an application uses the networks checked on the review form. The applied network starts checked and stays labeled, and the admin can keep it, add others, or uncheck it to approve the person into a different network. At least one network must be selected. Each checked network gets a membership. The application keeps its original network and source URL. MailerLite is updated once with the master group plus each approved network's group and approved group, so each welcome automation for those networks can run. The application notes record the networks that were added.

Approving also copies that application's answers into blank profile fields. Company, phone, website, role, about, and any other answer that matches a profile column are copied. A value already on the profile is left as the member saved it. Answers stay as the applicant typed them. Opening the profile does the same fill for approved members whose fields are still blank, from their approved applications, oldest first.

## Flag a county issue

The hub button reads Flag a County Issue, so members know it is for county issues and not website problems. An approved member can flag an issue on the hub of a network they belong to. The form stays on that network. Files are stored in the private `walton-hub-media` bucket. PDF, image, and Word files are accepted, up to 5 files and 10 MB each. A notice goes to marc@whpinc.com from that network's hello@ address, with Reply-To set to the member. The member does not get a copy. Admins see the list at `/admin/issues` and can set the status to New, Looking into it, In progress, or Resolved. Members see only their own issues for the network they are viewing.

## Members' issue board

The Issue Dashboard is on for business, builders, and tourism. `ISSUE_BOARD_NETWORKS` is set to `business,builders,tourism` in `wrangler.toml` and in the preview wrangler files (`preview/wrangler.toml`, `preview-domain/wrangler.leaders.toml`, and `preview-domain/wrangler.tourism.toml`). The board tables come from migration 0008.

- A flagged issue stays private until an admin opens it at `/admin/issues/<id>` and presses Accept and show on board. The admin sets a short board title, a required one-line summary (shown under the title), a description of up to 8000 characters (the form starts with the member's original text so the admin can edit it), up to 5 http or https links (the form starts with the member's link until links are saved), files to show members (PDF, images, or Word, up to 5 files and 10 MB each; existing flag files stay private unless checked), which networks see it (Business Leaders, Builders, Tourism, or any combination; it starts on the network the issue already belongs to), the network's position (We support this, We oppose this, or Still reviewing), and the status (Looking into it, In progress, or Resolved). The title, description, links, files, and position are one shared copy. Votes are separate for each network. The title and one-line summary should state the proposal plainly, so members know what they are supporting or opposing. They can save changes later or hide it. The position defaults to Still reviewing.
- Members see the Issue Dashboard at `/hub/<network>/issues`, linked from the hub header and the hub home card. It lists accepted issues newest first, open for voting first and past issues (voting closed) below. Each card shows the board title, one-line summary, description, clickable links, document buttons for files the admin chose, our position, status, the voting dates, two vote buttons beside the "Share your thoughts with us" comment box, and the results. Approved members of that network can download those documents while the issue is on the board. Other flag files stay admin only.
- Voting: one vote per member per card. A member can change the vote any number of times until voting closes. The new vote replaces the old one, so only the latest counts. Default labels are "We should support this" and "We should oppose this". An admin can set custom labels per issue.
- Close date: an admin sets "Voting closes at the end of" on the issue's board form. Voting and vote changes stop after that date in Central Time, and results stay visible. When an admin first accepts an issue and leaves the date blank, it defaults to the member's meeting or deadline date, if they gave one. With no date, voting stays open.
- Results: a member sees support and oppose as percentages of votes cast only after 10 votes are in, and only after they vote (or once voting is closed). That 10-vote rule is unchanged. Until then the card says "Results will show after 20% of our members' votes are in." It does not say how many votes are in. If this member has already voted, it also says "You can change your vote until voting closes." Under that note, the member view shows a sample of the two-bar results graph, marked SAMPLE, with example percentages of 95% support and 5% oppose. Those are not real votes. The sample uses the same bars and the Involved 60% and Formal stance 70% labels, and it does not include names, emails, or vote counts. The sample appears only while that waiting note is showing. It is not shown with the real graph, and it is not on the admin issue page. Members can still vote and change a vote before 10 are in. Once voting is closed, results show even if fewer than 10 votes were cast. The bars mark Involved at 60% and Formal stance at 70%. A question mark beside each of those labels explains the mark on tap or hover, on the sample graph and on the real results graph. Members never see the support/oppose split, names, or other members' comments before results are shown, and they never see names or the vote count. The admin issue page shows the counts, the percentages, how many members have voted out of the approved members of the network, and who voted each way. The admin list shows a Support / Oppose column.
- Levels: the share of votes cast held by the leading side (the larger of support or oppose). 60% or more shows "Involved". 70% or more shows "Formal stance", which means the network can speak at Board of County Commissioners meetings. There is no minimum vote count. Levels are worked out when the page loads and are not stored.
- Comments are private to the admin, who sees the count and each comment. Deleting a member also deletes their votes and comments.

### Preview

`preview/` holds a preview-only Worker, `tourism-issues-preview`, with its own D1 database `tourism-issues-preview` and SAMPLE data. It is not part of the live deploy. Every page asks for the preview password (the Worker secret `STAFF_PREVIEW_PASSWORD`) and lets the viewer open the preview as a sample member or the sample admin, so no sign-in email is sent. Routes that send mail, call MailerLite, or take applications are turned off.

`preview-domain/` holds two later preview-only Workers, `tourism-domain-preview` and `leaders-domain-preview`, that share a separate D1 database `tourism-domain-preview` and SAMPLE data. They are not part of the live deploy and must never bind `walton-hub`. The tourism Worker acts as the tourism host. The leaders Worker acts as the Business Leaders host, with tourism path redirects turned on for the preview. See `preview-domain/README.md`.

```bash
npx wrangler d1 migrations apply tourism-issues-preview --remote --config preview/wrangler.toml
npx wrangler d1 execute tourism-issues-preview --remote --config preview/wrangler.toml --file preview/reset.sql
npx wrangler d1 execute tourism-issues-preview --remote --config preview/wrangler.toml --file preview/seed.sql
npx wrangler deploy --config preview/wrangler.toml
npx wrangler secret put STAFF_PREVIEW_PASSWORD --config preview/wrangler.toml
```

## Member ideas

An approved member can send an idea from the hub of a network they belong to. The card sits under the four action cards. The idea is stored on that network and a notice goes to marc@whpinc.com from that network's hello@ address, with Reply-To set to the member. The member does not get a copy. Admins see the list at `/admin/ideas`, newest first, and can mark an idea read. Ideas do not award points.
