-- P1 sprint (12/12-12/14): column-level grants, structured content blocks,
-- media assets and test activities. All forward-only; never edit 001.

-- 10. Column-level permissions: an editor may only create/edit/submit content
-- in granted type:category pairs. Admins/reviewers are unrestricted by role.
CREATE TABLE user_category_grants (
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type       text NOT NULL CHECK (type IN
               ('school','academics','outcomes','campus','student_union','news','admissions','contact')),
  category   varchar(40) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, type, category)
);
CREATE INDEX idx_user_category_grants_user ON user_category_grants(user_id);

-- 7. Structured content blocks (paragraphs, headings, timeline, FAQ, image
-- group, table, schedule). Nullable jsonb; plain-text body stays as fallback.
ALTER TABLE contents ADD COLUMN IF NOT EXISTS blocks jsonb;

-- 8. Media assets stored on local disk this week; production swaps to object
-- storage behind GET /v1/public/media/{id}.
CREATE TABLE media_assets (
  id          uuid PRIMARY KEY,
  owner_id    uuid NOT NULL REFERENCES users(id),
  filename    text NOT NULL,
  content_type text NOT NULL CHECK (content_type IN ('image/png','image/jpeg','image/webp')),
  size_bytes  integer NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 5242880),
  storage_key text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_media_assets_owner ON media_assets(owner_id);

-- 9. Test activities (registration test). Mirrors test inquiries: synthetic,
-- idempotent, rate-limited, hard-closed in production.
CREATE TABLE activities (
  id          uuid PRIMARY KEY,
  title       varchar(120) NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
  location    varchar(200),
  starts_at   timestamptz NOT NULL,
  ends_at     timestamptz NOT NULL,
  status      text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','cancelled','finished')),
  is_test     boolean NOT NULL DEFAULT true CHECK (is_test),
  created_at  timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at >= starts_at)
);
CREATE INDEX idx_activities_starts ON activities(starts_at);

CREATE TABLE activity_registrations (
  id            uuid PRIMARY KEY,
  activity_id   uuid NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  test_name     varchar(40) NOT NULL CHECK (char_length(btrim(test_name)) BETWEEN 1 AND 40),
  test_contact  varchar(100) NOT NULL,
  status        text NOT NULL DEFAULT 'new' CHECK (status IN ('new','viewed')),
  is_test       boolean NOT NULL DEFAULT true CHECK (is_test),
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_activity_registrations_activity ON activity_registrations(activity_id);
CREATE INDEX idx_activity_registrations_created ON activity_registrations(created_at DESC);
