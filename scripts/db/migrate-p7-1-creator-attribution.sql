-- P7.1 — Add creator attribution fields to places + refresh places_with_location view
-- Run in Supabase SQL Editor

-- 1. Add creator_handle column (e.g. "@thespicyblonde")
ALTER TABLE places
  ADD COLUMN IF NOT EXISTS creator_handle text;

-- 2. Add creator_platform column with CHECK constraint
ALTER TABLE places
  ADD COLUMN IF NOT EXISTS creator_platform text;

ALTER TABLE places
  DROP CONSTRAINT IF EXISTS places_creator_platform_check;
ALTER TABLE places
  ADD CONSTRAINT places_creator_platform_check
  CHECK (creator_platform IN ('tiktok', 'instagram', 'youtube') OR creator_platform IS NULL);

-- 3. Refresh places_with_location view to expose new columns
DROP VIEW IF EXISTS places_with_location;
CREATE VIEW places_with_location WITH (security_invoker = true) AS
  SELECT
    p.*,
    ci.name           AS city_name,
    ci.tagline        AS city_tagline,
    ci.hero_image_url AS city_hero_image_url,
    ci.active         AS city_active,
    co.name           AS country_name,
    co.code           AS country_code
  FROM places p
  JOIN cities    ci ON ci.id = p.city_id
  JOIN countries co ON co.id = ci.country_id;

-- 4. Verify — spot check a few places to confirm new columns are visible
SELECT
  name,
  creator_handle,
  creator_platform,
  city_name
FROM places_with_location
WHERE active = true
ORDER BY city_name, name
LIMIT 20;
