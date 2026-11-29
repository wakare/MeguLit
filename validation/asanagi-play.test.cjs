'use strict';
const assert = require('node:assert');
const { beat, warm, playUrl } = require('../services/asanagi-play.cjs');
assert.strictEqual(playUrl('http://127.0.0.1:8787/megulit/anki'), 'http://127.0.0.1:8787/megulit/play');
assert.strictEqual(playUrl('http://127.0.0.1:8765'), '');
assert.strictEqual(playUrl('http://example.com/megulit/anki'), '');
assert.strictEqual(playUrl(''), '');
const calls = [];
const f = (url, opt) => { calls.push([url, JSON.parse(opt.body)]); return Promise.resolve({ ok: true }); };
assert.strictEqual(beat('http://127.0.0.1:8765', 'ATRI', f), false);
assert.strictEqual(beat('http://127.0.0.1:8787/megulit/anki', 'ATRI', f), true);
assert.strictEqual(beat('http://127.0.0.1:8787/megulit/anki', 'ATRI', f), false); // one in flight
setTimeout(() => {
  assert.deepStrictEqual(calls, [['http://127.0.0.1:8787/megulit/play', { game: 'ATRI' }]]);
  assert.strictEqual(beat('http://127.0.0.1:8787/megulit/anki', '', f), true);
  setTimeout(() => {
    assert.strictEqual(warm('http://127.0.0.1:8787/megulit/anki', 'ATRI', f), true);
    setTimeout(() => {
      assert.deepStrictEqual(calls.at(-1), ['http://127.0.0.1:8787/megulit/play', { game: 'ATRI', warm: true }]);
      console.log('asanagi-play ok');
    }, 20);
  }, 20);
}, 20);
