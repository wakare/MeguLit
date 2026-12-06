'use strict';
/* fork (wakare): a line kept on the game's own row breaks (white-space: pre) wraps at the box edge when a row is wider than the box. */
const assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
let chromium;
try { ({ chromium } = require(process.env.MEGULIT_PLAYWRIGHT || 'H:/MeguLit-Work/pw/node_modules/playwright-core')); } catch { console.log('SKIP game-fit native breaks wrap (no playwright-core)'); process.exit(0); }
const code = fs.readFileSync(path.join(__dirname, '..', 'web', 'reader', 'modules', 'game-fit.js'), 'utf8');
const line = 'ただの冗談や悪ふざけとは、思えない。\nあのとき、彼女……アインは明らかに殺意を込めてナイフを振ってきた。';
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
.sentence-window{position:fixed;left:100px;top:300px;width:1100px;font:60px/1.6 sans-serif}
.sentence-text[data-megulit-native-breaks]{white-space:pre!important}
</style></head><body class="megulit-gal-bound"><div class="sentence-window megulit-hook-reader">
<div class="sentence-text" data-megulit-native-breaks="1"></div><div class="megulit-cn-output" data-state="pending"></div></div>
<script>window.__megulitChinese={galLayoutInfo:()=>({clientX:0,clientY:0,clientWidth:1920,clientHeight:1080})};</script></body></html>`;
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.setContent(html); await page.addScriptTag({ content: code });
    await page.evaluate(l => { const s = document.querySelector('.sentence-text'); s.innerHTML = [...l].map(c => c === '\n' ? '\n' : `<span class="char-token">${c}</span>`).join(''); window.__megulitChinese.gameFit.check(); }, line);
    const r = await page.evaluate(() => { const w = document.querySelector('.sentence-window').getBoundingClientRect(); return { box: Math.round(w.right), text: Math.round(Math.max(...[...document.querySelectorAll('.char-token')].map(t => t.getBoundingClientRect().right))) }; });
    assert.ok(r.text <= r.box + 1, 'rows stay inside the box: ' + JSON.stringify(r));
    /* a short line on the next sentence goes back to the game's own breaks */
    await page.evaluate(() => { const s = document.querySelector('.sentence-text'); s.innerHTML = '<span class="char-token">は</span><span class="char-token">い</span>'; window.__megulitChinese.gameFit.check(); });
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.sentence-text')).whiteSpace), 'pre');
    assert.deepStrictEqual(errors, []);
    console.log('ok game-fit native breaks wrap');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
