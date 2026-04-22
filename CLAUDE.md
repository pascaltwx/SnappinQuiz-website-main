# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

SnappinQuiz is a cybersecurity awareness training platform. This repo is the Next.js-powered marketing/product website with static HTML templates, server-side i18n, and vanilla JavaScript interactivity.

**Stack:** Next.js 15 (App Router, route handlers only — no React pages), Tailwind CSS 3.4, vanilla JS, pnpm 9

## Commands

```bash
pnpm install              # Install dependencies
pnpm run dev              # Dev server at http://localhost:3000 (auto-syncs static files)
pnpm run build            # Production build (auto-syncs static files)
pnpm run sync:public      # Manually sync site/ → public/
pnpm run build:css        # Build Tailwind CSS (minified)
pnpm run dev:css          # Watch mode for Tailwind CSS
```

### Testing

Custom Node.js regression tests (no test framework). Each test suite runs independently:

```bash
pnpm run test:security           # CSP, path traversal, XSS
pnpm run test:translations       # i18n dictionary coverage
pnpm run test:courses            # Courses page structure
pnpm run test:course-details     # Course detail pages
pnpm run test:blog               # Blog page
pnpm run test:blog:behavior      # Blog filtering behavior
pnpm run test:quiz-flow:behavior # Quiz flow interactions
pnpm run test:pricing            # Pricing page
pnpm run test:typography         # Font size token consistency
pnpm run test:de-chars           # German special character handling
```

Tests require the Next.js dev server running. The test harness is at `tests/regression/support/next-dev-server.mjs`.

### Docker

```bash
docker compose up -d    # http://localhost:8080 (configurable via SITE_PORT in .env)
```

## Architecture

### Request Flow

1. **Middleware** (`middleware.js`) — detects locale from `Accept-Language`, redirects to `/{de|en}/...`, enforces security headers
2. **Route handler** (`app/[lang]/[[...slug]]/route.js`) — serves all pages as a single catch-all GET handler:
   - Reads HTML template from `site/` directory
   - Injects components via `<!-- @component:name -->` placeholders
   - Translates German source text to target locale using dictionary lookup
   - Rewrites internal links to include locale prefix
   - Returns HTML with CSP and security headers
3. **Client-side JS** (`site/src/js/main.js`) — theme switching, form validation, filtering, quiz flow

### Key Directories

- `site/` — Source HTML templates, CSS, JS, and static assets (the "source of truth")
- `site/components/` — Reusable HTML components (footer, hero, profile menu, etc.)
- `app/[lang]/dictionaries/` — i18n translation files (`de.json`, `en.json`)
- `app/shared/` — Shared metadata (course titles, quiz titles as JSON)
- `scripts/` — Build utilities (`sync-static-to-public.mjs` copies site/ → public/ with component injection and translation for static deployment)
- `tests/regression/` — All test suites
- `public/` — Generated directory (do not edit directly; produced by sync script)

### Localization

- Default locale: `de` (German). Supported: `de`, `en`
- HTML source files are written in German
- English is produced by server-side dictionary-based text replacement at request time
- Dictionaries: `app/[lang]/dictionaries/{de,en}.json`
- Links are automatically rewritten with locale prefix

### Component System

HTML components in `site/components/` are injected into pages via placeholder comments:
```html
<!-- @component:footer-standard -->
<!-- @component:profile-menu -->
<!-- @component:course-detail-quiz -->
```
Components are registered in the route handler's `COMPONENTS` map.

### Static Deployment

The `sync-static-to-public.mjs` script processes `site/` into `public/` for GitHub Pages deployment. The GitHub Actions workflow (`deploy-public-pages.yml`) builds CSS, runs the sync, and deploys to `toowoxx/SnappinQuiz-website-public`.

### Route Allowlist

All valid routes are explicitly listed in `PUBLIC_ROUTES` in the route handler. Adding a new page requires adding it to this set.

## Workflow Rules

- **Never push directly to main.** Always create a branch.
- Keep diffs minimal and focused; avoid unrelated refactors.
- Run relevant tests before pushing.

See `AGENTS.md` for full multi-agent workflow rules. Key constraint: only `implementer`, `frontender`, and `tester` roles may modify files; all other roles are read-only.
