/* Day or night, for every scenario, from the real game it comes from. Never a guess.
 *
 *   node shut-the-door/pipeline/day_night.mjs           fetch (cached), write the record and the packs
 *   node shut-the-door/pipeline/day_night.mjs --check   fail if a pack is not what the record says (no network)
 *
 * The field is `dayNight`, 'day' or 'night': the MLB Stats API's own name and values.
 *
 *   A spot with a gamePk (every pack from 2008 on): the game feed's gameData.datetime.dayNight
 *     https://statsapi.mlb.com/api/v1.1/game/<gamePk>/feed/live
 *   A proxy spot (before 2008, a Retrosheet game id): the event file's own line
 *     info,daynight,day|night
 *   in seasons/<season>/<file> of the Chadwick Bureau's mirror (pipeline/retro.py has the credit
 *   Retrosheet asks for). Retrosheet's two values are the Stats API's two values, so nothing is mapped.
 *
 * The scenario's game is the one its verify file names (scenarios/scenarios.json `verify`,
 * data/verify/<verify>.json `gamePk` or `retroGame`; the Retrosheet season and file are the
 * candidate's in pipeline/candidates.json).
 *
 * Written:
 *   data/verify/_day_night.json   the record: for each scenario id the value, the game, the source
 *                                 URL and the first pitch time the source gives beside the flag
 *   data/packs/<id>.json          scenario.dayNight
 * build_packs.py and pool.js know nothing of the field, so this runs after the last pool.js of any
 * rebuild and before build_schedule.mjs (shut-the-door-data.yml and the README's two build orders
 * have it there). Then build_schedule.mjs copies it onto the pack's card (schedule.json packs[id].card.dayNight)
 * and moves the pack's v, and SCHEDULE_V in api.js moves with it.
 *
 * A scenario with no real game behind it, or whose source has no flag (or a value that is not one
 * of the two), gets no field: the record holds null and the reason, the pack and the card carry
 * nothing, and the picture falls back to day. Nothing is filled in. A custom challenge is a pitcher
 * against another pack's lineup from a start its maker chose (build_matchups.py writes its scenario
 * key by key), so it has no real game and never carries the field.
 *
 * Nothing in the engine, the grade or the score reads it. It is for the picture only.
 *
 * Run 2026-12-25 on the 43 packs: 39 from the Stats API (31 night, 8 day), 4 from Retrosheet
 * (4 night), none unknown. The flag is the source's, set by the game's start: Jansen 2017 (World Series
 * Game 2, a 5:00 PM first pitch at Dodger Stadium) is a "day" game there, though his 9th came hours after that first pitch.
 * It is carried as the source has it, not corrected by hand.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const GAME = path.join(HERE, '..');
const PACKS = path.join(GAME, 'data', 'packs');
const VERIFY = path.join(GAME, 'data', 'verify');
const RECORD = path.join(VERIFY, '_day_night.json');
const CACHE = path.join(HERE, 'cache', 'http');
const CHECK = process.argv.includes('--check');
export const VALUES = ['day', 'night'];

const FEED = (pk) => `https://statsapi.mlb.com/api/v1.1/game/${pk}/feed/live`;
const FEED_FIELDS = 'gameData,game,pk,type,season,datetime,dateTime,officialDate,dayNight,time,ampm,venue,name';
const RETRO = (season, file) => `https://raw.githubusercontent.com/chadwickbureau/retrosheet/master/seasons/${season}/${file}`;

const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));

// curl, as stance.mjs: it honours the container's proxy. Cached under pipeline/cache/http (never in git)
function get(url, key) {
  const file = path.join(CACHE, key);
  if (fs.existsSync(file) && fs.statSync(file).size > 0) return fs.readFileSync(file, 'utf8');
  fs.mkdirSync(CACHE, { recursive: true });
  const body = execFileSync('curl', ['-sS', '--fail', '--retry', '3', '-m', '120', '-A', 'shut-the-door pipeline', url],
    { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  fs.writeFileSync(file, body);
  return body;
}

function fromFeed(pk) {
  const url = FEED(pk);
  const gd = JSON.parse(get(`${url}?fields=${FEED_FIELDS}`, `daynight-feed-${pk}.json`)).gameData || {};
  if (!gd.game || gd.game.pk !== pk) throw new Error(`the feed for ${pk} names game ${gd.game && gd.game.pk}`);
  const dt = gd.datetime || {};
  return {
    raw: dt.dayNight == null ? null : String(dt.dayNight), source: 'statsapi', gamePk: pk, url,
    field: 'gameData.datetime.dayNight', date: dt.officialDate || null,
    firstPitch: dt.time && dt.ampm ? `${dt.time} ${dt.ampm}` : null, venue: (gd.venue && gd.venue.name) || null,
  };
}

function fromRetro(cand, game) {
  const url = RETRO(cand.season, cand.file);
  const lines = get(url, `retro-seasons-${cand.season}-${cand.file}`).split(/\r?\n/);
  const at = lines.indexOf(`id,${game}`);
  if (at < 0) throw new Error(`${game} is not in ${cand.file}`);
  const info = {};
  for (let i = at + 1; i < lines.length && !lines[i].startsWith('id,'); i++) {
    const m = /^info,([^,]+),(.*)$/.exec(lines[i]);
    if (m) info[m[1]] = m[2].trim();
  }
  return {
    raw: info.daynight == null ? null : info.daynight, source: 'retrosheet', retroGame: game, url,
    field: 'info,daynight', date: info.date ? info.date.replace(/\//g, '-') : null,
    firstPitch: info.starttime || null, venue: info.site || null,
  };
}

/* One scenario's entry in the record. The value is the source's, lower case, and only one of the two. */
function entryOf(spec, cands) {
  const v = read(path.join(VERIFY, spec.verify + '.json'));
  let got;
  if (Number.isInteger(v.gamePk)) got = fromFeed(v.gamePk);
  else if (v.retroGame) {
    const cand = cands.find((c) => c.id === spec.verify && c.game === v.retroGame);
    if (!cand) return { dayNight: null, why: `no candidate names the Retrosheet file for ${v.retroGame}` };
    got = fromRetro(cand, v.retroGame);
  } else return { dayNight: null, why: 'no real game behind it (no gamePk, no Retrosheet game)' };
  const { raw, ...src } = got;
  const val = raw == null ? null : raw.toLowerCase();
  if (!VALUES.includes(val)) return { dayNight: null, why: raw == null ? 'the source has no flag' : `the source says "${raw}"`, ...src };
  return { dayNight: val, ...src };
}

/* A pack as it was written: the packs python wrote keep their \u escapes, so only the field moves. */
function writePack(file, pack, was) {
  let out = JSON.stringify(pack);
  // eslint-disable-next-line no-control-regex
  if (!/[^\x00-\x7f]/.test(was)) out = out.replace(/[\u0080-\uffff]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
  fs.writeFileSync(file, out + (was.endsWith('\n') ? '\n' : ''));
}

const specs = read(path.join(GAME, 'scenarios', 'scenarios.json')).scenarios;
let record;
if (CHECK) record = read(RECORD);
else {
  const cands = read(path.join(HERE, 'candidates.json'));
  record = {
    _about: 'Day or night for every scenario, from its real game (pipeline/day_night.mjs). statsapi: the game feed\'s '
      + 'gameData.datetime.dayNight. retrosheet: the event file\'s info,daynight line (the information used here was '
      + 'obtained free of charge from and is copyrighted by Retrosheet, www.retrosheet.org). null: no real game or no '
      + 'flag, so the pack carries no dayNight. firstPitch is the source\'s local start time, kept beside the flag.',
    scenarios: {},
  };
  for (const s of specs) record.scenarios[s.id] = entryOf(s, cands.proxy);
  fs.writeFileSync(RECORD, JSON.stringify(record, null, 1) + '\n');
}

let changed = 0;
const bad = [];
const tally = { day: 0, night: 0, unknown: 0 };
for (const s of specs) {
  const e = record.scenarios[s.id];
  if (!e) { bad.push(`${s.id}: not in the record`); continue; }
  const want = e.dayNight;
  if (want !== null && !VALUES.includes(want)) { bad.push(`${s.id}: the record says ${JSON.stringify(want)}`); continue; }
  tally[want || 'unknown']++;
  const file = path.join(PACKS, s.id + '.json');
  const was = fs.readFileSync(file, 'utf8');
  const pack = JSON.parse(was);
  const has = pack.scenario.dayNight;
  if ((has === undefined ? null : has) === want && (want !== null || !('dayNight' in pack.scenario))) continue;
  if (CHECK) { bad.push(`${s.id}: the pack says ${JSON.stringify(has)}, the record ${JSON.stringify(want)}`); continue; }
  if (want === null) delete pack.scenario.dayNight; else pack.scenario.dayNight = want;
  writePack(file, pack, was);
  changed++;
}
for (const id of Object.keys(record.scenarios)) if (!specs.some((s) => s.id === id)) bad.push(`${id}: in the record, not in scenarios.json`);

console.log(`day or night: ${specs.length} scenarios, ${tally.day} day, ${tally.night} night, ${tally.unknown} unknown`
  + (CHECK ? '' : `, ${changed} pack(s) written`));
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
