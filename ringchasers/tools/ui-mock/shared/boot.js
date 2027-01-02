/* RUN THE RAFTERS, UI MOCKUPS: what all three directions share, and nothing a player sees.
   It brings in the game's own art, read only (the rig, the people, the uniforms, the drills, the arena, the town), two frozen moments of a real run, and the one rule for a team's overall.
   A page asks for a picture with attributes:
     <i data-m="us:Harper" data-p="hold" data-f="4" data-w="120" data-z="2"></i>     a player, by club code and last name
     <i data-folk="coach" data-fr="8" data-f="4" data-w="56"></i>                   one of the invented people
     <i data-drill="spot"></i>                                                      a drill's diagram, as an svg to be styled */
(function () {
const HERE = document.currentScript.src.replace(/shared\/boot\.js.*/, ''), GAME = HERE + '../../';
const FILES = ['looks-data.js', 'looks.js', 'kits.js', 'club-maker.js', 'drills.js', 'assets/props.js', 'people.js', 'rig.js', 'motion.js', 'world.js', 'home.js', 'hoop.js', 'court.js'];
const add = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
const wants = [], M = window.MOCK = { ready: f => wants.push(f) };

/* THE TEAM OVERALL, the one rule: the best eight men, weighted by the minutes they play. The five by rank, then the next three. These are the weights the engine's own strength already uses */
const FIVE = [1.4, 1.15, 1, .8, .65], BENCH = .35;
const weigh = l => { const q = l.slice().sort((a, b) => b - a), W = [...FIVE, BENCH, BENCH, BENCH]; let t = 0, w = 0; W.forEach((k, i) => { t += k * (q[i] == null ? 60 : q[i]); w += k; }); return Math.round(t / w); };
/* attack is a man's best two of Pace, Shooting and Inside. Defense is his Defense. Same eight, same weights */
const att = m => { const l = [m.P, m.S, m.I].sort((a, b) => b - a); return (l[0] + l[1]) / 2; };
M.overall = men => { const e = men.filter(m => !m.out).sort((a, b) => b.o - a.o).slice(0, 8); return { o: weigh(e.map(m => m.o)), a: weigh(e.map(att)), d: weigh(e.map(m => m.D)) }; };
/* what they are worth tonight, on the legs they have left */
M.tonight = men => weigh(men.filter(m => !m.out).map(m => m.o - (100 - m.en) / 10).sort((a, b) => b - a).slice(0, 8));

/* TEAM IDENTITY: what a club drills is who it is. One main identity, one side trait, three steps, all in words */
M.STEPS = ['Forming', 'Known for it', 'Feared'];
M.IDS = { brk: ['Runners', 'Easy points off every miss.'], half: ['Clockwork', 'One more pass, one better shot.'], pnr: ['Two man show', 'Two men, and nobody can guard both.'], post: ['Bullies', 'They foul you, or they get dunked on.'], three: ['Bombers', 'One hot minute and it is gone.'], man: ['Lockdown', 'Their best scorer earns everything.'], zone: ['The wall', 'Nobody gets to the rim.'], press: ['Swarm', 'You never cross half court in peace.'], reb: ['Glass eaters', 'One shot. That is all you get.'], clu: ['Closers', 'They own the last two minutes.'] };
M.identity = sys => { const l = Object.entries(sys).sort((a, b) => b[1] - a[1]), st = v => v >= 8.3 ? 2 : v >= 5.5 ? 1 : 0; return { main: l[0][0], step: st(l[0][1]), side: l[1][0], name: M.IDS[l[0][0]][0], perk: M.IDS[l[0][0]][1], sideName: M.IDS[l[1][0]][0], say: M.STEPS[st(l[0][1])] }; };

const US = { t: 'us' };
M.usd = k => k >= 1000 ? '$' + (k / 1000).toFixed(2) + 'M' : '$' + Math.round(k) + 'K';
M.num = n => Math.round(n).toLocaleString('en-US');
M.pot = m => m.pot.known || m.pot.lo === m.pot.hi ? '' + m.pot.lo : m.pot.lo + ' to ' + m.pot.hi;
M.at = k => { const s = RUN[k]; s.table.forEach(r => { if (!r.men) r.men = s.roster; Object.assign(r, M.overall(r.men)); r.id = r.t === 'us' ? { main: 'brk', step: 1, side: 'man', name: 'Runners', perk: M.IDS.brk[1], sideName: 'Lockdown', say: 'Known for it' } : M.identity(r.sys); if (r.t === 'LAL') Object.assign(r.id, { step: 2, say: 'Feared' }); r.short = r.t === 'LAC' ? 'LA Clippers' : r.city; }); s.us = s.table.find(r => r.t === 'us'); s.of = t => s.table.find(r => r.t === t); return s; };
M.club = t => t === 'us' ? RUN.mar.club : t;
M.kit = (t, how) => KITS.of(M.club(t), 1988)[how || 'home'];
M.color = t => t === 'us' ? RUN.mar.club.c : KITS.main(t, 1988);
M.man = (t, name, when) => (when || M.S).of(t).men.find(m => m.n === name || m.i === name);
M.dress = (t, m, how) => ({ p: m.p, no: m.no, ...(typeof how === 'object' && how ? how : M.kit(t, how)), look: PPL.lookOf(m, 1988) });

/* a picture with the empty edges cut away, so a page can stand a man exactly where it wants him */
const trims = new Map();
function trim(c) { if (trims.has(c)) return trims.get(c); const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data; let a = c.width, b = 0, t = c.height, e = 0; for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 20) { if (x < a) a = x; if (x > b) b = x; if (y < t) t = y; if (y > e) e = y; } const k = PPL.cv(b - a + 1, e - t + 1); k.getContext('2d').drawImage(c, -a, -t); trims.set(c, k); return k; }
M.pic = (t, name, pose, face, z, how, when) => trim(PPL.card(M.dress(t, M.man(t, name, when), how), pose || 'idle', face == null ? 4 : face, z || 2));
/* h: how tall he is on the page, in css pixels. No h: one of his pixels is one of the page's */
M.put = (el, c, w, h) => { const k = PPL.cv(c.width, c.height); k.getContext('2d').drawImage(c, 0, 0); if (h) { k.style.height = h + 'px'; k.style.width = h * c.width / c.height + 'px'; } else { w = w || c.width; k.style.width = w + 'px'; k.style.height = w * c.height / c.width + 'px'; } k.style.imageRendering = 'pixelated'; k.style.display = 'block'; el.append(k); return k; };
const STAFF = { coach: { sheet: 'short_flatcap', skin: '#f2c9a0', hair: '#9a9a98', beard: 'tache', hat: '#5b4636', fem: false, bald: false, top: 'collar', topC: '#fdfbf4', pants: '#2f3b52', specs: null, shorts: false } };
M.folk = k => k === 'coach' ? PPL.someone(5, { ...STAFF.coach, shirt: RUN.mar.club.c }) : PPL.someone(+k || 12, { shorts: false });

/* A DRILL'S DIAGRAM, out of the game's little chalk language, as an svg of plain strokes. Classes say what a thing is, the direction says what it looks like: .c court, .o ours, .x theirs, .a a run, .p a pass, .b the ball */
M.drill = id => { const f = n => Math.round(n * 10) / 10, out = [], line = (c, ...a) => out.push(`<path class="${c}" d="M${f(a[0])} ${f(a[1])}L${f(a[2])} ${f(a[3])}"/>`), tip = (c, x0, y0, x1, y1) => { const t = Math.atan2(y1 - y0, x1 - x0); out.push(`<path class="${c} tip" d="${[2.5, -2.5].map(s => `M${f(x1)} ${f(y1)}L${f(x1 + Math.cos(t + s) * 4)} ${f(y1 + Math.sin(t + s) * 4)}`).join('')}"/>`); };
  for (const w of BOOK.D[id].art.split(' ')) { const k = w[0], a = w.slice(1).split(/[,>]/).map(Number);
    if (k === 'H') out.push('<path class="c" d="M8 1.5H20M14 1.5V5"/><circle class="c" cx="14" cy="6.6" r="1.9"/>'); if (k === 'u') out.push('<path class="c" d="M2 3C2 24 26 24 26 3"/>');
    if (k === 'o') out.push(`<circle class="o" cx="${a[0]}" cy="${a[1]}" r="2.7"/>`); if (k === 'x') out.push(`<path class="x" d="M${a[0] - 2.2} ${a[1] - 2.2}l4.4 4.4m0-4.4l-4.4 4.4"/>`); if (k === 'b') out.push(`<circle class="b" cx="${a[0]}" cy="${a[1]}" r="2"/>`);
    if (k === 'a') { line('a', ...a); tip('a', ...a); } if (k === 'p') { line('p', ...a); tip('p', ...a); }
    if (k === 'z') { const L = Math.hypot(a[2] - a[0], a[3] - a[1]), nx = -(a[3] - a[1]) / L, ny = (a[2] - a[0]) / L; let d = `M${a[0]} ${a[1]}`; for (let i = 1; i <= 6; i++) { const s = i === 6 ? 0 : i % 2 ? 2.5 : -2.5; d += `L${f(a[0] + (a[2] - a[0]) * i / 6 + nx * s)} ${f(a[1] + (a[3] - a[1]) * i / 6 + ny * s)}`; } out.push(`<path class="a" d="${d}"/>`); tip('a', ...a); }
    if (k === 's') out.push(`<path class="c" d="M${a[0] - 3} ${a[1]}h7m-3.5 0v4"/>`); if (k === 'c') out.push(`<path class="b" d="M${a[0]} ${a[1] - 4}l3 6h-6z"/>`); if (k === 'l') line('c', ...a);
    if (k === 'r' || k === 'k' || k === 't') out.push(`<rect class="c" x="${a[0]}" y="${a[1]}" width="${a[2]}" height="${a[3]}"/>`); if (k === 'e') out.push(`<path class="c" d="M${a[0] - 6} ${a[1]}q6-7 12 0q-6 7-12 0z"/><circle class="o" cx="${a[0]}" cy="${a[1]}" r="1.6"/>`);
    if (k === 'h') out.push(`<path class="x" d="M${a[0]} ${a[1] + 3}l-3-3q0-3 3-1.500q3-1.500 3 1.500z"/>`); if (k === 'w') out.push(`<path class="c" d="M${a[0] - 11} ${a[1]}h22M${a[0] - 8} ${a[1] - 5}v10M${a[0] + 8} ${a[1] - 5}v10"/>`); if (k === '~') out.push(`<path class="p" d="M${a[0]} ${a[1]}q3-4 6 0t6 0t6 0"/>`); if (k === '@') out.push(`<circle class="c" cx="${a[0]}" cy="${a[1]}" r="5"/><path class="a" d="M${a[0]} ${a[1] - 3}v3h2"/>`);
  } return `<svg class="dr" viewBox="0 0 28 28" aria-hidden="true">${out.join('')}</svg>`; };

M.fill = root => { root = root || document;
  root.querySelectorAll('[data-m]').forEach(e => { if (e.done) return; e.done = 1; const d = e.dataset, [t, n] = d.m.split(':'); M.put(e, M.pic(t, n, d.p, d.f == null ? 4 : +d.f, +d.z || 2, d.k), +d.w || 0, +d.h || 0); });
  root.querySelectorAll('[data-folk]').forEach(e => { if (e.done) return; e.done = 1; const d = e.dataset; M.put(e, trim(PPL.folk(M.folk(d.folk), d.fr == null ? 8 : +d.fr, d.f == null ? 4 : +d.f)), +d.w || 0, +d.h || 0); });
  root.querySelectorAll('[data-drill]').forEach(e => { if (e.done) return; e.done = 1; e.innerHTML = M.drill(e.dataset.drill); }); };
/* one of a set is picked: a tap moves the mark, and the page is told */
M.pick = (sel, fn) => { const l = [...document.querySelectorAll(sel)]; l.forEach((b, i) => b.addEventListener('click', () => { l.forEach(q => q.setAttribute('aria-pressed', q === b)); if (fn) fn(i, b); })); };
M.trim = trim;

(async () => { await add(HERE + 'shared/data.js'); for (const f of FILES) await add(GAME + f); window.INLINE = {}; for (const s of [...SHEETS.flatMap(s => [s + '.png', s + '_p.png']), 'props.png']) INLINE['assets/' + s] = GAME + 'assets/' + s; await PPL.load(); await document.fonts.ready; await Promise.all([...document.fonts].map(f => f.load().catch(() => 0))); if (document.readyState === 'loading') await new Promise(r => addEventListener('DOMContentLoaded', r)); M.S = M.at(document.documentElement.dataset.when || 'mar'); for (const f of wants) await f(M.S); M.fill(); document.documentElement.dataset.ok = 1; })();
})();
