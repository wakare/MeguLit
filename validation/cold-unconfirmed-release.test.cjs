'use strict';
/* fork (wakare): a cold run whose cleanup was never confirmed blocks launches only while its processes live on. */
const assert = require('node:assert'), { EventEmitter } = require('node:events'), { PassThrough } = require('node:stream');
const path = require('node:path');
const background = require('../services/background-games.cjs');
const { runInWorker } = require('../services/cold-native-session.cjs');
require('../services/cold-test-run.cjs').helperPath = () => 'ColdDesk.exe';

function fakeRun(gamePid) {
  const worker = new EventEmitter(); worker.pid = 1; worker.send = () => true; worker.kill = () => {};
  const helper = new EventEmitter(); helper.pid = 2147483000; helper.stdout = new PassThrough(); helper.stdin = new PassThrough();
  const run = runInWorker({ root: path.join(__dirname, '..'), exe: 'x.exe' }, { forker: () => worker, spawner: () => helper, stopTimeoutMs: 200 });
  worker.emit('message', { type: 'cold-worker-ready', protocol: 1 });
  worker.emit('message', { type: 'cold-native-spawn' });
  helper.stdout.write(JSON.stringify({ type: 'started', pid: gamePid, started: '1' }) + '\n');
  return { run, end: () => new Promise(r => setImmediate(() => { helper.emit('close', 1, null); worker.emit('exit'); r(); })) };
}

(async () => {
  /* the game and the helper are gone: the next launch goes through and the run lets go */
  let r = fakeRun(2147483001); await r.end(); await r.run;
  await background.foreground();
  assert.equal(background.occupied(), false);
  /* the game is still alive: launches stay blocked */
  r = fakeRun(process.pid); await r.end(); await r.run;
  await assert.rejects(background.foreground(), { code: 'COLD_CLEANUP_UNCONFIRMED' });
  assert.equal(background.occupied(), true);
  console.log('ok cold unconfirmed release');
})().catch(e => { console.error(e); process.exit(1); });