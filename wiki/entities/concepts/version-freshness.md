# Version Freshness

The course treats version pins as part of the curriculum. `versions.js` is the single source of truth (`PBAC_VERSIONS`), loaded inline before `practical-examples.js` (inline only — never fetched JSON, per ground rule GR-5) and injected into the vm sandbox by extraction/validation/coverage scripts. Platform guides build install commands from it.

Current pins (verified 2026-12-20 against primary sources recorded in `docs/VERIFY-2026-12.md`): OPA `1.23.3`, OpenFGA `1.23.1` (must stay ≥1.23.0 because the Nov 2026 advisory batch is patched there), Cedar CLI `4.16.0` (crates.io `cedar-policy-cli`; there is no npm package), Gatekeeper `3.24.0`, Regal `0.45.0`, Conftest `0.71.1`. `lastVerified` is `2026-12` with `lastVerifiedDate` `2026-12-20`.

## Freshness gates

- `scripts/check-freshness.mjs` is a local-only staleness gate over the bookkeeping: warns when pins were last verified more than 6 months ago, fails past 9 months. CI runs it as a blocking job.
- `scripts/check-upstream-drift.mjs` compares each pin to the latest GitHub release (crates.io for Cedar CLI) and reports drift; CI runs it with `continue-on-error` so drift is information, not a gate. It makes at most one unauthenticated request per repo.
- `scripts/check-rego-snippets.mjs` downloads/uses the pinned OPA binary and runs `opa check` over every taught Rego module and Gatekeeper ConstraintTemplate in the JSON mirror, preventing parse errors from shipping.
- `scripts/decision-diff.mjs` replays an input corpus through old/new policy bundles and reports verdict flips, usable as a CI gate with `--fail-on-flip` (also relevant on engine upgrades).

## Background

The September 2026 council review and December 2026 review (`docs/REVIEW-2026-12.md`) drove a remediation plan (`docs/plans/2026-12-20-pbac-review-remediation.md` and `docs/plans/2026-12-27-pbac-phase3.md`) that added `versions.js`, the freshness gate, Rego compilation, and the concept registry. `docs/VERIFY-2026-12.md` records the evidence for current pins and the stale claims that were corrected (e.g., OpenFGA advisories, Cedar npm misconception, OPA filtering ported to OSS).

See [Validation Tooling](../tools/validation-tooling.md), [CI and Deploy](../tools/ci-and-deploy.md), and [Content Model](content-model.md).

Last updated: 2027-01-01 | Sources: versions.js, docs/VERIFY-2026-12.md, docs/REVIEW-2026-12.md, scripts/check-freshness.mjs, scripts/check-upstream-drift.mjs, scripts/check-rego-snippets.mjs, scripts/decision-diff.mjs, .github/workflows/ci.yml
