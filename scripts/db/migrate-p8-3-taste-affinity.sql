-- P8.3 — get_taste_affinity() RPC for "Others also loved" section
-- Run in Supabase SQL Editor AFTER migrate-p8-1-events.sql

-- Returns up to `result_limit` active places (excluding the source place) ranked by
-- how many distinct sessions that viewed the source place also shared taste_tags
-- overlap with those places.
-- Returns empty set gracefully when the events table is empty (cold-start safe).

CREATE OR REPLACE FUNCTION get_taste_affinity(
  source_place_id uuid,
  result_limit     int DEFAULT 6
)
RETURNS TABLE (
  id            uuid,
  score         bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  -- 1. Collect taste_tags from sessions that viewed the source place
  WITH source_sessions AS (
    SELECT DISTINCT session_id
    FROM events
    WHERE place_id = source_place_id
      AND event_type = 'listing_viewed'
  ),
  session_tags AS (
    SELECT DISTINCT unnest(e.taste_tags) AS tag
    FROM events e
    JOIN source_sessions ss ON ss.session_id = e.session_id
    WHERE e.taste_tags IS NOT NULL
      AND array_length(e.taste_tags, 1) > 0
  ),
  -- 2. Score other places by how many of those tags they carry
  scored AS (
    SELECT
      p.id,
      COUNT(*) AS score
    FROM places_with_location p
    CROSS JOIN session_tags st
    WHERE p.active = true
      AND p.id <> source_place_id
      AND p.taste_tags @> ARRAY[st.tag]
    GROUP BY p.id
  )
  SELECT id, score
  FROM scored
  ORDER BY score DESC
  LIMIT result_limit;
$$;

-- Grant execute to anon (read-only — function uses SECURITY DEFINER)
GRANT EXECUTE ON FUNCTION get_taste_affinity(uuid, int) TO anon;
