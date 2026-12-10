#!/usr/bin/env node
// Apply the name rules (names.mjs) to the club pool files as they stand, with no new pull: the same
// fix build.mjs makes, for a vandalised label found between pulls. Rewrites only `name` on men the
// World Cup file does not name (rated "rule"), and prints each change.
//   node scripts/soccer-clubs/fix-names.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fixName } from './names.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const CFG = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/soccer-clubs/config.json'), 'utf8'));
const idx = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/club_players.json'), 'utf8'));
const seen = new Set();
for (const l of Object.values(idx.leagues)) {
  const f = path.join(ROOT, l.file);
  const L = JSON.parse(fs.readFileSync(f, 'utf8'));
  let n = 0;
  for (const p of L.players) {
    if (p.rated !== 'rule') continue;
    const name = fixName(p.id, p.name, CFG);
    if (name === p.name) continue;
    if (!seen.has(p.id)) console.log(`${p.id}: "${p.name}" -> "${name}"`);
    seen.add(p.id); p.name = name; n++;
  }
  if (n) fs.writeFileSync(f, JSON.stringify(L) + '\n');
}
console.log(`${seen.size} names fixed`);
