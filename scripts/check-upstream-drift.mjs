#!/usr/bin/env node
// scripts/check-upstream-drift.mjs
//
// Task 3 of docs/plans/2026-12-20-pbac-review-remediation.md (§5.1).
// NON-BLOCKING upstream drift report: compares each pin in versions.js against
// the latest GitHub release (crates.io for the Cedar CLI) and prints how far
// behind each pin is. CI runs this with continue-on-error — it is a reporting
// job that nudges the quarterly refresh ritual, never a gate.
//
// Exits 0 even when drift is found (that is the point: drift is information,
// not a build failure). Exits 1 only if the script itself cannot run.
// Unauthenticated GitHub API allows 60 req/h — we make at most one per repo.

import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const V = require(path.join(ROOT, 'versions.js'));

const GITHUB_REPOS = {
    opa: 'open-policy-agent/opa',
    openfga: 'openfga/openfga',
    gatekeeper: 'open-policy-agent/gatekeeper',
    regal: 'open-policy-agent/regal',
    conftest: 'open-policy-agent/conftest',
};
const CRATES = { cedarCli: 'cedar-policy-cli' };

const headers = { 'Accept': 'application/vnd.github+json', 'User-Agent': 'pbac-course-freshness' };

function semverCore(s) {
    const m = /(\d+)\.(\d+)\.(\d+)/.exec(String(s || ''));
    return m ? { major: +m[1], minor: +m[2], patch: +m[3] } : null;
}

async function latestGithub(repo) {
    const r = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, { headers });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const j = await r.json();
    return { tag: j.tag_name, date: (j.published_at || '').slice(0, 10) };
}

async function latestCrates(crate) {
    const r = await fetch(`https://crates.io/api/v1/crates/${crate}`, { headers: { 'User-Agent': 'pbac-course-freshness' } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const j = await r.json();
    return { tag: j.crate?.max_stable_version, date: (j.crate?.updated_at || '').slice(0, 10) };
}

function driftLine(key, pin, latest) {
    const a = semverCore(pin), b = semverCore(latest);
    if (!a || !b) return `  ${key.padEnd(12)} pin=${pin}  latest=${latest}  (unparseable — eyeball it)`;
    if (a.major === b.major && a.minor === b.minor && a.patch === b.patch) return `  ${key.padEnd(12)} pin=${pin}  latest=${latest}  ✓ current`;
    const behindMinors = (b.major - a.major) * 100 + (b.minor - a.minor);
    const flag = behindMinors >= 3 ? '⚠ BEHIND' : '· behind';
    return `  ${key.padEnd(12)} pin=${pin}  latest=${latest} (${latest.date})  ${flag} by ~${behindMinors} minor(s)`;
}

let anyProblem = false;
const rows = [];

for (const [key, repo] of Object.entries(GITHUB_REPOS)) {
    const pin = V[key];
    if (!pin) { rows.push(`  ${key.padEnd(12)} no pin in versions.js`); anyProblem = true; continue; }
    try {
        const latest = await latestGithub(repo);
        rows.push(driftLine(key, pin, latest.tag));
    } catch (e) {
        rows.push(`  ${key.padEnd(12)} pin=${pin}  latest=UNREACHABLE (${e.message}) — check manually`);
        anyProblem = true;
    }
}

for (const [key, crate] of Object.entries(CRATES)) {
    const pin = V[key];
    if (!pin) { rows.push(`  ${key.padEnd(12)} no pin in versions.js`); anyProblem = true; continue; }
    try {
        const latest = await latestCrates(crate);
        rows.push(driftLine(key, pin, latest.tag));
    } catch (e) {
        rows.push(`  ${key.padEnd(12)} pin=${pin}  latest=UNREACHABLE (${e.message}) — check manually`);
        anyProblem = true;
    }
}

console.log('PBAC upstream drift report (non-blocking):');
console.log(rows.join('\n'));
console.log(`\nlastVerified: ${V.lastVerifiedDate || V.lastVerified}`);
if (anyProblem) {
    console.log('NOTE: one or more lookups failed or pins are missing — see lines above.');
} else {
    console.log('NOTE: drift found is informational; bump versions.js during the quarterly refresh (docs/VERIFY-*.md for the method).');
}
process.exit(0);
