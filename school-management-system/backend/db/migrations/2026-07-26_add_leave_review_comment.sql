-- Reviewer notes previously had nowhere to go, so rejecting a leave request wrote the
-- reviewer's note into leave_requests.reason and destroyed the requester's original
-- justification in place, with no audit copy.
alter table leave_requests
  add column if not exists review_comment text;
