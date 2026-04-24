# SnappinQuiz Database Schema v4
 
**Stack:** Supabase (Postgres 15+), Next.js App Router, Stripe for billing.
**Auth:** Supabase Auth (`auth.users` table managed by GoTrue).
**Status:** MVP-scoped. Phishing simulation, mobile, full gamification (levels/achievements) intentionally deferred to v2.
 
---
 
## Table of Contents
 
1. [Design Principles](#design-principles)
2. [Naming Conventions](#naming-conventions)
3. [Enum Types](#enum-types)
4. [Reference / Config Tables](#reference--config-tables)
5. [Identity & Profiles](#identity--profiles)
6. [Organizations, Teams, Memberships](#organizations-teams-memberships)
7. [RBAC: Roles & Permissions](#rbac-roles--permissions)
8. [Tags & Taxonomy](#tags--taxonomy)
9. [Content: Articles](#content-articles)
10. [Content: Courses & Lessons](#content-courses--lessons)
11. [Quizzes](#quizzes)
12. [User Content Interaction](#user-content-interaction)
13. [Gamification (MVP-lite)](#gamification-mvp-lite)
14. [Assignments](#assignments)
15. [Billing & Subscriptions](#billing--subscriptions)
16. [Certificates](#certificates)
17. [Activity & Audit](#activity--audit)
18. [Triggers, Functions & RLS](#triggers-functions--rls)
19. [RBAC Seed Data](#rbac-seed-data)
20. [Event Taxonomy](#event-taxonomy)
21. [Indexing Strategy](#indexing-strategy)
22. [Open Decisions / v2 Roadmap](#open-decisions--v2-roadmap)
---
 
## Design Principles
 
These principles govern every decision in this schema. When in doubt, refer back.
 
1. **Soft-delete everywhere meaningful.** `deleted_at timestamptz nullable` on anything a user or admin can "delete." Hard deletes only for append-only logs, junction tables, and transient data. This gives us recovery, audit, and GDPR-friendly anonymization without data loss.
2. **Prefer nullable timestamps over boolean flags.** `email_verified_at`, `banned_at`, `published_at`, `deleted_at` — all give us the boolean for free (`IS NOT NULL`) plus the *when*, which is almost always needed later.
3. **Ledger-first for anything cumulative.** Points, attempts, activity events — append-only source of truth. Rollups (e.g., `user_gamification.total_points`) are caches that can always be rebuilt from the ledger.
4. **Separate config from instance data.** `subscription_plans` (config) vs `organization_subscriptions` (instance). `roles` with `is_system = true` (templates) vs org-owned roles (instance). This makes seed data clear and migrations safer.
5. **i18n via sibling translation tables**, not JSONB. `articles` + `article_translations(article_id, locale)`. Structured, queryable, indexable per locale. Avoids the "all locales share one JSONB blob" performance trap.
6. **Content body stored as JSON AST (TipTap/Lexical).** With `content_schema_version int` next to every JSON content column. Lazy migration on read when schema evolves.
7. **Multi-tenancy via `organization_id` on org-scoped tables.** Enforced by RLS, not just app code. Every query scoped to an org goes through RLS policies.
8. **Stripe is the source of truth for payment state.** We store IDs (`stripe_customer_id`, `stripe_subscription_id`) and cached status; sync via webhooks. Never compute money in our DB.
9. **UUIDs as primary keys.** Generated with `gen_random_uuid()` (pgcrypto). Safer to expose in URLs, easier to generate client-side, no enumeration attacks.
10. **Certificates and quiz attempts belong to the user.** Enrollment state is org-context-scoped. A learner's achievements are portable; an org's compliance tracking is independent.
---
 
## Naming Conventions
 
- **Table names:** `snake_case`, plural (`organizations`, `quiz_questions`).
- **Junction tables:** both entity names pluralized (`role_permissions`, `article_tags`).
- **Translation tables:** singular_entity + `_translations` (`article_translations`).
- **Enum types:** `snake_case` singular (`course_visibility`, `membership_status`).
- **Boolean columns:** no `is_` prefix except where it improves readability (`is_system`, `is_correct`).
- **Timestamp columns:** `_at` suffix (`created_at`, `issued_at`, `last_activity_at`).
- **FK columns:** `{entity}_id` (`organization_id`, `user_id`). Denormalized FKs get the same naming.
- **Locale/code FKs:** just `locale` (text, references `locales.code`).
---
 
## Enum Types
 
Defined once at the top of migrations. Add values via `ALTER TYPE ... ADD VALUE` (requires care — values can only be added at the end in older Postgres versions; we're on 15+ so we have `BEFORE`/`AFTER`).
 
```sql
-- Account / profile states
CREATE TYPE account_status AS ENUM ('active', 'suspended', 'banned');
 
-- Organization classification
CREATE TYPE organization_kind AS ENUM ('platform', 'standard');
CREATE TYPE organization_status AS ENUM ('active', 'suspended', 'archived');
 
-- Membership & invitations
CREATE TYPE membership_status AS ENUM ('active', 'suspended', 'left');
CREATE TYPE invitation_status AS ENUM ('pending', 'accepted', 'revoked', 'expired');
CREATE TYPE team_role AS ENUM ('lead', 'moderator', 'member');
 
-- SSO
CREATE TYPE sso_provider AS ENUM ('microsoft', 'google', 'saml', 'oidc');
 
-- Content lifecycle
CREATE TYPE content_status AS ENUM ('draft', 'review', 'published', 'archived');
 
-- Course-specific
CREATE TYPE course_visibility AS ENUM (
  'private',         -- org members only, requires explicit enrollment/assignment
  'organization',    -- any member of owning org can access
  'link',            -- anyone with the share_token URL
  'public',          -- listed in platform public catalog, no login
  'public_auth'      -- listed in platform public catalog, login required
);
CREATE TYPE course_price_type AS ENUM ('free', 'paid', 'included_in_plan');
 
-- Quiz
CREATE TYPE quiz_kind AS ENUM ('course_final', 'lesson_check', 'knowledge_check');
CREATE TYPE question_type AS ENUM (
  'single_choice',   -- radio buttons, exactly one correct
  'multi_choice',    -- checkboxes, one or more correct
  'true_false',      -- special case of single_choice
  'short_answer'     -- free text, exact/fuzzy match
);
 
-- Enrollment
CREATE TYPE enrollment_source AS ENUM (
  'self',            -- user enrolled themselves
  'assignment',      -- assigned by org admin
  'link',            -- accessed via share_token, auto-enrolled
  'reset'            -- previous enrollment was reset
);
CREATE TYPE enrollment_status AS ENUM (
  'in_progress',
  'completed',
  'expired',         -- compliance cycle passed without recompletion
  'abandoned'        -- reset or explicitly abandoned
);
 
-- Assignments
CREATE TYPE assignment_target_type AS ENUM ('organization', 'team', 'user');
 
-- Billing
CREATE TYPE billing_interval AS ENUM ('month', 'year');
CREATE TYPE subscription_status AS ENUM (
  'trialing', 'active', 'past_due', 'canceled', 'incomplete', 'incomplete_expired', 'unpaid'
);
CREATE TYPE subscriber_type AS ENUM ('user', 'organization');
 
-- Gamification
CREATE TYPE point_event_source AS ENUM (
  'quiz_passed',
  'quiz_perfect_score',
  'lesson_completed',
  'course_completed',
  'daily_login',
  'streak_milestone',
  'first_completion_bonus',
  'manual_grant'     -- admin-awarded
);
```
 
---
 
## Reference / Config Tables
 
These are small, mostly-static tables. Populated via seed migrations.
 
### `locales`
 
**Purpose:** Supported UI / content languages. Chosen as a table (not enum) to allow adding languages without migrations.
 
```sql
CREATE TABLE locales (
  code          text PRIMARY KEY,         -- BCP 47: 'en', 'de', 'lt', 'en-US'
  name          text NOT NULL,            -- English name: 'English', 'German'
  native_name   text NOT NULL,            -- Native rendering: 'English', 'Deutsch'
  is_active     boolean NOT NULL DEFAULT true,   -- disable without deleting
  is_default    boolean NOT NULL DEFAULT false,  -- platform default fallback
  sort_order    int NOT NULL DEFAULT 0,          -- UI ordering in language picker
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
 
-- Exactly one default locale
CREATE UNIQUE INDEX locales_one_default_idx ON locales ((is_default)) WHERE is_default = true;
-- Fast filter for active locales in language picker
CREATE INDEX locales_active_idx ON locales (is_active, sort_order) WHERE is_active = true;
```
 
**Seed:**
```sql
INSERT INTO locales (code, name, native_name, is_active, is_default, sort_order) VALUES
  ('en', 'English', 'English', true, true,  1),
  ('de', 'German',  'Deutsch', true, false, 2);
```
 
**Why table, not enum:** Adding Lithuanian later = `INSERT`, no migration. UI picks it up when translations exist. Tradeoff is one JOIN to resolve `name` / `native_name`, which is cached in app memory.
 
---
 
### `site_settings`
 
**Purpose:** Singleton table for global platform configuration. Holds references that shouldn't be hardcoded in app env vars (platform org ID), plus feature flags that can be toggled without deploy.
 
```sql
CREATE TABLE site_settings (
  id                        boolean PRIMARY KEY DEFAULT true,
  platform_organization_id  uuid NOT NULL REFERENCES organizations(id),
  default_locale            text NOT NULL REFERENCES locales(code),
  feature_flags             jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at                timestamptz NOT NULL DEFAULT now(),
  updated_at                timestamptz NOT NULL DEFAULT now(),
 
  -- Enforces singleton: only one row can ever exist
  CONSTRAINT site_settings_singleton CHECK (id = true)
);
```
 
**Why this shape:** The `CHECK (id = true)` + boolean PK is a classic Postgres singleton trick. Guarantees exactly one row. Querying is `SELECT * FROM site_settings` — no WHERE clause needed.
 
**`feature_flags` example:** `{"phishing_sim_beta": true, "ai_tutor": false}`. OK as JSONB because it's rarely queried and read as a whole.
 
---
 
### `avatars`
 
**Purpose:** Predefined avatar library users pick from. Admin-managed, user-readable.
 
```sql
CREATE TABLE avatars (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key         text NOT NULL UNIQUE,       -- stable identifier: 'avatar-fox', 'avatar-robot-blue'
  image_url   text NOT NULL,              -- CDN URL or Supabase Storage path
  sort_order  int NOT NULL DEFAULT 0,
  active      boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
 
CREATE INDEX avatars_active_idx ON avatars (active, sort_order) WHERE active = true;
```
 
**Why a table:** User picks from a fixed gallery. IDs are stable so we can rename/swap images without breaking profiles. `key` is the human-readable stable reference (nice for seed data and tests); `id` is the FK target.
 
**Room to grow:** `profiles.custom_avatar_url` (nullable) reserved for future user-uploaded avatars. MVP doesn't allow uploads.
 
---
 
## Identity & Profiles
 
### Note on `auth.users`
 
**We do NOT create a `public.users` table.** Supabase's `auth.users` is our users table. It lives in the `auth` schema and is managed by GoTrue. It already provides: `id`, `email`, `email_confirmed_at`, `last_sign_in_at`, `phone`, `raw_user_meta_data`, `created_at`, `updated_at`, and provider info.
 
`profiles.user_id` references `auth.users(id)`. All app-specific user data lives on `profiles`.
 
**Accessing auth data from app code:** Use Supabase's `auth.uid()` function in RLS. For joining auth data in queries, either:
- Join via `auth.users` directly (requires a DB role with access), or
- Expose a safe view `public.user_emails AS SELECT id, email FROM auth.users` with RLS.
### `profiles`
 
**Purpose:** App-level user data. One row per `auth.users` row, created automatically on signup via trigger.
 
```sql
CREATE TABLE profiles (
  user_id             uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 
  -- Identity
  username            citext NOT NULL UNIQUE,  -- handle for URLs: /u/karolis
  first_name          text,
  last_name           text,
  display_name        text,                    -- what shows in UI; defaults to first_name or username
 
  -- Avatar
  avatar_id           uuid REFERENCES avatars(id),       -- nullable; user picked preset
  custom_avatar_url   text,                              -- v2: user upload; null for MVP
 
  -- Localization
  locale              text NOT NULL REFERENCES locales(code),  -- preferred UI language
  timezone            text NOT NULL DEFAULT 'UTC',             -- IANA: 'Europe/Vilnius'
 
  -- Display
  show_in_credits     boolean NOT NULL DEFAULT false,          -- appear on public contributor lists
 
  -- Account state
  account_status      account_status NOT NULL DEFAULT 'active',
  banned_at           timestamptz,                             -- set when status = 'banned'
 
  -- Audit
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  deleted_at          timestamptz                              -- soft delete
);
 
-- For listing/searching non-deleted active users
CREATE INDEX profiles_active_idx ON profiles (account_status)
  WHERE deleted_at IS NULL AND account_status = 'active';
 
-- Username lookups (citext is case-insensitive so no lower() needed)
-- The UNIQUE constraint above already creates this index.
 
-- For purge/cleanup jobs
CREATE INDEX profiles_deleted_idx ON profiles (deleted_at) WHERE deleted_at IS NOT NULL;
```
 
**Column rationale:**
- `username citext` — case-insensitive uniqueness. `Karolis` and `karolis` collide. Requires `CREATE EXTENSION citext;`.
- `display_name` separate from `username` — user can change how their name displays without breaking their URL.
- `locale` and `timezone` — set at signup, critical for email times, deadlines, streaks. Easy to forget, painful to backfill.
- `account_status` + `banned_at` — we kept the enum because "suspended" (temporary, self-restorable) and "banned" (admin action, permanent-ish) are meaningfully different states. `deleted_at` handles the "gone entirely" case.
- `profiles` has NO `email`, `email_verified_at`, `last_login_at` — all live on `auth.users`. Query through a view or join.
### `user_notification_preferences`
 
**Purpose:** Per-user, per-category notification toggles.
 
```sql
CREATE TABLE user_notification_preferences (
  user_id         uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category        text NOT NULL,  -- 'daily_reminder', 'streak_warning', 'course_assigned', 'cert_earned', 'weekly_digest'
  email_enabled   boolean NOT NULL DEFAULT true,
  in_app_enabled  boolean NOT NULL DEFAULT true,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
 
  PRIMARY KEY (user_id, category)
);
```
 
**Why `category text` and not enum:** Categories will be added frequently and are likely introduced alongside feature work. Using text + an application-side constant list is more flexible than migrating the enum every time.
 
**Default behavior:** Missing row = use app defaults (usually "enabled"). Only explicit opt-outs live here.
 
---
 
## Organizations, Teams, Memberships
 
### `organizations`
 
**Purpose:** The multi-tenancy root. Every org-scoped entity FKs back here. "SnappinQuiz" itself is an organization with `kind = 'platform'`.
 
```sql
CREATE TABLE organizations (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 
  -- Identity
  slug                text NOT NULL UNIQUE,   -- URL-safe: /org/acme-corp
  name                text NOT NULL,
  kind                organization_kind NOT NULL DEFAULT 'standard',  -- 'platform' reserved for SnappinQuiz
  status              organization_status NOT NULL DEFAULT 'active',
 
  -- Contact / billing
  billing_email       citext,                  -- may differ from owner's personal email
 
  -- Localization
  default_locale      text NOT NULL REFERENCES locales(code),
 
  -- Limits (may also be derived from subscription plan; this overrides if set)
  max_members         int,                     -- NULL = use plan limit
 
  -- Branding (queryable columns, not JSONB)
  logo_url            text,
  primary_color       text,                    -- hex, e.g. '#3B82F6'
 
  -- Non-critical display-only settings (OK as JSONB)
  branding_config     jsonb NOT NULL DEFAULT '{}'::jsonb,
  -- Example shape: { "favicon_url": "...", "email_header_image": "...", "login_page_message": "..." }
 
  -- Audit
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  deleted_at          timestamptz
);
 
-- Only one platform org can exist
CREATE UNIQUE INDEX organizations_one_platform_idx ON organizations ((kind))
  WHERE kind = 'platform' AND deleted_at IS NULL;
 
-- For slug lookups (covered by UNIQUE, but restated for clarity)
-- Fast active-org queries
CREATE INDEX organizations_active_idx ON organizations (status)
  WHERE deleted_at IS NULL AND status = 'active';
```
 
**Key decisions:**
- `branding_config` as JSONB is deliberate: these are display-only strings that never get queried. Anything that affects logic (billing email, member limit, default locale) is a column.
- `max_members` nullable = fall back to subscription plan limit. Lets enterprise deals override the plan cap.
- The partial unique index on `kind = 'platform'` enforces exactly one platform org at the DB level.
### `organization_sso_configs`
 
**Purpose:** SSO provider configuration per org. One row per org (zero or one SSO provider).
 
```sql
CREATE TABLE organization_sso_configs (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id       uuid NOT NULL UNIQUE REFERENCES organizations(id) ON DELETE CASCADE,
  provider              sso_provider NOT NULL,
  domain                text,                      -- e.g. 'acme.com' for auto-join by email domain
  auto_join_enabled     boolean NOT NULL DEFAULT false,
  provider_config       jsonb NOT NULL DEFAULT '{}'::jsonb,
  -- Shape varies by provider; for SAML: { "entity_id": "...", "sso_url": "...", "x509_cert": "..." }
  enabled               boolean NOT NULL DEFAULT false,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);
 
-- Prevent two orgs claiming the same auto-join domain
CREATE UNIQUE INDEX org_sso_unique_domain_idx ON organization_sso_configs (lower(domain))
  WHERE domain IS NOT NULL AND auto_join_enabled = true AND enabled = true;
```
 
**Note:** Supabase Enterprise handles the actual SSO flow. This table stores *configuration* for domain-based auto-join logic and administrative UI. The provider-specific credentials live in Supabase's SSO config, not here — this table is a pointer and our-side state.
 
### `organization_memberships`
 
**Purpose:** Joins users to organizations with a role. The heart of multi-org access.
 
```sql
CREATE TABLE organization_memberships (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id   uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id           uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role_id           uuid NOT NULL REFERENCES roles(id),
  status            membership_status NOT NULL DEFAULT 'active',
  joined_at         timestamptz NOT NULL DEFAULT now(),
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  deleted_at        timestamptz,
 
  -- A user can only have one active membership per org (enforced via partial unique below)
  UNIQUE (organization_id, user_id)
);
 
-- Common query: "which orgs is user X a member of"
CREATE INDEX memberships_user_idx ON organization_memberships (user_id)
  WHERE deleted_at IS NULL;
-- Common query: "who are the members of org Y"
CREATE INDEX memberships_org_idx ON organization_memberships (organization_id)
  WHERE deleted_at IS NULL;
-- Role-scoped queries
CREATE INDEX memberships_role_idx ON organization_memberships (role_id)
  WHERE deleted_at IS NULL;
```
 
**Design note:** `UNIQUE (organization_id, user_id)` means a user can only have one membership record per org — even if they leave and rejoin, we update the existing row rather than creating a new one. If you want rejoin history, add a `membership_history` table later.
 
**Why `role_id` is NOT NULL:** every membership has exactly one role. Multi-role users (rare, complex) would be a later addition via a `membership_roles` join table.
 
### `organization_invitations`
 
**Purpose:** Pending invites sent before the invitee has a user account (or while they have an account but aren't yet a member).
 
```sql
CREATE TABLE organization_invitations (
  id                          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id             uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  email                       citext NOT NULL,
  role_id                     uuid NOT NULL REFERENCES roles(id),
  
  status                      invitation_status NOT NULL DEFAULT 'pending',
  invited_by_membership_id    uuid REFERENCES organization_memberships(id),
 
  -- Security: we never store raw tokens. Store a hash; send the raw to the user once.
  token_hash                  text NOT NULL UNIQUE,
 
  sent_at                     timestamptz NOT NULL DEFAULT now(),
  accepted_at                 timestamptz,
  expires_at                  timestamptz NOT NULL,
  created_at                  timestamptz NOT NULL DEFAULT now(),
  updated_at                  timestamptz NOT NULL DEFAULT now()
);
 
-- Prevent duplicate pending invites to the same email for the same org
CREATE UNIQUE INDEX invitations_unique_pending_idx ON organization_invitations (organization_id, email)
  WHERE status = 'pending';
-- Expiry sweep
CREATE INDEX invitations_expiry_idx ON organization_invitations (expires_at)
  WHERE status = 'pending';
```
 
**Token handling:**
1. Generate a random token in Next.js (nanoid, 32 chars).
2. Store `sha256(token)` as `token_hash`.
3. Send the raw token in the invite email URL.
4. On accept: hash the incoming token and compare. Never store or log the raw token.

**Team assignment on accept:** We intentionally do **not** pre-attach teams to invitations. Teams are a pure organizational unit to:
- enroll many users into courses via team assignments, and
- enable team leads/moderators to review team progress.

If the admin wants the invited user in a team, do it **after accept** by inserting rows into `team_memberships` (or via a single “accept invite” function that creates membership + team memberships in one transaction).
 
### `teams`
 
**Purpose:** Sub-groupings within an organization. Used for course assignment scoping and team-level dashboards.
 
```sql
CREATE TABLE teams (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id   uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  slug              text NOT NULL,                      -- unique within org
  name              text NOT NULL,
  description       text,
  active            boolean NOT NULL DEFAULT true,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  deleted_at        timestamptz,
 
  UNIQUE (organization_id, slug)
);
 
CREATE INDEX teams_org_idx ON teams (organization_id)
  WHERE deleted_at IS NULL AND active = true;
```
 
**Note on team settings:** We explicitly dropped the `settings` JSONB from earlier versions. If team-level settings emerge (like "this team has its own Slack webhook"), add them as columns then.
 
### `team_memberships`
 
**Purpose:** Joins org memberships to teams. The FK chain is: `team_memberships.membership_id` → `organization_memberships` → `user_id`. This ensures you can't add a user to a team without them first being in the org.
 
```sql
CREATE TABLE team_memberships (
  team_id         uuid NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  membership_id   uuid NOT NULL REFERENCES organization_memberships(id) ON DELETE CASCADE,
  role            team_role NOT NULL DEFAULT 'member',
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
 
  PRIMARY KEY (team_id, membership_id)
);
 
CREATE INDEX team_memberships_membership_idx ON team_memberships (membership_id);
```
 
**Team roles:** `role` supports both **moderation** and **lead overview**:
- `lead`: can view team progress, assign courses to the team (if org role allows), manage members (optional)
- `moderator`: can review team progress and moderate, but with fewer powers than `lead`
- `member`: default learner
 
---
 
## RBAC: Roles & Permissions
 
Full role-based access control. System default roles (templates) + org-owned roles (customizable per org).
 
### `permissions`
 
**Purpose:** The global, immutable list of capabilities. Seeded via migration, never user-edited.
 
```sql
CREATE TABLE permissions (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key           text NOT NULL UNIQUE,    -- e.g. 'course.create', 'member.invite'
  resource      text NOT NULL,           -- 'course', 'member', 'billing'
  action        text NOT NULL,           -- 'create', 'read', 'update', 'delete', 'publish', 'assign'
  description   text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);
 
CREATE INDEX permissions_resource_idx ON permissions (resource);
```
 
**Permission key convention:** `{resource}.{action}`. Keeps them scannable and groupable.
 
### `roles`
 
**Purpose:** Named collections of permissions. System roles (templates) have `organization_id IS NULL`. Org-owned roles are copies or customizations.
 
```sql
CREATE TABLE roles (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id   uuid REFERENCES organizations(id) ON DELETE CASCADE,  -- NULL = system template
  key               text NOT NULL,       -- 'platform_admin', 'org_owner', 'org_admin', 'team_lead', 'learner'
  name              text NOT NULL,
  description       text,
  is_system         boolean NOT NULL DEFAULT false,  -- system roles can't be deleted or have permissions changed
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);
 
-- Within a scope (org or system), role keys are unique
CREATE UNIQUE INDEX roles_org_key_idx ON roles (organization_id, key)
  WHERE organization_id IS NOT NULL;
CREATE UNIQUE INDEX roles_system_key_idx ON roles (key)
  WHERE organization_id IS NULL;
```
 
**Role assignment flow:**
1. On org creation, copy system template roles → create org-owned rows (with matching `role_permissions`).
2. Org admins can edit their own role permissions (within limits; e.g., can't remove `billing.view` from `org_owner`).
3. `is_system = true` on an org-owned role means "default role, don't let admins delete it" (but they can edit permissions).
### `role_permissions`
 
**Purpose:** Many-to-many between roles and permissions.
 
```sql
CREATE TABLE role_permissions (
  role_id         uuid NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id   uuid NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  created_at      timestamptz NOT NULL DEFAULT now(),
 
  PRIMARY KEY (role_id, permission_id)
);
 
CREATE INDEX role_permissions_perm_idx ON role_permissions (permission_id);
```
 
---
 
## Tags & Taxonomy
 
Tags are global and translated. Shared by articles and courses.
 
### `tags`
 
```sql
CREATE TABLE tags (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key           text NOT NULL UNIQUE,   -- stable ID: 'phishing', 'gdpr', 'social-engineering'
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
```
 
### `tag_translations`
 
```sql
CREATE TABLE tag_translations (
  tag_id      uuid NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  locale      text NOT NULL REFERENCES locales(code),
  name        text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
 
  PRIMARY KEY (tag_id, locale)
);
```
 
**Seed example:**
```sql
INSERT INTO tags (key) VALUES ('phishing'), ('gdpr'), ('it-security');
INSERT INTO tag_translations (tag_id, locale, name) VALUES
  ((SELECT id FROM tags WHERE key='phishing'), 'en', 'Phishing'),
  ((SELECT id FROM tags WHERE key='phishing'), 'de', 'Phishing'),
  ((SELECT id FROM tags WHERE key='gdpr'), 'en', 'GDPR'),
  ((SELECT id FROM tags WHERE key='gdpr'), 'de', 'DSGVO');
```
 
---
 
## Content: Articles
 
Articles are the platform's blog. Only the platform organization can own articles (enforced via trigger).
 
### `articles`
 
```sql
CREATE TABLE articles (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id     uuid NOT NULL REFERENCES organizations(id),
  -- MUST be platform org. Enforced by trigger (CHECK can't subquery).
 
  status              content_status NOT NULL DEFAULT 'draft',
  author_user_id      uuid REFERENCES auth.users(id),  -- nullable: editorial content without single author
 
  published_at        timestamptz,
  featured_media      jsonb,
  -- Shape: { "type": "image", "url": "...", "alt": "...", "credits": "..." }
 
  read_time_minutes   int,                             -- denormalized, computed from content length
 
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  deleted_at          timestamptz
);
 
CREATE INDEX articles_published_idx ON articles (published_at DESC)
  WHERE status = 'published' AND deleted_at IS NULL;
CREATE INDEX articles_author_idx ON articles (author_user_id)
  WHERE deleted_at IS NULL;
```
 
### `article_translations`
 
```sql
CREATE TABLE article_translations (
  article_id                uuid NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  locale                    text NOT NULL REFERENCES locales(code),
  slug                      text NOT NULL,              -- /en/blog/phishing-methods-2026
  title                     text NOT NULL,
  excerpt                   text,                       -- short summary for listing cards
  content                   jsonb NOT NULL,             -- TipTap/Lexical JSON AST
  content_schema_version    int NOT NULL DEFAULT 1,
  created_at                timestamptz NOT NULL DEFAULT now(),
  updated_at                timestamptz NOT NULL DEFAULT now(),
 
  PRIMARY KEY (article_id, locale)
);
 
CREATE UNIQUE INDEX article_translations_slug_idx ON article_translations (locale, slug);
```
 
**Note on `content`:** Store editor's native JSON format. When schema evolves (e.g., new node type "callout"), increment `content_schema_version` and provide a migration function that lazy-upgrades on read.
 
### `article_tags`
 
```sql
CREATE TABLE article_tags (
  article_id    uuid NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  tag_id        uuid NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  created_at    timestamptz NOT NULL DEFAULT now(),
 
  PRIMARY KEY (article_id, tag_id)
);
 
CREATE INDEX article_tags_tag_idx ON article_tags (tag_id);
```
 
---
 
## Content: Courses & Lessons
 
### `courses`
 
```sql
CREATE TABLE courses (
  id                            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id               uuid NOT NULL REFERENCES organizations(id),
 
  status                        content_status NOT NULL DEFAULT 'draft',
  visibility                    course_visibility NOT NULL DEFAULT 'private',
  -- 'public' / 'public_auth' require organization_id = platform org (trigger-enforced)
 
  price_type                    course_price_type NOT NULL DEFAULT 'free',
  price_cents                   int,              -- NULL unless price_type = 'paid'
  currency                      text,             -- ISO 4217, e.g. 'EUR', 'USD'. NULL unless paid.
 
  -- Share link support (nanoid-generated in app code when visibility = 'link')
  share_token                   text UNIQUE,      -- NULL unless visibility includes link access
  share_token_expires_at        timestamptz,      -- NULL = never expires
 
  published_at                  timestamptz,
  cover_media                   jsonb,
  -- Shape: { "type": "image"|"video", "url": "...", "poster_url": "...", "alt": "..." }
 
  -- Denormalized counters (trigger-maintained)
  lesson_count                  int NOT NULL DEFAULT 0,
  estimated_duration_minutes    int NOT NULL DEFAULT 0,
 
  created_at                    timestamptz NOT NULL DEFAULT now(),
  updated_at                    timestamptz NOT NULL DEFAULT now(),
  deleted_at                    timestamptz,
 
  -- Ensure paid courses have price + currency
  CONSTRAINT course_price_consistency CHECK (
    (price_type = 'paid' AND price_cents IS NOT NULL AND price_cents > 0 AND currency IS NOT NULL)
    OR (price_type != 'paid' AND price_cents IS NULL AND currency IS NULL)
  ),
  -- Ensure share token lifecycle is valid
  CONSTRAINT course_share_token_usage CHECK (
    (visibility = 'link' AND share_token IS NOT NULL)
    OR (visibility != 'link')
  )
);
 
CREATE INDEX courses_org_idx ON courses (organization_id, status) WHERE deleted_at IS NULL;
CREATE INDEX courses_published_idx ON courses (published_at DESC)
  WHERE status = 'published' AND deleted_at IS NULL;
CREATE INDEX courses_public_idx ON courses (visibility, published_at DESC)
  WHERE visibility IN ('public', 'public_auth') AND status = 'published' AND deleted_at IS NULL;
-- share_token UNIQUE constraint creates its index
```
 
**Visibility enforcement rule (via trigger):** `visibility IN ('public', 'public_auth')` requires `organization_id = platform_org_id`. See [Triggers](#triggers-functions--rls).
 
### `course_translations`
 
```sql
CREATE TABLE course_translations (
  course_id               uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  locale                  text NOT NULL REFERENCES locales(code),
  slug                    text NOT NULL,
  title                   text NOT NULL,
  short_description       text,                       -- for catalog cards
  content                 jsonb NOT NULL,             -- full rich description (syllabus, intro)
  content_schema_version  int NOT NULL DEFAULT 1,
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now(),
 
  PRIMARY KEY (course_id, locale)
);
 
CREATE UNIQUE INDEX course_translations_slug_idx ON course_translations (locale, slug);
```
 
### `course_tags`
 
```sql
CREATE TABLE course_tags (
  course_id   uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  tag_id      uuid NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
 
  PRIMARY KEY (course_id, tag_id)
);
 
CREATE INDEX course_tags_tag_idx ON course_tags (tag_id);
```
 
### `course_lessons`
 
```sql
CREATE TABLE course_lessons (
  id                            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id                     uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  sort_order                    int NOT NULL,
  status                        content_status NOT NULL DEFAULT 'draft',
  estimated_duration_minutes    int,
  created_at                    timestamptz NOT NULL DEFAULT now(),
  updated_at                    timestamptz NOT NULL DEFAULT now(),
  deleted_at                    timestamptz,
 
  UNIQUE (course_id, sort_order)
  -- Note: gap-free ordering is NOT enforced. Reorder ops should use spaced integers
  -- (10, 20, 30...) or renumber in a transaction.
);
 
CREATE INDEX course_lessons_course_idx ON course_lessons (course_id, sort_order)
  WHERE deleted_at IS NULL;
```
 
### `course_lesson_translations`
 
```sql
CREATE TABLE course_lesson_translations (
  lesson_id               uuid NOT NULL REFERENCES course_lessons(id) ON DELETE CASCADE,
  locale                  text NOT NULL REFERENCES locales(code),
  title                   text NOT NULL,
  content                 jsonb NOT NULL,
  content_schema_version  int NOT NULL DEFAULT 1,
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now(),
 
  PRIMARY KEY (lesson_id, locale)
);
```
 
---
 
## Quizzes
 
Unified model: one `quizzes` table attaches to either a lesson OR a course (XOR). Certificate-granting quizzes are identified by `certificate_rules.required_quiz_id`, not by a different table.
 
### `quizzes`
 
```sql
CREATE TABLE quizzes (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id               uuid REFERENCES courses(id) ON DELETE CASCADE,
  lesson_id               uuid REFERENCES course_lessons(id) ON DELETE CASCADE,
 
  kind                    quiz_kind NOT NULL,
  status                  content_status NOT NULL DEFAULT 'draft',
  time_limit_seconds      int,                     -- NULL = no limit
  passing_percentage      numeric(5,2) NOT NULL DEFAULT 70.00,
  max_attempts            int,                     -- NULL = unlimited
  randomize_questions     boolean NOT NULL DEFAULT false,
  published_at            timestamptz,
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now(),
  deleted_at              timestamptz,
 
  -- XOR: exactly one of course_id or lesson_id must be set
  CONSTRAINT quiz_parent_xor CHECK (
    (course_id IS NOT NULL AND lesson_id IS NULL)
    OR (course_id IS NULL AND lesson_id IS NOT NULL)
  )
);
 
CREATE INDEX quizzes_course_idx ON quizzes (course_id) WHERE course_id IS NOT NULL AND deleted_at IS NULL;
CREATE INDEX quizzes_lesson_idx ON quizzes (lesson_id) WHERE lesson_id IS NOT NULL AND deleted_at IS NULL;
```
 
### `quiz_translations`
 
```sql
CREATE TABLE quiz_translations (
  quiz_id                 uuid NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  locale                  text NOT NULL REFERENCES locales(code),
  title                   text NOT NULL,
  description             jsonb,                   -- optional rich-text intro
  content_schema_version  int NOT NULL DEFAULT 1,
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now(),
 
  PRIMARY KEY (quiz_id, locale)
);
```
 
### `quiz_questions`
 
```sql
CREATE TABLE quiz_questions (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id           uuid NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  sort_order        int NOT NULL,
  type              question_type NOT NULL,
  points            numeric(5,2) NOT NULL DEFAULT 1.00,
 
  -- Answer key is language-agnostic for choice types (references option IDs).
  -- For short_answer, language-specific correct strings live in translations.
  correct_answer    jsonb NOT NULL,
  -- Shape varies by type:
  --   single_choice:  { "option_id": "uuid" }
  --   multi_choice:   { "option_ids": ["uuid", "uuid"] }
  --   true_false:     { "value": true }
  --   short_answer:   { "match_type": "exact"|"fuzzy", "case_sensitive": false }
  --                   (actual accepted answers in translations for locale-specific matching)
 
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  deleted_at        timestamptz
);
 
CREATE INDEX quiz_questions_quiz_idx ON quiz_questions (quiz_id, sort_order)
  WHERE deleted_at IS NULL;
```
 
### `quiz_question_translations`
 
```sql
CREATE TABLE quiz_question_translations (
  question_id             uuid NOT NULL REFERENCES quiz_questions(id) ON DELETE CASCADE,
  locale                  text NOT NULL REFERENCES locales(code),
  stem                    jsonb NOT NULL,           -- rich text: the question itself
  explanation             jsonb,                    -- shown after answering (rich text)
  accepted_answers        jsonb,                    -- for short_answer type: ["answer", "alternative"]
  content_schema_version  int NOT NULL DEFAULT 1,
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now(),
 
  PRIMARY KEY (question_id, locale)
);
```
 
### `quiz_question_options`
 
```sql
CREATE TABLE quiz_question_options (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id   uuid NOT NULL REFERENCES quiz_questions(id) ON DELETE CASCADE,
  sort_order    int NOT NULL,
  is_correct    boolean NOT NULL DEFAULT false,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
 
CREATE INDEX quiz_question_options_question_idx ON quiz_question_options (question_id, sort_order);
```
 
### `quiz_question_option_translations`
 
```sql
CREATE TABLE quiz_question_option_translations (
  option_id   uuid NOT NULL REFERENCES quiz_question_options(id) ON DELETE CASCADE,
  locale      text NOT NULL REFERENCES locales(code),
  content     jsonb NOT NULL,           -- option display (usually plain text but rich allowed)
  feedback    jsonb,                    -- shown when user picks this option
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
 
  PRIMARY KEY (option_id, locale)
);
```
 
---
 
## User Content Interaction
 
### `user_article_favorites`
 
```sql
CREATE TABLE user_article_favorites (
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  article_id  uuid NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
 
  PRIMARY KEY (user_id, article_id)
);
 
CREATE INDEX user_article_favorites_article_idx ON user_article_favorites (article_id);
```
 
### `user_course_favorites`
 
```sql
CREATE TABLE user_course_favorites (
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id   uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
 
  PRIMARY KEY (user_id, course_id)
);
 
CREATE INDEX user_course_favorites_course_idx ON user_course_favorites (course_id);
```
 
### `user_course_enrollments`
 
**Purpose:** A user's enrollment in a course, scoped to an optional org context (for compliance cycles). History-friendly: a user can have multiple rows for the same course over time (expired/re-enrolled). Only one active enrollment per (user, course, org context) at a time.
 
```sql
CREATE TABLE user_course_enrollments (
  id                            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                       uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id                     uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
 
  -- Org context: which org's compliance tracking does this enrollment belong to?
  -- NULL = personal enrollment (SnappinQuiz public course, no org context).
  organization_context_id       uuid REFERENCES organizations(id) ON DELETE SET NULL,
 
  source                        enrollment_source NOT NULL,
  status                        enrollment_status NOT NULL DEFAULT 'in_progress',
 
  enrolled_at                   timestamptz NOT NULL DEFAULT now(),
  last_activity_at              timestamptz NOT NULL DEFAULT now(),
  completed_at                  timestamptz,
  completion_score_percent      numeric(5,2),
 
  -- For compliance: enrollment expires on this date, user must re-enroll
  expires_at                    timestamptz,
 
  created_at                    timestamptz NOT NULL DEFAULT now(),
  updated_at                    timestamptz NOT NULL DEFAULT now()
);
 
-- Only ONE active enrollment per (user, course, org context).
-- Multiple completed/expired/abandoned rows allowed for history.
CREATE UNIQUE INDEX enrollments_one_active_idx ON user_course_enrollments
  (user_id, course_id, COALESCE(organization_context_id, '00000000-0000-0000-0000-000000000000'::uuid))
  WHERE status = 'in_progress';
 
-- User dashboard: "my courses"
CREATE INDEX enrollments_user_status_idx ON user_course_enrollments (user_id, status);
-- Course reports: "who's enrolled in this course"
CREATE INDEX enrollments_course_idx ON user_course_enrollments (course_id);
-- Org dashboard: "all enrollments in my org"
CREATE INDEX enrollments_org_idx ON user_course_enrollments (organization_context_id)
  WHERE organization_context_id IS NOT NULL;
-- Expiry sweep (scheduled job transitions in_progress → expired)
CREATE INDEX enrollments_expiry_idx ON user_course_enrollments (expires_at)
  WHERE status = 'in_progress' AND expires_at IS NOT NULL;
```
 
**Re-enrollment flow:**
1. Enrollment has `status = 'completed'`, `expires_at = 2027-01-01`.
2. After expiry: scheduled job (or trigger on access) sets `status = 'expired'`.
3. Admin reassigns OR user self-enrolls: new row with `status = 'in_progress'`.
4. Partial unique index allows this because the previous row isn't `in_progress` anymore.
**Why `organization_context_id` is nullable:** personal enrollments (public SnappinQuiz courses) have no org context.
 
### `user_lesson_progress`
 
```sql
CREATE TABLE user_lesson_progress (
  user_id       uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lesson_id     uuid NOT NULL REFERENCES course_lessons(id) ON DELETE CASCADE,
  enrollment_id uuid REFERENCES user_course_enrollments(id) ON DELETE CASCADE,
  -- Ties the lesson completion to a specific enrollment cycle.
  -- NULL for legacy/unscoped completions.
 
  started_at    timestamptz NOT NULL DEFAULT now(),
  completed_at  timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
 
  PRIMARY KEY (user_id, lesson_id, enrollment_id)
);
 
CREATE INDEX user_lesson_progress_enrollment_idx ON user_lesson_progress (enrollment_id)
  WHERE enrollment_id IS NOT NULL;
```
 
### `quiz_attempts`
 
```sql
CREATE TABLE quiz_attempts (
  id                              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                         uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  quiz_id                         uuid NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  enrollment_id                   uuid REFERENCES user_course_enrollments(id) ON DELETE SET NULL,
  -- Ties the attempt to the enrollment cycle it happened during.
 
  -- Denormalized for fast "all attempts in this course" queries
  course_id                       uuid REFERENCES courses(id),
  lesson_id                       uuid REFERENCES course_lessons(id),
 
  started_at                      timestamptz NOT NULL DEFAULT now(),
  submitted_at                    timestamptz,
  score_percent                   numeric(5,2),
  passed                          boolean,
 
  -- Snapshot quiz config AT TIME OF ATTEMPT. If the quiz changes later,
  -- pass/fail of historical attempts stays correct.
  passing_percentage_snapshot     numeric(5,2) NOT NULL,
  total_questions                 int,
  correct_count                   int,
 
  client_metadata                 jsonb NOT NULL DEFAULT '{}'::jsonb,
  -- Shape: { "user_agent": "...", "ip_country": "DE", "session_id": "..." }
 
  created_at                      timestamptz NOT NULL DEFAULT now(),
  updated_at                      timestamptz NOT NULL DEFAULT now()
);
 
CREATE INDEX quiz_attempts_user_idx ON quiz_attempts (user_id, started_at DESC);
CREATE INDEX quiz_attempts_quiz_idx ON quiz_attempts (quiz_id, started_at DESC);
CREATE INDEX quiz_attempts_enrollment_idx ON quiz_attempts (enrollment_id)
  WHERE enrollment_id IS NOT NULL;
-- For passed-attempts lookups (e.g., "can we issue a cert?")
CREATE INDEX quiz_attempts_passed_idx ON quiz_attempts (user_id, quiz_id)
  WHERE passed = true;
```
 
### `quiz_attempt_answers`
 
```sql
CREATE TABLE quiz_attempt_answers (
  attempt_id      uuid NOT NULL REFERENCES quiz_attempts(id) ON DELETE CASCADE,
  question_id     uuid NOT NULL REFERENCES quiz_questions(id),
  response        jsonb NOT NULL,
  -- Shape varies by type:
  --   single_choice: { "option_id": "uuid" }
  --   multi_choice:  { "option_ids": ["uuid"] }
  --   true_false:    { "value": true }
  --   short_answer:  { "text": "user's typed answer" }
 
  is_correct      boolean,
  points_awarded  numeric(5,2),
  created_at      timestamptz NOT NULL DEFAULT now(),
 
  PRIMARY KEY (attempt_id, question_id)
);
```
 
**Why no ON DELETE CASCADE on `question_id`:** if a question is deleted, we don't want historical answers to vanish. Keep the FK but without cascade. If you really need to delete a question, soft-delete it (`deleted_at`) instead.
 
---
 
## Gamification (MVP-lite)
 
Ledger + rollup pattern. `point_events` is the immutable truth; `user_gamification` is the cache.
 
### `point_events`
 
```sql
CREATE TABLE point_events (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  source                point_event_source NOT NULL,
  source_entity_type    text,                      -- 'quiz', 'lesson', 'course'
  source_entity_id      uuid,
  points                int NOT NULL,              -- can be negative (admin correction)
  occurred_at           timestamptz NOT NULL DEFAULT now(),
  metadata              jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at            timestamptz NOT NULL DEFAULT now()
);
 
CREATE INDEX point_events_user_idx ON point_events (user_id, occurred_at DESC);
CREATE INDEX point_events_source_idx ON point_events (source, occurred_at DESC);
-- For anti-duplicate checks (e.g. "did we already award this lesson completion?")
CREATE INDEX point_events_entity_idx ON point_events (user_id, source_entity_type, source_entity_id);
```
 
**Partitioning plan:** When volume grows (>50M rows), convert to a partitioned table by `occurred_at` (monthly partitions). Prepare now by treating `(id, occurred_at)` as the logical PK.
 
**Idempotency:** For events that should only fire once per action (e.g., "lesson_completed" for lesson X by user Y), the app layer checks via the `point_events_entity_idx` before inserting. Could be enforced via a unique index if we formalize "one event per entity per source":
 
```sql
-- Optional: enforce single-award rule for specific sources
CREATE UNIQUE INDEX point_events_unique_completion_idx ON point_events
  (user_id, source, source_entity_id)
  WHERE source IN ('lesson_completed', 'course_completed', 'first_completion_bonus');
```
 
### `user_gamification`
 
```sql
CREATE TABLE user_gamification (
  user_id                   uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  total_points              int NOT NULL DEFAULT 0,
  current_streak_days       int NOT NULL DEFAULT 0,
  longest_streak_days       int NOT NULL DEFAULT 0,
  last_activity_date        date,                   -- in user's timezone, for streak calc
  created_at                timestamptz NOT NULL DEFAULT now(),
  updated_at                timestamptz NOT NULL DEFAULT now()
);
 
-- Leaderboard queries
CREATE INDEX user_gamification_points_idx ON user_gamification (total_points DESC);
CREATE INDEX user_gamification_streak_idx ON user_gamification (current_streak_days DESC);
```
 
**Maintenance:**
- On every `point_events` INSERT, trigger updates `user_gamification.total_points`.
- On meaningful activity events, app logic checks `last_activity_date` vs today (in user's TZ): if adjacent day → `current_streak_days++`; if today → no change; else → reset to 1.
- `longest_streak_days = GREATEST(longest_streak_days, current_streak_days)`.
**Rebuild procedure (for corruption recovery):**
```sql
UPDATE user_gamification ug
SET total_points = (SELECT COALESCE(SUM(points), 0) FROM point_events WHERE user_id = ug.user_id)
WHERE ug.user_id = <affected>;
```
 
**Row created on signup:** same trigger as profile creation.
 
---
 
## Assignments
 
Two-table pattern: the **rule** (`organization_course_assignments`) says "assign course C to target T." The **resolution** (`organization_user_course_assignments`) says "this specific user is now assigned course C because of rule R."
 
### `organization_course_assignments`
 
```sql
CREATE TABLE organization_course_assignments (
  id                            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id               uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  course_id                     uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  assigned_by_membership_id     uuid REFERENCES organization_memberships(id),
 
  target_type                   assignment_target_type NOT NULL,
  target_team_id                uuid REFERENCES teams(id) ON DELETE CASCADE,
  target_user_id                uuid REFERENCES auth.users(id) ON DELETE CASCADE,
 
  due_at                        timestamptz,
  created_at                    timestamptz NOT NULL DEFAULT now(),
  updated_at                    timestamptz NOT NULL DEFAULT now(),
 
  -- Target fields must match target_type
  CONSTRAINT assignment_target_consistency CHECK (
    (target_type = 'organization' AND target_team_id IS NULL AND target_user_id IS NULL)
    OR (target_type = 'team' AND target_team_id IS NOT NULL AND target_user_id IS NULL)
    OR (target_type = 'user' AND target_team_id IS NULL AND target_user_id IS NOT NULL)
  )
);
 
CREATE INDEX org_course_assignments_org_idx ON organization_course_assignments (organization_id);
CREATE INDEX org_course_assignments_course_idx ON organization_course_assignments (course_id);
CREATE INDEX org_course_assignments_team_idx ON organization_course_assignments (target_team_id)
  WHERE target_team_id IS NOT NULL;
```
 
### `organization_user_course_assignments`
 
**Purpose:** The resolved, per-user rows. Computed by a trigger or scheduled job from the rules + current team membership.
 
```sql
CREATE TABLE organization_user_course_assignments (
  organization_id   uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id           uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id         uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  assignment_id     uuid NOT NULL REFERENCES organization_course_assignments(id) ON DELETE CASCADE,
  due_at            timestamptz,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
 
  PRIMARY KEY (organization_id, user_id, course_id)
);
 
CREATE INDEX org_user_course_assignments_user_idx ON organization_user_course_assignments (user_id);
CREATE INDEX org_user_course_assignments_due_idx ON organization_user_course_assignments (due_at)
  WHERE due_at IS NOT NULL;
```
 
**Resolution logic (in a function, triggered on assignment/team change):**
```
FOR EACH assignment rule:
  IF target_type = 'organization':
    users := all active memberships of org
  IF target_type = 'team':
    users := all active members of target_team_id
  IF target_type = 'user':
    users := [target_user_id]
 
  UPSERT resolved rows for each user
```
 
---
 
## Billing & Subscriptions
 
Two subscription types: individual (user-owned) and organizational (org-owned). Stripe as source of truth for payment state.
 
### `subscription_plans`
 
```sql
CREATE TABLE subscription_plans (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key                   text NOT NULL UNIQUE,
  -- Individual: 'individual_free', 'individual_premium'
  -- Organization: 'team', 'business', 'enterprise'
 
  name                  text NOT NULL,
  description           text,
  subscriber_type       subscriber_type NOT NULL,  -- 'user' or 'organization'
 
  price_cents           int NOT NULL DEFAULT 0,
  currency              text NOT NULL DEFAULT 'EUR',
  interval              billing_interval NOT NULL DEFAULT 'month',
 
  max_seats             int,                       -- NULL = unlimited; ignored for user plans
 
  feature_flags         jsonb NOT NULL DEFAULT '{}'::jsonb,
  -- Shape: {
  --   "platform_courses_access": true,
  --   "custom_branding": false,
  --   "sso_enabled": false,
  --   "analytics_dashboard": true,
  --   "api_access": false
  -- }
 
  stripe_product_id     text,
  stripe_price_id       text,
 
  active                boolean NOT NULL DEFAULT true,
  sort_order            int NOT NULL DEFAULT 0,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);
 
CREATE INDEX subscription_plans_active_idx ON subscription_plans (subscriber_type, sort_order)
  WHERE active = true;
```
 
### `user_subscriptions`
 
```sql
CREATE TABLE user_subscriptions (
  id                          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                     uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id                     uuid NOT NULL REFERENCES subscription_plans(id),
  status                      subscription_status NOT NULL DEFAULT 'active',
 
  stripe_customer_id          text,
  stripe_subscription_id      text UNIQUE,
  current_period_start        timestamptz,
  current_period_end          timestamptz,
  cancel_at_period_end        boolean NOT NULL DEFAULT false,
  canceled_at                 timestamptz,
  trial_end_at                timestamptz,
 
  created_at                  timestamptz NOT NULL DEFAULT now(),
  updated_at                  timestamptz NOT NULL DEFAULT now()
);
 
CREATE INDEX user_subscriptions_status_idx ON user_subscriptions (status);
CREATE INDEX user_subscriptions_stripe_customer_idx ON user_subscriptions (stripe_customer_id);
```
 
**On user signup:** trigger creates a row with the free plan (`plan_id = individual_free`). Every user has exactly one row.
 
### `organization_subscriptions`
 
```sql
CREATE TABLE organization_subscriptions (
  id                          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id             uuid NOT NULL UNIQUE REFERENCES organizations(id) ON DELETE CASCADE,
  plan_id                     uuid NOT NULL REFERENCES subscription_plans(id),
  status                      subscription_status NOT NULL DEFAULT 'trialing',
 
  seat_count                  int NOT NULL DEFAULT 1,   -- purchased seats
 
  stripe_customer_id          text,
  stripe_subscription_id      text UNIQUE,
  current_period_start        timestamptz,
  current_period_end          timestamptz,
  cancel_at_period_end        boolean NOT NULL DEFAULT false,
  canceled_at                 timestamptz,
  trial_end_at                timestamptz,
 
  created_at                  timestamptz NOT NULL DEFAULT now(),
  updated_at                  timestamptz NOT NULL DEFAULT now()
);
 
CREATE INDEX org_subscriptions_status_idx ON organization_subscriptions (status);
CREATE INDEX org_subscriptions_stripe_customer_idx ON organization_subscriptions (stripe_customer_id);
```
 
**Seat enforcement:** app-layer check on invite/membership creation:
```
active_memberships := COUNT(*) FROM organization_memberships
  WHERE organization_id = X AND deleted_at IS NULL AND status = 'active'
 
IF active_memberships >= organization_subscriptions.seat_count:
  block invite OR offer to purchase additional seats
```
 
Not enforced in DB because seat limits are business logic that may have grace periods, grandfather clauses, etc.
 
### Access logic (not a table — a function)
 
See [Triggers, Functions & RLS](#triggers-functions--rls) for the `user_has_course_access()` function that checks all the access paths.
 
---
 
## Certificates
 
Certificates are user-owned, org-issued. Persist even if user leaves org or org is deleted.
 
### `certificate_templates`
 
```sql
CREATE TABLE certificate_templates (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id     uuid REFERENCES organizations(id),
  -- NULL = platform-wide template available to all orgs
 
  name                text NOT NULL,
  description         text,
 
  template_html       text NOT NULL,              -- HTML with {{placeholders}}
  template_config     jsonb NOT NULL DEFAULT '{}'::jsonb,
  -- Shape: { "page_size": "A4", "orientation": "landscape", "placeholders": ["user_name", "course_title", "issued_date"] }
 
  active              boolean NOT NULL DEFAULT true,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  deleted_at          timestamptz
);
 
CREATE INDEX certificate_templates_org_idx ON certificate_templates (organization_id)
  WHERE deleted_at IS NULL AND active = true;
```
 
### `certificate_rules`
 
```sql
CREATE TABLE certificate_rules (
  id                          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id                 uuid NOT NULL REFERENCES certificate_templates(id) ON DELETE CASCADE,
  course_id                   uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  required_quiz_id            uuid NOT NULL REFERENCES quizzes(id),
  -- The specific quiz that unlocks this certificate.
 
  min_score_percent           numeric(5,2),               -- NULL = use quiz's passing threshold
  require_course_complete     boolean NOT NULL DEFAULT true,
  valid_for_days              int,                        -- NULL = never expires
 
  created_at                  timestamptz NOT NULL DEFAULT now(),
  updated_at                  timestamptz NOT NULL DEFAULT now(),
 
  -- One rule per (course, template) pairing
  UNIQUE (course_id, template_id)
);
```
 
### `certificate_issuances`
 
```sql
CREATE TABLE certificate_issuances (
  id                              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id                     uuid NOT NULL REFERENCES certificate_templates(id),
 
  -- WHO issued the cert
  issuing_organization_id         uuid REFERENCES organizations(id),   -- NULL = platform
 
  -- WHO holds the cert (the learner)
  user_id                         uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 
  -- What it's for
  course_id                       uuid NOT NULL REFERENCES courses(id),
  quiz_attempt_id                 uuid REFERENCES quiz_attempts(id),   -- which attempt earned it
 
  -- Validity
  issued_at                       timestamptz NOT NULL DEFAULT now(),
  expires_at                      timestamptz,                         -- NULL = permanent
 
  -- Optional: if a specific admin manually issued (not auto-earned)
  issued_by_user_id               uuid REFERENCES auth.users(id),
 
  -- Public verification
  verification_code               text NOT NULL UNIQUE,                -- e.g. 'SQ-2026-ABCD-1234'
 
  -- Rendered artifact
  pdf_object_path                 text NOT NULL,                       -- Supabase Storage path
 
  metadata                        jsonb NOT NULL DEFAULT '{}'::jsonb,
 
  created_at                      timestamptz NOT NULL DEFAULT now(),
  updated_at                      timestamptz NOT NULL DEFAULT now()
);
 
CREATE INDEX cert_issuances_user_idx ON certificate_issuances (user_id, issued_at DESC);
CREATE INDEX cert_issuances_course_idx ON certificate_issuances (course_id);
CREATE INDEX cert_issuances_org_idx ON certificate_issuances (issuing_organization_id)
  WHERE issuing_organization_id IS NOT NULL;
-- Public verification URL lookup
-- (UNIQUE constraint creates this index)
```
 
**Key properties:**
- `user_id` has CASCADE DELETE — if the user's auth record is hard-deleted (rare; usually soft-delete), certs go too. For GDPR compliance where the user is soft-deleted, certs remain but user's PII is anonymized.
- `issuing_organization_id` does NOT have CASCADE — if an org is deleted, certs persist (set null). Historical proof of training.
- `verification_code` format: I suggest `SQ-{year}-{random}` for human readability. Generate in app code.
---
 
## Activity & Audit
 
Two tables with different purposes. Don't conflate.
 
### `user_activity_events`
 
**Purpose:** Learner-facing engagement events. Used for progress, streaks, recommendations, dashboards. High-volume.
 
```sql
CREATE TABLE user_activity_events (
  id                uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id           uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  organization_id   uuid REFERENCES organizations(id) ON DELETE SET NULL,
  event_type        text NOT NULL,
  -- See Event Taxonomy section. Examples: 'lesson.viewed', 'quiz.submitted', 'course.enrolled'
 
  entity_type       text,
  entity_id         uuid,
 
  metadata          jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at        timestamptz NOT NULL DEFAULT now(),
 
  PRIMARY KEY (id, created_at)
  -- Composite PK prepares for partitioning by created_at
);
 
CREATE INDEX user_activity_events_user_idx ON user_activity_events (user_id, created_at DESC);
CREATE INDEX user_activity_events_org_idx ON user_activity_events (organization_id, created_at DESC)
  WHERE organization_id IS NOT NULL;
CREATE INDEX user_activity_events_type_idx ON user_activity_events (event_type, created_at DESC);
CREATE INDEX user_activity_events_entity_idx ON user_activity_events (entity_type, entity_id)
  WHERE entity_type IS NOT NULL;
```
 
**Partitioning plan:** declare as partitioned table by `RANGE (created_at)` with monthly partitions. Create partitions via scheduled job (pg_partman or custom). Archive/drop partitions older than retention policy (12-24 months).
 
### `audit_log`
 
**Purpose:** Admin/security-facing record of privileged actions. Lower volume, longer retention, immutable.
 
```sql
CREATE TABLE audit_log (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id   uuid REFERENCES organizations(id) ON DELETE SET NULL,
  actor_user_id     uuid REFERENCES auth.users(id) ON DELETE SET NULL,
 
  action            text NOT NULL,
  -- Examples: 'org.settings.updated', 'member.role_changed', 'course.published', 'billing.plan_changed'
 
  target_type       text NOT NULL,
  target_id         uuid NOT NULL,
 
  before_state      jsonb,                    -- before snapshot (null for creates)
  after_state       jsonb,                    -- after snapshot (null for deletes)
 
  ip_address        inet,
  user_agent        text,
 
  created_at        timestamptz NOT NULL DEFAULT now()
);
 
CREATE INDEX audit_log_org_idx ON audit_log (organization_id, created_at DESC)
  WHERE organization_id IS NOT NULL;
CREATE INDEX audit_log_actor_idx ON audit_log (actor_user_id, created_at DESC)
  WHERE actor_user_id IS NOT NULL;
CREATE INDEX audit_log_target_idx ON audit_log (target_type, target_id);
CREATE INDEX audit_log_action_idx ON audit_log (action, created_at DESC);
```
 
**Immutability:** no UPDATE or DELETE policies in RLS. Application code only ever INSERTs.
 
---
 
## Triggers, Functions & RLS
 
Pseudocode — implement in your migrations.
 
### `handle_new_user()` trigger
 
On `auth.users` INSERT, create dependent rows:
 
```sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  default_locale_code text;
  free_plan_id uuid;
  generated_username text;
BEGIN
  SELECT code INTO default_locale_code FROM locales WHERE is_default = true LIMIT 1;
  SELECT id INTO free_plan_id FROM subscription_plans WHERE key = 'individual_free' LIMIT 1;
 
  -- Generate a unique username from email or user_metadata
  generated_username := split_part(NEW.email, '@', 1) || '-' || substr(NEW.id::text, 1, 4);
 
  -- Profile
  INSERT INTO public.profiles (user_id, username, locale, timezone)
  VALUES (NEW.id, generated_username, default_locale_code, 'UTC');
 
  -- Gamification rollup row
  INSERT INTO public.user_gamification (user_id) VALUES (NEW.id);
 
  -- Free individual subscription
  INSERT INTO public.user_subscriptions (user_id, plan_id, status)
  VALUES (NEW.id, free_plan_id, 'active');
 
  RETURN NEW;
END;
$$;
 
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```
 
### `enforce_course_visibility_org()` trigger
 
```sql
CREATE OR REPLACE FUNCTION public.enforce_course_visibility_org()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  platform_org_id uuid;
  course_org_kind organization_kind;
BEGIN
  IF NEW.visibility IN ('public', 'public_auth') THEN
    SELECT kind INTO course_org_kind FROM organizations WHERE id = NEW.organization_id;
    IF course_org_kind != 'platform' THEN
      RAISE EXCEPTION 'Only the platform organization can publish public courses';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
 
CREATE TRIGGER trg_enforce_course_visibility
  BEFORE INSERT OR UPDATE OF visibility, organization_id ON courses
  FOR EACH ROW EXECUTE FUNCTION public.enforce_course_visibility_org();
```
 
### `enforce_article_platform_org()` trigger
 
Similar pattern — articles can only belong to the platform org.
 
### `update_course_lesson_count()` trigger
 
Keep `courses.lesson_count` and `estimated_duration_minutes` in sync with `course_lessons`:
 
```sql
CREATE OR REPLACE FUNCTION public.update_course_lesson_count()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  affected_course uuid;
BEGIN
  affected_course := COALESCE(NEW.course_id, OLD.course_id);
  UPDATE courses SET
    lesson_count = (
      SELECT COUNT(*) FROM course_lessons
      WHERE course_id = affected_course AND deleted_at IS NULL
    ),
    estimated_duration_minutes = (
      SELECT COALESCE(SUM(estimated_duration_minutes), 0) FROM course_lessons
      WHERE course_id = affected_course AND deleted_at IS NULL
    ),
    updated_at = now()
  WHERE id = affected_course;
  RETURN NULL;
END;
$$;
 
CREATE TRIGGER trg_course_lesson_count
  AFTER INSERT OR UPDATE OR DELETE ON course_lessons
  FOR EACH ROW EXECUTE FUNCTION public.update_course_lesson_count();
```
 
### `update_user_points_on_event()` trigger
 
```sql
CREATE OR REPLACE FUNCTION public.update_user_points_on_event()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE user_gamification
  SET total_points = total_points + NEW.points,
      updated_at = now()
  WHERE user_id = NEW.user_id;
  RETURN NEW;
END;
$$;
 
CREATE TRIGGER trg_point_events_rollup
  AFTER INSERT ON point_events
  FOR EACH ROW EXECUTE FUNCTION public.update_user_points_on_event();
```
 
### `user_has_course_access()` function
 
Central entitlement check. Use in RLS policies.
 
```sql
CREATE OR REPLACE FUNCTION public.user_has_course_access(p_user_id uuid, p_course_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM courses c
    WHERE c.id = p_course_id AND c.deleted_at IS NULL AND (
      -- Public courses: always accessible (public_auth requires p_user_id IS NOT NULL, checked at call site)
      c.visibility = 'public'
      OR (c.visibility = 'public_auth' AND p_user_id IS NOT NULL)
      -- Org members have access to their org's courses
      OR EXISTS (
        SELECT 1 FROM organization_memberships om
        WHERE om.organization_id = c.organization_id
          AND om.user_id = p_user_id
          AND om.deleted_at IS NULL
          AND om.status = 'active'
      )
      -- User has a direct enrollment
      OR EXISTS (
        SELECT 1 FROM user_course_enrollments e
        WHERE e.course_id = c.id AND e.user_id = p_user_id
      )
      -- User has an assignment resolution
      OR EXISTS (
        SELECT 1 FROM organization_user_course_assignments a
        WHERE a.course_id = c.id AND a.user_id = p_user_id
      )
    )
  );
$$;
```
 
**Note:** Link-based access via `share_token` is NOT in this function — it's handled separately via a `SECURITY DEFINER` function that takes the token as input.
 
### `get_course_by_share_token()` function
 
```sql
CREATE OR REPLACE FUNCTION public.get_course_by_share_token(p_token text)
RETURNS SETOF courses
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT * FROM courses
  WHERE share_token = p_token
    AND visibility = 'link'
    AND deleted_at IS NULL
    AND (share_token_expires_at IS NULL OR share_token_expires_at > now());
$$;
 
GRANT EXECUTE ON FUNCTION public.get_course_by_share_token(text) TO anon, authenticated;
```
 
### RLS sketch — example for `courses`
 
```sql
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
 
-- Read: public courses + org members + enrolled + share_token (handled via fn, not policy)
CREATE POLICY courses_select ON courses FOR SELECT
  USING (
    visibility = 'public'
    OR (visibility = 'public_auth' AND auth.uid() IS NOT NULL)
    OR EXISTS (
      SELECT 1 FROM organization_memberships om
      WHERE om.organization_id = courses.organization_id
        AND om.user_id = auth.uid()
        AND om.deleted_at IS NULL
        AND om.status = 'active'
    )
    OR EXISTS (
      SELECT 1 FROM user_course_enrollments e
      WHERE e.course_id = courses.id AND e.user_id = auth.uid()
    )
  );
 
-- Insert: must have permission in the owning org
CREATE POLICY courses_insert ON courses FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM organization_memberships om
      JOIN role_permissions rp ON om.role_id = rp.role_id
      JOIN permissions p ON rp.permission_id = p.id
      WHERE om.organization_id = courses.organization_id
        AND om.user_id = auth.uid()
        AND om.status = 'active'
        AND om.deleted_at IS NULL
        AND p.key = 'course.create'
    )
  );
 
-- Update: course.update permission
-- Delete: course.delete permission (soft-delete; actual DELETE blocked)
```
 
Apply similar patterns to all org-scoped tables. Create a helper function `user_has_permission_in_org(user_id, org_id, permission_key)` to avoid repeating the JOIN.
 
---
 
## RBAC Seed Data
 
System roles to seed in migration. These are the templates; each org gets copies on creation.
 
### Permissions (seed all at once)
 
```
Resource: organization
  organization.view, organization.update, organization.delete
  organization.manage_sso, organization.manage_billing
 
Resource: member
  member.view, member.invite, member.remove, member.change_role
 
Resource: team
  team.view, team.create, team.update, team.delete, team.manage_members
 
Resource: role
  role.view, role.create, role.update, role.delete
 
Resource: course
  course.view, course.create, course.update, course.delete
  course.publish, course.assign, course.manage_sharing
 
Resource: lesson
  lesson.view, lesson.create, lesson.update, lesson.delete
 
Resource: quiz
  quiz.view, quiz.create, quiz.update, quiz.delete, quiz.publish
 
Resource: article (platform org only)
  article.view, article.create, article.update, article.delete, article.publish
 
Resource: certificate
  certificate.view, certificate.issue, certificate.revoke
  certificate_template.create, certificate_template.update, certificate_template.delete
 
Resource: analytics
  analytics.view_org, analytics.view_team, analytics.export
 
Resource: billing
  billing.view, billing.manage
 
Resource: audit
  audit.view
 
Resource: platform (platform org only)
  platform.manage_orgs, platform.manage_plans, platform.manage_features
```
 
### System roles
 
| key              | name              | description                                         | scope        |
|------------------|-------------------|-----------------------------------------------------|--------------|
| `platform_admin` | Platform Admin    | Full access, platform org only                      | platform org |
| `platform_editor`| Platform Editor   | Can manage public content (articles, courses)       | platform org |
| `org_owner`      | Organization Owner| Full access within org, billing, can't be removed   | any org      |
| `org_admin`      | Organization Admin| Manage org settings, members, teams, courses        | any org      |
| `content_author` | Content Author    | Create/edit courses and lessons, no member mgmt     | any org      |
| `team_lead`      | Team Lead         | View team progress, assign courses to team          | any org      |
| `learner`        | Learner           | Default role for invited members                    | any org      |
 
**Typical permission mappings (org_owner example):**
- All `organization.*`, `member.*`, `team.*`, `role.*`, `course.*`, `lesson.*`, `quiz.*`, `certificate.*`, `analytics.*`, `billing.*`, `audit.view`.
**learner permissions:** only `organization.view`, `course.view`, `lesson.view`, `quiz.view`, `certificate.view`, `analytics.view_team` (their own team only, enforced by additional logic).
 
---
 
## Event Taxonomy
 
Recommended `event_type` values for `user_activity_events`. Use dot-namespaced strings.
 
### Authentication & profile
- `auth.signup`
- `auth.login`
- `auth.logout`
- `profile.updated`
- `profile.avatar_changed`
### Organization membership
- `org.joined`
- `org.left`
- `org.role_changed`
- `team.joined`
- `team.left`
### Content consumption
- `article.viewed`
- `article.favorited`
- `article.unfavorited`
- `course.viewed`
- `course.enrolled`
- `course.completed`
- `course.favorited`
- `course.unfavorited`
- `lesson.viewed`
- `lesson.completed`
### Quiz
- `quiz.started`
- `quiz.submitted`
- `quiz.passed`
- `quiz.failed`
### Gamification
- `points.awarded`
- `streak.extended`
- `streak.broken`
### Certificate
- `certificate.earned`
- `certificate.downloaded`
- `certificate.shared`
### Assignment
- `assignment.received`
- `assignment.completed`
- `assignment.overdue`
---
 
## Indexing Strategy
 
General rules applied throughout:
 
1. **FK columns get indexes** where queries filter by them (nearly everywhere). `UNIQUE` constraints create indexes automatically.
2. **Soft-delete aware indexes** use `WHERE deleted_at IS NULL` to exclude dead rows from index size.
3. **Timestamp-ordered indexes** use `DESC` for "most recent first" queries (activity feeds, attempts).
4. **Partial indexes** for status-filtered queries (`WHERE status = 'active'`).
5. **Composite indexes** lead with the column used for equality, followed by range/sort columns.
Watch out for:
- **Write amplification:** every index slows INSERTs. Don't add indexes speculatively.
- **JSONB indexes:** needed only when you query into JSONB. Default to no index on JSONB columns until a query profile shows them.
- **Leaderboards at scale:** `user_gamification_points_idx` is fine for <1M users. Above that, consider materialized views refreshed on a schedule.
---
 
## Open Decisions / v2 Roadmap
 
Features deferred from MVP, with schema implications:
 
### Phishing simulation (v2)
- Tables: `phishing_templates`, `phishing_campaigns`, `phishing_campaign_sends`, `phishing_responses`.
- Will hook into `user_activity_events` (`phishing.clicked`, `phishing.reported`).
- Org-scoped — any standard org can run campaigns.
### Mobile app (v2)
- Tables: `user_devices` (push tokens, platform), `sync_state` (offline conflict resolution).
- Endpoints: device registration, push preferences (extend `user_notification_preferences` with `push_enabled`).
### Full gamification (v2)
- Tables: `levels` (config), `achievements` (config), `user_achievements`, `daily_challenges`, `leaderboard_snapshots`.
- Extends `point_events.source` enum with new sources.
- Adds `current_level_id`, `current_xp` to `user_gamification`.
### Per-course licensing (enterprise ask, probably v2+)
- Table: `organization_course_licenses` (org buys access to specific platform courses, not just seat count).
- Extends `user_has_course_access()` function.
### Question banks / reusable questions (likely v2)
- Decouple `quiz_questions` from `quizzes`: introduce `question_bank`, `quiz_questions` becomes a join.
### Internal messaging / comments (undecided)
- Comments on lessons, Q&A per course, direct messages — all potentially additive.
### Webhooks / API access (enterprise feature)
- `organization_webhooks`, `api_keys` tables. Tie to `permissions`.
### Consent / GDPR logs
- `user_consents` table tracking terms accepted, versions, timestamps. Required for EU operation; worth adding in MVP even if simple.
### Data export (GDPR right to portability)
- `user_data_exports` table tracking export requests and object storage paths.
---
 
## Schema ERD (Mermaid)
 
Paste into any Mermaid renderer for a visual.
 
```mermaid
erDiagram
  locales ||--o{ profiles : preferred
  locales ||--o{ organizations : default
  locales ||--o{ article_translations : in
  locales ||--o{ course_translations : in
  locales ||--o{ course_lesson_translations : in
  locales ||--o{ quiz_translations : in
  locales ||--o{ quiz_question_translations : in
  locales ||--o{ quiz_question_option_translations : in
  locales ||--o{ tag_translations : in
 
  avatars ||--o{ profiles : picked
 
  site_settings ||--|| organizations : platform
 
  organizations ||--o| organization_sso_configs : configures
  organizations ||--o{ organization_memberships : has
  organizations ||--o{ organization_invitations : invites
  organizations ||--o{ teams : contains
  organizations ||--o{ roles : owns
  organizations ||--o{ articles : publishes
  organizations ||--o{ courses : owns
  organizations ||--o{ organization_course_assignments : assigns
  organizations ||--o{ organization_user_course_assignments : resolved
  organizations ||--o{ certificate_templates : owns
  organizations ||--o| organization_subscriptions : subscribes
 
  profiles }o--|| organization_memberships : member_of
  organization_memberships }o--|| roles : has_role
  organization_memberships ||--o{ team_memberships : via
  teams ||--o{ team_memberships : has
 
  organization_invitations }o--|| roles : grants
 
  roles ||--o{ role_permissions : includes
  permissions ||--o{ role_permissions : granted_to
 
  tags ||--o{ tag_translations : translated
  tags ||--o{ article_tags : tags
  tags ||--o{ course_tags : tags
 
  articles ||--o{ article_translations : translated
  articles ||--o{ article_tags : tagged
  articles ||--o{ user_article_favorites : favorited
  profiles ||--o{ user_article_favorites : favorites
 
  courses ||--o{ course_translations : translated
  courses ||--o{ course_tags : tagged
  courses ||--o{ course_lessons : contains
  courses ||--o{ quizzes : has_course_quiz
  courses ||--o{ user_course_enrollments : enrollments
  courses ||--o{ user_course_favorites : favorited
  courses ||--o{ organization_course_assignments : assigned
  courses ||--o{ organization_user_course_assignments : resolved_to
  courses ||--o{ certificate_rules : grants
  courses ||--o{ certificate_issuances : awarded_for
  profiles ||--o{ user_course_favorites : favorites
 
  course_lessons ||--o{ course_lesson_translations : translated
  course_lessons ||--o{ quizzes : has_lesson_quiz
  course_lessons ||--o{ user_lesson_progress : progress
 
  quizzes ||--o{ quiz_translations : translated
  quizzes ||--o{ quiz_questions : contains
  quizzes ||--o{ quiz_attempts : attempted
  quizzes ||--o{ certificate_rules : gates
 
  quiz_questions ||--o{ quiz_question_translations : translated
  quiz_questions ||--o{ quiz_question_options : options
  quiz_questions ||--o{ quiz_attempt_answers : answered
  quiz_question_options ||--o{ quiz_question_option_translations : translated
 
  user_course_enrollments ||--o{ user_lesson_progress : scopes
  user_course_enrollments ||--o{ quiz_attempts : scopes
  quiz_attempts ||--o{ quiz_attempt_answers : contains
  profiles ||--o{ user_course_enrollments : enrolls
  profiles ||--o{ user_lesson_progress : progresses
  profiles ||--o{ quiz_attempts : attempts
 
  profiles ||--o{ point_events : earns
  profiles ||--|| user_gamification : stats
 
  profiles ||--o{ user_notification_preferences : prefers
 
  subscription_plans ||--o{ user_subscriptions : plan
  subscription_plans ||--o{ organization_subscriptions : plan
  profiles ||--|| user_subscriptions : subscribes
 
  organization_course_assignments ||--o{ organization_user_course_assignments : resolves
  teams ||--o{ organization_course_assignments : target
 
  certificate_templates ||--o{ certificate_rules : rules
  certificate_templates ||--o{ certificate_issuances : issues
  profiles ||--o{ certificate_issuances : holds
  quiz_attempts ||--o{ certificate_issuances : earned_by
 
  profiles ||--o{ user_activity_events : generates
  organizations ||--o{ user_activity_events : scoped
  profiles ||--o{ audit_log : actor
  organizations ||--o{ audit_log : scoped
```
 
---
 
## Next Steps
 
1. **Review this document** end-to-end. Flag anything that conflicts with how you imagine the product.
2. **Greenlight the open questions** in "Open Decisions / v2 Roadmap" — some affect MVP (GDPR consent, data export).
3. **Write migrations** in order: enums → reference tables → independent entities → dependent entities → triggers/functions → RLS policies → seed data.
4. **Write integration tests** for RBAC and RLS before building features on top.
5. **Set up Supabase CLI** locally with migration files committed to the repo.
