-- SAMPLE DATA for the tourism-issues-preview D1 database only.
-- Every person and issue here is made up and labeled SAMPLE.
-- Never run this against walton-hub.

INSERT INTO members (id, email, name, created_at, updated_at) VALUES
  ('a0000000-0000-4000-8000-00000000000a', 'ada.sample@preview.invalid', 'Ada Sample', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z'),
  ('b0000000-0000-4000-8000-00000000000b', 'bea.sample@preview.invalid', 'Bea Sample', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z'),
  ('c0000000-0000-4000-8000-00000000000c', 'cal.sample@preview.invalid', 'Cal Sample', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z'),
  ('d0000000-0000-4000-8000-00000000000d', 'dee.sample@preview.invalid', 'Dee Sample', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z'),
  ('e0000000-0000-4000-8000-00000000000e', 'admin.sample@preview.invalid', 'Sample Admin', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z');

INSERT INTO memberships (member_id, network, role, status, created_at, updated_at) VALUES
  ('a0000000-0000-4000-8000-00000000000a', 'tourism', 'member', 'approved', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z'),
  ('b0000000-0000-4000-8000-00000000000b', 'tourism', 'member', 'approved', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z'),
  ('c0000000-0000-4000-8000-00000000000c', 'tourism', 'member', 'approved', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z'),
  ('d0000000-0000-4000-8000-00000000000d', 'tourism', 'member', 'approved', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z'),
  ('e0000000-0000-4000-8000-00000000000e', 'tourism', 'member', 'approved', '2026-11-20T15:00:00.000Z', '2026-11-20T15:00:00.000Z');

INSERT INTO member_profiles (member_id, name, company, role_title, phone, location, website, bio, updated_at) VALUES
  ('a0000000-0000-4000-8000-00000000000a', 'Ada Sample', 'SAMPLE Beach Rentals', 'Owner', '', '', '', '', '2026-11-20T15:00:00.000Z'),
  ('b0000000-0000-4000-8000-00000000000b', 'Bea Sample', 'SAMPLE Cafe', 'Manager', '', '', '', '', '2026-11-20T15:00:00.000Z');

INSERT INTO flagged_issues (id, network, member_id, title, body, where_text, deadline, link_url, effect, contact_ok, status, created_at, updated_at, board_visible, board_title, board_summary, accepted_at) VALUES
  ('10000000-0000-4000-8000-000000000001', 'tourism', 'a0000000-0000-4000-8000-00000000000a',
   'SAMPLE: Vacation rental rule changes', 'SAMPLE private description from the member. Only admins see this full text.', 'Countywide', '', '', 'SAMPLE private note about the effect on my business.', 1,
   'looking', '2026-11-21T15:00:00.000Z', '2026-11-22T15:00:00.000Z', 1,
   'SAMPLE: Proposed vacation rental rule changes', 'SAMPLE. A proposed change to vacation rental rules may come before the county. We are reading the draft and will share what it means for members.', '2026-11-22T15:00:00.000Z'),
  ('10000000-0000-4000-8000-000000000002', 'tourism', 'c0000000-0000-4000-8000-00000000000c',
   'SAMPLE: Beach access parking', 'SAMPLE private description. Parking spaces near a beach access may be removed.', 'SAMPLE beach access', '', '', '', 0,
   'action', '2026-11-18T15:00:00.000Z', '2026-11-23T15:00:00.000Z', 1,
   'SAMPLE: Parking at a beach access', 'SAMPLE. Members raised concerns about losing parking near a beach access. We are preparing comments for the next meeting.', '2026-11-19T15:00:00.000Z'),
  ('10000000-0000-4000-8000-000000000003', 'tourism', 'd0000000-0000-4000-8000-00000000000d',
   'SAMPLE: Event permit fees', 'SAMPLE private description about permit fees for small events.', '', '', '', '', 1,
   'closed', '2026-11-10T15:00:00.000Z', '2026-11-25T15:00:00.000Z', 1,
   'SAMPLE: Small event permit fees', 'SAMPLE. The fee question was answered at a county meeting. This one is resolved.', '2026-11-12T15:00:00.000Z'),
  ('10000000-0000-4000-8000-000000000004', 'tourism', 'b0000000-0000-4000-8000-00000000000b',
   'SAMPLE: Tourist development tax spending', 'SAMPLE private description. This issue is new and waits for an admin to accept it.', 'Countywide', '', '', '', 1,
   'new', '2026-11-28T15:00:00.000Z', '2026-11-28T15:00:00.000Z', 0, '', '', NULL),
  ('10000000-0000-4000-8000-000000000005', 'tourism', 'd0000000-0000-4000-8000-00000000000d',
   'SAMPLE: Parking again (duplicate)', 'SAMPLE private description. Accepted earlier, then hidden by the admin.', '', '', '', '', 0,
   'looking', '2026-11-19T15:00:00.000Z', '2026-11-20T15:00:00.000Z', 0, 'SAMPLE: Parking again', '', '2026-11-20T12:00:00.000Z');

INSERT INTO issue_votes (issue_id, network, member_id, created_at) VALUES
  ('10000000-0000-4000-8000-000000000001', 'tourism', 'b0000000-0000-4000-8000-00000000000b', '2026-11-23T15:00:00.000Z'),
  ('10000000-0000-4000-8000-000000000001', 'tourism', 'c0000000-0000-4000-8000-00000000000c', '2026-11-23T16:00:00.000Z'),
  ('10000000-0000-4000-8000-000000000001', 'tourism', 'd0000000-0000-4000-8000-00000000000d', '2026-11-24T15:00:00.000Z'),
  ('10000000-0000-4000-8000-000000000002', 'tourism', 'a0000000-0000-4000-8000-00000000000a', '2026-11-24T16:00:00.000Z'),
  ('10000000-0000-4000-8000-000000000002', 'tourism', 'd0000000-0000-4000-8000-00000000000d', '2026-11-25T15:00:00.000Z'),
  ('10000000-0000-4000-8000-000000000003', 'tourism', 'c0000000-0000-4000-8000-00000000000c', '2026-11-13T15:00:00.000Z');

INSERT INTO issue_comments (id, issue_id, member_id, body, created_at) VALUES
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-00000000000b', 'SAMPLE comment. I would like to help review the draft if that is useful.', '2026-11-23T15:05:00.000Z'),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-00000000000c', 'SAMPLE comment. Please let us know the meeting date when you have it.', '2026-11-24T14:00:00.000Z'),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-00000000000a', 'SAMPLE comment. My guests use that lot every weekend.', '2026-11-24T16:10:00.000Z');
