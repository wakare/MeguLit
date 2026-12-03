// SPDX-License-Identifier: GPL-3.0-or-later
'use strict';
function normalizeTranslation(value){
 /* fork (wakare): a break followed by an ideographic-space indent is the game's own row wrap copied over (Phantom: 「…、\n　…」 came back as "…，\n　…"), not a new line: join it, or the second half sits indented on its own row */
 return typeof value==='string'?value.replace(/\\r\\n|\\n|<br\s*\/?>/gi,'\n').replace(/\r?\n[ \t]*\u3000[\u3000 \t]*/g,''):value;
}
module.exports={normalizeTranslation};
