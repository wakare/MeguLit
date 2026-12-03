'use strict';
/* fork (wakare): a translation keeps real line breaks but joins the game's indented row wrap. */
const assert = require('node:assert');
const { normalizeTranslation: n } = require('../core/translation-format.cjs');
assert.equal(n('“如果那是个普通人，\n　在那种情况下，我几乎肯定会慌张。”'), '“如果那是个普通人，在那种情况下，我几乎肯定会慌张。”');
assert.equal(n('“如果那是个普通人，\\n　在那种情况下。”'), '“如果那是个普通人，在那种情况下。”');
assert.equal(n('最后是艾因赢了。\n但如果……'), '最后是艾因赢了。\n但如果……');
assert.equal(n('甲<br>乙'), '甲\n乙');
assert.equal(n(null), null);
console.log('ok translation row wrap');
