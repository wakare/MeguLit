'use strict';
/* fork (wakare): a read calibration that only lacked hide observations is not kept; a measured read verdict is. */
const assert = require('node:assert');
const auto = require('../core/auto-profile.cjs');
const miss = ['hideVisible', 'positionPx', 'pairRate'], hide = f => ({ params: { hideMethod: 'hide', positionSource: null, effectFrames: null, filters: f }, pass: false, cost: 0, over: [], missing: miss });
const rec = { schema: 1, source: 'calibration', mode: 'read', reason: '观测不足：隐藏检测、位置测量、配对测量', candidates: [hide('kernel'), hide('none'), { params: { hideMethod: 'read', positionSource: null, effectFrames: null, filters: 'kernel' }, pass: true, cost: 0, over: [], missing: [] }] };const a = auto.calibrationAdmission(rec);
assert.equal(a.eligible, false); assert.deepStrictEqual(a.missing.sort(), ['hideVisible', 'pairRate', 'positionPx']);
const measured = { ...rec, candidates: rec.candidates.map(c => c.params.hideMethod === 'hide' ? { ...c, over: ['hideVisible'], missing: [] } : c) };
assert.equal(auto.calibrationAdmission(measured).eligible, true);
assert.equal(auto.calibrationAdmission({ ...rec, source: 'gate' }).eligible, true);
assert.equal(auto.calibrationAdmission(null).eligible, true);
console.log('ok read calibration without observations');


