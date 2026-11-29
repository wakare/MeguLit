// SPDX-License-Identifier: GPL-3.0-or-later
'use strict';
/* fork (wakare): play time for 朝凪 (Baker's study app). Each new game line tells the 朝凪 backend on this PC
   (POST <base>/megulit/play {"game"}); 朝凪 counts the time between lines that are at most 3 minutes apart as
   Japanese study time. The base comes from the AnkiConnect address when it points at 朝凪
   (http://127.0.0.1:8787/megulit/anki); with any other address nothing is sent. Fire and forget: one small local
   request per line, at most one in flight, errors ignored, never slows the reader. */
let busy = false;
function playUrl(ankiUrl) {
  try {
    const u = new URL(String(ankiUrl || ''));
    if (!['127.0.0.1', 'localhost', '[::1]'].includes(u.hostname) || !/\/megulit\/anki\/?$/.test(u.pathname)) return '';
    u.pathname = u.pathname.replace(/\/anki\/?$/, '/play'); u.search = ''; u.hash = '';
    return u.toString();
  } catch { return ''; }
}
function beat(ankiUrl, game, fetchImpl = globalThis.fetch) {
  const url = playUrl(ankiUrl);
  if (!url || busy || typeof fetchImpl !== 'function') return false;
  busy = true;
  Promise.resolve().then(() => fetchImpl(url, { method: 'POST', redirect: 'error', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ game: String(game || '').slice(0, 80) }), signal: AbortSignal.timeout(3000) }))
    .catch(() => {}).finally(() => { busy = false; });
  return true;
}
module.exports = { beat, playUrl };
