/* How each man looks. look(playerId, season) reads looks-data.js.
   playerId: the site's id ('jamesle01') or this game's own ('r12', or 12: his place in RAW.men). season: the year it starts in, as everywhere in this game. Leave it out for his last.
   null means not known: draw the neutral default. Nothing here is ever guessed.
   A season he did not really play (a gap year, or one past the end) gets the number and look of his nearest earlier season, or of his first.
   num00 is true for the few men who wore 00, whose num is 0. */
(function (root) {
  const A62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', Y = c => 1973 + A62.indexOf(c);
  const HAIR = { B: 'bald', Z: 'buzz', S: 'short', F: 'fade', T: 'flat', A: 'afro', G: 'bigafro', C: 'curly', L: 'long', D: 'braids', K: 'locs', M: 'mohawk', U: 'bun', R: 'receding' }, COLOR = { k: 'black', n: 'brown', b: 'blond', r: 'red', g: 'grey' }, BEARD = { n: 'none', s: 'stubble', m: 'mustache', g: 'goatee', f: 'full', b: 'big' }, GEAR = { h: 'headband', o: 'goggles', s: 'sleeve', k: 'mask', w: 'sweatbands', p: 'kneepads', i: 'highsocks', e: 'glasses' };
  let order, men; const boot = () => { if (men) return; order = []; men = {}; for (const l of root.LOOKS.men.split('\n')) { const p = l.split('|'); order.push(p[0]); men[p[0]] = p; } };
  const idOf = id => { boot(); return typeof id === 'number' ? order[id] : /^r\d+$/.test(id) ? order[+id.slice(1)] : id; }, own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null;
  const run = (q, y) => { let r = q.slice(1, 4); for (let i = 0; i < q.length; i += 4) if (Y(q[i]) <= y) r = q.slice(i + 1, i + 4); return r; };
  root.look = function (playerId, season) {
    const id = idOf(playerId), m = own(men, id), o = { num: null, h: null, w: null, tone: null, hair: null, hairColor: null, beard: null, gear: [] }; if (!m) return o; const y = season == null || isNaN(season) ? 9999 : +season;
    if (m[1] !== '-') o.h = 62 + A62.indexOf(m[1]); if (m[2] !== '--') o.w = A62.indexOf(m[2][0]) * 62 + A62.indexOf(m[2][1]);
    const n = run(m[3], y).slice(0, 2); if (n === 'oo') { o.num = 0; o.num00 = true; } else if (n !== '--') o.num = +n;
    const s = own(root.LOOKS.hand.d, id); if (!s) return o; const [b, ...ch] = s.split('|'); let v = { h: b[1], c: b[2], b: b[3], g: b.slice(4) };
    const yy = y === 9999 ? 2025 : y; for (const c of ch) if (yy >= Y(c[0]) && yy <= Y(c[1])) for (const p of c.slice(2).match(/h.|c.|b.|g.*/g) || []) v[p[0]] = p.slice(1);
    o.tone = b[0] === '-' ? null : +b[0]; o.hair = HAIR[v.h] || null; o.hairColor = COLOR[v.c] || null; o.beard = BEARD[v.b] || null; o.gear = [...v.g].map(k => GEAR[k]); return o;
  };
  /* where each value came from: { page, h, w, num, look }. A hand set look says by: 'hand'. */
  root.lookSource = function (playerId, season) {
    const id = idOf(playerId), m = own(men, id); if (!m) return null; const S = root.LOOKS.src, k = run(m[3], season == null ? 9999 : +season)[2];
    return { id, page: m[4] || null, h: m[1] === '-' ? null : S.h, w: m[2] === '--' ? null : S.h, num: k === '-' ? null : S[k], look: own(root.LOOKS.hand.d, id) ? { by: root.LOOKS.hand.by } : null };
  };
  root.lookIds = () => { boot(); return order.slice(); };
})(typeof window === 'undefined' ? globalThis : window);
