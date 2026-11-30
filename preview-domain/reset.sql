-- Clears the tourism-domain-preview D1 database so preview/seed.sql can run
-- again. PREVIEW DATABASE ONLY. Never run this against walton-hub.
DELETE FROM issue_comments;
DELETE FROM issue_votes;
DELETE FROM flagged_issue_files;
DELETE FROM flagged_issues;
DELETE FROM content_items;
DELETE FROM applications;
DELETE FROM member_ideas;
DELETE FROM points_events;
DELETE FROM referral_codes;
DELETE FROM login_events;
DELETE FROM member_profile_fields;
DELETE FROM member_profiles;
DELETE FROM member_admin_notes;
DELETE FROM memberships;
DELETE FROM sessions;
DELETE FROM magic_links;
DELETE FROM rate_limits;
DELETE FROM members;
