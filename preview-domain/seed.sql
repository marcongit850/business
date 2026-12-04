-- SAMPLE DATA for the tourism-domain-preview D1 database only.
-- Every person and issue here is made up and labeled SAMPLE.
-- Never run this against walton-hub.

INSERT INTO members (id, email, name, created_at, updated_at) VALUES
  ('a0000000-0000-4000-8000-00000000000a', 'ada.sample@preview.invalid', 'Ada Sample', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z'),
  ('b0000000-0000-4000-8000-00000000000b', 'bea.sample@preview.invalid', 'Bea Sample', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z'),
  ('c0000000-0000-4000-8000-00000000000c', 'cal.sample@preview.invalid', 'Cal Sample', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z'),
  ('d0000000-0000-4000-8000-00000000000d', 'dee.sample@preview.invalid', 'Dee Sample', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z'),
  ('e0000000-0000-4000-8000-00000000000e', 'admin.sample@preview.invalid', 'Sample Admin', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z'),
  ('f0000000-0000-4000-8000-00000000000f', 'mel.sample@preview.invalid', 'Mel Sample', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z'),
  ('11000000-0000-4000-8000-000000000011', 'gil.sample@preview.invalid', 'Gil Sample', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z'),
  ('12000000-0000-4000-8000-000000000012', 'hadi.sample@preview.invalid', 'Hadi Sample', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z'),
  ('13000000-0000-4000-8000-000000000013', 'ira.sample@preview.invalid', 'Ira Sample', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z'),
  ('14000000-0000-4000-8000-000000000014', 'jo.sample@preview.invalid', 'Jo Sample', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z');

INSERT INTO memberships (member_id, network, role, status, created_at, updated_at) VALUES
  ('a0000000-0000-4000-8000-00000000000a', 'tourism', 'member', 'approved', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z'),
  ('b0000000-0000-4000-8000-00000000000b', 'tourism', 'member', 'approved', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z'),
  ('c0000000-0000-4000-8000-00000000000c', 'tourism', 'member', 'approved', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z'),
  ('d0000000-0000-4000-8000-00000000000d', 'tourism', 'member', 'approved', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z'),
  ('e0000000-0000-4000-8000-00000000000e', 'tourism', 'member', 'approved', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z'),
  ('f0000000-0000-4000-8000-00000000000f', 'tourism', 'member', 'approved', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z'),
  ('f0000000-0000-4000-8000-00000000000f', 'business', 'member', 'approved', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z'),
  ('f0000000-0000-4000-8000-00000000000f', 'builders', 'member', 'approved', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z'),
  ('11000000-0000-4000-8000-000000000011', 'tourism', 'member', 'approved', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z'),
  ('12000000-0000-4000-8000-000000000012', 'tourism', 'member', 'approved', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z'),
  ('13000000-0000-4000-8000-000000000013', 'tourism', 'member', 'approved', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z'),
  ('14000000-0000-4000-8000-000000000014', 'tourism', 'member', 'approved', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z');

INSERT INTO member_profiles (member_id, name, company, role_title, phone, location, website, bio, updated_at) VALUES
  ('a0000000-0000-4000-8000-00000000000a', 'Ada Sample', 'SAMPLE Beach Rentals', 'Owner', '', '', '', '', '2026-11-20T15:00:00.000Z'),
  ('b0000000-0000-4000-8000-00000000000b', 'Bea Sample', 'SAMPLE Cafe', 'Manager', '', '', '', '', '2026-11-20T15:00:00.000Z'),
  ('f0000000-0000-4000-8000-00000000000f', 'Mel Sample', 'SAMPLE Inn and Outfitters', 'Owner', '', '', '', '', '2026-11-20T15:00:00.000Z');

INSERT INTO flagged_issues (id, network, member_id, title, body, where_text, deadline, link_url, effect, contact_ok, status, created_at, updated_at, board_visible, board_title, board_line, board_summary, board_position, accepted_at) VALUES
  ('10000000-0000-4000-8000-000000000001', 'tourism', 'a0000000-0000-4000-8000-00000000000a',
   'SAMPLE: Vacation rental rule changes', 'SAMPLE private description from the member. Only admins see this full text.', 'Countywide', '', '', 'SAMPLE private note about the effect on my business.', 1,
   'looking', '2026-11-21T15:00:00.000Z', '2026-11-22T15:00:00.000Z', 1,
   'SAMPLE: Proposed vacation rental rule changes', 'A proposed change to vacation rental rules.', 'SAMPLE. A proposed change to vacation rental rules may come before the county. We are reading the draft and will share what it means for members.', 'reviewing', '2026-11-22T15:00:00.000Z'),
  ('10000000-0000-4000-8000-000000000002', 'tourism', 'c0000000-0000-4000-8000-00000000000c',
   'SAMPLE: Beach access parking', 'SAMPLE private description. Parking spaces near a beach access may be removed.', 'SAMPLE beach access', '', '', '', 0,
   'action', '2026-11-18T15:00:00.000Z', '2026-11-23T15:00:00.000Z', 1,
   'SAMPLE: Parking at a beach access', 'Parking may be removed near a beach access.', 'SAMPLE. Members raised concerns about losing parking near a beach access. We are preparing comments for the next meeting.', 'oppose', '2026-11-19T15:00:00.000Z'),
  ('10000000-0000-4000-8000-000000000003', 'tourism', 'd0000000-0000-4000-8000-00000000000d',
   'SAMPLE: Event permit fees', 'SAMPLE private description about permit fees for small events.', '', '', '', '', 1,
   'closed', '2026-11-10T15:00:00.000Z', '2026-11-25T15:00:00.000Z', 1,
   'SAMPLE: Small event permit fees', 'A question about small event permit fees.', 'SAMPLE. The fee question was answered at a county meeting. This one is resolved.', 'support', '2026-11-12T15:00:00.000Z'),
  ('10000000-0000-4000-8000-000000000004', 'tourism', 'b0000000-0000-4000-8000-00000000000b',
   'SAMPLE: Tourist development tax spending', 'SAMPLE private description. This issue is new and waits for an admin to accept it.', 'Countywide', '', '', '', 1,
   'new', '2026-11-28T15:00:00.000Z', '2026-11-28T15:00:00.000Z', 0, '', '', '', 'reviewing', NULL),
  ('10000000-0000-4000-8000-000000000005', 'tourism', 'd0000000-0000-4000-8000-00000000000d',
   'SAMPLE: Parking again (duplicate)', 'SAMPLE private description. Accepted earlier, then hidden by the admin.', '', '', '', '', 0,
   'looking', '2026-11-19T15:00:00.000Z', '2026-11-20T15:00:00.000Z', 0, 'SAMPLE: Parking again', 'Parking question raised again.', '', 'reviewing', '2026-11-20T12:00:00.000Z'),
  ('10000000-0000-4000-8000-000000000007', 'tourism', 'a0000000-0000-4000-8000-00000000000a',
   'Thoughts on a Dec. 1 TDC campaign item',
   'SAMPLE private description from the member. Only admins see this full text.',
   '', '', '', '', 1,
   'looking', '2026-11-29T15:00:00.000Z', '2026-11-30T16:39:51.572Z', 1,
   'TDC proposal to spend up to $265,000 of Tourism reserves on a South Walton Teen and Destination Stewardship Campaign',
   'On Dec. 1 the TDC will consider recommending that the county authorize up to $265,000 from Tourism reserves for this FY27 campaign.',
   'On Dec. 1, the Tourist Development Council will consider whether to recommend that the Board of County Commissioners authorize up to $265,000 from Tourism reserves for the FY27 South Walton Teen and Destination Stewardship Campaign. The campaign is meant to set expectations for visiting families and teenagers and protect South Walton''s reputation as a family-friendly destination. A member asked the TDC to request more supporting documentation, a cost-benefit analysis, and a detailed implementation plan before recommending these funds.',
   'reviewing', '2026-11-30T16:39:51.572Z');

INSERT INTO issue_votes (issue_id, network, member_id, stance, created_at) VALUES
  ('10000000-0000-4000-8000-000000000001', 'tourism', 'b0000000-0000-4000-8000-00000000000b', 'support', '2026-11-23T15:00:00.000Z'),
  ('10000000-0000-4000-8000-000000000001', 'tourism', 'c0000000-0000-4000-8000-00000000000c', 'support', '2026-11-23T16:00:00.000Z'),
  ('10000000-0000-4000-8000-000000000001', 'tourism', 'd0000000-0000-4000-8000-00000000000d', 'oppose', '2026-11-24T15:00:00.000Z'),
  ('10000000-0000-4000-8000-000000000002', 'tourism', 'a0000000-0000-4000-8000-00000000000a', 'oppose', '2026-11-24T16:00:00.000Z'),
  ('10000000-0000-4000-8000-000000000002', 'tourism', 'd0000000-0000-4000-8000-00000000000d', 'oppose', '2026-11-25T15:00:00.000Z'),
  ('10000000-0000-4000-8000-000000000002', 'tourism', 'f0000000-0000-4000-8000-00000000000f', 'oppose', '2026-11-25T16:00:00.000Z'),
  ('10000000-0000-4000-8000-000000000002', 'tourism', 'e0000000-0000-4000-8000-00000000000e', 'oppose', '2026-11-25T17:00:00.000Z'),
  ('10000000-0000-4000-8000-000000000002', 'tourism', 'c0000000-0000-4000-8000-00000000000c', 'support', '2026-11-25T18:00:00.000Z'),
  ('10000000-0000-4000-8000-000000000002', 'tourism', 'b0000000-0000-4000-8000-00000000000b', 'oppose', '2026-11-25T19:00:00.000Z'),
  ('10000000-0000-4000-8000-000000000002', 'tourism', '11000000-0000-4000-8000-000000000011', 'oppose', '2026-11-25T19:10:00.000Z'),
  ('10000000-0000-4000-8000-000000000002', 'tourism', '12000000-0000-4000-8000-000000000012', 'oppose', '2026-11-25T19:20:00.000Z'),
  ('10000000-0000-4000-8000-000000000002', 'tourism', '13000000-0000-4000-8000-000000000013', 'oppose', '2026-11-25T19:30:00.000Z'),
  ('10000000-0000-4000-8000-000000000002', 'tourism', '14000000-0000-4000-8000-000000000014', 'oppose', '2026-11-25T19:40:00.000Z'),
  ('10000000-0000-4000-8000-000000000003', 'tourism', 'c0000000-0000-4000-8000-00000000000c', 'support', '2026-11-13T15:00:00.000Z'),
  ('10000000-0000-4000-8000-000000000003', 'tourism', 'a0000000-0000-4000-8000-00000000000a', 'support', '2026-11-14T15:00:00.000Z'),
  ('10000000-0000-4000-8000-000000000003', 'tourism', 'd0000000-0000-4000-8000-00000000000d', 'oppose', '2026-11-14T16:00:00.000Z');

-- Voting settings. Issue 1 has its own button labels and an open close date.
-- Issue 2 uses the standard labels. Issue 3 closed on a past date.
-- Issue 7 (the TDC item) has no votes yet and no close date, so it stays open.
UPDATE flagged_issues SET vote_support_label = 'Support the proposed rule changes', vote_oppose_label = 'Oppose the proposed rule changes', vote_closes_on = '2026-12-20' WHERE id = '10000000-0000-4000-8000-000000000001';
UPDATE flagged_issues SET vote_closes_on = '2026-12-12' WHERE id = '10000000-0000-4000-8000-000000000002';
UPDATE flagged_issues SET vote_closes_on = '2026-11-20' WHERE id = '10000000-0000-4000-8000-000000000003';

INSERT INTO issue_comments (id, issue_id, member_id, body, created_at) VALUES
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-00000000000b', 'SAMPLE comment. I would like to help review the draft if that is useful.', '2026-11-23T15:05:00.000Z'),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-00000000000c', 'SAMPLE comment. Please let us know the meeting date when you have it.', '2026-11-24T14:00:00.000Z'),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-00000000000a', 'SAMPLE comment. My guests use that lot every weekend.', '2026-11-24T16:10:00.000Z');

INSERT INTO flagged_issues (id, network, member_id, title, body, where_text, deadline, link_url, effect, contact_ok, status, created_at, updated_at, board_visible, board_title, board_line, board_summary, board_position, accepted_at) VALUES
  ('10000000-0000-4000-8000-000000000006', 'business', 'f0000000-0000-4000-8000-00000000000f',
   'SAMPLE: Business only road project', 'SAMPLE private description. This is a business network issue.', 'Countywide', '', '', '', 0,
   'looking', '2026-11-22T15:00:00.000Z', '2026-11-23T15:00:00.000Z', 1,
   'SAMPLE: Business only road project', 'A business-network road project.', 'SAMPLE. This accepted business issue should never appear on the tourism board.', 'support', '2026-11-23T15:00:00.000Z');

INSERT INTO content_items (id, network, type, status, title, slug, body, description, link_url, pinned, image_key, image_alt, image_type, image_bytes, created_at, updated_at, published_at, share_all) VALUES
  ('30000000-0000-4000-8000-000000000001', 'tourism', 'post', 'published', 'SAMPLE: Tourism meeting notes', 'sample-tourism-meeting', 'SAMPLE. Notes from a tourism meeting.', 'SAMPLE tourism post', '', 0, NULL, '', NULL, NULL, '2026-11-24T15:00:00.000Z', '2026-11-24T15:00:00.000Z', '2026-11-24T15:00:00.000Z', 0),
  ('30000000-0000-4000-8000-000000000002', 'business', 'post', 'published', 'SAMPLE: Note for every network', 'sample-shared-note', 'SAMPLE. This post is marked Show on all networks, so it also appears on the tourism hub.', 'SAMPLE shared post', '', 0, NULL, '', NULL, NULL, '2026-11-25T15:00:00.000Z', '2026-11-25T15:00:00.000Z', '2026-11-25T15:00:00.000Z', 1);
