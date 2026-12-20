# PBAC Review-Remediation Implementation Plan

> **Execution note:** This plan implements `docs/REVIEW-2026-12.md`. Tasks are ordered and dependency-tagged. Follow the ground rules (GR-1…GR-7) on every task — especially the gate sequence and the JSON-mirror re-extraction. Items marked **[verify]** in the review MUST be confirmed against current primary sources (Task 1) before the dependent content edit; do not edit from memory.

**Goal:** Close the three systemic weaknesses the Dec 2026 review found — (1) currency rot, (2) scope gaps where learners live, (3) a delivery layer a generation behind the content — in three phases: P0 currency remediation, P1 landscape completeness + experience wins, P2 remaining modules + artifacts.

**Architecture:** Static-course edits only — no framework rewrite. Existing shell (`index.html` + `styles.css` + `quiz-system.js` + `main.js` + `pbac-animations.js`), curriculum files (`course-data.js` L1–5, `practical-examples.js` L6–24), Node validation scripts, and the `lessons/` JSON mirror all stay. New shared data goes in inline-JS files loaded via `<script>` (GR-5). New lessons follow `docs/lesson.schema.json` + `docs/CONTENT_MODEL.md` exactly.

**Tech Stack:** Vanilla JS course shell (`COURSE_DATA`), Node validation scripts, JSON Schema lessons, canvas Policy Lab, Playwright/axe-core a11y + smoke tests, GitHub Actions CI + Pages.

**Source of truth:** `docs/REVIEW-2026-12.md` (findings §2 currency, §3 modules, §4 lesson edits, §5 experience, §6 roadmap). Keep this plan's checkboxes in sync with the review's priority table.

---

## Ground rules (apply to every task)

- **GR-1 — Gate sequence.** Every content/script edit ends with, at minimum:
  ```bash
  node --check course-data.js && node --check practical-examples.js   # + any edited .js
  node scripts/extract-lessons.mjs                                    # refresh lessons/ mirror
  node scripts/validate-lessons.mjs                                   # schema + semantic + mirror drift
  node scripts/check-concept-coverage.mjs                             # contiguity, prereqs, concept coverage
  node scripts/lint-version-pinning.js                                # version pins
  node tests/smoke.mjs                                                # static (+ browser if Playwright present)
  ```
  Add `node tests/a11y.mjs` (with a local server) whenever HTML/DOM/canvas/quiz UI changes. A task is not done until these are green **together**.
- **GR-2 — Content-model invariants** (enforced by `lesson.schema.json` + `check-concept-coverage.mjs`): `number` contiguous `1..N` no gaps; quiz bank **≥ 8** questions; `sampleSize: 5`; `passingScore: 60`; **exactly 4 options, exactly 1** `isCorrect`; every question has `explanation`, `difficulty` (1–3), and a `concept` tag drawn from the lesson's `concepts[]`; **every** concept tagged by ≥ 1 question and **every** tag present in `concepts[]`; `animation.type` ∈ the schema enum; `additionalProperties: false` (no stray fields).
- **GR-3 — [verify] protocol.** Research items flagged **[verify]** are resolved in Task 1 into `docs/VERIFY-2026-12.md` (fact + source URL + date) before the dependent edit lands.
- **GR-4 — Renumbering.** Inserting a lesson anywhere requires renumbering every subsequent `number` to keep `1..N` contiguous (prereqs are **ids**, so they are unaffected). Update all human-readable counts in the same commit: `README.md` (Status + overview), `practical-examples.js` trailing `console.log` block, `index.html` script comment, `docs/CONTENT_MODEL.md` ("currently 1..24"), `docs/lesson.schema.json` `number` description ("1..24"). `check-concept-coverage.mjs` fails on gaps — that is the safety net.
- **GR-5 — Browser / `file://` constraint.** The runtime loader reads inline JS; **do not** introduce `fetch()` for lesson/quiz data (it breaks `file://`). New shared data (e.g. versions) lives in a `.js` file loaded via `<script>` before its consumer.
- **GR-6 — Pins & stamps.** Every code sample keeps a `# Last verified: YYYY-MM` stamp naming its source. After Task 3, version pins are sourced from `versions.js` (single source of truth), never hand-copied into prose.
- **GR-7 — Secure-default posture.** Never teach a fail-open pattern as valid (council invariant). New content must preserve the course's deny-by-default, deny-on-timeout, deny-on-unknown posture.

---

## Phase 1 — P0 currency remediation

*No lesson count changes; no renumbering. Pure edits to existing lessons + new tooling. Target: restore the "critically reviewed against current docs" promise to true. ~1 week of content work.*

### Task 1: Verification sweep → `docs/VERIFY-2026-12.md`

**Files:**
- Create: `docs/VERIFY-2026-12.md`
- Reference: `docs/REVIEW-2026-12.md` §2 (all **[verify]** items) + Appendix

**Step 1: Confirm the open questions (primary sources, record URL + date per fact)**
- Gatekeeper: current release + maintenance posture (is it safe to recommend for *new* estates?).
- Conftest: current org/maintenance cadence; does OPA docs now prefer `opa test`/`opa eval` + Regal for CI?
- OPA Compile API: does the Enterprise-vs-OSS `maskRule`/SQL split still hold at OPA 1.22? Is there a documented OSS filtering reference (`/docs/filtering/fragment`)? Is **UCAST** a supported target?
- OpenFGA: latest version; exact affected ranges + fixed versions for GHSA-g4v5-6f5p-m38j, GHSA-mgh9-4mwp-fg55, CVE-2026-33729, CVE-2026-41131, CVE-2026-34972; status of Dynamic Conditions (CEL-on-tuples).
- Cedar: 4.16 exact cargo/npm package version; AVP Cedar 4.5 + multiple-namespaces details.
- MCP: 2026-07-28 authorization specifics (OAuth 2.1 + PKCE, RFC 8707/9207/9728, audience-binding MUST, no passthrough).
- OWASP: LLM Top 10 2026 positions (LLM03 Excessive Agency); Agentic Top 10 (ASI01–ASI10) items; Agent Control Standard.
- Landscape: confirm WorkOS FGA (Warrant acquisition), and current status of Styra DAS / Aserto / Ory Keto / Oso / Cerbos / AuthZed / Auth0 FGA / Permit.io before listing them.

**Step 2: Write `docs/VERIFY-2026-12.md`** — one section per item: `Fact · Source URL · Accessed date · Confidence`. Mark anything unresolved as `OPEN` with a fallback framing for the dependent task.

**Step 3: Verify**
- Run: `test -f docs/VERIFY-2026-12.md && grep -c "Source" docs/VERIFY-2026-12.md`
- Expected: file exists, every [verify] item has a source line.

**Step 4: Commit**
```bash
git add docs/VERIFY-2026-12.md
git commit -m "docs: verification sweep for Dec 2026 review (pre-remediation facts)"
```

**Depends on:** nothing (gates Tasks 2–5, 7–9).

---

### Task 2: L5 landscape — Warrant → WorkOS FGA + 2026 market refresh + compliance dates

**Files:**
- Modify: `course-data.js` (L5 `pbac_business_case` content: "Platform Landscape" list + compliance paragraph)
- Test: `node scripts/validate-lessons.mjs && node scripts/check-concept-coverage.mjs`
- Reference: `docs/REVIEW-2026-12.md` §2.1, §2.8; `docs/VERIFY-2026-12.md` (landscape + AI Act)

**Step 1: Show the gap**
- Run: `grep -n "Warrant" course-data.js`
- Expected: hits the stale "Warrant: Zanzibar-style managed API …" landscape bullet (and any quiz reference).

**Step 2: Minimal implementation**
- Replace the **Warrant** bullet with **WorkOS FGA** (note the 2024 acquisition; keep the lock-in/bill/exit framing the course promises).
- Refresh the "also in the market" list to the 2026 set confirmed in VERIFY (add Cerbos, AuthZed/SpiceDB, Auth0 FGA, Permit.io, Oso; keep Styra DAS / Aserto / Ory Keto only if VERIFY confirms they remain credible picks — otherwise relegate to a "legacy/consolidated" note).
- Update the compliance paragraph: EU AI Act Annex III high-risk obligations **in force since 2026-08-02** (deployer duties: human oversight Art. 14, logging Art. 12, cybersecurity Art. 15) — keep the "supports, but does not satisfy" framing. Add ISO/IEC 42001 as the AI-management-systems hook (cross-ref L22).
- If any L5 quiz question references Warrant, update its text + explanation (keep concept tags; keep 4/1, bank ≥ 8).

**Step 3: Run test + verify**
- Run: GR-1 gate sequence + `grep -n "Warrant" course-data.js` (expect: only historical/acquisition context, never a standalone option).
- Expected: gates green; mirror refreshed.

**Step 4: Commit**
```bash
git add course-data.js lessons/beginner/pbac_business_case.json
git commit -m "fix(L5): Warrant->WorkOS FGA, refresh 2026 landscape, EU AI Act dates"
```

**Depends on:** Task 1.

---

### Task 3: `versions.js` single source + pin refresh + freshness checker + CI job

**Files:**
- Create: `versions.js`, `scripts/check-freshness.mjs`, (optional) `scripts/check-upstream-drift.mjs`
- Modify: `index.html` (add `<script src="versions.js">` before `practical-examples.js`), `practical-examples.js` (`POLICY_GUIDES` reads `PBAC_VERSIONS`), `.github/workflows/ci.yml` (add freshness job), `scripts/lint-version-pinning.js` (scan `versions.js` too)
- Reference: `docs/REVIEW-2026-12.md` §2.2, §5.1; GR-5, GR-6

**Step 1: Show the gap**
- Run: `grep -n "v1.8.0\|v1.9.0\|4.11.2" practical-examples.js`
- Expected: stale inline pins (OPA v1.8.0, OpenFGA v1.9.0, cedar-cli 4.11.2).

**Step 2: Minimal implementation**
- Create `versions.js` (browser-safe inline module + `module.exports` guard):
  ```js
  const PBAC_VERSIONS = {
      opa: "1.22.3",          // per VERIFY
      openfga: "1.21.0",      // per VERIFY (must clear 2026 advisories)
      cedarCli: "<cargo/npm version per VERIFY>",
      gatekeeper: "<per VERIFY>",
      lastVerified: "2026-12"
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = PBAC_VERSIONS;
  ```
- `index.html`: load `versions.js` before `practical-examples.js`.
- `practical-examples.js`: build `POLICY_GUIDES` install/verify strings from `PBAC_VERSIONS` (template literals), removing hard-coded versions from prose where feasible.
- `scripts/check-freshness.mjs`: load `versions.js`; **warn** if `lastVerified` > 6 months old, **fail** if > 9 months (exit 1). No network. Print a per-pin age table.
- `scripts/check-upstream-drift.mjs` (optional, network, **non-blocking**): query GitHub releases for OPA/OpenFGA/Cedar/Gatekeeper; report pins N-minors behind as a CI comment/warning, `continue-on-error`.
- `ci.yml`: add a `freshness` job running `check-freshness.mjs` (blocking at the 9-month threshold) and optionally `check-upstream-drift.mjs` (non-blocking).
- `lint-version-pinning.js`: extend FILE list to include `versions.js`.

**Step 3: Run test + verify**
- Run: `node --check versions.js && node scripts/check-freshness.mjs && node scripts/lint-version-pinning.js` + GR-1 gates.
- Expected: freshness clean (2026-12), pinning clean, all gates green.

**Step 4: Commit**
```bash
git add versions.js index.html practical-examples.js scripts/ .github/workflows/ci.yml lessons/
git commit -m "feat: versions.js single source, refresh pins, add freshness CI gate"
```

**Depends on:** Task 1 (pins + Cedar/OpenFGA versions come from VERIFY).

---

### Task 4: OpenFGA advisories + engine-upgrade decision-diff (L14, L20, L4 cross-link)

**Files:**
- Modify: `practical-examples.js` (L14 `openfga_production`, L20 `testing_verification`, L4 `default_deny` cross-ref)
- Reference: `docs/REVIEW-2026-12.md` §2.3; `docs/VERIFY-2026-12.md` (advisory ranges)

**Step 1: Show the gap**
- Run: `grep -n "advisory\|CVE\|engine upgrade\|decision-diff" practical-examples.js`
- Expected: no engine-bug/patching coverage (the course teaches policy + outage fail-closed, not engine-impl fail-open).

**Step 2: Minimal implementation**
- **L14:** add an "Engines fail open too" section — subscribe to engine security advisories (OPA/Cedar/OpenFGA/Gatekeeper) as part of the PAP/ops loop; name **cache-key/collision bugs** as a failure mode (cite the 2026 OpenFGA CVEs from VERIFY, with affected/fixed ranges); require **decision-corpus replay on engine version bumps** (upgrade gate), not just policy changes. Keep the OpenFGA pin reference pointing at `PBAC_VERSIONS`.
- **L20:** extend the CI-gate pattern to include an **engine-upgrade decision-diff** step (replay the decision corpus on the new engine version; flip-justification required).
- **L4:** one-line cross-link from "Reasons, not just booleans" to the new "verify the engine, not just the policy" idea.
- Add/retag concepts if new mastery claims are introduced (e.g. `Engine Advisory Hygiene`, `Upgrade Decision-Diff`) — every new concept must be tagged by ≥ 1 question (GR-2). If a question is added, keep bank ≥ 8 / 4-option / 1-correct.

**Step 3: Run test + verify**
- Run: GR-1 gate sequence.
- Expected: green; concept coverage clean (no untested/mistagged concepts).

**Step 4: Commit**
```bash
git add practical-examples.js lessons/
git commit -m "docs(L14/L20/L4): engine advisories + upgrade decision-diff (OpenFGA CVEs)"
```

**Depends on:** Tasks 1, 3.

---

### Task 5: L22 — MCP / OAuth 2.1 / OWASP-agentic update

**Files:**
- Modify: `practical-examples.js` (L22 `ai_agents_authz` content + quiz if concepts grow)
- Reference: `docs/REVIEW-2026-12.md` §2.4; `docs/VERIFY-2026-12.md` (MCP + OWASP facts)

**Step 1: Show the gap**
- Run: `grep -n "audience\|RFC 8707\|OAuth 2.1\|ASI0\|Excessive Agency\|AgentCore\|Entra Agent" practical-examples.js`
- Expected: L22 mentions MCP only in passing; no spec-level authorization, no OWASP-agentic taxonomy, no agent-identity platforms.

**Step 2: Minimal implementation (in-place update; the full split into module M3 is Phase 3)**
- Add a **spec-level MCP authorization** block: OAuth 2.1 + PKCE mandatory; RFC 8707 `resource` on auth + token requests; RFC 9207 `iss`; RFC 9728 Protected Resource Metadata; **audience binding is a MUST** ("a valid token is not authorization"); **no token passthrough**; per-tool allowlists + **rug-pull defense** (hash tool descriptions, re-prompt on change); HITL for destructive actions. Frame it as the PBAC lesson (token proves identity, resource decides) applied to the agent stack.
- Map the existing three gates to **OWASP ASI01–ASI10** + **LLM03:2026 Excessive Agency** so learners get standard vocabulary; keep the existing "Enforcement Limits" box (composed-action leaks, TOCTOU, anonymization ≠ de-identification) — it now has taxonomy names.
- Add the **agent-identity operational layer**: AWS Bedrock AgentCore Identity (GA Oct 2025), Microsoft Entra Agent ID, Auth0/WorkOS FGA — as mechanisms, with the course's vendor-neutral stance (PlainID pattern remains one implementation).
- Add ISO/IEC 42001 hook. Keep concepts assessable: any new concept tag needs ≥ 1 question; if added, preserve bank ≥ 8 / 4/1 / sampleSize 5.

**Step 3: Run test + verify**
- Run: GR-1 gate sequence.
- Expected: green; concept coverage clean.

**Step 4: Commit**
```bash
git add practical-examples.js lessons/research/ai_agents_authz.json
git commit -m "docs(L22): MCP spec-level authZ, OWASP agentic taxonomy, agent identity platforms"
```

**Depends on:** Tasks 1, 3.

---

### Task 6: Phase 1 closeout — full gate sweep + status sync

**Files:**
- Modify: `README.md` (Status line if wording changed), `docs/REVIEW-2026-12.md` (mark P0 items remediated)
- Reference: this plan Phase 1

**Step 1: Run the complete gate suite together**
- Run: `node --check *.js && node scripts/extract-lessons.mjs && node scripts/validate-lessons.mjs && node scripts/check-concept-coverage.mjs && node scripts/lint-version-pinning.js && node scripts/check-freshness.mjs && node tests/smoke.mjs` (+ `node tests/a11y.mjs` with a server if UI touched).
- Expected: all green; `lessons/` mirror has zero drift.

**Step 2: Sync docs**
- Update `docs/REVIEW-2026-12.md` §6 priority table: tick P0 items (2.1, 2.2, 2.3, 2.4) as done, with commit refs.
- Update `README.md` Status line if the "24 lessons / Sept 2026" wording needs a currency note (count unchanged in Phase 1).

**Step 3: Commit**
```bash
git add README.md docs/REVIEW-2026-12.md
git commit -m "docs: Phase 1 (P0) closeout — gates green, review status synced"
```

**Depends on:** Tasks 1–5. **Phase 1 definition of done:** Warrant/landscape fixed, pins current + freshness-gated, OpenFGA advisory + upgrade-diff taught, L22 spec-level + OWASP-mapped, all gates green.

---

## Phase 2 — P1 landscape completeness + experience wins

*Mix of lesson edits, new tooling, and the first new module (M1, which adds lessons → renumbering). Target: close the most-cited gaps and land the highest-value UX upgrades.*

### Task 7: L20 — add Regal lint step (+ Conftest reframe per VERIFY)

**Files:** Modify `practical-examples.js` (L20 `testing_verification`). **Reference:** REVIEW §2.5; VERIFY (Conftest cadence).
**Steps:** (1) `grep -n "Regal\|regal" practical-examples.js` → expect none. (2) Add a **Regal** static-analysis step to the CI-gate pattern (`regal lint` → `opa test` → decision-diff → deny-gate); note the Regal language server/editor story; reframe Conftest per VERIFY (keep if still recommended, otherwise present `opa test`/`opa eval` + Regal as the default and Conftest as the K8s-manifest convenience). Keep concepts assessable. (3) GR-1 gates. (4) `git commit -m "docs(L20): add Regal lint gate; reframe Conftest per current status"`.
**Depends on:** Task 1.

### Task 8: L15 — restructure as K8s authorization end-to-end

**Files:** Modify `practical-examples.js` (L15 `k8s_gatekeeper`). **Reference:** REVIEW §2.6; VERIFY (Gatekeeper posture).
**Steps:** (1) `grep -n "ValidatingAdmissionPolicy\|Kyverno\|Pod Security\|SubjectAccessReview" practical-examples.js` → expect none. (2) Restructure: **K8s RBAC** (roles/rolebindings, aggregated ClusterRoles, `SubjectAccessReview`, `kubectl auth can-i`) → **Pod Security Admission** (built-in PSS replacement for removed PSP) → **admission decision table** (VAP/CEL vs Kyverno vs Gatekeeper: when each wins; VAP GA in K8s 1.30, zero-dependency default for simple rules; Gatekeeper for existing Rego investment — posture per VERIFY). Keep the existing Gatekeeper template/constraint/dry-run material as the Rego path. New concepts (e.g. `K8s RBAC`, `VAP vs Gatekeeper`) need ≥ 1 question each; bank ≥ 8. (3) GR-1 gates (+ a11y if DOM changed). (4) `git commit -m "docs(L15): K8s authZ end-to-end (RBAC/PSA/admission decision table)"`.
**Depends on:** Task 1.

### Task 9: L12 — compile-API re-verification (+ UCAST)

**Files:** Modify `practical-examples.js` (L12 `opa_data_filtering`). **Reference:** REVIEW §2.7; VERIFY (Enterprise/OSS split, UCAST).
**Steps:** (1) Re-read L12's Enterprise-vs-OSS `maskRule`/SQL-shape claim. (2) Per VERIFY, update the split (if OSS now documents filtering, correct the framing); add **UCAST** as a non-SQL compile target if confirmed; keep the tautology-alert + translator-review + freshness points. (3) GR-1 gates. (4) `git commit -m "docs(L12): re-verify compile API split; add UCAST target"`.
**Depends on:** Task 1. *(If VERIFY marks the split OPEN, keep current framing + add a "verify against your pinned OPA" note instead.)*

### Task 10: Experience — spaced-repetition review queue

**Files:** Modify `quiz-system.js` (+ `main.js` hook if needed). **Reference:** REVIEW §5.2; uses existing `attempts` analytics.
**Steps:** (1) `grep -n "attempts\|weakConcepts" quiz-system.js` → data is collected but never resurfaced. (2) Add a **"Review missed questions"** mode: sample previously-missed questions **across lessons** from the stored attempt records (per-question `{q, c}` outcomes already exist), re-render via the existing review renderer, mark recovered concepts. Wire a button on the results screen + sidebar entry. Keep no-PII + localStorage caps. (3) `node --check quiz-system.js && node tests/smoke.mjs` (+ a11y for the new UI state). (4) `git commit -m "feat(quiz): spaced-repetition review queue from attempt analytics"`.
**Depends on:** nothing (independent).

### Task 11: Experience — Policy Lab "copy scenario" + playground links

**Files:** Modify `pbac-animations.js` (+ `practical-examples.js` for link placement). **Reference:** REVIEW §5.3.
**Steps:** (1) Inspect simulator scenario objects. (2) Add a **"Copy scenario JSON"** button per simulator that dumps the exact input the canvas evaluates (bridges sim → `opa eval -i` / `fga` CLI); add **playground links** per language lesson (play.openpolicyagent.org — integrates Regal output; Cedar/AVP playground; OpenFGA playground; Cerbos playground), keeping the course's existing "playground ≠ prod" caveats. (3) `node --check pbac-animations.js` + GR-1 + a11y. (4) `git commit -m "feat(lab): copy-scenario JSON + official playground links"`.
**Depends on:** nothing (independent).

### Task 12: Experience — cross-lesson search

**Files:** Modify `main.js` (+ `index.html` for the search box). **Reference:** REVIEW §5.4.
**Steps:** (1) Build a client-side index at load (lesson title/subtitle/content-text/concepts). (2) Add a search box + result list that jumps to lessons; add **"jump to concept"** from quiz weak-concept tags to the owning lesson anchor. (3) `node --check main.js` + GR-1 + a11y (keyboard + focus). (4) `git commit -m "feat(nav): cross-lesson search + concept jump"`.
**Depends on:** nothing (independent).

### Task 13: M1 — cloud-native authorization module (2 lessons) + renumbering

**Files:**
- Modify: `practical-examples.js` (add 2 lessons), `index.html` (script comment), `README.md`, `docs/CONTENT_MODEL.md`, `docs/lesson.schema.json` (count strings)
- Create: `lessons/advanced/*.json` (via `extract-lessons.mjs`)
- Reference: REVIEW §3.1; GR-2, GR-4

**Step 1: Decide placement (curriculum call)**
- Recommended: **advanced** level (platforms in production), positioned as the cloud-native authorization baseline — before Immuta (L17) so cloud IAM precedes SaaS data governance. Alternative: early foundational slot. Record the decision here before editing.

**Step 2: Author the lessons** (full schema per GR-2)
- **M1a — AWS IAM:** identity vs resource policies vs SCPs vs permission boundaries vs **ABAC-via-tags**; IAM Access Analyzer unused-access findings (operationalizes L5 least-privilege); policy simulator.
- **M1b — GCP + Azure:** GCP primitive/predefined/custom roles + **CEL conditions** (ABAC at scale; same CEL as VAP — cross-ref L15); Azure RBAC + ABAC; synthesis "why cloud IAM is not PBAC" (no decision API, no tests-as-code, audit differences) + hybrid patterns (Cedar/OPA in front of cloud APIs).
- Each: `concepts[]`, **8-question bank** (4/1, explanations, difficulty 1–3, concept tags), `animation` from the existing enum (reuse `rbac-abac-compare` / `policy-flow`; a new visualizer requires schema + `pbac-animations.js` work — prefer reuse), honest `estimatedTime`, `prerequisites` by id.

**Step 3: Renumber + counts (GR-4)**
- Renumber all affected `number` fields to keep `1..N` contiguous; update count strings in README, `practical-examples.js` console.log, `index.html`, CONTENT_MODEL, schema description.

**Step 4: Run test + verify**
- Run: GR-1 gate sequence. `check-concept-coverage.mjs` must report contiguous numbering + all prereqs resolve + concept coverage clean.
- Expected: green with the new lesson count.

**Step 5: Commit**
```bash
git add practical-examples.js lessons/ index.html README.md docs/
git commit -m "feat(M1): cloud-native authorization module (AWS/GCP/Azure IAM) + renumber"
```

**Depends on:** Task 1 (for current cloud-IAM facts), Task 8 (CEL/VAP cross-ref). **This is the first lesson-count change (24 → 26).**

### Task 14: Phase 2 closeout

**Steps:** (1) Full gate suite together (GR-1 + a11y). (2) Sync `docs/REVIEW-2026-12.md` §6 (tick P1 items: Regal, L15, L12, M1, spaced-repetition, copy-scenario, search). (3) Update README Status (lesson count now 26). (4) `git commit -m "docs: Phase 2 (P1) closeout — gates green, review synced"`.
**Phase 2 definition of done:** L20/L15/L12 current; spaced repetition + copy-scenario + search shipped; M1 module live with contiguous numbering; all gates green.

---

## Phase 3 — P2 modules + artifacts (outline; expand before executing)

*Each item below becomes a full task (house format) in a dedicated plan when reached — mirror the `2026-09-19-pbac-phase2.md` record style. New modules add lessons → apply GR-4 renumbering per batch (prefer adding a module's lessons together, then one renumbering pass).*

- **P3.1 — M2 workload & non-human identity** (REVIEW §3.2): SPIFFE/SPIRE, IRSA / GKE / Azure workload identity federation, mTLS; service-to-service authZ (client credentials vs token exchange RFC 8693 vs impersonation); confused deputy; agent credential hygiene (token vaults, short-lived creds). 1–2 lessons. Prereq L7 + L19.
- **P3.2 — M3 MCP & agentic deep dive** (REVIEW §3.3): expand L22 into a 2-lesson module — spec-level MCP authZ (already seeded in Phase 1), agent identity platforms in depth, OWASP ASI01–ASI10 + LLM03:2026 mapping, **RAG/vector-store ACL patterns** (pre- vs post-retrieval filtering, chunk-level ACLs, IdP metadata sync, pgvector RLS), prompt injection as an authorization problem. Prereq L22 (+ migration). Renumber.
- **P3.3 — M4 data-platform native authorization** (REVIEW §3.4): Snowflake masking/row-access/dynamic-data-masking; Databricks Unity Catalog ACLs + **credential vending** (Delta Sharing); AWS Lake Formation; BigQuery column-level security + authorized datasets; Postgres RLS (promote capstone alternate track); BI-layer RLS; synthesis "native vs Immuta/PlainID layer". 2 lessons. Prereq L17 + L12.
- **P3.4 — M5 elevated & exceptional access** (REVIEW §3.5): JIT/PIM, approval workflows, dual-control break-glass, time-bound exceptions with auto-revoke, SoD as a policy constraint, XACML obligations operationalized (closes L10's open loop). 1 lesson. Prereq L10 + L21.
- **P3.5 — M6 adversarial authorization testing** (REVIEW §3.6): BOLA/IDOR hunting (authorized Burp/ZAP, forced browsing), authorization-matrix testing, decision fuzzing, **revocation-propagation testing** (cache staleness as attack surface — motivated by the OpenFGA CVEs), fail-open probing checklist (from L4). 1 lesson or major L20 expansion. Prereq L20.
- **P3.6 — Capstone tooling** (REVIEW §5.5): ship `scripts/decision-diff.mjs` as a taught artifact; pre-submission self-check mirroring rubric rows; optional mentor-review path (repo link scored against rubric). Add PCI DSS 4.0 req. 7 mapping to capstones.
- **P3.7 — Completion artifacts** (REVIEW §5.5): client-side certificate (canvas → PNG), per-lesson print/PDF export, PWA/offline service worker, theme toggle (course is dark-only), keyboard shortcuts + lesson-transition focus management.
- **P3.8 — Engineering hygiene** (REVIEW §5.6): unit-test simulator verdict functions in CI (lesson↔sim drift becomes a build failure); split `practical-examples.js` per level; `docs/CONCEPTS.md` registry; **external-hyperlink backfill** on every `Last verified` stamp (lessons currently have zero `href="http`); glossary panel + per-lesson TL;DR; scale the placement test to the new Foundations/module count.
- **P3.9 — Assessment format variety** (REVIEW §5.2): multi-select + ordering question types (schema `type` enum + `quiz-system.js` renderer), per-question timing for discrimination data (unlocks the deferred difficulty-calibration lint).

---

## Verification gates (summary)

| Gate | Command | Blocks on |
|---|---|---|
| Syntax | `node --check <file>.js` | any JS edit |
| Mirror | `node scripts/extract-lessons.mjs` then `validate-lessons.mjs` | any lesson content edit |
| Schema + semantic | `node scripts/validate-lessons.mjs` | malformed lesson/quiz |
| Coverage + numbering | `node scripts/check-concept-coverage.mjs` | concept gaps, number gaps, dangling prereqs |
| Pins | `node scripts/lint-version-pinning.js` | unpinned installs |
| Freshness | `node scripts/check-freshness.mjs` | stamps/pins > 9 months (warn > 6) |
| Smoke | `node tests/smoke.mjs` | runtime regressions |
| A11y | `node tests/a11y.mjs` (with server) | HTML/DOM/canvas/quiz UI changes |

**Whole-plan definition of done:** every P0/P1 review finding remediated or explicitly deferred with rationale; `lessons/` mirror zero-drift; all gates green together; README/CONTENT_MODEL/schema counts consistent with actual lesson count; `docs/REVIEW-2026-12.md` priority table synced.

---

## Deferred (deliberate)

- **Mass re-timing** of lessons — no completion-rate data yet (carried from Phase 2 plan); revisit with the dwell-time + attempt analytics once spaced repetition (Task 10) generates usage.
- **Quiz difficulty quota + distractor-plausibility lint** — needs discrimination data; becomes feasible after Task 10 + P3.9 per-question timing.
- **New canvas visualizers** for M1/M3 — prefer reusing the existing 8 animation types; add a new `drawFrame` type only if reuse genuinely fails (schema enum + `pbac-animations.js` change required).
- **Append-vs-insert placement** for modules — default is pedagogically-correct insertion + renumbering (GR-4); appending at course end is rejected as pedagogically inferior unless churn forces it.
