# Policy-Based Access Control Course

**Project knowledge wiki:** [`wiki/index.md`](wiki/index.md) — compiled architecture and domain context.

An interactive, browser-based PBAC course covering authorization foundations, OPA/Rego, Cedar, OpenFGA, XACML/ALFA, cloud IAM (AWS/GCP/Azure), Immuta, PlainID, K8s authorization, CI policy gates, data filtering, enforcement architecture, and two build-and-defend capstones. Same framework as the GenAI and Quantum courses (static shell + adaptive quizzes + canvas Policy Lab); 32 lessons; 267-question bank (8–11 per lesson, 5 sampled per attempt); 2 capstone projects with rubrics.

> **Status:** 32 lessons across 5 levels, 267 quiz questions in banks (8–11 per lesson, 5 sampled per attempt, shuffled with review mode + spaced-repetition missed-question queue; multiple-choice, multi-select and ordering question types), 2 capstones with rubrics, 9 Policy Lab visualizers (including a broken-policy gym), glossary, notes, theme toggle, certificate, print/offline PWA. Every vendor example critically reviewed against official docs (Sept 2026; currency re-verified Dec 2026 — see `docs/VERIFY-2026-12.md`) plus real-world GitHub repos. Version pins live in `versions.js` (single source of truth) and are freshness-gated in CI.

## Course Overview

### Learning Path

**Level 1: Foundations** (Beginner)
1. Why Authorization Fails (AuthN vs AuthZ, BOLA, fail-closed)
2. RBAC vs ABAC vs PBAC vs ReBAC
3. Anatomy of a Policy Decision (PEP/PDP/PIP/PAP)
4. Default-Deny and Testing
5. The Business Case for PBAC

**Level 2: Policy Languages** (Intermediate)
6. Rego Foundations (package/input/data, default-deny)
7. Rego for API Authorization (teams, tenants, JWT boundary)
8. Cedar Foundations (permit/forbid, when/unless)
9. OpenFGA Foundations (tuples, DSL, check)
10. XACML and ALFA (targets, combining algorithms, obligations)

**Level 3: Platforms in Production** (Advanced)
11. OPA in Production (bundles, data injection, decision API)
12. OPA Data Filtering (partial evaluation to SQL)
13. Cedar in Production (schemas, templates, Verified Permissions)
14. OpenFGA in Production (model API, contextual tuples, list-objects)
15. Kubernetes Authorization End-to-End (RBAC, PSA, VAP/Kyverno/Gatekeeper choice)
16. Policy in CI with Conftest (deny rules, exceptions, shift-left)
17. Cloud IAM I: AWS Authorization (policy types, evaluation logic, tag ABAC, Access Analyzer)
18. Cloud IAM II: GCP/Azure & the PBAC Gap (roles + CEL conditions, hybrid pattern)
19. Immuta Data Policies (subscription vs data, masking, guardrails)
20. PlainID Enterprise Policies (WHO/WHAT/WHEN, PDP APIs)
21. Data-Platform Native Authorization I: Warehouse Engines (Snowflake, Unity Catalog, Postgres RLS)
22. Data-Platform Native Authorization II: Lake, BigQuery & BI (Lake Formation, policy tags, authorized views/datasets, BI RLS)

**Level 4: Architecture & Operations** (Expert)
23. Enforcement Architecture (sidecar/gateway/middleware)
24. Workload & Non-Human Identity (SPIFFE/SPIRE, workload federation, token exchange, confused deputy)
25. Testing and Verification (suites, diffs, CI gates)
26. Adversarial Authorization Testing (BOLA hunting, authZ matrices, revocation, fail-open probes)
27. Migrating RBAC to PBAC (strangler pattern)
28. Elevated & Exceptional Access (JIT, approvals, break-glass, SoD, obligations)

**Level 5: Frontier & Capstones** (Research)
29. Authorizing AI Agents (3-gate pattern, MCP spec authZ, OWASP agentic taxonomy)
30. Authorizing Retrieval: RAG & Vector Stores (pre-retrieval filtering, chunk ACLs, pgvector RLS)
31. Capstone: Secure an API Estate (with rubric)
32. Capstone: Govern the Data Plane (with rubric)

## Features

- **Adaptive Quizzes**: 5 questions per lesson, 60% pass threshold, shuffled order, end-of-quiz Review mode.
- **Policy Lab**: 8 canvas visualizers — decision stepper, model comparison, default-deny sim, Rego/Cedar/OpenFGA simulators, masking sim, pattern board.
- **Critically reviewed examples**: each code sample stamped with source + verification date (OPA/Cedar/OpenFGA/Immuta/PlainID docs, rest-rego, OPA+Keycloak, Envoy+OPA repos).
- **Progress**: localStorage + export/import + optional Supabase sync (same `auth.js` as GenAI course).

## File Structure

```
PBAC/
├── index.html              # Course shell (PBAC branding)
├── styles.css              # Theme (shared with GenAI course)
├── pbac-animations.js      # 8 Policy Lab visualizers
├── quiz-system.js          # Adaptive quiz with shuffle + review mode
├── course-data.js          # Foundations lessons (1-5)
├── practical-examples.js   # Languages, platforms, architecture, capstones (6-24)
├── main.js                 # Course controller (PBAC-branded storage keys)
├── auth.js                 # Optional Supabase sync
├── docs/                   # CONTENT_MODEL.md + lesson.schema.json + COUNCIL_REVIEW.md
├── lessons/                # JSON mirror of all 32 lessons (extracted, schema-validated, drift-checked in CI)
├── scripts/                # validate-lessons (+JSON mirror), extract-lessons, check-concept-coverage, lint-version-pinning
└── tests/                  # smoke.mjs + a11y.mjs
```

## Getting Started

1. Serve over HTTP (lesson partials aside, everything is static): `python3 -m http.server 8765` then open `http://localhost:8765/index.html`.
2. Navigate via the sidebar (☰ on mobile), run Policy Lab scenarios, take each knowledge check (60% to advance).
3. Validate changes: `node --check *.js && node scripts/validate-lessons.mjs && node tests/smoke.mjs`.

## Sources reviewed (Sept 2026; currency re-verified Dec 2026)

OPA docs (openpolicyagent.org) · Cedar docs (cedarpolicy.com) · OpenFGA docs (openfga.dev) · Immuta docs 2026.1 · PlainID docs · GitHub: AB-Lindex/rest-rego, mouton0815/authorization-with-open-policy-agent, saonam/opa-rbac, dSofikitis/zerotrust-gatekeeper, Envoy+OPA payments gateway write-up, OPA+Keycloak one-sheet, Hoop.dev JWT+OPA guide, purnima-jain/opa-access-control-rest-api.

Dec 2026 re-verification (full record: `docs/VERIFY-2026-12.md`): OPA 1.23.x + Regal + agent-tool-calling docs · OpenFGA v1.23.1 + 2026 advisory record · Cedar 4.16 (cargo-only; the npm package never existed) · Gatekeeper 3.24 / Conftest 0.71 (both active) · MCP authorization spec 2026-07-28 · OWASP LLM Top 10 2026 + Agentic Top 10 (ASI01–ASI10) · vendor landscape consolidation (Warrant→WorkOS FGA; Styra DAS and Aserto SaaS wound down).
