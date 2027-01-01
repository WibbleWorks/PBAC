# Policy Lab

The Policy Lab is the course's canvas-based interactive visualizer panel, implemented in `pbac-animations.js` on the shared `window.animations` interface (`startAnimation(type, data)`, `stopAnimation()`, `resetAnimation()`, `drawFrame()`). Each lesson's `animation` object selects a type, and controls render below the canvas.

The module implements nine visualizer types:

- `policy-flow` — seven-step PEP→PDP→PIP decision stepper
- `rbac-abac-compare` — the same request evaluated under RBAC/ABAC/PBAC/ReBAC
- `default-deny-sim` — scenario verdicts with a toggleable default-deny rule
- `rego-playground` — Rego team/tenant rule simulator with copyable scenario JSON
- `cedar-sim` — Cedar permit/forbid interaction simulator
- `openfga-graph` — `check()` path-finding scenarios with tuples/check JSON
- `data-masking-sim` — Immuta-style masking per role
- `auth-patterns` — sidecar vs gateway vs middleware enforcement patterns
- `policy-gym` — broken-policy exercises

For the Rego, Cedar, and OpenFGA simulators, the displayed scenario can be copied as JSON for use with `opa eval` or `fga`. To keep lesson code and simulator behaviour from drifting, the verdict logic is exposed as pure functions (`regoVerdict`, `cedarVerdict`, `fgaCheck`, and related helpers) and asserted against lesson scenarios by `tests/simulators.mjs`; a mismatch fails CI.

⚠️ CONFLICT: `README.md` status and `pbac-animations.js` list **9** visualizers including `policy-gym`, while `README.md` Features/file tree and `docs/CONTENT_MODEL.md` list **8** types (omitting `policy-gym`). See `wiki/contradiction_log.md`.

See [Course Structure](course-structure.md), [Content Model](content-model.md), and [Validation Tooling](../tools/validation-tooling.md).

Last updated: 2027-01-01 | Sources: pbac-animations.js, docs/CONTENT_MODEL.md, README.md, tests/simulators.mjs
