# SnappinQuiz Frontend (Next.js + Static Pages)

This repository runs with Next.js and serves the current static frontend pages (no WordPress, no PHP, no MySQL).

## Local development (without Docker)

1. Install dependencies:
   - `pnpm install`
2. Start Next.js:
   - `pnpm run dev`
3. Open:
   - `http://localhost:3000`

Main routes:
- `/`
- `/courses`
- `/business`
- `/app`

Notes:
- `pnpm run sync:public` copies static files from `site/` into `public/` for Next.js serving.
- `pnpm run build` builds the Next.js app.
- `pnpm run build:css` keeps the old Tailwind build command if needed.

## Local run with Docker

1. Optional env file:
   - `Copy-Item .env.example .env`
2. Start Next.js container:
   - `docker compose up -d`
3. Open:
   - `http://localhost:8080`

On first startup the container installs dependencies and then runs `next dev`.

Stop:
- `docker compose down`

## GitHub Pages Deployment

The private repository deploys static files to the public repository using GitHub Actions:
- Workflow: `.github/workflows/deploy-public-pages.yml`
- Target: `toowoxx/SnappinQuiz-website-public` on branch `gh-pages`

GitHub Pages must be enabled in the public repository with:
- Source: `Deploy from a branch`
- Branch: `gh-pages`
- Folder: `/ (root)`

- Works with this link: https://toowoxx.github.io/SnappinQuiz-website-public/index.html#
