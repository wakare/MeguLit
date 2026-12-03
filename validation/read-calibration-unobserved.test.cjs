'use strict';
/* fork (wakare): a read calibration that only lacked hide observations is not kept; a measured read verdict is. */
const assert = require('node:assert'), fs = require('node:fs');
const auto = require('../core/auto-profile.cjs');
const rec = JSON.parse(fs.readFileSync(require('node:path').join(__dirname, 'fixtures', 'read-calibration-unobserved.json'), 'utf8'));
const a = auto.calibrationAdmission(rec);
assert.equal(a.eligible, false); assert.deepStrictEqual(a.missing.sort(), ['hideVisible', 'pairRate', 'positionPx']);
const measured = { ...rec, candidates: rec.candidates.map(c => c.params.hideMethod === 'hide' ? { ...c, over: ['hideVisible'], missing: [] } : c) };
assert.equal(auto.calibrationAdmission(measured).eligible, true);
assert.equal(auto.calibrationAdmission({ ...rec, source: 'gate' }).eligible, true);
assert.equal(auto.calibrationAdmission(null).eligible, true);
console.log('ok read calibration without observations');

