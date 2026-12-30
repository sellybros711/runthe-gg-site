/* EVERY RELEASE GETS NEW ADDRESSES. A phone holds a script for four hours whatever _headers asks, and then it plays a mix of old and new.
   index.html is always asked for afresh, so it names every file with a stamp, made from what is in them. The painter in rig.js takes the page's stamp.
   node tools/stamp.mjs          write it, last thing before a commit (after a merge too)
   node tools/stamp.mjs --check  fail if it is old */
import { readFileSync, writeFileSync, readdirSync } from 'fs'; import { createHash } from 'crypto'; import { join, dirname } from 'path'; import { fileURLToPath } from 'url';
const D = join(dirname(fileURLToPath(import.meta.url)), '..'), P = join(D, 'index.html'), old = readFileSync(P, 'utf8'), h = createHash('sha256');
for (const f of [...readdirSync(D).filter(f => /\.(js|css)$/.test(f)).sort(), 'assets/props.js']) h.update(f).update(readFileSync(join(D, f)));
const n = h.digest('hex').slice(0, 8), now = old.replace(/(<(?:script src|link rel="stylesheet" href)="[\w\/-]+\.(?:js|css))(?:\?n=\w+)?"/g, `$1?n=${n}"`);
if (process.argv.includes('--check')) { if (now !== old) { console.log('index.html has an old stamp. Run: node tools/stamp.mjs'); process.exit(1); } console.log('stamp is right: ' + n); } else { writeFileSync(P, now); console.log('stamped ' + n); }
