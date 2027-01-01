# PBAC Course — Wiki Index

The **Policy-Based Access Control Course** is a static, no-build-step browser course that teaches externalized, testable authorization: foundations and decision anatomy, policy languages (Rego/OPA, Cedar, OpenFGA, XACML/ALFA), production platforms (OPA/Cedar/OpenFGA, Kubernetes admission, Conftest CI gates, AWS/GCP/Azure IAM, Immuta, PlainID, warehouse/lake/BI-native policies), enforcement architecture, workload identity, testing, adversarial testing, RBAC-to-PBAC migration, elevated access, and AI-agent/RAG authorization. It ships 32 lessons across 5 levels in JSON-mirrored inline-JS authoring, 267 quiz questions in banks (5 sampled per attempt), 168 tracked concepts, a 9-visualizer canvas Policy Lab, glossary/notes/theme/certificate/print, offline PWA support, and two capstones. Version pins live in `versions.js` and are freshness-gated in CI.

## Concepts

| Entity | Description |
|---|---|
| [Course Structure](entities/concepts/course-structure.md) | The 5-level, 32-lesson curriculum, two capstones, and learner-facing surfaces |
| [Content Model](entities/concepts/content-model.md) | Inline-JS source of truth, JSON mirror, lesson/quiz/animation schema, concept registry |
| [Assessment and Review](entities/concepts/assessment-and-review.md) | Quiz banks and sampling, question types, missed-question review, certificate, study aids |
| [Policy Lab](entities/concepts/policy-lab.md) | The 9 canvas visualizers, simulator verdict parity tests, and scenario copying |
| [Version Freshness](entities/concepts/version-freshness.md) | `versions.js` pins, freshness gate, upstream drift report, Rego compilation and decision-diff |
| [Progress and PWA](entities/concepts/progress-and-pwa.md) | localStorage/export/Supabase progress and the service-worker offline cache |

## Tools

| Entity | Description |
|---|---|
| [Validation Tooling](entities/tools/validation-tooling.md) | Scripts for schema validation, JSON mirror extraction, concept coverage, freshness, Rego checks |
| [CI and Deploy](entities/tools/ci-and-deploy.md) | GitHub Actions quality gates and GitHub Pages deployment |

## People

| Entity | Description |
|---|---|
| — | No dedicated people entity pages yet. |

## Open questions / gaps

- Visualizer count conflict: `README.md` status and `pbac-animations.js` have 9 Policy Lab types (including `policy-gym`), but `README.md` Features/file-tree and `docs/CONTENT_MODEL.md` still list 8 (logged in `wiki/contradiction_log.md`).
- `docs/CONTENT_MODEL.md` still says `practical-examples.js` holds Lessons 6–26 and mirrors "currently 1..32" elsewhere; the file now holds lessons through 32 (logged).
- `docs/CONTENT_MODEL.md` says the shell is unchanged except branding, while `main.js` carries PBAC-branded storage keys and PBAC-specific UI; the statement is informal rather than exact.
- The README calls the missed-question queue "spaced-repetition"; implementation derives a cross-lesson missed queue from the attempt log rather than scheduling SM-2 intervals — worth clarifying in docs.
- Capstone timing/content is documented in lesson JSON and `docs/CONTENT_MODEL.md` (480 min across milestones); no standalone capstone folder exists here.

Last updated: 2027-01-01 | Sources: README.md, docs/CONTENT_MODEL.md, docs/CONCEPTS.md, docs/VERIFY-2026-12.md, pbac-animations.js, versions.js, sw.js
