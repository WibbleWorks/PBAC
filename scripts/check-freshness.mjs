#!/usr/bin/env node
// scripts/check-freshness.mjs
//
// Task 3 of docs/plans/2026-12-20-pbac-review-remediation.md (GR-6).
// Local-only staleness gate for the course's version pins: warns when the
// pins were last verified more than 6 months ago, FAILS at more than 9
// months. No network access — this checks the bookkeeping, not upstream.
// (Upstream comparison lives in scripts/check-upstream-drift.mjs, which is
// deliberately non-blocking.)
//
// Why this exists: the Dec 2026 review (docs/REVIEW-2026-12.md §2) found the
// course had drifted — Warrant was listed after its acquisition, OpenFGA was
// pinned near a cluster of 2026 advisories, and the Cedar npm install line
// referenced a package that does not exist. Stamps without a refresh
// mechanism rot; this is the mechanism.
//
// Usage: node scripts/check-freshness.mjs   (exit 0 = clean/warning; 1 = stale)

import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

let V;
try {
    V = require(path.join(ROOT, 'versions.js'));
} catch (e) {
    console.error('FAIL: cannot load versions.js: ' + e.message);
    process.exit(1);
}

const WARN_MONTHS = 6;
const FAIL_MONTHS = 9;

function parseMonth(s) {
    const m = /^(\d{4})-(\d{2})/.exec(String(s || ''));
    return m ? { year: Number(m[1]), month: Number(m[2]) } : null;
}

const ref = parseMonth(V.lastVerifiedDate || V.lastVerified);
if (!ref) {
    console.error('FAIL: versions.js lastVerified/lastVerifiedDate missing or unparseable (expected YYYY-MM or YYYY-MM-DD)');
    process.exit(1);
}

const now = new Date();
const ageMonths = (now.getFullYear() - ref.year) * 12 + (now.getMonth() + 1 - ref.month);

console.log('PBAC version freshness (local check — no network):');
for (const [k, v] of Object.entries(V)) {
    if (k === 'lastVerified' || k === 'lastVerifiedDate') continue;
    console.log(`  pin: ${k.padEnd(12)} = ${v}`);
}
console.log(`  lastVerified: ${V.lastVerifiedDate || V.lastVerified} (${ageMonths} month(s) ago)`);

if (ageMonths > FAIL_MONTHS) {
    console.error(`FAIL: pins last verified ${ageMonths} months ago (> ${FAIL_MONTHS}). ` +
        'Re-check every pin against upstream releases (method: docs/VERIFY-2026-12.md), ' +
        'update versions.js, bump lastVerified, and refresh any stale "Last verified" stamps.');
    process.exit(1);
}
if (ageMonths > WARN_MONTHS) {
    console.warn(`WARN: pins last verified ${ageMonths} months ago (> ${WARN_MONTHS}). ` +
        'Schedule a refresh pass (see docs/plans/2026-12-20-pbac-review-remediation.md §5.1 ritual).');
    process.exit(0);
}
console.log('OK: freshness within threshold.');
process.exit(0);
