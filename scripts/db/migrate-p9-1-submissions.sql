-- P9.1 — place_submissions table
-- Run in Supabase SQL Editor

CREATE TABLE IF NOT EXISTS place_submissions (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  place_name       text NOT NULL,
  city_id          uuid REFERENCES cities(id) ON DELETE SET NULL,
  vibe_description text,
  booking_url      text,
  social_url       text,
  submitter_email  text NOT NULL,
  status           text NOT NULL DEFAULT 'pending',
  created_at       timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT place_submissions_status_check
    CHECK (status IN ('pending', 'approved', 'rejected'))
);

CREATE INDEX IF NOT EXISTS place_submissions_status_idx  ON place_submissions(status);
CREATE INDEX IF NOT EXISTS place_submissions_created_idx ON place_submissions(created_at DESC);
CREATE INDEX IF NOT EXISTS place_submissions_city_idx    ON place_submissions(city_id);

ALTER TABLE place_submissions ENABLE ROW LEVEL SECURITY;

-- Anon users may INSERT only; no SELECT/UPDATE/DELETE
CREATE POLICY "anon can submit places"
  ON place_submissions FOR INSERT
  TO anon
  WITH CHECK (true);

-- Verify
SELECT COUNT(*) AS submission_count FROM place_submissions;
