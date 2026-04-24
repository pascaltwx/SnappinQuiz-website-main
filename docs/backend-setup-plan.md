# Backend setup plan (Supabase)

This repository uses Supabase as the backend and migrations as the source of truth.

**Schema reference (source of truth):** `docs/SnappinQuiz Database Schema.md`

## Non-negotiables from the schema

- **Extensions:** the schema requires `pgcrypto` (UUIDs via `gen_random_uuid()`) and `citext` (case-insensitive usernames).
- **Auth ownership:** `auth.users` is managed by Supabase (GoTrue). We **must not** create a separate `public.users` table.
- **RLS is central:** Row Level Security (RLS) is not optional and must be implemented for all relevant tables.

## Progress

- ✅ `extensions_and_enums` completed via `supabase/migrations/20260424052309_extensions_and_enums.sql`
  - Extensions: `pgcrypto`, `citext`
  - Enum types: `account_status`, `organization_kind`, `organization_status`, `membership_status`, `invitation_status`, `team_role`, `sso_provider`, `content_status`, `course_visibility`, `course_price_type`, `quiz_kind`, `question_type`, `enrollment_source`, `enrollment_status`, `assignment_target_type`, `billing_interval`, `subscription_status`, `subscriber_type`, `point_event_source`

## Migration order (planned)

The goal is to create migration files in a clean, reviewable order and keep them small. No “mega migration”.

1. **extensions_and_enums**
   - Enable required extensions (`pgcrypto`, `citext`)
   - Create enum types (as defined in the schema doc)
2. **reference_tables**
   - Create and seed small reference/config tables (e.g. `locales`, `avatars`, `site_settings`, `subscription_plans`)
3. **organizations_and_rbac**
   - Organizations, memberships/teams, roles/permissions tables (no RLS shortcuts)
4. **identity_and_profiles**
   - `profiles` and other identity-related tables referencing `auth.users`
   - Trigger/function scaffolding needed for profile creation (still minimal, schema-driven)
5. **content_courses_lessons**
   - Content tables for courses/lessons + translation tables
6. **quizzes_progress**
   - Quizzes + attempts + progress tracking
7. **billing_certificates_activity**
   - Billing/subscriptions, certificates, activity/audit tables
8. **functions_and_triggers**
   - Implement required functions/triggers from the schema (small, scoped migrations)
9. **rls_policies**
   - RLS policies for all tables; keep policy changes in dedicated migrations
10. **seed_data**
   - Seed tables that are safe to seed (reference/config + RBAC seed data as per schema)
11. **generated_types**
   - Generate TypeScript types into `types/database.types.ts` (committed)
12. **integration_tests**
   - Add integration/regression tests for RBAC + RLS assumptions before building features

## Supabase CLI workflow (repo-local)

- Migrations live in `supabase/migrations/`.
- Prefer small, sequential migrations that match the sections above.
- Keep names descriptive (e.g. `extensions_and_enums`, `reference_tables_locales`, …).

## Assumptions / risks (conservative defaults)

- We keep the schema document authoritative and do not change domain decisions in code/migrations without updating the document first.
- We will introduce RLS early (starting with identity/profile + org scoping) to avoid building features on insecure defaults.
