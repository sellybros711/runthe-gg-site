/* NO TEXT A NEW PLAYER COULD MISREAD: node tools/copy-check.mjs [--glossary]
   The words that were misread once, or could be, and the word to use instead. It reads every string there is (tools/copy-list.mjs) and fails when one of them comes back, when a thing has two names,
   when a line has a slot nobody fills, or when a line says he or it with nobody there. A new term is a row in GLOSSARY, a word you retire is a row in BANNED with the reason.
   What this cannot see, whether a line is TRUE, is tools/copy-truth.mjs and tools/voices.mjs */
import { all, FILES } from './copy-list.mjs'; import { createRequire } from 'module'; const require = createRequire(import.meta.url);
/* ONE WORD FOR ONE THING: [the word, what it is, never] */
export const GLOSSARY = [
  ['OVR', 'how good a man or a team is now, out of 100. A team: its best ten men', 'rating points, "a 67"'],
  ['could reach', 'how good a man could get. A range until you know him. At his best: no higher than now. May retire soon: about to go', 'could be, POT, potential, near the end'],
  ['identity', 'what practice makes a team: Runners, Clockwork, The wall. The second one is the second identity', 'name, play style, side'],
  ['Forming, Well known, Feared', 'the three steps of an identity', 'Known for it, level'],
  ['team strengths', 'the eight bars. In words: Weak, OK, Strong', 'team shape, Thin, Fine'],
  ['XP', 'what a man earns in a drill. 100 is one point of a skill, and the words say so where it first shows', 'points, progress, experience'],
  ['Shooting, Inside, Playmaking, Speed, Defense, Rebounds, Stamina, Clutch', 'the eight, for a drill, a strength and a skill', 'Plays, Glass, Legs'],
  ['season, stretch', 'a season has four stretches: one practice, about 20 games and a big night', 'month, period, spell, year one'],
  ['practice, drill, combo', 'a practice is one session. Drills go in its slots. Drills that work together are a combo', 'session, day, click, trick'],
  ['clash', 'two drills that cost each other half', 'fight'],
  ['big night', 'the game at the end of a stretch that you watch', 'the big one'],
  ['playoffs', 'after the season. The last round is The Finals', 'the spring (a voice may say it as the time of year)'],
  ['starters, bench', 'who starts, and everybody else', 'the five, second unit, depth'],
  ['energy', "what is left in one man, out of 100. Worn out: under 50", 'legs, gas'],
  ['effort', 'how hard a drill is', 'legs'],
  ['rookie, kid, veteran', 'first season, first four seasons, the old ones', 'old hand, old head'],
  ['payroll, cap, cap space', 'what players are paid, the most it should come to, and what is left under it', 'wages, wage line, wage room, salary, room'],
  ['deal', "a player's contract: a price a year and a number of years", 'contract. And never a trade'],
  ['trade, trade calls', 'swapping men with a club, and the clubs that want to', 'deal, the phone'],
  ['patience', 'how many poor offers their GM hears before he leaves the talks', 'mood (a player has that), interest'],
  ['release, leave, fire', 'you let a player go now, a player goes when his deal ends, you let staff go', 'let go, walk, cut'],
  ['tickets, ticket money', 'what the building brings in', 'the gate'],
  ['bills', 'payroll, staff and upkeep together', '-'],
  ['fans, crowd', 'the people who follow the club, and the ones in the building tonight', 'the town for a number'],
  ['club, team', 'the business and its people, and the men on the floor', 'franchise, organization'],
  ['play our game, stop their strength', 'the one choice before a big night and in a series', 'take theirs away, homework'],
  ['the promise', 'one a season, to the town. Kept or broken. One over three seasons is a long promise. How hard: Should be doable, Could go either way, A long shot', 'goal, pledge, vow, a stretch'],
  ['Decade Score, season score', 'the number after ten seasons, and what each season adds to it', 'the score, strike the score'],
  ['start over', 'delete this club and begin again', 'new run, restart'],
  ['temperament', 'what kind of player he is to work with, made up by the game: Competitor, Homebody. It never changes', 'personality, character, trait'],
  ['mood', 'how he feels about your club: Happy, Content, Restless, Unhappy', 'morale, emotional status'],
  ['unlocked, unlock', 'what you discover and what is counted: combos, archetypes, drills', 'found, find, discovered'],
  ['archetype', 'what a man does on the court: Shooter, Stopper. He has one, and may learn a second. Written once, ROLES.WORD in roles.js', 'role, job, position, fit'],
  ['advanced archetype', 'one nobody has at the start. It is unlocked, never hinted at', 'found, secret, hidden, class'],
  ['New to it, Knows it, Good at it, Mastered', 'how well a man knows his archetype', 'level, rank, stars'],
  ['Dev Squad', 'where young players play all season, away from the club. Development squad where it is explained. He is sent there, and called back', 'minors, farm, affiliate, assigned'],
  ['Novice, Proven, Elite', 'how good somebody on your staff is, and how far film can take him: five levels in each. Never said of a player', 'rookie, tier, stars'],
  ['your focus, focus player', 'the one man whose Game film goes by itself, to raise what he could reach', 'project, mentee, protege'],
  ['Game film', 'what you spend on one man, or on your staff, to make him better, film where space is tight. Earned, never bought', 'tape, video, points. And never a drill'],
];
/* [what, why, where not to look]. A voice (voices-lines.js, booth.js) talks. A page tells. So a few are for pages only */
const V = /^(voices-lines|booth)\.js$/, BANNED = [
  [/\b(no|club's|team's|their|our|its) name\b|\bname yet\b|goes by\b/i, 'a new player reads "name" as the name of the club. Say identity'],
  [/\bwork with (him|\{)/i, 'the key is Train. Say train him'],
  [/play style|way to play/i, 'say identity'],
  [/known for it|not formed yet, |\bname steps?\b/i, 'the step is Well known'],
  [/team shape/i, 'reads as fitness. Say team strengths'],
  [/^(Thin|Fine|Thinner)\.?$|\bthin at\b/, 'say Weak, OK or Strong'],
  [/^Running$|\bhigh Running\b|with Running|Running \d|Ball skills/, "a man's skill is Playmaking (assists and steals), the fast break is Speed", null, 'running'],
  [/^(Plays|Glass|Legs)$|\bthe glass\b|\bGlass\b(?! eaters)/, 'the categories are Playmaking, Rebounds and Stamina', null, 'glass'],
  [/\bCould be\b|\bcould be \{|\bPOT\b|\bpotential\b|He is what he is|Near the end|^near the end$/, 'say could reach, at his best, or may retire soon'],
  [/\bYear \{|\bin year one\b|\byear \d+\b/i, 'Year 14 could be his contract. Say 14th season'],
  [/\bgate\b/i, 'insider for ticket money', null, 'gate'],
  [/\bthe spring\b|last spring|this spring/i, 'say playoffs', V],
  [/(?<!three point |free throw |the )\bline\b(?! of| down|s)/i, 'which line? Three point line, free throw line or half court', V, 'line'],
  [/(over|under|near|on|to|for|in) the line\b/i, 'which line? The game has four', null, 'line'],
  [/\bof room\b|^Room\b/, 'room for what? Say cap space'],
  [/\bwages?\b|\bsalar(y|ies)\b(?! cap)/i, 'say payroll, the cap and cap space'],
  [/\bfranchise\b/i, 'say club'],
  [/\bthe phones?\b|phones go dead/i, 'say trade calls, or that trades close', null, 'phone'],
  [/\bold (hand|head)s?\b/i, 'say veteran', null, 'old'],
  [/\b(this|the|your|our|best) five\b(?! to finish)/i, 'say starters', V, 'five'],
  [/\bthe five are\b|This five\b/, 'say starters'],
  [/\bnew run\b|\bthis run\b|\bold run\b|run ends/i, 'a run is also a winning run. Say start over, or this club'],
  [/ride the five|play it straight|go deep|clear out|push it\b|horns|draw one up|shot off a screen|on you go|hang it up|hit the showers|answer to (you|them|us)|has an answer/i, 'a coach saying on a page. Say what it does', /^booth\.js$/],
  [/take (theirs|it) away|take away theirs|homework/i, 'say stop their strength', V, 'homework'],
  [/\bclick(s|ed)?\b/i, 'say combo', null, 'click'],
  [/\bfights?\b(?! back)/i, 'two drills clash', null, 'fight'],
  [/the bounces/i, 'say luck'],
  [/extra time/i, 'say overtime'],
  [/second unit|\bdepth\b|\bgassed\b|spell the starters/i, 'say the bench, or worn out', /^voices-lines\.js$/],
  [/look closer|the numbers$|^Something big/i, 'a button says what it opens', null, 'aria'],
  [/\b(let him walk|walks away|let .* go)$/i, 'reads as harmless. Say release, leave or fire'],
  [/\bput (you|us) out\b|for real\?|dapped|\bdropp?(s|ed)? \{|drops \{/i, 'slang that hides what happened'],
  [/\bYMCA\b/, 'a real organization'],
  [/\b(found|find|finds|discover(s|ed)?)\b[^.|]*(\bcombos?\b|\bdrills?\b|\barchetypes?\b)|(\bcombos?\b|\bdrills?\b|\barchetypes?\b)[^.|]*\b(found|find|discover(s|ed)?)\b|\{\} of \{\} found|\b(all|not) found\b|still to find|nobody has found/i, 'say unlocked. Combos, drills and archetypes are unlocked, never found'],
  [/\broles?\b/i, 'say archetype, from ROLES.WORD in roles.js. And one is unlocked, not found'],
  [/\bannex\b|\bd-squad\b/i, 'an old name of it. Say Dev Squad, or development squad where there is room (NAME and LONG in dev.js)'],
  [/\b(game tape|own tape|the tape|opponent film|film and talk|film session)\b/i, 'film is what you spend on a man, and a drill never costs it. Say Game film, or what the drill does'],
  [/play like \{\}\.|\{\} lower\.?$|\{\} better\b|\{\} over$/, 'a number with nothing to say of what. OVR, dollars, energy', V, 'num'],
];
/* what is left on purpose, and why. The first list is pages other people are building right now: they take the words above when they land */
const LEFT = [
  ['The spring will tell.', 'promise'], ['The rules changed too much', 'title'], 
  ['Team overall {}. Team identity: {}. Look closer', 'read aloud, with what it opens'],
  ['Lock the gate', 'the name of a combo'], ['Homework', 'the name of a combo'], ['Legs', 'the old filing of a drill, never on a page'], ['Glass', 'a short form nobody sees'], ['No easy catch', 'the name of a combo'],
  ['Money at the line', 'the name of a combo'], ['This page gets a line after every season.', 'a line of text'], ['War on the glass', 'the name of a drill'], ['Clean glass', 'the name of a combo'], ['Line sprints', 'the name of a drill'],
];
const DASH = new RegExp('[' + String.fromCharCode(8210, 8211, 8212, 8213) + ']'), said = t => t.replace(/\{[a-z]\w*\}/gi, '{}').replace(/^[a-z]\.[\w.]+$/, ''), L = all(), bad = [], say = (l, why) => bad.push(`${l.file}:${l.line}  "${l.text}"  ${why}`), left = t => LEFT.some(([x]) => t === x || x.length > 14 && t.startsWith(x));
for (const l of L) { if (left(l.text) || /^[a-z]+:/.test(l.text)) continue; for (const [re, why, skip] of BANNED) if (!(skip && skip.test(l.file)) && re.test(said(l.text))) say(l, why); if (/undefined|\bNaN\b|\[object/.test(l.text)) say(l, 'a hole'); if (DASH.test(l.text)) say(l, 'a dash'); }
/* a page may not start with he or it when nobody was named. These were read where they stand, and somebody is there */
const THERE = /^(He got here|It can hang here if he retires|He played full minutes|He just got here|He needs|He gets a lot|He is hurt|He is out|He can|He saves|He fits|He wears|He wants an answer|He stays|He asks|He held|He was|He steadies|He gets a start|He gets better|He learned|He started|It is tied|It was \{|It takes|It also takes|It opens|It has|It made|It won|It was your first|It was never boring|It stays|It is final|It costs you nothing|It clicked|It happens|That is your best|That is all of them|That is a reach|That is \{|They (get a lot more|serve|shoot two|have the ball|have seen|will be|will name|beat|gain|sign|are still|cover)|This (season|page|is our group|club is deleted)|This what|It becomes|It is gone when|It comes in a summer|It adds to|It costs|It runs for|They limit|He played for you|He is one from|He keeps|He is OVR|He calls games)/;
for (const l of L) if (/^(ui|board|office|flow|yearend|start|roles-page|promises|awards|records|reveals|draft-night|club-maker)\.js$/.test(l.file) && /^(He|She|They|It|This|That|Them|These|Those)\b/.test(l.text) && !THERE.test(l.text.replace(/^(He|It|That)'s /, '$1 is ').replace(/^They're /, 'They are ')) && !/^(These (starters|clash|rookies)|Those drills|This season)/.test(l.text) && !left(l.text)) say(l, 'who? Nobody is named before it. Name him, or add it to THERE once you have read it on its screen');
/* the eight and the words for them come from one place */
globalThis.window = globalThis; for (const f of ['data', 'drills', 'looks-data', 'looks', 'game', 'sim']) require(`../${f}.js`); require('../booth.js'); require('../voices-lines.js');
/* a slot is blank by the time the list above is read, so a line that names a combo is looked at whole */
for (const l of L) for (const t of l.text.split('|')) if (/\{combo\}/.test(t) && /\b(found|find|discover(s|ed)?)\b/i.test(t)) say({ ...l, text: t }, 'say unlocked. A combo is unlocked, never found');
/* the word for an archetype is typed once, in roles.js, and read from there everywhere else. So it can be changed with one edit */
{ const W = globalThis.ROLES.WORD, typed = new RegExp(`\\b(${W.one}|${W.many})\\b`, 'i'), own = readFileSync(join(HOME, 'roles.js'), 'utf8').split('\n').findIndex(l => l.startsWith('const WORD = ')) + 1; for (const l of L) if (typed.test(l.text) && !(l.file === 'roles.js' && l.line === own)) say(l, 'never typed by hand. Read it from ROLES.WORD in roles.js'); }
const B = globalThis.BOOK, eight = Object.values(B.CATS).map(c => c.n), first = GLOSSARY.find(g => g[0].startsWith('Shooting'))[0].split(', '); if (eight.join() !== first.join()) bad.push('drills.js  the eight are not the ones in the glossary: ' + eight.join(', ')); if (B.STEPS.slice(1).join(', ') !== GLOSSARY.find(g => g[0].startsWith('Forming'))[0]) bad.push('drills.js  the steps are not the ones in the glossary: ' + B.STEPS.join(', '));
/* slots: a voice line only holds slots its trigger gives, a booth line only the ones words() fills. And a booth line that calls a man by a slot of a pass is fair only after one (booth.js, fair) */
import { readFileSync } from 'fs'; import { HOME } from './copy-list.mjs'; import { join } from 'path'; const src = f => readFileSync(join(HOME, f), 'utf8'), known = new Set([...src('booth.js').match(/const val = \{[\s\S]*?\}\}?;/)[0].matchAll(/\b([A-Za-z]\w?\d?|ser2?):/g)].map(m => m[1])), G = globalThis.BOOTH; for (const o of ['CALL', 'WHY', 'SHOWS', 'SPRING']) for (const k in G[o]) for (const t of G[o][k]) for (const m of t.matchAll(/\{(\w+)\}/g)) if (!known.has(m[1])) bad.push(`booth.js  ${k}: nobody fills {${m[1]}} in "${t}"`);
const vs = src('voices.js'); for (const [id, q] of Object.entries(globalThis.VOICE_LINES)) for (const t of Array.isArray(q) ? q : Object.values(q).flat()) { if (/\d/.test(t.replace(/\{\w+\}/g, ''))) bad.push(`voices-lines.js  ${id}: a digit written by hand in "${t}"`); for (const m of t.matchAll(/\{(\w+)\}/g)) if (!new RegExp(`\\b${m[1]}(:|,| \\}|\\})`).test(vs)) bad.push(`voices-lines.js  ${id}: nobody fills {${m[1]}}`); }
/* never wordy: [who says it, most words, most sentences, which files]. A slot counts as a word. A line behind a details tap may explain, everything else may not. A longer line is cut, not let in: LONG is short, and says why */
const PAGE = /^(index\.html|start|ui|board|decide|office|flow|yearend|parts|places|home|court|arena|arena-page|stands|crowd|night|refs|sim|game|voices|film|roles-page|records|reveals|draft-night|hall|club-maker|teams|awards|account|decades|dev|dev-page|guide|offseason|money|schedule|box|mood|mood-page|focus-page)(\.js)?$/, KINDS = [['a promise (all of what it takes)', 15, 3, /^promises\.js$/], ['a page', 13, 2, PAGE], ['a drill, a perk or a role', 12, 2, /^(drills|roles)\.js$/], ['the coach in the huddle', 12, 2, /^huddle\.js$/], ['the commissioner', 13, 2, /^awards-lines\.js$/], ['a voice', 14, 2, /^voices-lines\.js$/], ['a rival GM or a free agent', 14, 2, /^gm-lines\.js$/], ['the booth', 11, 1, /^booth\.js$/]], TAP = [24, 3];
/* what stands behind a tap: How the game works, How practice works, What the numbers mean, and how a role was found */
const tapped = new Set([['office.js', 'function guide()'], ['board.js', 'function guide()'], ['ui.js', 'What the numbers mean']].flatMap(([f, w]) => readFileSync(join(HOME, f), 'utf8').split('\n').flatMap((l, i) => l.includes(w) ? [f + ':' + (i + 1)] : [])));
const LONG = [['Alabama:', 'the states and towns of a picker, a list and not a line'], 
  ['Ring Chasers. {} {}, {} to {}.', 'the text he shares: the whole decade in one line'], ['{}-{} this stretch.', 'numbers: the record, the score and the top scorer'], ['{} {} {} energy.', 'numbers: who is tired, who rested, new fans'],
  ['Nobody is working on {}.', 'what he loses and when'], ['Both. He\'s a free agent.', 'three things to do, and each one can break it'],
  ['One hand. Close in.', 'a drill called out in beats'], ['High hand. Good target.', 'the same'], ['Feel him. Seal him.', 'the same'], ['Eyes shut. Ball in.', 'the same'],
];
const count = t => t.replace(/\{[^}]*\}/g, 'x').split(/\s+/).filter(x => /[A-Za-z0-9$]/.test(x)).length, ends = t => (t.match(/[.!?](?=\s|$)/g) || []).length;
const wordy = (at, t, kind, most, full) => { if (LONG.some(([x]) => t.startsWith(x))) return; const n = count(t), s = ends(t); if (n > most || s > full) bad.push(`${at}  "${t}"  too wordy: ${n} words, ${s} sentences. ${kind} gets ${most} and ${full}. Cut it`); };
for (const l of L) for (const [kind, most, full, re] of KINDS) if (re.test(l.file) && !/^[A-Z][a-z]+([ ,][A-Z][a-z]+){9}|^[a-z]{3,4}( [a-z]{3,4}){9}/.test(l.text)) { const tap = tapped.has(l.file + ':' + l.line) || l.file === 'roles.js'; for (const t of l.file === 'huddle.js' ? l.text.split('|') : [l.text]) wordy(`${l.file}:${l.line}`, t, tap ? 'a line behind a tap' : kind, tap ? TAP[0] : most, tap ? TAP[1] : full); }
/* a perk line is said of us and of them, so it may not say you, your, we or us */
for (const k in B.SYS) for (const p of B.SYS[k].perks) for (const t of [p[0]].flat()) if (/\b(you|your|we|us|our|they)\b/i.test(t)) bad.push(`drills.js  ${B.SYS[k].n}: "${t}" is read on our page and on a rival's. It may not say you, we or they`);
if (process.argv.includes('--glossary')) for (const [w, is, no] of GLOSSARY) console.log(`${w}: ${is}. Not: ${no}`);
try { (await import('child_process')).execFileSync(process.execPath, [join(HOME, 'tools/stamp.mjs'), '--check']); } catch (e) { bad.push('index.html  an old stamp. Run: node tools/stamp.mjs'); }
console.log(`${L.length} pieces of text in ${FILES.length} files, ${GLOSSARY.length} terms, ${BANNED.length} kinds of word that may not come back`); console.log(bad.length ? `${bad.length} to fix\n  ` + bad.join('\n  ') : 'Nothing a new player could misread, as far as words go'); process.exit(bad.length ? 1 : 0);
