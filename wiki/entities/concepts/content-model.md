# Content Model

The PBAC course keeps lessons inline in JavaScript as the runtime source of truth and mirrors them to JSON for audits and CI drift checks. This differs from the GenAI course's JSON-only pipeline: the runtime cannot `fetch()` lesson data under `file://` (ground rule GR-5), so `course-data.js` holds Level 1–5 foundations and `practical-examples.js` holds the remaining lessons, with platform install strings built from `versions.js`.

## Lesson shape

A lesson object contains `id`, `title`, `subtitle`, `level` (`beginner|intermediate|advanced|expert|research`), sequential `number` (1..N), `estimatedTime`, `difficulty` (1–5), `prerequisites`, optional `unlocked`, HTML `content`, `concepts`, `quiz`, and `animation`. The schema is `docs/lesson.schema.json` with `additionalProperties: false`. Freshness metadata is course-wide in `versions.js` rather than per-lesson.

## Quiz rules

Each quiz holds a bank of 8 or more questions (8–11 per lesson in practice) with exactly four options each and `sampleSize: 5` sampled per attempt so `passingScore: 60` stays on the achievable 0/20/40/60/80/100 ladder. Question types are `multiple-choice` (one correct), `multi-select` (2–3 correct, all-or-nothing), and `ordering` (authored order is correct, shuffled at render, exact order required). Every question needs an `explanation` and a `concept` tag from the lesson's `concepts`; every concept must be tagged by at least one question, enforced in both directions by CI.

## Helpers and mirror

`practical-examples.js` defines `createCodeBlock(code, language, caption)` (copy button plus `# Last verified: YYYY-MM` stamps), `renderPolicyLab(hint)`, and `POLICY_GUIDES` built from `PBAC_VERSIONS`. Every lesson is extracted to `lessons/<level>/<id>.json` by `scripts/extract-lessons.mjs`; `scripts/validate-lessons.mjs` validates the JSON and checks field-for-field equality with the JS source, and CI fails on drift. `docs/CONCEPTS.md` is a generated registry of concept ownership and question tags.

⚠️ CONFLICT: `docs/CONTENT_MODEL.md` describes `practical-examples.js` as holding Lessons 6–26, while the course now has 32 lessons (1–32) and the file covers lessons through 32.

See [Course Structure](course-structure.md), [Assessment and Review](assessment-and-review.md), and [Validation Tooling](../tools/validation-tooling.md).

Last updated: 2027-01-01 | Sources: docs/CONTENT_MODEL.md, docs/lesson.schema.json, docs/CONCEPTS.md, course-data.js, practical-examples.js, scripts/extract-lessons.mjs
