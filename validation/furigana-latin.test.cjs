'use strict';
/* fork (wakare): no ruby over Latin words; Japanese ruby unchanged. */
const test = require('node:test'), assert = require('node:assert/strict');
const F = require('../web/reader/modules/furigana.js');
test('furigana: Latin tokens get no ruby, kanji keep theirs', () => {
  const text = '「Let\'s start his test.　Don\'t be too hard」';
  const tokens = [{ surface: 'Let\'s', reading: '\'' }, { surface: 'his', reading: 'i' }, { surface: 'Don\'t', reading: '\'' }];
  assert.deepEqual(F.annotations(text, tokens), []);
  assert.deepEqual(F.annotations('女の子に訊かれた', [{ surface: '女', reading: 'オンナ' }, { surface: 'の', reading: 'ノ' }, { surface: '子', reading: 'コ' }, { surface: '訊かれ', reading: 'キカレ' }]),
    [{ start: 0, end: 1, reading: 'おんな' }, { start: 2, end: 3, reading: 'こ' }, { start: 4, end: 5, reading: 'き' }]);
  assert.deepEqual(F.withGameRuby(text, [{ start: 1, end: 4, reading: '\'' }], { 移動: 'コピー' }), []);
});
