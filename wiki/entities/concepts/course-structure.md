# Course Structure

The Policy-Based Access Control Course is a static browser course built on the same shell pattern as the sibling GenAI and Quantum courses: an `index.html` page, shared CSS, `quiz-system.js`, a canvas `pbac-animations.js` ("Policy Lab"), and a course controller (`main.js`) with PBAC-specific storage keys. There is no build step; serve the directory over HTTP (`python3 -m http.server 8765`) and open `index.html`. Optional Supabase sync is provided by the same `auth.js` pattern.

The curriculum is 32 sequentially numbered lessons across five levels:

- **Level 1 — Foundations (1–5):** why authorization fails (AuthN vs AuthZ, BOLA, fail-closed), RBAC/ABAC/PBAC/ReBAC compared, PEP/PDP/PIP/PAP decision anatomy, default-deny and testing, the business case.
- **Level 2 — Policy Languages (6–10):** Rego foundations and API authorization, Cedar foundations, OpenFGA foundations, XACML/ALFA.
- **Level 3 — Platforms in Production (11–22):** OPA in production and data filtering, Cedar in production, OpenFGA in production, Kubernetes authorization end-to-end, Conftest CI gates, AWS cloud IAM, GCP/Azure IAM and the PBAC gap, Immuta, PlainID, and data-platform-native authorization for warehouses, lakes, BigQuery, and BI.
- **Level 4 — Architecture and Operations (23–28):** enforcement architecture, workload/non-human identity (SPIFFE/SPIRE, token exchange, confused deputy), testing and verification, adversarial authorization testing, RBAC-to-PBAC migration, and elevated/exceptional access.
- **Level 5 — Frontier and Capstones (29–32):** authorizing AI agents, authorizing retrieval/RAG and vector stores, and two build-and-defend capstones (Secure an API Estate; Govern the Data Plane) with analytic rubrics.

The live data reports 32 lessons, 168 concepts, and 267 banked quiz questions (`docs/CONCEPTS.md`). Learner surfaces include adaptive quizzes, the Policy Lab sidebar panel, a glossary modal, per-lesson notes, cross-lesson search, light/dark theme toggle, keyboard shortcuts, client-side PNG certificate, print stylesheet, and offline PWA support. Two capstones use 480-minute milestone-based estimates per `docs/CONTENT_MODEL.md`.

See [Content Model](content-model.md), [Assessment and Review](assessment-and-review.md), and [Progress and PWA](progress-and-pwa.md).

Last updated: 2027-01-01 | Sources: README.md, docs/CONTENT_MODEL.md, docs/CONCEPTS.md, index.html, main.js
