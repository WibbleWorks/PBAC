#!/usr/bin/env node
// scripts/check-rego-snippets.mjs
//
// Council round 3 follow-up (docs/plans/2026-12-27-pbac-phase3.md Task 2):
// run `opa check` over every taught Rego module in the course. The automated
// gates validate JS syntax + schema + concept coverage but did NOT compile
// the language the course teaches — which is how a METADATA-before-package
// parse error (L12) and an unsafe wildcard inside `not` (L15) got through.
//
// What is checked:
//   - every <code class="language-rego"> block in the lessons/ JSON mirror
//   - YAML ConstraintTemplates (Gatekeeper): the embedded `rego: |` block is
//     extracted + dedented and checked as its own module
//   - only blocks that declare a top-level `package` are modules; the rest are
//     documented fragments (e.g. PlainID structured-Rego sketch) and are
//     reported as skipped, not failed
//   - all modules are written to a temp dir and checked in ONE `opa check`
//     invocation, so a *_test.rego snippet resolves the base policy of the
//     same package (the L20 `policies` test + the L6 `policies` policy)
//
// Usage:
//   OPA_BIN=/path/to/opa node scripts/check-rego-snippets.mjs
//   (OPA_BIN defaults to `opa` on PATH; CI downloads the pinned version from
//   versions.js)
// Exit 0 = all modules compile; 1 = parse/compile error, missing OPA, or
// suspiciously few modules found.

import { readFileSync, readdirSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LESSONS_DIR = path.join(ROOT, 'lessons');
const OPA_BIN = process.env.OPA_BIN || 'opa';
const MIN_MODULES = 8; // current corpus has 9; guards against a vacuous pass

const decodeHtml = (s) => s
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

const CODE_RE = /<code class="language-rego">([\s\S]*?)<\/code>/g;
const TOP_PACKAGE_RE = /^\s*(?:#[^\n]*\n|\n)*package\s+([A-Za-z0-9_.]+)/m;

// Gatekeeper ConstraintTemplate: YAML front matter with an embedded `rego: |`
// block. Extract the block, dedent it, and return the Rego source.
function extractYamlRego(yaml) {
    const lines = yaml.split('\n');
    const start = lines.findIndex((l) => /^\s*rego:\s*\|\s*$/.test(l));
    if (start < 0) return null;
    const indent = (lines[start].match(/^(\s*)/) || ['', ''])[1].length;
    const body = [];
    for (let i = start + 1; i < lines.length; i++) {
        if (lines[i].trim() === '') { body.push(''); continue; }
        const ind = (lines[i].match(/^(\s*)/) || ['', ''])[1].length;
        if (ind <= indent) break;
        body.push(lines[i]);
    }
    if (!body.some((l) => l.trim())) return null;
    const minIndent = Math.min(...body.filter((l) => l.trim()).map((l) => (l.match(/^(\s*)/) || ['', ''])[1].length));
    return body.map((l) => l.slice(minIndent)).join('\n');
}

function walk(dir) {
    return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        const p = path.join(dir, e.name);
        return e.isDirectory() ? walk(p) : [p];
    });
}

let opaVersion = '';
try {
    opaVersion = execFileSync(OPA_BIN, ['version'], { encoding: 'utf8' }).split('\n')[0];
} catch (e) {
    console.error(`FAIL: cannot run OPA (${OPA_BIN}). Set OPA_BIN or install opa.`);
    process.exit(1);
}

const files = walk(LESSONS_DIR).filter((f) => f.endsWith('.json')).sort();
const modules = [];
const skipped = [];

for (const file of files) {
    const lesson = JSON.parse(readFileSync(file, 'utf8'));
    const content = String(lesson.content || '');
    let m;
    CODE_RE.lastIndex = 0;
    while ((m = CODE_RE.exec(content)) !== null) {
        let text = decodeHtml(m[1]);
        if (/^\s*apiVersion:/m.test(text) && /^\s*rego:\s*\|\s*$/m.test(text)) {
            const rego = extractYamlRego(text);
            if (rego) text = rego;
        }
        const pkgMatch = TOP_PACKAGE_RE.exec(text);
        if (!pkgMatch) {
            skipped.push(`${lesson.id}: fragment (no top-level package)`);
            continue;
        }
        modules.push({ lesson: lesson.id, pkg: pkgMatch[1], text });
    }
}

if (modules.length < MIN_MODULES) {
    console.error(`FAIL: found only ${modules.length} Rego modules (expected >= ${MIN_MODULES}) — extraction may be broken.`);
    process.exit(1);
}

const dir = mkdtempSync(path.join(tmpdir(), 'pbac-rego-'));
try {
    modules.forEach((mod, i) => {
        const safe = mod.pkg.replace(/[^a-z0-9_]/gi, '_');
        writeFileSync(path.join(dir, `${String(i + 1).padStart(2, '0')}_${mod.lesson}_${safe}.rego`), mod.text + '\n');
    });
    try {
        execFileSync(OPA_BIN, ['check', dir], { stdio: 'pipe' });
        console.log(`OK: ${modules.length} taught Rego modules compile (${opaVersion})`);
        for (const s of skipped) console.log(`  skipped ${s}`);
        console.log('REGO SNIPPETS PASSED');
    } catch (e) {
        const out = `${e.stdout || ''}${e.stderr || ''}`.trim();
        console.error('FAIL: taught Rego does not compile with opa check:');
        console.error(out);
        process.exit(1);
    }
} finally {
    rmSync(dir, { recursive: true, force: true });
}
