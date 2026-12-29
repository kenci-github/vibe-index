-- Full schema for an empty Supabase project, taken from the live database on 2026-12-27
-- with migrate-p10-1-lock-down.sql and migrate-p10-2-revoke-writes.sql applied. Structure only: restore rows from a Supabase backup.
-- After this, run migrate-p8-3-taste-affinity.sql.

BEGIN;

CREATE TYPE taste_tag  AS ENUM ('sexy','cozy','chic','loud','dim','kinetic','earthy','elegant','stylish','playful','intimate');
CREATE TYPE intent_tag AS ENUM ('date','solo','group','chill','brunch','spa','manicure','dessert','late-night','girls-night','solo-reset');
CREATE TYPE moment_tag AS ENUM ('before-dinner','rainy-day','late-night','sunday-morning','after-shopping');

CREATE TABLE countries (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text NOT NULL UNIQUE,
  code       char(2) NOT NULL UNIQUE,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE cities (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name           text NOT NULL,
  country_id     uuid NOT NULL REFERENCES countries(id) ON DELETE CASCADE,
  created_at     timestamptz DEFAULT now(),
  tagline        text,
  hero_image_url text,
  active         boolean NOT NULL DEFAULT true,
  UNIQUE (name, country_id)
);

CREATE TABLE places (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name             text NOT NULL,
  city             text NOT NULL, -- legacy; city_id is the one the app filters on
  neighbourhood    text,
  description      text,
  thumbnail_url    text,
  tiktok_url       text,
  google_maps_url  text,
  active           boolean DEFAULT true,
  created_at       timestamptz DEFAULT now(),
  taste_tags       taste_tag[]  DEFAULT '{}',
  intent_tags      intent_tag[] DEFAULT '{}',
  moment_tags      moment_tag[] DEFAULT '{}',
  city_id          uuid REFERENCES cities(id) ON DELETE SET NULL,
  booking_url      text,
  cta_type         text CHECK (cta_type IN ('whatsapp','opentable','fresha','website','phone','instagram')),
  featured         boolean NOT NULL DEFAULT false,
  category         text CHECK (category IN ('food','drink','cafe','spa','wellness','hair','nails','dental','fitness','nightlife','shopping','experience')),
  creator_handle   text,
  creator_platform text CHECK (creator_platform IN ('tiktok','instagram','youtube'))
);

CREATE TABLE events (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id   text NOT NULL,
  event_type   text NOT NULL,
  place_id     uuid REFERENCES places(id) ON DELETE SET NULL,
  city_id      uuid REFERENCES cities(id) ON DELETE SET NULL,
  category     text,
  taste_tags   text[],
  intent_tags  text[],
  moment_tags  text[],
  search_query text,
  cta_type     text,
  metadata     jsonb,
  created_at   timestamptz DEFAULT now()
);

CREATE TABLE place_submissions (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  place_name       text NOT NULL,
  city_id          uuid REFERENCES cities(id) ON DELETE SET NULL,
  vibe_description text,
  booking_url      text,
  social_url       text,
  submitter_email  text NOT NULL,
  status           text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX cities_active_idx     ON cities (active);
CREATE INDEX cities_country_id_idx ON cities (country_id);
CREATE INDEX places_active_idx      ON places (active);
CREATE INDEX places_category_idx    ON places (category);
CREATE INDEX places_city_id_idx     ON places (city_id);
CREATE INDEX places_city_idx        ON places (city);
CREATE INDEX places_featured_idx    ON places (featured DESC, created_at DESC);
CREATE INDEX places_taste_tags_idx  ON places USING gin (taste_tags);
CREATE INDEX places_intent_tags_idx ON places USING gin (intent_tags);
CREATE INDEX places_moment_tags_idx ON places USING gin (moment_tags);
CREATE INDEX events_session_idx    ON events (session_id);
CREATE INDEX events_event_type_idx ON events (event_type);
CREATE INDEX events_place_id_idx   ON events (place_id);
CREATE INDEX events_city_id_idx    ON events (city_id);
CREATE INDEX events_created_at_idx ON events (created_at);
CREATE INDEX place_submissions_status_idx  ON place_submissions (status);
CREATE INDEX place_submissions_created_idx ON place_submissions (created_at DESC);
CREATE INDEX place_submissions_city_idx    ON place_submissions (city_id);

-- security_invoker makes the view obey the row rules below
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

ALTER TABLE countries         ENABLE ROW LEVEL SECURITY;
ALTER TABLE cities            ENABLE ROW LEVEL SECURITY;
ALTER TABLE places            ENABLE ROW LEVEL SECURITY;
ALTER TABLE events            ENABLE ROW LEVEL SECURITY; -- no policies: server only
ALTER TABLE place_submissions ENABLE ROW LEVEL SECURITY; -- no policies: server only

CREATE POLICY "Public can read countries"     ON countries FOR SELECT USING (true);
CREATE POLICY "Public can read cities"        ON cities    FOR SELECT USING (true);
CREATE POLICY "Public can read active places" ON places    FOR SELECT USING (active = true);

GRANT SELECT ON countries, cities, places, places_with_location TO anon, authenticated;
-- Supabase may grant the public key write rights by default; row security should not be the only lock
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLES FROM anon, authenticated;
-- Newer Supabase projects may not grant this by default; the API routes need it
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO service_role;

COMMIT;
