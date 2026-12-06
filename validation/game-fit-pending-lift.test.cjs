'use strict';
/* fork (wakare): a long Japanese line in the plain hook reader is lifted into the game client before its translation arrives. */
const assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
let chromium;
try { ({ chromium } = require(process.env.MEGULIT_PLAYWRIGHT || 'H:/MeguLit-Work/pw/node_modules/playwright-core')); } catch { console.log('SKIP game-fit pending lift (no playwright-core)'); process.exit(0); }
const code = fs.readFileSync(path.join(__dirname, '..', 'web', 'reader', 'modules', 'game-fit.js'), 'utf8');
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
.sentence-window{position:fixed;left:100px;top:var(--megulit-reader-y,900px);width:1200px;font:60px/1.6 sans-serif}
</style></head><body class="megulit-gal-bound"><div class="sentence-window megulit-hook-reader" style="--megulit-reader-y:900px">
<div class="sentence-text">女の子に訊かれたので、曖昧に頷く。<br>ここは一体、どこなんだろうか。</div><div class="megulit-cn-output" data-state="pending"></div></div>
<script>document.documentElement.style.setProperty('--megulit-reader-y','900px');window.__megulitChinese={galLayoutInfo:()=>({clientX:0,clientY:0,clientWidth:1920,clientHeight:1080})};</script></body></html>`;
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.setContent(html); await page.addScriptTag({ content: code });
    await page.evaluate(() => window.__megulitChinese.gameFit.check());
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    const r = await page.evaluate(() => { const b = document.querySelector('.sentence-text').getBoundingClientRect(); return { bottom: Math.round(b.bottom), state: window.__megulitChinese.gameFit.state() }; });
    assert.ok(r.bottom <= 1080 - 4 + 1, 'Japanese inside the client before the translation: ' + JSON.stringify(r));
    assert.deepStrictEqual(errors, []);
    console.log('ok game-fit pending lift');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
