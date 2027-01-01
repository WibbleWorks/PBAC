# Raw Source Index — 2027-01-01 Bootstrap

Immutable record of the repository files consulted when compiling this wiki. Do not edit after creation; add a new raw file instead.

- **Source commit:** `297e8e344ffb4494b9e500c0ac32b91b55ac23be`

## Files consulted

- `README.md` — course overview, 32-lesson path, feature list, file structure, reviewed sources, Dec 2026 re-verification summary.
- `docs/CONTENT_MODEL.md` — lesson shape, quiz banks/sampleSize/types, animation list, helpers, JSON mirror, add-a-lesson steps.
- `docs/CONCEPTS.md` — generated concept registry (32 lessons, 168 concepts, 267 bank questions).
- `docs/COUNCIL_REVIEW.md` — Sept 2026 council sign-off record, amendments A1–A20, framework fidelity checks.
- `docs/REVIEW-2026-12.md` — Dec 2026 critical review findings on currency, scope gaps, delivery layer, new modules.
- `docs/VERIFY-2026-12.md` — primary-source verification sweep for Gatekeeper, Conftest, OPA/Regal, filtering, OpenFGA advisories, Cedar, MCP auth, OWASP, vendors.
- `docs/lesson.schema.json` — lesson/quiz/question schema and constraints.
- `docs/plans/2026-12-27-pbac-phase3.md` — Phase 3 plan covering question variety, experience layer, concept registry, Rego checks, decision-diff.
- `course-data.js` — `COURSE_DATA` foundations metadata and lesson structure.
- `practical-examples.js` — helpers `createCodeBlock`/`renderPolicyLab`, `POLICY_GUIDES`, lessons 6–32 source.
- `versions.js` — `PBAC_VERSIONS` pins and lastVerified metadata.
- `pbac-animations.js` — Policy Lab animation cases and verdict helpers.
- `quiz-system.js` — sampling, question types, scoring, attempts storage, missed review.
- `main.js` — storage keys, placement/paths, search, glossary, notes, theme, certificate, PWA registration hooks.
- `sw.js` — service worker cache name, asset list, network-first strategy.
- `manifest.webmanifest` — PWA manifest metadata.
- `index.html` — shell and script load order.
- `.github/workflows/ci.yml` — CI job definitions, gates, and GitHub Pages deploy.
- `scripts/*.mjs`, `scripts/*.js` — script headers and usage notes.
- `tests/smoke.mjs`, `tests/a11y.mjs`, `tests/simulators.mjs` — test headers and checks.
