'use strict';
/* fork (wakare): a game with a hand-found hook code is owner-ok: neither this PC's unmeasured calibration nor the relay's read layer takes it to read mode. */
const assert = require('node:assert'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const live = require('../services/self-check-live.cjs');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fixed-hook-ownerok-'));
fs.mkdirSync(path.join(root, 'data'), { recursive: true });
const shared = { source: 'auto', mode: 'read', settings: { calibrate: { hideMethod: 'read' } }, exact: true, match: 'exe' };
const s = exe => ({ reader: { root }, exe, input: { exe }, key: 'k', shared, stored: null, profile: {} });
try {
  const before = live.choose(s('C:/g/phantom.exe'));
  assert.notEqual(before?.from, 'seed');
  fs.writeFileSync(path.join(root, 'data', 'hook-codes.json'), JSON.stringify({ 'phantom.exe|3886152': ['HV-24@9C320:phantom.exe'] }));
  const after = live.choose(s('C:/g/Phantom.exe'));
  assert.equal(after.from, 'seed'); assert.equal(after.mode, 'hide');
  assert.notEqual(live.choose(s('C:/g/other.exe'))?.from, 'seed');
  console.log('ok fixed hook owner-ok');
} finally { fs.rmSync(root, { recursive: true, force: true }); }

