# Validation Tooling

PBAC scripts live in `scripts/` and tests in `tests/`. They load the inline course source (`course-data.js`, `practical-examples.js`) in a Node `vm` with a DOM shim, plus `versions.js`, matching the browser load order.

## Content and schema

- `scripts/extract-lessons.mjs` — merges `COURSE_DATA` and dumps one JSON file per lesson under `lessons/<level>/<id>.json`; CI re-runs it and fails if `git diff` shows the mirror drifted from the JS source.
- `scripts/validate-lessons.mjs` — validates every lesson against `docs/lesson.schema.json` with a dependency-free validator and checks the JSON mirror field-for-field against the JS source.
- `scripts/check-concept-coverage.mjs` — fails on any lesson concept tagged by zero questions, any question concept missing from `lesson.concepts`, non-contiguous lesson numbers, dangling prerequisites, and bank/sampleSize rules.
- `scripts/build-concepts.mjs` — generates `docs/CONCEPTS.md` (concept → owning lesson, tagged/bank question ids, difficulty); `--check` fails on drift in CI.
- `scripts/check-rego-snippets.mjs` — extracts every taught Rego module and ConstraintTemplate from the JSON mirror and compiles them with the pinned `opa` via one `opa check` invocation (`OPA_BIN` overrides the binary).
- `scripts/decision-diff.mjs` — replays input JSON documents through old/new policy bundles or directories and reports verdict flips (`--fail-on-flip` exits 2 for gating).

## Version and security gates

- `scripts/check-freshness.mjs` — warns past 6 months, fails past 9 months since `versions.js` `lastVerifiedDate`.
- `scripts/check-upstream-drift.mjs` — non-blocking report of how far each pinned version trails upstream latest.
- `scripts/lint-version-pinning.js` — flags unpinned `pip install` commands.

## Tests

`tests/smoke.mjs` does Node-level structure/syntax checks and, when Playwright is installed, boots the course, renders all lessons, runs sampled quizzes end-to-end, and starts every animation. `tests/a11y.mjs` runs axe-core across page states. `tests/simulators.mjs` unit-tests the pure Policy Lab verdict functions (`regoVerdict`, `cedarVerdict`, `fgaCheck`, default-deny rules) to catch lesson↔simulator drift. Local validation per `README.md`: `node --check *.js && node scripts/validate-lessons.mjs && node tests/smoke.mjs`.

See [CI and Deploy](ci-and-deploy.md), [Content Model](../concepts/content-model.md), and [Version Freshness](../concepts/version-freshness.md).

Last updated: 2027-01-01 | Sources: scripts/extract-lessons.mjs, scripts/validate-lessons.mjs, scripts/check-concept-coverage.mjs, scripts/build-concepts.mjs, scripts/check-rego-snippets.mjs, scripts/decision-diff.mjs, tests/simulators.mjs, tests/smoke.mjs, README.md
