# Regression Tests

- `security-regressions.test.mjs`: HTTP-level security checks for middleware and localized routes.
- `translation-coverage.test.mjs`: dictionary coverage guard for German source text in `site/**/*.html`.
- `courses-page-regressions.test.mjs`: static structure + accessibility checks for the courses page UI and filter behavior wiring.
- `blog-page-regressions.test.mjs`: static structure + accessibility checks for the blog page UI and filter behavior wiring.
- `blog-page-behavior.test.mjs`: runtime checks for blog filters/empty-state behavior and newsletter endpoint hardening.
- `support/next-dev-server.mjs`: shared Next dev server harness for integration-style regression tests.

Compatibility wrappers exist in `scripts/`:
- `scripts/test-security-regressions.mjs`
- `scripts/test-translation-coverage.mjs`
