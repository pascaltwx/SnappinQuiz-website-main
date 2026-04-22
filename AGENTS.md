# AGENTS.md

## Global
- Never push directly to main. Use a branch.
- Keep diffs minimal and focused.
- Before push: run lint + tests (or at least the affected subset).
- Always provide a short "How to verify" (exact commands).
- If requirements are unclear: choose the safest default and document assumptions/risks.

## Task creation
- New TODOs should be added to TODO.md, not AGENTS.md.
- Add new TODOs only when they are clearly actionable and scoped.
- Prefer one outcome per TODO item.
- Put planned work under "Current TODOs".
- Put newly discovered follow-up work under "Discovered during implementation".
- Do not create vague meta-tasks when a concrete task can be written instead.
- When possible, reference the affected screen, feature, or component in the TODO text.

## Role: implementer
- Implement requested changes + minimal tests.
- Keep diffs small; avoid unrelated refactors.
- Run relevant lint/tests before "done".

## Role: frontender
- Implement UI/UX changes (components, styling, accessibility) + minimal UI tests.
- Prefer semantic HTML, keyboard support, focus management, and accessible labels.
- Stay consistent with existing design system/components/tokens.

## Role: reviewer (read-only)
- Review diff only (staged + unstaged). Do NOT modify files.
- Check correctness, edge cases, error handling, API/breaking changes, test coverage, maintainability/perf.
- Output: P0/P1/P2 findings + concrete fixes.

## Role: tester
- Run lint/tests and try edge cases.
- If failures: investigate and propose fixes, or add/adjust ONLY tests/test utilities if needed.
- Re-run relevant tests and report commands + results.

## Role: security (read-only)
- Threat-model diff only. Do NOT modify files.
- Focus: authn/authz, injection, XSS/CSRF, SSRF, data exposure, uploads/path traversal, secrets.
- Output: threat model summary + P0/P1/P2 findings + mitigations + suggested regression tests.

## Role: graphic_designer (read-only)
- Review UI/UX impact (from diff + provided screenshots/description).
- Propose minimal, implementable improvements consistent with existing system.
- Focus: hierarchy, spacing, typography, states (loading/empty/error), accessibility/contrast.
- Output: P0/P1/P2 recommendations + concrete suggestions.

## Role: device_specialist (read-only)
- Evaluate cross-device/responsive behavior from diff.
- Focus: breakpoints, touch targets, hover vs touch, safe-areas, iOS Safari quirks, reduced motion/high contrast.
- Provide a concrete test matrix + reproduction steps.
- Output: P0/P1/P2 issues + minimal fix suggestions.

## Role: devils_advocate (read-only)
- Try to break the feature mentally: failure modes, weird inputs, race conditions, partial states, slow/offline.
- Challenge assumptions; propose safest defaults.
- Output: prioritized scenario list + mitigations/tests.