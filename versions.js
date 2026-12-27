// PBAC Course — single source of truth for tool versions.
// Task 3 of docs/plans/2026-12-20-pbac-review-remediation.md (GR-6).
//
// Loaded by index.html BEFORE practical-examples.js (POLICY_GUIDES builds its
// install strings from PBAC_VERSIONS), and injected into the vm sandbox by
// scripts/extract-lessons.mjs, scripts/validate-lessons.mjs and
// scripts/check-concept-coverage.mjs before they evaluate practical-examples.js.
//
// GR-5: inline JS only — never convert this to fetch()ed JSON (breaks file://).
// Bump `lastVerified`/`lastVerifiedDate` ONLY after re-checking pins against
// upstream releases (method: docs/VERIFY-2026-12.md).
// scripts/check-freshness.mjs warns past 6 months and fails past 9.

const PBAC_VERSIONS = {
    opa: "1.23.3",          // verified 2026-12-20 vs GitHub releases (latest at verify time)
    openfga: "1.23.1",      // verified 2026-12-20 — MUST stay >= 1.23.0: the Nov 2026
                            // advisory batch (incorrect-authorization family) is patched
                            // there; see docs/VERIFY-2026-12.md §5
    cedarCli: "4.16.0",     // crates.io cedar-policy-cli, verified 2026-12-20 — there is
                            // NO npm package for the Cedar CLI (@cedar-policy/cli 404s);
                            // do not add an npm install line
    gatekeeper: "3.24.0",   // verified 2026-12-20 (embeds OPA 1.23.0; actively maintained)
    regal: "0.45.0",        // Rego linter/debugger/language server, verified 2026-12-20
    conftest: "0.71.1",     // CI manifest testing (open-policy-agent org), verified 2026-12-20
    lastVerified: "2026-12",
    lastVerifiedDate: "2026-12-20"
};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = PBAC_VERSIONS;
}
