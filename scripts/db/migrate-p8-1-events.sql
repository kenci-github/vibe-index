-- P8.1 — Create events table for dual-track analytics
-- Run in Supabase SQL Editor

-- 1. Events table
CREATE TABLE IF NOT EXISTS events (
  id            uuid        DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id    text        NOT NULL,
  event_type    text        NOT NULL,
  place_id      uuid        REFERENCES places(id) ON DELETE SET NULL,
  city_id       uuid        REFERENCES cities(id) ON DELETE SET NULL,
  category      text,
  taste_tags    text[],
  intent_tags   text[],
  moment_tags   text[],
  search_query  text,
  cta_type      text,
  metadata      jsonb,
  created_at    timestamptz DEFAULT now()
);

-- 2. Indexes
CREATE INDEX IF NOT EXISTS events_session_idx    ON events(session_id);
CREATE INDEX IF NOT EXISTS events_event_type_idx ON events(event_type);
CREATE INDEX IF NOT EXISTS events_place_id_idx   ON events(place_id);
CREATE INDEX IF NOT EXISTS events_city_id_idx    ON events(city_id);
CREATE INDEX IF NOT EXISTS events_created_at_idx ON events(created_at);

-- 3. RLS with no policies: only the server writes, through /api/events with the service role key
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon can insert events" ON events;

-- 4. Verify schema
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'events'
ORDER BY ordinal_position;
