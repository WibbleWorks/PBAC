# CI and Deploy

`.github/workflows/ci.yml` runs on pushes and pull requests to `main`. Its comment describes the pipeline as mirroring the GenAI course: syntax, version-pin lint, schema validation, smoke, and accessibility — expanded with PBAC-specific policy gates.

Jobs:

1. **syntax** — `node --check` over the seven JS source files plus all `scripts/*.mjs`, `scripts/*.js`, and `tests/*.mjs`.
2. **version-pin-lint** — `scripts/lint-version-pinning.js`.
3. **freshness** — `scripts/check-freshness.mjs` (blocking; warns past 6 months, fails past 9).
4. **rego-snippets** — downloads the OPA binary at the `versions.js` pin and runs `scripts/check-rego-snippets.mjs`.
5. **simulator-tests** — `node tests/simulators.mjs` proves Policy Lab verdicts match lesson scenarios.
6. **upstream-drift** — `scripts/check-upstream-drift.mjs` with `continue-on-error: true` (non-blocking report, not in deploy needs).
7. **schema-validate** — `scripts/validate-lessons.mjs`, then `extract-lessons.mjs` followed by `git diff --exit-code -- lessons/` to reject hand-edited JSON drift.
8. **concept-coverage** — `scripts/check-concept-coverage.mjs` and `scripts/build-concepts.mjs --check`.
9. **smoke** — installs Playwright with Chromium, serves on port 8765, runs `tests/smoke.mjs`.
10. **a11y** — installs `@axe-core/playwright@4.10` and Playwright, serves locally, runs `tests/a11y.mjs`.
11. **deploy** — on push to `main` only, after all gating jobs pass (excluding the non-blocking drift job), uploads the repository root as a Pages artifact and deploys to GitHub Pages.

Because deployment publishes the static tree (with `.nojekyll`), the test and validation gates are the release barrier; see [Validation Tooling](validation-tooling.md) and [Version Freshness](../concepts/version-freshness.md).

Last updated: 2027-01-01 | Sources: .github/workflows/ci.yml, versions.js, scripts/, tests/, README.md, docs/plans/2026-12-27-pbac-phase3.md
