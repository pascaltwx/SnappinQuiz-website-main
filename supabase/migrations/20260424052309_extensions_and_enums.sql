-- SnappinQuiz: extensions + enum types
-- Source of truth: docs/SnappinQuiz Database Schema.md (Enum Types section)

-- Extensions required by the schema
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;

-- Enum Types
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
