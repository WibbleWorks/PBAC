#!/usr/bin/env node
// scripts/decision-diff.mjs
// Phase 3 Task 10 (docs/plans/2026-12-27-pbac-phase3.md): the decision-diff
// artifact the capstone rubric asks for, shipped as a runnable tool.
//
// Replay a corpus of input documents through TWO policy bundles / directories
// and report every verdict that flipped. Use it on every policy change and on
// every engine bump (Lesson 14: engines ship bugs too).
//
// Usage:
//   node scripts/decision-diff.mjs --old old-bundle.tar.gz --new new-bundle.tar.gz \
//        --inputs inputs/ --query data.authz.allow [--fail-on-flip] [--opa ./opa]
//
//   --old / --new   bundle tarball OR policy directory (passed to `opa eval -b`)
//   --inputs        directory of *.json input documents (each used as `opa eval -i` input)
//   --query         Rego query to compare (default: data.authz.allow)
//   --fail-on-flip  exit 2 when any verdict flips (CI gate); default exit 0
//   --opa           path to opa binary (default: $OPA_BIN or `opa`)
//
// Output: one line per flip (input, old -> new, direction), then a summary.

import { readdirSync, existsSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const args = process.argv.slice(2);
function flag(name) { return args.includes(name); }
function opt(name, def) {
    const i = args.indexOf(name);
    return i >= 0 && i + 1 < args.length ? args[i + 1] : def;
}

const OLD = opt('--old');
const NEW = opt('--new');
const INPUTS = opt('--inputs');
const QUERY = opt('--query', 'data.authz.allow');
const OPA = opt('--opa', process.env.OPA_BIN || 'opa');
const FAIL_ON_FLIP = flag('--fail-on-flip');

if (!OLD || !NEW || !INPUTS) {
    console.error('Usage: node scripts/decision-diff.mjs --old <bundle|dir> --new <bundle|dir> --inputs <dir> [--query data.authz.allow] [--fail-on-flip] [--opa <path>]');
    process.exit(1);
}
if (!existsSync(INPUTS) || !statSync(INPUTS).isDirectory()) {
    console.error(`FAIL: --inputs must be an existing directory (${INPUTS})`);
    process.exit(1);
}

function evalOne(bundle, inputFile) {
    const out = execFileSync(OPA, ['eval', '-b', bundle, '-i', inputFile, '--format=json', QUERY], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe']
    });
    const parsed = JSON.parse(out);
    const expr = parsed.result && parsed.result[0] && parsed.result[0].expressions && parsed.result[0].expressions[0];
    if (!expr) return '(undefined)';
    return JSON.stringify(expr.value);
}

let files;
try {
    files = readdirSync(INPUTS).filter((f) => f.endsWith('.json')).sort();
} catch (e) {
    console.error(`FAIL: cannot read inputs directory: ${e.message}`);
    process.exit(1);
}
if (files.length === 0) {
    console.error(`FAIL: no *.json inputs found in ${INPUTS}`);
    process.exit(1);
}

const flips = [];
let checked = 0;
try {
    for (const f of files) {
        const p = path.join(INPUTS, f);
        const oldV = evalOne(OLD, p);
        const newV = evalOne(NEW, p);
        checked++;
        if (oldV !== newV) {
            let dir = 'value changed';
            if (oldV === 'false' && newV === 'true') dir = 'deny->allow';
            else if (oldV === 'true' && newV === 'false') dir = 'allow->deny';
            flips.push({ file: f, oldV, newV, dir });
        }
    }
} catch (e) {
    console.error('FAIL: opa eval failed — check --opa / bundles / query.');
    console.error((e.stderr ? e.stderr.toString() : e.message).trim());
    process.exit(1);
}

console.log(`PBAC decision-diff`);
console.log(`  old:   ${OLD}`);
console.log(`  new:   ${NEW}`);
console.log(`  query: ${QUERY}`);
console.log(`  inputs checked: ${checked}`);
for (const fl of flips) {
    console.log(`  FLIP ${fl.file}: ${fl.oldV} -> ${fl.newV}  (${fl.dir})`);
}
const denyToAllow = flips.filter((f) => f.dir === 'deny->allow').length;
const allowToDeny = flips.filter((f) => f.dir === 'allow->deny').length;
if (flips.length === 0) {
    console.log('No verdict flips — every input produced the same decision under both versions.');
} else {
    console.log(`${flips.length} flip(s) across ${checked} inputs (deny->allow: ${denyToAllow}, allow->deny: ${allowToDeny}, other: ${flips.length - denyToAllow - allowToDeny}).`);
    console.log('Each flipped verdict needs a one-line justification in the PR (Lesson 25: Decision-Diff Review).');
}
if (FAIL_ON_FLIP && flips.length > 0) process.exit(2);
process.exit(0);
