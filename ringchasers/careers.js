/* RING CHASERS: ONE CAREER FOR EVERY MAN IN THE LEAGUE, yours and everybody else's. No page in here: it runs in node too. sim.js calls it (load, grow, ahead, nextSeason), clubs.js too.
   REAL HISTORY SETS THE OPENING DAY, and from then on this world runs by itself. What a man really did says what he COULD be (how high, and how long he keeps it) and nothing else. It never ends anybody: a file that stops because it is still being
   written, or because he was hurt or left early, is not the end of a career here.
   A CAREER IS A CURVE. He climbs toward the best he has in him (top), a share of what is left each summer, less as he gets older (SHARE). He keeps it until he turns (turn: about 26 or 27, a great one 29, by position, by how good he is, and by a lean of his own). After that
   he loses a little more every year (fall). Each season he is a bit over or under his curve (LUCK) and comes back to it. An injury that costs a season can take something for good (KNOCK).
   HE STOPS when he wants to (quits: his age against how good he still is and how good he was), or when no club wants him any more (clubs.js). The better he is, the longer he stays. A man people came to see says so a year ahead (S.last).
   The numbers were fitted to the 2,662 real men of data.js and are held to them by tools/world.mjs, which prints both. */
(function (root) {
const A62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', clamp = (v, a, b) => Math.max(a, Math.min(b, v)), X = () => root.SIM, LAST = 2025;
/* made by tools/build-careers.mjs */
const AGES = /*AGES*/'---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------3--------7----9--7778-877777-76-6777-75-68-76-7--97--68-----7--86-8---7---77-----6-878---798776----6-----79--6---------7-77777-7677-777787887797-87-77767876777873877-777777776787776777777767778878788677777777-8-787878787777577774777877877777877-7678777777777777777778787778686877776877787787777786777777775778879778786777787787A788-7877787776777776688777767766987777767778A88779968777787787888877777798867787687778777698B888867789777877-9677778777897777777787777777766777877777977A788877978-8978677787887A7777888787887887878797578777767877977778788B877878787788678777-8767886787787768788777-788796887787767777868777778888878687-88878777877677A7878765797-9777878-87876778-9779778788-867788877777-7888-7786877-A7767-97777-787776796787877-76--7777-8----77777978768768777788787577677878-8797877877877-6887875-977--887878787-86768-78777-8-899667786-89786876-977-78-867-8878777B-6-887887-788677-5--98848896-77677677-887677577765-977-7688676736776746-7-67-57777-7858-77676--678777668987-96-7-878577883--97886377-76-47---858877889--7876764784767675997768--5557-587779--887788-735--77795-67784877-66-957-767775868887-77455-698455-766887-687--59447595-7--575464-878387768-878668687-84677-83884774-58664-5-66-47-77799-677--7898757-56547-7A7696A777--448-4878685676-78-68-5878-5876978747656876498746677-4-764--7663787-498-84468-974838644757474--78-897--644884869-6758-7--756-6757766-37466-4468-86854--75755-7-5375888-5438866577777-65--77-66646776775367798-9-5755--5-86765446446-7658----5467578-5857765746775-55675557866-7745575763-5795-67766---677587967957757778654745567557-677777-7--5-586555684787487-77-65-8-76A75857--57465-45-4745-675867-87456-7---67667768775745866766548-776-7486587-67658576-4-75--64487-667566675464--9-57---8-67-55655578-547885655676--677649-47757786-7575757556-777-768-87454688476--8775-44-6-65-56466-67--455-575-7847-4454754-8-674645745865875447-6-78567-56786-878--87647-66654-46--5---97-96--557556-4454544678565--674-845--47--5-6--74--8-767758565---56477448-855---575778555-68569556--547-58459447757-6-756-448665759458-45-6-47575674485-4867-5-6646469445--648--657858A-485-544-648455478445-5--86467C6576C5446A948---466-4--44A4---58476-69594545746-7464-4645545655--7-45556-655647854445-549--4-585--788676867--54555756557478545-745A8654565-6548546446-57-456--74665455-4C-4764444767C958465-4984558-855477-468-746-655465C8878448747-5-5-5564546-798-6-45555-7476949555B87658A577569A78-66-65-7A6558857-6B5585464544564-7544545887A4-7998EC85-8888976878D4A9649555B6497-C78475BA4I9544';
/* HOW OLD. The year he turns n is the year the season starts in, so this is his age at the turn of the year. A birthday nobody knows is a guess (22 at the draft, 24 without one) and known() says so. A page may only print a known one */
const guess = m => m.made ? m.by : m.dr ? 22 : 24, from = m => m.dr || m.first, letter = m => m.made ? '-' : AGES[+m.i.slice(1)] || '-', known = m => !!m.made || letter(m) !== '-';
const age = (m, y) => m.made ? y - m.by : y - from(m) + (letter(m) === '-' ? guess(m) : A62.indexOf(letter(m)) + 15);

/* THE CURVE */
const SHARE = [.32, .33, .34, .37, .37, .35, .31, .25, .18, .12, .07, .04], KID0 = 18;   // the share of the gap he makes up in a summer, from age 18 on, before minutes and teachers
const HOLD = .3, BACK = .4;      // past his turn: how fast he comes back to his curve from under it, and at any age from over it
const TURN = { PG: 26.6, SG: 26.5, SF: 26.3, PF: 26, C: 26.4 }, LEAN = 1.6, GUIDE = .5;   // LEAN: how much men differ. GUIDE: how much of his real shape counts, when his file shows one
const fall = (x, k) => x <= 0 ? 0 : k * (.55 * x + .165 * x * x);   // what he has lost x years after his turn
const LUCK = 2.4, luck = o => LUCK * (1 + clamp((88 - o) * .035, 0, .35));   // the great ones are steadier
const share = a => SHARE[clamp(Math.floor(a) - KID0, 0, SHARE.length - 1)];
/* one summer. m: { o, y, age, p, top, tn, tk, tl }. tn, tk and tl are his own turn, how fast he falls and how fast he learns. Left out, it is the usual man at his position, and that is all a page, a price or a bot may ask with.
   inp: k scales the climb, d the fall, x is a bonus, off is training that wears off */
function grow(m, pot, inp, luck) {
  const a = m.age || 21 + (m.y || 1), old = (m.y || 0) >= X().PRIME, tn = m.tn || TURN[m.p] || 28.4, k = m.tk || 1, o = m.o - (inp.off || 0), f0 = fall(a - tn, k), f1 = fall(a + 1 - tn, k), top = m.top || (old ? o + f0 : pot), gap = top - f0 - o;
  const up = gap > 0 ? gap * (a >= tn ? HOLD : Math.min(1, share(a) * inp.k * (m.tl || 1))) + (inp.x || 0) : gap * BACK, down = (f1 - f0) * inp.d; return { up, down, luck: luck || 0, o: clamp(o + up - down + (luck || 0), 50, 97) };
}
/* HIS OWN SHAPE: when he turns, how fast he falls after it, and how fast he learns before it (some never get to where they could have been). Seeded, with his real file as a guide: the last age he was still near his best. A man still playing in the last season of the file has shown only that he lasted this long */
const shapes = new Map(), near = m => { const ys = Object.keys(m.r).map(Number), pk = Math.max(...ys.map(y => m.r[y].o)); return { pk, last: Math.max(...ys), at: Math.max(...ys.filter(y => m.r[y].o >= pk - 4)) }; };
function shape(seed, m) {
  const key = seed + m.i; let q = shapes.get(key); if (q) return q; if (shapes.size > 9000) shapes.clear(); const r = X().rng(seed + ':shape' + m.i), f = near(m), p = m.r[f.at].p, base = TURN[p] + clamp((f.pk - 80) * .16, -.8, 2.6), mine = base + r.n() * LEAN; let tn = mine;
  if (!m.made) { const real = age(m, f.at), open = f.last >= LAST; if (real > base) tn = mine + (Math.min(real, 40) - base) * GUIDE; else if (!open && f.last - f.at > 2) tn = mine + Math.max(-2.5, real - base) * GUIDE * .6; }
  q = { tn: clamp(tn, 25.5, 35), tk: clamp(1 - clamp((f.pk - 86) * .015, 0, .15) + r.n() * .16, .6, 1.4), end: r.n() * 2.3, tl: clamp(m.made ? .93 + r.n() * .45 : 1 + r.n() * .25, .25, 1.6) }; shapes.set(key, q); return q;
}

/* WHEN HE STOPS. end: his own lean, in years. The odds he is done after a season at this age */
const STAY = { at: 35.3, top: .28, now: .24, wide: .95 }, KNOWN = 85;   // KNOWN: the best he had in him that makes his last season an event
const quits = (a, o, top, end) => a < 31 ? 0 : 1 / (1 + Math.exp((STAY.at + STAY.top * (Math.max(74, top) - 85) + STAY.now * (o - 76) + (end || 0) - a) / STAY.wide));
const star = (o, top) => Math.max(o, top) >= KNOWN;

/* INJURIES, the whole league, by the seed: nothing is kept in a save. None is short (the owner's call): the least is a stretch, about 20 games. They are fewer than real ones, and longer. [the odds, how many stretches], and what a long one can take from him for good */
const HURT = [[.045, 1], [.045, 2], [.028, 3], [.018, 5]], KNOCK = { 3: [0, 2], 5: [1, 4] }, FRAIL = a => a > 31 ? 1 + (a - 31) * .07 : 1;
/* { from: the stretch it happened after the start of (0 to 3), n: stretches, knock } or null */
function injury(S, i, y, a) { const r = X().rng(S.seed + ':inj' + i + y); let x = r() / FRAIL(a); for (const [p, n] of HURT) { if (x < p) { const k = KNOCK[n]; return { from: Math.floor(r() * 4), n, knock: k ? k[0] + r() * (k[1] - k[0]) : 0 }; } x -= p; } return null; }
/* how many stretches more he is out, counting this one. A long one runs on into the next season */
function hurt(S, i, y, k, a) { const q = injury(S, i, y, a); if (q && k >= q.from && k < q.from + q.n) return q.from + q.n - k; const w = y > start(S) && injury(S, i, y - 1, a - 1); return w && w.from + w.n - 4 > k ? w.from + w.n - 4 - k : 0; }
const missed = (S, i, y, a) => { let n = 0; for (let k = 0; k < 4; k++) if (hurt(S, i, y, k, a)) n++; return n; }, start = S => S.year - S.n + 1;

/* THE CLASSES NOBODY HAS SEEN YET. Every invented class is some real one, shuffled (world() in sim.js), and then made its own: deep or thin (DEPTH), and once in a while there is one who comes along every ten years (LEGEND) */
const DEPTH = 1.6, LEGEND = .1, WALK = 14, LN2 = 'Alcott Bexley Brannigan Carrow Chadwick Colburn Dalrymple Danforth Emberly Everhart Farnsworth Gable Gresham Haverford Hawkridge Ingram Jessup Kendrick Lathrop Lindqvist Maddox Mercer Norwood Oakhurst Pell Pickering Quimby Ransom Rutledge Sayer Selby Thorne Tilden Truitt Vickers Wakefield Warrick Whitfield Yancey Zeller'.split(' '), POS = ['PG', 'SG', 'SF', 'PF', 'C'];
function invent(seed, Y, l, taken, first) {
  const r = X().rng(seed + ':depth' + Y), young = X().rng(seed + ':young' + Y), d = r.n() * DEPTH, peak = m => Math.max(...Object.values(m.r).map(q => q.o)); for (const m of l) { m.by = Y - clamp(m.was - (young() < .5 ? 1 : 0), 19, 23); if (d) lift(m, d, 96); }
  if (r() < LEGEND) { const m = l.filter(m => !m.hid).sort((a, b) => peak(b) - peak(a))[0], to = 95 + Math.round(r() * 2); if (m) { lift(m, Math.max(0, to - peak(m)), 97); m.by = Y - 19 - Math.floor(r() * 2); const q = m.r[Y]; if (q) q.o = Math.max(q.o, 80 + Math.floor(r() * 5)); } }
  /* and the men nobody drafts, who come to camp in the fall: most of them are gone in a year or two (WALK of them a year, as many as there really are today) */
  const w = X().rng(seed + ':walk' + Y); for (let k = 0; k < WALK; k++) { let n; do n = w.pick(first) + ' ' + w.pick(LN2); while (taken.has(n)); taken.add(n); const p = Math.floor(w() * 5), o = 60 + Math.floor(w() * 7), up = Math.floor(w() * 7 + (w() < .06 ? 8 : 0)), big = p / 4, sk = v => clamp(Math.round(v + w.n() * 8), 40, 92), q = { t: '', p: POS[p], also: p > 0 && w() < .4 ? [POS[p - 1]] : [], o, D: sk(62), P: sk(70 - big * 16), S: sk(68 - big * 10), I: sk(54 + big * 16), pts: 4 + Math.round(w() * 50) / 10, a: '', l: [2 + big * 3, 2.6 - big * 1.8, .5, .2 + big * .5].map(v => Math.round(v * 10) / 10) }; l.push({ i: 'n' + Y + '_w' + k, n, dr: 0, col: '', no: 1 + Math.floor(w() * 54), first: Y, by: Y - 22 - Math.floor(w() * 3), made: 1, walk: 1, r: { [Y]: q, [Y + 3]: { ...q, o: o + up } } }); }
  return l;
}
/* the best years move the most, a man at the end of the bench hardly */
const lift = (m, d, most) => { for (const y in m.r) { const q = m.r[y]; q.o = clamp(Math.round(q.o + d * clamp((q.o - 58) / 25, 0, 1.2)), 56, most); } };

/* did a man of the league miss half of this season or more? Then no award and no record is his */
const sat = (S, m) => missed(S, m.i, S.year, m.age || age(X().world(S.seed).get(m.i), S.year)) >= 2;
root.CAREER = { sat, age, known, grow, fall, share, shape, quits, star, KNOWN, injury, hurt, missed, start, invent, near, TURN, LUCK, luck, SHARE, HURT, STAY };
})(typeof window !== 'undefined' ? window : globalThis);
