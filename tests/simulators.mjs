// tests/simulators.mjs
// Phase 3 Task 3 (docs/plans/2026-12-27-pbac-phase3.md): unit tests for the
// simulator verdict functions in pbac-animations.js.
//
// Why: the lesson<->simulator contract has been broken and caught by manual
// review more than once (council A2/A6, L7/L8 drift). The verdict logic now
// lives in pure functions exported as PBACAnimations.simulators; these tests
// pin the documented verdicts to the scenarios the canvas renders.
//
// Run: node tests/simulators.mjs

import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const PBACAnimations = require(path.join(ROOT, 'pbac-animations.js'));
const { denyVerdict, regoVerdict, cedarVerdict, fgaCheck } = PBACAnimations.simulators;

// Scenario tables without a DOM
const inst = new PBACAnimations({ noInit: true });

let failures = 0;
let passed = 0;
function check(name, cond, detail = '') {
    if (cond) { passed++; return; }
    failures++;
    console.error(`  FAIL: ${name}${detail ? ' — ' + detail : ''}`);
}

// -- 1. default-deny simulator (Lesson 4) -----------------------------------
{
    const expected = ['ALLOW', 'DENY', 'DENY', 'ALLOW']; // admin, stranger, owner-no-mfa, owner+mfa
    inst.denyScenarios.forEach((s, i) => {
        const v = denyVerdict(s, true);
        check(`denyVerdict scenario ${i} (${s.label}) -> ${expected[i]}`, v.verdict === expected[i], `got ${v.verdict}`);
        check(`denyVerdict scenario ${i} ok flag`, v.ok === expected[i].startsWith('ALLOW'));
    });
    inst.denyScenarios.forEach((s, i) => {
        const v = denyVerdict(s, false);
        check(`denyVerdict fail-open scenario ${i} never ok`, v.ok === false && /no default-deny/.test(v.verdict), `got ${v.verdict}`);
    });
}

// -- 2. Rego simulator (Lesson 7 team pattern) ------------------------------
{
    const expected = [true, true, true, false, false]; // api-full, api-read GET, team PUT, eve PUT, mallory wrong team
    inst.regoScenarios.forEach((s, i) => {
        const v = regoVerdict(s);
        check(`regoVerdict scenario ${i} (${s.label}) -> ${expected[i]}`, v.allow === expected[i], `got ${v.allow}`);
    });
    const eve = regoVerdict(inst.regoScenarios[3]);
    check('eve PUT denied with IDOR-closing derivation miss', eve.derived === 'Team123' && /Team123/.test(eve.miss), JSON.stringify(eve));
    const mallory = regoVerdict(inst.regoScenarios[4]);
    check('mallory derived Team456 from URL (wrong team)', mallory.derived === 'Team456' && !mallory.allow);
    check('full-admin rule names which', /api-full/.test(regoVerdict(inst.regoScenarios[0]).which));
    check('team rule names which', /team-membership/.test(regoVerdict(inst.regoScenarios[2]).which));
}

// -- 3. Cedar simulator (Lesson 8 permit/forbid) ----------------------------
{
    const expected = ['Allow', 'Deny', 'Deny', 'Allow', 'Deny'];
    inst.cedarScenarios.forEach((s, i) => {
        const v = cedarVerdict(s);
        check(`cedarVerdict scenario ${i} (${s.label}) -> ${expected[i]}`, v.decision === expected[i], `got ${v.decision}`);
    });
    const priv = cedarVerdict(inst.cedarScenarios[2]);
    check('private forbid wins for bob', priv.forbid === true && priv.decision === 'Deny');
    const missing = cedarVerdict(inst.cedarScenarios[4]);
    check('owner unknown -> missing-attr path -> deny', missing.missingOwner === true && missing.decision === 'Deny');
    const own = cedarVerdict(inst.cedarScenarios[3]);
    check('owner editPhoto permit escapes forbid', own.p2 === true && own.decision === 'Allow');
}

// -- 4. OpenFGA check simulator (Lesson 9) ----------------------------------
{
    inst.fgaScenarios.forEach((s, i) => {
        const computed = fgaCheck(s.check, s.tuples);
        check(`fgaCheck scenario ${i} matches documented result`, computed === s.result, `computed ${computed}, documented ${s.result}`);
    });
    check('fgaCheck stranger denies', fgaCheck('zoe viewer doc:Q3', ['anne editor doc:Q3']) === false);
    check('fgaCheck malformed check denies', fgaCheck('anne viewer', ['anne editor doc:Q3']) === false);
    // cycle safety: circular team membership must terminate (depth guard)
    check('fgaCheck cyclic membership terminates false', fgaCheck('x viewer d:1', ['team:a member team:b', 'team:b member team:a', 'team:a editor d:1']) === false);
    // transitive team membership (2 hops)
    check('fgaCheck transitive team membership', fgaCheck('dan viewer doc:Q3', ['team:eng member team:all', 'team:all member dan', 'team:eng editor doc:Q3']) === true);
}

// -- 5. Policy gym (Lesson 25) ----------------------------------------------
{
    const { gymVerdict } = PBACAnimations.simulators;
    check('gym has at least 3 scenarios', inst.gymScenarios.length >= 3);
    // scenario 1 (public carve-out) must still declare default-deny so the
    // only flaw is the path/method check (council round 1, seat A)
    check('gym scenario 0 declares default allow := false', inst.gymScenarios[0].policy[0] === 'default allow := false');
    inst.gymScenarios.forEach((s, i) => {
        check(`gym scenario ${i} answer in range`, s.answer >= 0 && s.answer < s.choices.length);
        check(`gym scenario ${i} has ${inst.gymScenarios[i].choices.length} choices`, s.choices.length === 4);
        check(`gym scenario ${i} correct choice accepted`, gymVerdict(s, s.answer).correct === true);
        check(`gym scenario ${i} wrong choice rejected`, gymVerdict(s, (s.answer + 1) % s.choices.length).correct === false);
        check(`gym scenario ${i} null choice not correct`, gymVerdict(s, null).correct === false);
        check(`gym scenario ${i} exploit flips ALLOW -> DENY`, /ALLOW/.test(s.broken) && s.fixed === 'DENY');
    });
}

console.log(`\nSimulator tests: ${passed} passed, ${failures} failed`);
if (failures > 0) {
    console.error('SIMULATOR TESTS FAILED');
    process.exit(1);
}
console.log('SIMULATOR TESTS PASSED');
