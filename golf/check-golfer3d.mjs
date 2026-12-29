/* The 3D course golfer (golf/golfer3d.js): who sees it, and that every look draws in every direction.
 *
 *   (nohup python3 -m http.server 8099 &)
 *   node golf/check-golfer3d.mjs
 *
 * The tracer's golfer used to be small hand-drawn sprites. golfer3d.js draws the player's own golfer from a
 * posed 3D model and hands every cell to the profile renderer's paint step, so it looks like the profile
 * picture. Everything that can go wrong here goes wrong quietly: a material the palette does not know is
 * painted magenta, a ball anchor off the canvas puts the golfer away from the ball, a gate that leaks shows
 * the wrong thing to the wrong people. So each is asked directly.
 */
import { chromium } from 'playwright';

const HOST = process.env.HOST || 'http://localhost:8099';
let bad = 0;
const ok = (n, p, x) => { if (!p) bad++; console.log((p ? '  ok   ' : ' FAIL  ') + n + (x !== undefined ? '   ' + JSON.stringify(x).slice(0, 220) : '')); };
const head = (t) => console.log('\n' + t + '\n' + '-'.repeat(t.length));

const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 390, height: 844 } });
const errs = []; pg.on('pageerror', e => errs.push(e.message));
await pg.route(/supabase|googlesyndication|google-analytics|googletagmanager|jsdelivr/, r => r.abort());
await pg.goto(HOST + '/golf/', { waitUntil: 'domcontentloaded' });
await pg.waitForFunction(() => typeof hvSwingMarkup === 'function' && window.RTT_G3D, null, { timeout: 30000 });

head('1. WHO SEES IT');
const gate = await pg.evaluate(() => {
  const r = {}, keepLive = G3D_LIVE; r.live = G3D_LIVE;
  sbUser = null; sbUsername = ''; r.out = g3dOn();
  sbUser = { id: 'x' }; sbUsername = 'somebodyelse'; r.other = g3dOn();
  G3D_LIVE = false;                                   // the kill switch: back to the testers alone
  sbUser = null; sbUsername = ''; r.offOut = g3dOn();
  sbUser = { id: 'x' }; sbUsername = 'somebodyelse'; r.offOther = g3dOn();
  sbUser = { id: 't' }; sbUsername = 'CSel8'; r.offTester = g3dOn();
  G3D_LIVE = keepLive;
  const keep = window.RTT_G3D; window.RTT_G3D = { API_VERSION: 999 }; r.stale = g3dOn(); window.RTT_G3D = keep;
  return r; });
ok('G3D_LIVE is true: the 3D golfer is live', gate.live === true);
ok('live: signed out gets the 3D golfer', gate.out === true);
ok('live: anybody signed in gets the 3D golfer', gate.other === true);
ok('kill switch: signed out keeps the old sprites', gate.offOut === false);
ok('kill switch: anybody else keeps the old sprites', gate.offOther === false);
ok('kill switch: a tester still gets the 3D golfer', gate.offTester === true);
ok('a stale module is refused', gate.stale === false);

head('2. EVERY LOOK, EVERY AIM, EVERY SHOT');
const sweep = await pg.evaluate(() => {
  const hairs = Object.keys(PXG_HAIR), hats = ['cap', 'visor'].concat(Object.keys(PXG_HATS)), out = { sets: 0, magenta: 0, ballOff: 0, frames: 0, ex: [] };
  const tops = Object.keys(PXG_TOPS || {}), legs = Object.keys(PXG_LEGS || {}), cleats = Object.keys(PXG_CLEATS || {}), pats = Object.keys(PXPAT_BY || {}), ews = Object.keys(PXG_EYEWEAR || {});
  const N = Math.max(hairs.length, hats.length);
  for (let i = 0; i < N; i++) {
    const look = Object.assign({}, DEFLOOK, { hairStyle: hairs[i % hairs.length], hatStyle: hats[i % hats.length], cap: i % 7 !== 3,
      eyewear: i % 3 === 0 ? (ews[i % Math.max(1, ews.length)] || '') : '', top: i % 4 === 1 ? (tops[i % Math.max(1, tops.length)] || '') : '',
      leg: i % 5 === 2 ? (legs[i % Math.max(1, legs.length)] || '') : '', cleats: i % 6 === 4 ? (cleats[i % Math.max(1, cleats.length)] || '') : '',
      shirtPat: i % 4 === 3 ? (pats[i % Math.max(1, pats.length)] || '') : '', lefty: i % 2 === 1 });
    for (const kind of ['full', 'chip', 'putt']) for (const a of [0, 45, 90, 135, 180, 225, 270, 315]) {
      if ((i + a / 45) % 3 && kind !== 'full') continue;   // every kind is covered without drawing all of them
      let s; try { s = RTT_G3D.set(look, a, kind); } catch (e) { out.ex.push(String(e)); continue; }
      out.sets++; out.frames += s.urls.length;
      if (!(s.ball[0] > 2 && s.ball[0] < s.W - 2 && s.ball[1] > 2 && s.ball[1] < s.H - 2)) { out.ballOff++; if (out.ex.length < 4) out.ex.push({ ball: s.ball, a, kind }); }
      for (const k of ['A', 'B', 'D', 'C'].slice(0, kind === 'putt' ? 0 : 1)) {
        const d = RTT_G3D.draw(look, a, kind, kind === 'putt' ? 'pA' : 'A').cv.getContext('2d').getImageData(0, 0, s.W, s.H).data;
        for (let j = 0; j < d.length; j += 4) if (d[j] === 255 && d[j + 1] === 0 && d[j + 2] === 255) { out.magenta++; if (out.ex.length < 4) out.ex.push({ look: look.hairStyle + '/' + look.hatStyle, a, kind }); break; }
      }
    }
  }
  return out; });
ok('sets drawn without throwing', sweep.sets > 100 && !sweep.ex.some(e => typeof e === 'string'), { sets: sweep.sets, ex: sweep.ex });
ok('every set has its frames (4 full, 4 chip, 3 putt)', sweep.frames >= sweep.sets * 3);
ok('no cell is painted with a material the palette does not know', sweep.magenta === 0, sweep);
ok('the ball anchor is on the canvas for every set', sweep.ballOff === 0, sweep);

head('2a. THE WALK: EIGHT FRAMES A STRIDE, EVERY FACING, A REAL STEP');
// The tour map walks this golfer from hole to hole. A walk that came back as one frame eight times is the
// old waddle again, so every frame of a facing has to be a different picture, the figure stays on the canvas
// with its feet on the ground point, and the legs actually move (the lowest painted row changes shape).
const walk = await pg.evaluate(() => { const out = { facings: 0, same: [], off: [], magenta: 0, ex: [] };
  for (const look of [DEFLOOK, Object.assign({}, DEFLOOK, { lefty: true, hatStyle: Object.keys(PXG_HATS)[0] })])
  for (const a of [0, 45, 90, 135, 180, 225, 270, 315]) { const urls = new Set();
    for (let i = 0; i < RTT_G3D.WALK_N; i++){ let f; try{ f = RTT_G3D.frame(look, a, 'walk', i); }catch(e){ out.ex.push(String(e)); continue; }
      urls.add(f.url); if (!(f.ball[0] > 4 && f.ball[0] < f.W - 4 && f.ball[1] > 4 && f.ball[1] < f.H - 4)) out.off.push({ a, i, ball: f.ball });
      const d = RTT_G3D.draw(look, a, 'walk', 'w' + i).cv.getContext('2d').getImageData(0, 0, f.W, f.H).data;
      for (let j = 0; j < d.length; j += 4) if (d[j] === 255 && d[j + 1] === 0 && d[j + 2] === 255) { out.magenta++; break; }
      for (let x = 0; x < f.W; x++) if (d[(0 * f.W + x) * 4 + 3] > 0) { out.off.push({ a, i, top: true }); break; } }
    out.facings++; if (urls.size < RTT_G3D.WALK_N) out.same.push({ a, distinct: urls.size }); }
  return out; });
ok('every facing walks without throwing', walk.facings === 16 && !walk.ex.length, walk.ex);
ok('every frame of a stride is its own picture', walk.same.length === 0, walk.same);
ok('the walker stays on the canvas, feet on the ground point', walk.off.length === 0, walk.off.slice(0, 4));
ok('no walk frame paints a material the palette does not know', walk.magenta === 0);
const keep = await pg.evaluate(() => { const L = Object.assign({}, DEFLOOK, { hairStyle: 'short' });
  const a = RTT_G3D.draw(L, 90, 'putt', 'pA').cv.toDataURL(); RTT_G3D.draw(L, 90, 'walk', 'w3'); return a === RTT_G3D.draw(L, 90, 'putt', 'pA').cv.toDataURL(); });
ok('drawing a walk frame leaves the swing camera where it was', keep);

head('2b. EVERY ITEM IN THE STORE IS DRAWN ON THE COURSE GOLFER');
// One item at a time, against the plain look. An item that draws nothing is the quiet failure here: the
// store sells it, the profile shows it, and the course golfer would play in the plain look with nothing
// said. So each one has to change the picture from some side. A tall hat must not shrink the golfer
// (the page sizes him by fig) and must not run off the top of the canvas.
const items = await pg.evaluate(() => {
  const base = Object.assign({}, DEFLOOK, { hairStyle: 'short', cap: true, hatStyle: 'cap', club: 'driver' });
  const list = [];
  Object.keys(PXG_HATS).forEach(k => list.push(['hat', k, { hatStyle: k }]));
  Object.keys(PXG_EYEWEAR).forEach(k => list.push(['eyewear', k, { eyewear: k }]));
  Object.keys(PXG_TOPS).forEach(k => list.push(['top', k, { top: k }]));
  Object.keys(PXG_LEGS).forEach(k => list.push(['leg', k, { leg: k }]));
  Object.keys(PXG_CLEATS).forEach(k => list.push(['cleats', k, { cleats: k }]));
  Object.keys(PXG_CLUBS).forEach(k => list.push(['club', k, { club: k }]));
  Object.keys(BODY_SKINS).forEach(k => list.push(['body', k, { body: k }]));
  Object.keys(PXG_HAIR).forEach(k => list.push(['hair', k, { hairStyle: k, cap: false }]));
  const aims = [0, 90, 180, 300], pic = (look, a, kind, pose) => RTT_G3D.draw(look, a, kind, pose);
  const bare = {}, bareFig = {};
  for (const a of aims) { const r = pic(base, a, 'full', 'A'); bare[a] = r.cv.toDataURL(); bareFig[a] = r.fig; }
  const out = { n: 0, blank: [], magenta: [], shrink: [], clipped: [], stray: [] };
  for (const [cat, id, o] of list) {
    out.n++; const look = Object.assign({}, base, o); let differs = false;
    for (const a of aims) for (const [kind, pose] of [['full', 'A'], ['full', 'B'], ['putt', 'pB']]) {
      const r = pic(look, a, kind, pose), cx = r.cv.getContext('2d'), d = cx.getImageData(0, 0, r.cv.width, r.cv.height).data;
      if (kind === 'full' && pose === 'A') { if (r.cv.toDataURL() !== bare[a]) differs = true; if (r.fig !== bareFig[a]) out.shrink.push(cat + ':' + id); }
      for (let j = 0; j < d.length; j += 4) if (d[j] === 255 && d[j + 1] === 0 && d[j + 2] === 255) { out.magenta.push(cat + ':' + id); break; }
      for (let x = 0; x < r.cv.width; x++) if (d[x * 4 + 3] > 0) { out.clipped.push(cat + ':' + id); break; }
      // and nothing lies apart from the golfer: every opaque cell is joined to the body (a stray piece of art)
      const W = r.cv.width, H = r.cv.height, on = i => d[i * 4 + 3] > 200, seen = new Uint8Array(W * H); let comps = 0, big = 0;
      for (let i = 0; i < W * H; i++) { if (!on(i) || seen[i]) continue; comps++; let n = 0; const st = [i]; seen[i] = 1;
        while (st.length) { const c = st.pop(); n++; const cx = c % W, cy = (c / W) | 0;
          for (const [ox, oy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]) { const x2 = cx + ox, y2 = cy + oy; if (x2 < 0 || y2 < 0 || x2 >= W || y2 >= H) continue;
            const j = y2 * W + x2; if (on(j) && !seen[j]) { seen[j] = 1; st.push(j); } } }
        if (n > 3) big++; }
      if (big > 1) out.stray.push(cat + ':' + id + '@' + a + kind + pose);
    }
    // the stock shapes carry no finish of their own: they ARE the starter set, drawn by the shot
    if (!differs && !(cat === 'hair' && id === 'short') && !(cat === 'club' && !PXG_CLUB_PAL[id])) out.blank.push(cat + ':' + id);
  }
  for (const k of ['magenta', 'shrink', 'clipped', 'stray']) out[k] = [...new Set(out[k])];
  return out; });
ok('every item was tried (hats, eyewear, tops, legwear, cleats, clubs, skins, hair)', items.n > 120, { n: items.n });
ok('every item changes the course golfer from some side', items.blank.length === 0, items.blank);
ok('no item paints a material the palette does not know', items.magenta.length === 0, items.magenta);
ok('a hat never changes the golfer\'s size', items.shrink.length === 0, items.shrink);
ok('nothing runs off the top of the canvas', items.clipped.length === 0, items.clipped);
ok('no item leaves a piece lying apart from the golfer', items.stray.length === 0, items.stray.slice(0, 12));

head('3. THE TRACER DRAWS IT, AND THE KILL SWITCH PUTS THE OLD SPRITE BACK');
const tr = await pg.evaluate(() => {
  const ck = Object.keys(DAILY_COURSES)[2], h = DAILY_COURSES[ck].holes[1], sk = {}; CATS.forEach(c => sk[c.k] = 80);
  const shots = dShotSeq(h[0], h[1], h[0], mulberry32(7), sk, {}); const hole = { n: 2, par: h[0], yards: h[1], shots };
  S.look = Object.assign({}, DEFLOOK);
  const grab = () => { const n = hvNode(hole, 1, 1, ck); const im = n.querySelector('image.hvsw'); return im ? im.getAttribute('width') + 'x' + im.getAttribute('height') + ':' + im.getAttribute('href').length : ''; };
  sbUser = { id: 'x' }; sbUsername = 'somebodyelse'; const live = grab();
  const keep = G3D_LIVE; G3D_LIVE = false; const off = grab(); G3D_LIVE = keep;
  return { live, off }; });
ok('a tee shot draws the 3D golfer', tr.live !== '' && tr.live !== tr.off, tr);
ok('with the kill switch, a tee shot keeps the old sprite', tr.off !== '' && tr.live !== tr.off, tr);

head('4. ONE GOLFER IN EVERY MODE: the putter you equipped, your aura and your age, wherever you are drawn');
const md = await pg.evaluate(() => {
  const r = {}, keepCos = cosOwned, keepAge = playerAge, keepYear = S.year;
  cosOwned = (cat, id) => cat === 'putter' || keepCos(cat, id);          // own every putter for the test
  const pu = PUTTERS.filter(p => p.id !== 'stock' && p.shape !== 'wand' && PXG_CLUBS['pu_' + p.id]);
  const a = pu[0], z = pu.find(p => p.shape !== a.shape) || pu[1];
  S.look = Object.assign({}, DEFLOOK, { putter: a.id, fx: 'gold' });
  const H = puttHost();
  // the walk carries the equipped putter: two putters walk differently, and the walk's look names it
  r.walkClub = modeLook(S.look, 'walk').club;
  const w1 = H.golferWalk(0, 1, 2).url; S.look.putter = z.id; const w2 = H.golferWalk(0, 1, 2).url; S.look.putter = a.id;
  r.walkDiffers = w1 !== w2; r.a = a.id; r.z = z.id;
  // the putt and the flat golfer (the map, the header and the fallback) hold it too
  r.puttClub = modeLook(S.look, 'putt').club;
  const flat = H.golfer().toDataURL(), club = pxGolferCanvas(S.look, { noBall: true }).toDataURL(); r.flatPutter = flat !== club;
  // the aura: the figure on the map wears it, and a canvas golfer is handed its colour
  const fig = H.figure('x'); r.figAura = /pxfxwrap/.test(fig) && /class="x pxfigsm/.test(fig) && !/height:56px/.test(fig);
  r.auraCol = H.aura(); r.gold = PXFX_BY.gold.col; S.look.fx = 'none'; r.noAura = H.aura(); S.look.fx = 'gold';
  // the age reaches a putt (a copy of the look) and a walk, and turns the 3D cache over at a birthday
  playerAge = () => 52; r.puttAge = modeLook(S.look, 'putt').age; r.walkAge = modeLook(S.look, 'walk').age;
  const old = H.golfer3(1, 0).urls[0]; playerAge = () => 22; const young = H.golfer3(1, 0).urls[0]; r.ageDraws = old !== young;
  // the ball you wear is the ball you putt with in Putt Putt; no ball is the white one. The celebration's frame stands facing you.
  { const kb = S.look.ball; S.look.ball = 'flamingo'; const ba = H.ballArt(); r.ballArt = !!(ba && ba.cv && ba.cv.width > 0 && ba.tint);
    S.look.ball = 'none'; r.noBall = H.ballArt() === null; S.look.ball = kb; const ch = H.golferCheer(); r.cheer = !!(ch && ch.url && ch.fig > 0); }
  // a leaderboard look carries the putter, so other players see the one you putt with
  r.board = lookForBoard(S.look).putter;
  cosOwned = keepCos; playerAge = keepAge; S.year = keepYear; S.look = Object.assign({}, DEFLOOK);
  return r; });
ok('a walk carries the equipped putter, not the club set', md.walkClub === 'pu_' + md.a && md.walkDiffers, md);
ok('a putt holds the equipped putter', md.puttClub === 'pu_' + md.a, md.puttClub);
ok('the flat golfer (map, header, fallback) holds the putter too', md.flatPutter === true);
ok('the golfer on the Putt Putt map wears its aura, sized by its class', md.figAura === true);
ok('a golfer drawn on a canvas is handed its aura colour, and none without one', md.auraCol === md.gold && md.noAura === null, [md.auraCol, md.noAura]);
ok('the age reaches the putt and the walk', md.puttAge === 52 && md.walkAge === 52, [md.puttAge, md.walkAge]);
ok('a birthday draws a new 3D golfer rather than the cached one', md.ageDraws === true);
ok('the ball you wear is painted for the Putt Putt green, and no ball is the white one', md.ballArt === true && md.noBall === true, [md.ballArt, md.noBall]);
ok('the hole-out celebration has a golfer facing you', md.cheer === true);
ok('a leaderboard look carries the putter', md.board === md.a, md.board);

head('5. THE MENU GOLFER: everybody, every item drawn alone, nothing magenta');
const mn = await pg.evaluate(async () => {
  const r = { ex: [], none: [], magenta: [], n: 0 }, keepU = sbUser, keepN = sbUsername;
  sbUser = null; sbUsername = ''; r.out = g3dMenuOn();
  sbUser = { id: 'x' }; sbUsername = 'somebodyelse'; r.other = g3dMenuOn();
  // without the 3D golfer (a blocked or stale golfer3d.js), the menus keep today's flat golfer
  { const g0 = g3dOn; g3dOn = () => false; r.killed = g3dMenuOn(); r.otherFig = /pxidle/.test(pxFigureHTML(DEFLOOK, 60)); g3dOn = g0; }
  sbUser = { id: 't' }; sbUsername = 'CSel8'; r.tester = g3dMenuOn();
  const magenta = (url) => new Promise(res => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let m = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] === 255 && d[i + 1] === 0 && d[i + 2] === 255 && d[i + 3]) m++; res(m); }; im.src = url; });
  const jobs = [];
  for (const h of ['cap', 'visor'].concat(Object.keys(PXG_HATS))) jobs.push(['hat', g3dItemLook({ cap: true, hatStyle: h }), h]);
  for (const e of Object.keys(PXG_EYEWEAR)) jobs.push(['ew', g3dItemLook({ eyewear: e }), e]);
  for (const c of Object.keys(PXG_CLUBS)) jobs.push(['club', g3dItemLook({ club: c }), c]);
  for (const t of Object.keys(PXG_TOPS)) jobs.push(['top', g3dItemLook({ top: t }), t]);
  for (const t of Object.keys(PXG_LEGS)) jobs.push(['leg', g3dItemLook({ leg: t }), t]);
  for (const t of Object.keys(PXG_BALL)) jobs.push(['ball', g3dItemLook({ ball: t }), t]);
  for (const t of Object.keys(PXPAT_BY)) jobs.push(['shirt', g3dItemLook({ shirtPat: t }), 'pattern ' + t]);
  for (const o of allShirts().slice(0, 12)) jobs.push(['shirt', g3dItemLook({ polo: o.id, shirtPat: 'none' }), 'shirt ' + o.id]);
  for (const o of PANTS) jobs.push(['pants', g3dItemLook({ pants: o.id }), 'trousers ' + o.id]);
  // every novelty club in the hand is a real object: its tile is no smaller than a stock club's head
  for (const c of ['scepter','candycane','excalibur','wand','hockey','glizzy','poolnoodle','coffin','broomstick','pitchfork','icicle','iceaxe']) jobs.push(['fig', Object.assign({}, DEFLOOK, { club: c }), 'holding ' + c]);
  for (const t of Object.keys(PXG_TOPS)) jobs.push(['fig', Object.assign({}, DEFLOOK, { top: t }), 'wearing ' + t]);
  for (const c of Object.keys(PXG_CLEATS)) jobs.push(['shoe', g3dItemLook({ cleats: c }), c]);
  const hairs = Object.keys(PXG_HAIR), tops = Object.keys(PXG_TOPS);
  hairs.forEach((h, i) => { const L = Object.assign({}, DEFLOOK, { hairStyle: h, cap: i % 2 === 0, top: i % 3 === 1 ? tops[i % tops.length] : '', lefty: i % 2 === 1 }); jobs.push(['fig', L, h]); jobs.push(['chip', L, h]); });
  for (const [part, L, id] of jobs) { let p; try { p = RTT_G3D.pic(L, part); } catch (e) { r.ex.push(part + ':' + id + ' ' + e); continue; }
    r.n++; if (!p) { r.none.push(part + ':' + id); continue; } if (await magenta(p.url)) r.magenta.push(part + ':' + id); }
  r.tile = /data:image\/png/.test(pxItemThumb('hw', 'cowboy')) && /data:image\/png/.test(pxClubThumb('driver')) && /data:image\/png/.test(pxItemThumb('top', 'cape'))
    && /data:image\/png/.test(pxBallThumb('eight')) && /data:image\/png/.test(pxClubThumb('pu_milled')) && /data:image\/png/.test(pxClubThumb('coffin'));
  // a top, a novelty club or a ball must change the picture (the cape and the floatie once drew nothing on the menu golfer)
  const base = RTT_G3D.pic(DEFLOOK, 'fig').url; r.same = [];
  for (const L of [{ top: 'cape' }, { top: 'duckfloatie' }, { club: 'coffin' }, { club: 'excalibur' }, { ball: 'eight' }]) if (RTT_G3D.pic(Object.assign({}, DEFLOOK, L), 'fig').url === base) r.same.push(L);
  // Putt Putt's header ring and Daily Hole rows draw the menus' 3D head chip; a player without it keeps the flat picture
  const H = puttHost(); r.ppChip = /^<img src="data:image\/(png|gif)/.test(H.chip()) && /^<img /.test(H.chip({ polo: 'red' }));
  // the career card on Me reads both tours' records
  const pp = window.RTT_PUTT.achStats(H), rec = ftRecord().textContent;
  r.rec = /Pro Tour/.test(rec) && /Putt Putt/.test(rec) && rec.includes(Number(pp.pp_stars || 0).toLocaleString() + (pp.pp_stars === 1 ? 'star' : 'stars'));
  sbUser = { id: 'x' }; sbUsername = 'somebodyelse'; { const g0 = g3dOn; g3dOn = () => false; r.ppFlat = H.chip() === ''; g3dOn = g0; }
  sbUser = keepU; sbUsername = keepN; return r; });
ok('Putt Putt\'s header ring and Daily Hole rows draw the 3D head chip for a tester', mn.ppChip === true);
ok('without the 3D golfer module, Putt Putt keeps the flat picture', mn.ppFlat === true);
ok('the career card on Me shows the Pro Tour and Putt Putt records', mn.rec === true);
ok('signed out gets the 3D menu golfer', mn.out === true);
ok('a player who is not a tester gets the 3D menu golfer', mn.other === true);
ok('without the 3D golfer module, the menus keep today\'s flat golfer', mn.killed === false && mn.otherFig === true);
ok('a tester gets the 3D menu golfer', mn.tester === true);
ok(`every hat, pair of glasses, club, putter, top, legwear, ball, pattern, shirt, trousers, pair of cleats, hairstyle and chip draws (${mn.n})`, mn.ex.length === 0, mn.ex.slice(0, 4));
ok('only paint (eyeblack) has nothing to draw alone, so its tile keeps today\'s art', mn.none.every(x => !/^(hat|club|shoe|fig|chip):/.test(x)), mn.none);
ok('no menu picture has a magenta (unknown material) pixel', mn.magenta.length === 0, mn.magenta);
ok('the closet tiles use the 3D pictures for a tester (hats, clubs, putters, the cape, balls, the scythe)', mn.tile === true);
ok('the cape, the floatie, the scythe, the sword and a ball each show on the menu golfer', mn.same.length === 0, mn.same);

head('5b. NOTHING OF THE HEAD SHOWS THROUGH A HAT, AND NO BARE HEAD SHOWS BELOW ONE BEHIND');
// A cone sweeps back, course art has gaps and is no wider than a plain head, so the forehead or the hair once stood through the cloth. Draw the
// golfer twice, with other skin and other hair: a cell that changes is the head, and none may have the hat's cloth below it.
// Hair that hangs behind the head (long, a mullet, a ponytail) is rightly seen past the hat, so there it must have cloth on every side.
// Only the top half of the picture is read (a gold belt buckle is not a party hat), and the party hat only on the course: in the
// menu it perches on top of the hair, so a tuft may stand in front of it. The creased and flat crowns (fedora, panama, cowboy, boater, tricorn,
// scarecrow, propeller) once let the top of the scalp through in the menus. A white or cream hat is worn with a teal shirt, to tell them apart.
// One cell is let through for the tricorn: a notch in the edge of its brim.
// Then from behind on the course: a third golfer with other skin only tells skin from hair, and no strip of skin
// may stand between the hat and the hair (two cells are the side of an ear).
const hat = await pg.evaluate(() => { const out = { n: 0, cloth: {}, bad: [], bare: [] };
  // each hat's own cloth, by colour: red, green, purple, the party hat's bright stripes, gingerbread
  const red = (r, g, b) => r > 140 && g < 115 && b < 115, purple = (r, g, b) => b > g + 20 && r > g + 8 && b > r,
    pale = (r, g, b) => Math.min(r, g, b) > 100 && r >= b - 12, tan = (r, g, b) => r > g + 15 && g > b + 15;
  const HATS = { santa: red, beret: red, elf: (r, g, b) => g > 60 && g > r + 25 && g > b + 10, wizard: purple, witch: purple,
    party: (r, g, b) => Math.max(r, g, b) - Math.min(r, g, b) > 90, gingerhouse: (r, g, b) => r > g + 30 && g > b + 25,
    fedora: pale, panama: pale, cowboy: tan, straw: (r, g, b) => pale(r, g, b) || (b > r + 40 && b > g + 20), scarecrow: tan, chef: pale, pptam: purple,
    pirate: (r, g, b) => (r > 36 && r < 120 && Math.abs(r - g) < 9 && b >= r) || (r > 150 && g > 110 && b < 90),
    propeller: (r, g, b) => Math.max(r, g, b) - Math.min(r, g, b) > 90 };
  const px = cv => cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
  const cv = async url => { const i = new Image(); i.src = url; await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0); return c; };
  const test = (hat, name, A, B, tail) => { const a = px(A), b = px(B), W = A.width, H = A.height >> 1; let through = 0; out.n++;
    const cloth = (d, j) => d[j + 3] >= 200 && d[j] === b[j] && d[j + 1] === b[j + 1] && d[j + 2] === b[j + 2] && HATS[hat](d[j], d[j + 1], d[j + 2]);
    const side = (x, y, by) => { for (x += by; x >= 0 && x < W; x += by) if (cloth(a, (y * W + x) * 4)) return true; return false; };
    for (let x = 0; x < W; x++) { let on = false, top = H; for (let y = 0; y < H; y++) if (cloth(a, (y * W + x) * 4)) { top = y; break; }
      for (let y = H - 1; y >= 0; y--) { const j = (y * W + x) * 4;
      if (a[j + 3] < 200) continue; const head = a[j] !== b[j] || a[j + 1] !== b[j + 1] || a[j + 2] !== b[j + 2];
      if (head) { if (on && (!tail || (y > top && side(x, y, -1) && side(x, y, 1)))) through++; } else if (cloth(a, j)) { on = true; out.cloth[hat] = (out.cloth[hat] || 0) + 1; } } }
    if (through > (hat === 'pirate' ? 1 : 0)) out.bad.push({ name: hat + ' ' + name, through }); };
  // A and S differ in skin alone, A and B in skin and hair: up a column from the hair, bare skin with the hat over it is a strip of head
  const strip = (hat, name, A, S, B) => { const a = px(A), s = px(S), b = px(B), W = A.width, H = A.height >> 1; let bare = 0;
    const diff = (c, d, j) => c[j] !== d[j] || c[j + 1] !== d[j + 1] || c[j + 2] !== d[j + 2];
    for (let x = 0; x < W; x++) { let hair = false, run = 0; for (let y = H - 1; y >= 0; y--) { const j = (y * W + x) * 4; if (a[j + 3] < 200) { run = 0; continue; }
      if (diff(a, s, j)) { if (hair) run++; } else if (diff(s, b, j)) { hair = true; run = 0; } else { bare += run; run = 0; } } }
    if (bare > 2) out.bare.push({ name: hat + ' ' + name, bare }); };
  return (async () => { for (const hat of Object.keys(HATS)) for (const hs of Object.keys(PXG_HAIR)) { const L = (skinTone, hair) => Object.assign({}, DEFLOOK, { cap: true, polo: /fedora|panama|chef|straw/.test(hat) ? 'teal' : 'white', hatStyle: hat, hairStyle: hs, skinTone, hair }), tail = /long|mullet|ponytail/.test(hs);
      const a = L(5, 'blonde'), b = L(95, 'black');
      if (hat !== 'party') for (const p of ['fig', 'chip']) test(hat, p + ' ' + hs, await cv(RTT_G3D.pic(a, p).url), await cv(RTT_G3D.pic(b, p).url), tail);
      for (const g of [0, 45, 90, 135, 180, 225, 270, 315]) test(hat, 'course ' + hs + ' ' + g, RTT_G3D.draw(a, g, 'walk', 'ws').cv, RTT_G3D.draw(b, g, 'walk', 'ws').cv, tail);
      const s = L(95, 'blonde'); for (const [k, p, g] of [['walk', 'ws', 0], ['walk', 'ws', 45], ['walk', 'ws', 315], ['full', 'A', 270]]) strip(hat, 'behind ' + hs + ' ' + k + ' ' + g, RTT_G3D.draw(a, g, k, p).cv, RTT_G3D.draw(s, g, k, p).cv, RTT_G3D.draw(b, g, k, p).cv); }
    return out; })(); });
ok('the menu golfer and the course golfer from every side, sixteen hats, every hairstyle: no skin or hair through the cloth', hat.n > 1500 && Object.values(hat.cloth).filter((n) => n > 1000).length === 16 && hat.bad.length === 0, { drawn: hat.n, cloth: hat.cloth, bad: hat.bad.slice(0, 6), nBad: hat.bad.length });
ok('from behind on the course, walking and swinging: no strip of bare head between the hat and the hair', hat.bare.length === 0, { bare: hat.bare.slice(0, 6), nBare: hat.bare.length });

head('5c. EVERY ITEM SHOWS ON EVERY LOOK (the owner, 2026-12-25)');
// "We need to show all hairstyles and headgear and clothes and accessories clearly." A crown sank into an afro, long hair climbed over
// the back of every hat, and a sun hat hid the glasses under it. So the check counts cells: golfer3d.js is served to these pages with
// two lines added that write down which part (hat, hair, skin, glasses) drew each cell, and let a part be left out of a drawing.
//  - SHOWN: how much of a piece shows on a hairstyle, against the same piece on a bare head. From the front and from behind.
//  - CUT: how much of a closed hat a hairstyle covers. Hair that hangs may cover no more of it than short hair does.
//  - BARE: skin under a hat where the same golfer with no hat on has hair.
//  - GLASSES: how much of a pair shows on each hairstyle and under each piece of headgear, against a bare head.
const SHOWN = 0.6, CUT = 0.16, CUT_TAIL = 0.04, BARE_MENU = 4, BARE_COURSE = 8, EW_HAIR = 0.8, EW_MENU = 0.45, EW_COURSE = 0.2, EW_HALF = { menu: 0.5, front: 0.45, corner: 0.45 };
// The allowed exceptions, each with its reason. Nothing else may fall short.
const EXC = {
  cones: { why: 'a cone or a beret stands on the top of an afro on the course, so the hair under it hides the inside of its rim (SHOWN still holds it)', on: ['santa', 'elf', 'wizard', 'witch', 'beret', 'party'] },
  party: { why: 'the party hat is a small cone perched in the hair, and its foot sits in it', on: ['party'] },
  helm: { why: 'the Knight Helmet is a closed helm in the menus, and glasses are under its visor', on: ['knight'] },
  hood: { why: 'the Reaper Hood is a deep hood with the face in its shadow, so from the corner a third of a pair shows', on: ['reaperhood'], half: 0.3 } };
// Not measured: glasses under a hat at address. There the golfer looks straight down at the ball and a brim hides the whole face, so they are
// read standing and walking, as on the trail and the map.
const hook = src => { const put = (a, b) => { if (!src.includes(a)) throw new Error('5c cannot find its place in golfer3d.js: ' + a); src = src.replace(a, b); };
  put('const ew=look.eyewear&&PXG_EYEWEAR', 'const _n0=parts.length; const ew=look.eyewear&&PXG_EYEWEAR');
  put('const K=MO?MO.K:FINE?FINE.K:1; const s=new PQ.Sprite(GW*K,GH*K);', "const _nb=M.parts.length; parts.forEach((p,i)=>{ p._c=ONLY?'item':i<_nb?p.mat:i>=_n0?'ew':p.mat==='hair'?'hair':'hat'; }); if(window.__drop) for(let i=parts.length-1;i>=0;i--) if(window.__drop===parts[i]._c) parts.splice(i,1); const K=MO?MO.K:FINE?FINE.K:1; const s=new PQ.Sprite(GW*K,GH*K); const _who=window.__who=new Array(GW*K*GH*K).fill(''), _gw=window.__gw=GW*K, _mat=window.__mat=new Array(GW*K*GH*K).fill('');");
  put('if(best){ const n=best.n, o=bp.o;', 'if(best){ const n=best.n, o=bp.o; _who[y*GW*K+x]=bp._c; _mat[y*GW*K+x]=best.m||bp.mat;');
  put('s.set(x,y,m,0,{noCast:1,z:g.z}); } };', 's.set(x,y,m,0,{noCast:1,z:g.z}),_face.push([m,x,y]); } }; const _face=window.__face=[];');   // the eyes and brows that were drawn
  return src; };
const OPEN = new Set(await pg.evaluate(() => ['visor'].concat(Object.keys(PXG_HAT_OPEN).filter(k => !/santa|elf|wizard|witch|beret|party/.test(k)))));
const WORKERS = 4;
const show = (await Promise.all(Array.from({ length: WORKERS }, async (_, w) => {
  const p = await b.newPage(); p.setDefaultTimeout(0);
  await p.route(/supabase|googlesyndication|google-analytics|googletagmanager|jsdelivr/, r => r.abort());
  await p.route(/golf\/golfer3d\.js/, async r => { const a = await r.fetch(); await r.fulfill({ response: a, body: hook(await a.text()) }); });
  await p.goto(HOST + '/golf/', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof hvSwingMarkup === 'function' && window.RTT_G3D, null, { timeout: 60000 });
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; document.body.style.display = 'none'; });
  const res = await p.evaluate(async ([w, N, open]) => {
    const out = { hat: {}, bare: {}, ewHair: {}, ewHat: {}, trim: {}, crown: {}, n: 0 }, hats = ['cap', 'visor', ...Object.keys(PXG_HATS)], hairs = Object.keys(PXG_HAIR), ews = Object.keys(PXG_EYEWEAR); let sn = 0;
    const V = { menu: null, front: [180, 'walk', 'ws'], corner: [135, 'walk', 'ws'], behind: [0, 'walk', 'ws'], 'side at address': [180, 'full', 'A'], 'front at address': [90, 'full', 'A'], 'behind at address': [270, 'full', 'A'], 'behind putting': [270, 'putt', 'pA'] };
    const draw = (o, v, drop) => { out.n++; window.__drop = drop || ''; const L = Object.assign({}, DEFLOOK, o); if (!V[v]) RTT_G3D.pic(Object.assign(L, { _n: ++sn }), 'chip'); else RTT_G3D.draw(L, ...V[v]); window.__drop = ''; return window.__who; };
    const num = (a, c) => { let n = 0; for (const x of a) if (x === c) n++; return n; }, rest = () => new Promise(q => setTimeout(q, 0));
    const VH = ['menu', 'front', 'behind', 'behind at address', 'behind putting'], short0 = {}; for (const v of Object.keys(V)) short0[v] = draw({ cap: false, hairStyle: 'short' }, v);
    for (let i = w; i < hats.length; i += N) { const h = hats[i]; out.hat[h] = {}; out.bare[h] = {};
      for (const v of VH) { const nb = num(draw({ hatStyle: h, hairStyle: 'buzz' }, v, 'hair'), 'hat'), r = out.hat[h][v] = { n: nb };
        for (const s of hairs) { const a = draw({ hatStyle: h, hairStyle: s }, v), al = open.includes(h) ? [] : draw({ hatStyle: h, hairStyle: s }, v, 'hair'); let vis = 0, cut = 0; for (let j = 0; j < a.length; j++) { if (a[j] === 'hat') vis++; else if (a[j] === 'hair' && al[j] === 'hat') cut++; } r[s] = [vis / Math.max(1, nb), cut / Math.max(1, nb)]; } }
      for (const v of Object.keys(V)) { const a = draw({ hatStyle: h, hairStyle: 'short' }, v); let n = 0; for (let j = 0; j < a.length; j++) if (a[j] === 'skin' && short0[v][j] === 'hair') n++; out.bare[h][v] = n; }
      await rest(); }
    // one pair of every shape under every hat, and every pair on every hairstyle
    const shapes = ['shades', 'wayfarer', 'cateye', 'round', 'heart', 'star', 'diamond', 'goldshades', 'sport', 'cyber', 'goggles', 'steampunk', 'groucho', 'eyepatch', 'ppphantommask', 'rednose', 'partyglasses'], base = {};
    for (const v of ['menu', 'front', 'corner']) for (const e of ews) base[v + e] = num(draw({ cap: false, hairStyle: 'buzz', eyewear: e }, v, 'hair'), 'ew');
    for (let i = w; i < ews.length; i += N) { const e = ews[i]; out.ewHair[e] = {}; for (const v of ['menu', 'front', 'corner']) for (const s of hairs) out.ewHair[e][v + ' ' + s] = num(draw({ cap: false, hairStyle: s, eyewear: e }, v), 'ew') / Math.max(1, base[v + e]); await rest(); }
    for (let i = w; i < hats.length; i += N) { const h = hats[i]; out.ewHat[h] = {}; for (const v of ['menu', 'front', 'corner']) { out.ewHat[h][v] = {}; for (const e of shapes) out.ewHat[h][v][e] = num(draw({ hatStyle: h, hairStyle: 'short', eyewear: e }, v), 'ew') / Math.max(1, base[v + e]); } await rest(); }
    if (w === 0) {   // the course clothes wear their own trim, and three hats their own colour
      const TR = { top: ['windbreaker', 'skijacket', 'sweatervest', 'puffervest', 'argyle', 'reindeersweater', 'santacoat', 'elftunic', 'pilgrimcoat', 'midnighttux', 'quarterzip', 'rainjacket', 'hoodie'], leg: ['breeches', 'candytights', 'santatrousers', 'tartan', 'pjbottoms'] };
      for (const k in TR) for (const id of TR[k]) { const pal = (k === 'top' ? PXG_TOP_PAL : PXG_LEG_PAL)[id], own = new Set(Object.values(pal).map(c => 'x:' + c).concat('polo', 'legcheck')); let n = 0;
        for (const v of ['front', 'corner', 'front at address', 'behind at address']) { draw({ [k]: id, cap: false }, v); const t = window.__mat.filter(m => own.has(m)).length; n = Math.max(n, t); } out.trim[id] = n; }
      // how much of the course hat is a colour the menu's hat does not have
      const mats = () => window.__mat.filter((m, j) => window.__who[j] === 'hat');
      for (const h of ['fedora', 'safari', 'backwards']) { draw({ hatStyle: h }, 'menu'); const own = new Set(mats()), n = {}; let off = 0, all = 0; for (const v of ['front', 'corner', 'behind', 'front at address']) { draw({ hatStyle: h }, v); mats().forEach(m => { all++; if (!own.has(m)) { off++; n[m] = (n[m] || 0) + 1; } }); } out.crown[h] = [Math.round(off / all * 100), Object.keys(n).sort((x, y) => n[y] - n[x])[0] || '']; }
      const fill = async (o, part) => { const i = new Image(); i.src = RTT_G3D.pic(g3dItemLook(o), part).url; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let j = 3; j < d.length; j += 4) if (d[j] > 8) n++; return n / (d.length / 4); };
      out.tile = { eyepatch: await fill({ eyewear: 'eyepatch' }, 'ew'), ppeyepatch: await fill({ eyewear: 'ppeyepatch' }, 'ew'), visor: await fill({ cap: true, hatStyle: 'visor' }, 'hat') }; }
    return out; }, [w, WORKERS, [...OPEN]]);
  await p.close(); return res; }))).reduce((a, r) => { for (const k in r) a[k] = typeof r[k] === 'number' ? (a[k] || 0) + r[k] : Object.assign(a[k] || {}, r[k]); return a; }, {});
{ const sunk = [], cut = [], bare = [], ewh = [], ewt = [], pct = v => Math.round(v * 100) + '%', nh = Object.keys(show.hat).length; let low = [9, ''];
  for (const h in show.hat) for (const v in show.hat[h]) { const r = show.hat[h][v]; if (r.n < 8) continue;   // nothing of a tiara's stars, say, faces that way
    for (const s in r) { if (s === 'n') continue; const [vis, c] = r[s], name = `${h} on ${s}, ${v}`; if (vis < low[0]) low = [vis, name];
      if (vis < SHOWN) sunk.push(name + ' ' + pct(vis));
      if (OPEN.has(h)) continue;
      if (/long|mullet|ponytail/.test(s) ? c > r.short[1] + CUT_TAIL : c > CUT && !(s === 'afro' && EXC.cones.on.includes(h)) && !EXC.party.on.includes(h)) cut.push(name + ' ' + pct(c)); } }
  for (const h in show.bare) for (const v in show.bare[h]) if (show.bare[h][v] > (v === 'menu' ? BARE_MENU : BARE_COURSE)) bare.push(`${h}, ${v}: ${show.bare[h][v]} cells`);
  for (const e in show.ewHair) for (const k in show.ewHair[e]) if (show.ewHair[e][k] < EW_HAIR) ewh.push(`${e} ${k} ${pct(show.ewHair[e][k])}`);
  for (const h in show.ewHat) for (const v in show.ewHat[h]) { if (EXC.helm.on.includes(h) && v === 'menu') continue; const xs = Object.entries(show.ewHat[h][v]), md = xs.map(x => x[1]).sort((x, y) => x - y)[xs.length >> 1], floor = v === 'menu' ? EW_MENU : EW_COURSE;
      if (md < (v !== 'menu' && EXC.hood.on.includes(h) ? EXC.hood.half : EW_HALF[v])) ewt.push(`${h}, ${v}: half the pairs under ${pct(md)}`); for (const [e, n] of xs) if (n < floor) ewt.push(`${e} under ${h}, ${v} ${pct(n)}`); }
  ok(`every piece of headgear shows on every hairstyle, front and behind (${nh} pieces, ${show.n} drawings, least: ${low[1]} ${pct(low[0])})`, nh > 70 && sunk.length === 0, { n: sunk.length, sunk: sunk.slice(0, 5) });
  ok('no hairstyle cuts through a closed hat, and hair that hangs starts under it', cut.length === 0, { n: cut.length, cut: cut.slice(0, 5) });
  ok('no strip of bare scalp under a hat', bare.length === 0, { n: bare.length, bare: bare.slice(0, 5) });
  ok(`every pair of glasses shows on every hairstyle (${Object.keys(show.ewHair).length})`, Object.keys(show.ewHair).length > 35 && ewh.length === 0, { n: ewh.length, ewh: ewh.slice(0, 5) });
  ok('every shape of glasses shows under every piece of headgear, in the menus and standing on the course', ewt.length === 0, { n: ewt.length, ewt: ewt.slice(0, 5) });
  const plain = Object.entries(show.trim).filter(x => x[1] < 4); ok('the course golfer\'s tops and legwear wear their own trim, not one plain colour', Object.keys(show.trim).length === 18 && plain.length === 0, plain);
  ok('the course fedora, safari hat and backwards cap are the menu\'s colour', Object.keys(show.crown).length === 3 && Object.values(show.crown).every(x => x[0] <= 3), show.crown);
  ok('an eyepatch\'s tile is a strap and a patch, and a visor\'s is open', show.tile.eyepatch < 0.35 && show.tile.ppeyepatch < 0.35 && show.tile.visor < 0.6, show.tile); }

head('5d. THE COURSE DRAWS THE ITEM THE MENU SELLS');
// Twelve items were a different thing on the course: six body skins were a plain ball for a head, the Ski Bibs had no bib, the Snow Boots were a
// shoe, the ribbon of two straw hats ran over the brim, the Clubhouse Visor was a bowl and the Laurel stood far out from the head. Each is held by
// the cells it draws, read with the same added lines as 5c (which part drew a cell, and in what material).
const drawn = await (async () => {
  const p = await b.newPage(); p.setDefaultTimeout(0);
  await p.route(/supabase|googlesyndication|google-analytics|googletagmanager|jsdelivr/, r => r.abort());
  await p.route(/golf\/golfer3d\.js/, async r => { const a = await r.fetch(); await r.fulfill({ response: a, body: hook(await a.text()) }); });
  await p.goto(HOST + '/golf/', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof hvSwingMarkup === 'function' && window.RTT_G3D, null, { timeout: 60000 });
  const res = await p.evaluate(() => { const W = 64, out = { skin: {}, ribbon: {}, laurel: {}, brow: {} }; let sn = 0;
    const V = { front: [180, 'walk', 'ws'], corner: [135, 'walk', 'ws'], behind: [0, 'walk', 'ws'], side: [90, 'walk', 'ws'], 'at address': [90, 'full', 'A'], 'putting': [90, 'putt', 'pA'] };
    const draw = (o, v) => { const L = Object.assign({}, DEFLOOK, o); if (v === 'menu') RTT_G3D.pic(Object.assign(L, { _n: 'd' + ++sn }), 'fig'); else RTT_G3D.draw(L, ...V[v]); return { who: window.__who, mat: window.__mat }; };
    const cells = (d, f) => { const r = []; d.mat.forEach((m, i) => { if (m && f(m, d.who[i], i)) r.push([i % W, (i / W) | 0]); }); return r; };
    const box = c => c.reduce((a, [x, y]) => [Math.min(a[0], x), Math.min(a[1], y), Math.max(a[2], x), Math.max(a[3], y)], [999, 999, -1, -1]);
    // a skin's marks are the menu's own colours that the same golfer without it does not have. Two cells of one is enough to read it
    for (const id of ['penguingolfer', 'yetigolfer', 'gingergolfer', 'snowgolfer', 'nutgolfer', 'santagolfer']) { const plain = new Set(draw({ cap: false }, 'menu').mat), marks = new Set(draw({ body: id, cap: false }, 'menu').mat.filter(m => m && !plain.has(m))); out.skin[id] = { menu: marks.size };
      for (const v of ['front', 'corner', 'at address']) { const n = {}; draw({ body: id, cap: false }, v).mat.forEach(m => { if (marks.has(m)) n[m] = (n[m] || 0) + 1; }); if (id === 'santagolfer') out.beard = Math.min(out.beard ?? 999, n['x:#f6f4ee'] || 0); out.skin[id][v] = Object.values(n).filter(x => x > 1).length; } }
    // the bib and the straps: the trousers' red above the belt
    { const red = 'x:' + PXG_LEG_PAL.skibibs['1'], bib = (o, v) => { const d = draw(Object.assign({ cap: false, leg: 'skibibs' }, o), v), belt = box(cells(d, m => m === 'belt'))[1]; return cells(d, m => m === red).filter(c => c[1] < belt).length; };
      out.bib = { front: bib({}, 'front'), behind: bib({}, 'behind'), 'under a cardigan': bib({ top: 'cardigan' }, 'front') }; }
    // the boot: how many rows of the leg its own colours cover, against the plain shoe
    { const own = new Set(Object.values(PXG_CLEATS_PAL.snowboots).map(c => 'x:' + c).concat('shoe', 'sole')), rows = (o, v) => { const b = box(cells(draw(Object.assign({ cap: false }, o), v), (m, w, i) => own.has(m) && ((i / W) | 0) > 50)); return b[3] - b[1] + 1; };
      out.boot = {}; for (const v of ['front', 'at address']) out.boot[v] = [rows({ cleats: 'snowboots' }, v), rows({}, v)]; }
    // the ribbon: all of it a cell or more inside the hat, never out to the brim's edge
    for (const h of ['straw', 'floppy']) { const rib = 'x:' + (h === 'straw' ? PXG_HERITAGE_HAT_PAL.straw['3'] : ''); out.ribbon[h] = {}; const straw = m => { const c = parseInt(m.slice(3), 16), r = c >> 16, g = c >> 8 & 255, b = c & 255; return h === 'straw' ? m === rib : r > g + 60 && b > g + 30; };
      for (const v of ['front', 'corner', 'behind', 'at address']) { const d = draw({ hatStyle: h, polo: 'teal' }, v), c = cells(d, (m, w) => w === 'hat' && straw(m)); let edge = 0;
        for (const [x, y] of c) { let e = false; for (let a = -1; a <= 1; a++) for (let q = -1; q <= 1; q++) if (d.who[(y + q) * W + x + a] !== 'hat') e = true; if (e) edge++; } out.ribbon[h][v] = [c.length, edge]; } }
    // the visor: from behind and in front the hair on top is open to the sky, and from the side it stands out ahead of the head and not behind it
    { const hair = d => cells(d, (m, w) => w === 'hair').length, open = v => hair(draw({ hatStyle: 'ppvisor' }, v)) / hair(draw({ cap: false }, v)), d = draw({ hatStyle: 'ppvisor' }, 'side'), hat = box(cells(d, (m, w) => w === 'hat')), hd = box(cells(draw({ cap: false }, 'side'), (m, w) => w === 'hair'));
      const hb = box(cells(draw({ cap: false }, 'side'), (m, w, i) => (w === 'hair' || w === 'skin') && ((i / W) | 0) < hd[3])); out.visor = { front: open('front'), behind: open('behind'), ahead: hat[2] - hb[2], back: hb[0] - hat[0] }; }
    // the hairline: of all of the head above the brows, the share that is bare skin. The brow line is where a head with no hair drawn has its
    // brows (its eyes, at address), so every style in a view is read against one line. And how many cells of the two eyes are drawn
    for (const v of ['menu', 'front', 'corner', 'at address', 'putting']) { window.__drop = 'hair'; draw({ cap: false, hairStyle: 'buzz' }, v); window.__drop = ''; const eye = f => f.filter(c => c[0] === 'pupil');
      const W1 = window.__gw, line = Math.min(...window.__face.filter(c => c[0] === 'brow' || c[0] === 'pupil').map(c => c[2])), r = out.brow[v] = { eyes: eye(window.__face).length };
      for (const hs of Object.keys(PXG_HAIR)) { const d = draw({ cap: false, hairStyle: hs }, v); let skin = 0, hair = 0; d.mat.forEach((m, i) => { if (((i / W1) | 0) < line) { if (m === 'skin') skin++; else if (d.who[i] === 'hair') hair++; } }); r[hs] = [skin / (skin + hair), eye(window.__face).length]; } }
    // the laurel: how much wider than the head and its hair it is
    for (const hs of Object.keys(PXG_HAIR)) { let w = -99, n = 999; for (const v of ['front', 'behind', 'at address']) { const c = cells(draw({ hatStyle: 'laurel', hairStyle: hs }, v), (m, k) => k === 'hat'), a = box(c), top = box(cells(draw({ cap: false, hairStyle: hs === 'mohawk' ? 'buzz' : hs }, v), (m, k) => k === 'hair'));   // a mohawk is a strip, so the width of its head is read off the buzz cut
      w = Math.max(w, a[2] - a[0] - (top[2] - top[0])); n = Math.min(n, c.length); } out.laurel[hs] = [w, n]; }
    return out; });
  await p.close(); return res; })();
{ const S = Object.entries(drawn.skin); ok('each winter body skin wears its menu colours on the course (four or more, and both of Santa\'s): front, corner and at address', S.length === 6 && S.every(([id, r]) => r.menu >= (id === 'santagolfer' ? 2 : 5) && ['front', 'corner', 'at address'].every(v => r[v] >= Math.min(4, r.menu))), S.map(([id, r]) => [id, ...Object.values(r)].join(' ')));
  ok('Santa has his full white beard from the front, the corner and at address', drawn.beard >= 40, drawn.beard);
  ok('the Ski Bibs have a bib up the chest and straps down the back, and a cardigan goes over them', drawn.bib.front >= 15 && drawn.bib.behind >= 6 && drawn.bib['under a cardigan'] === 0, drawn.bib);
  ok('the Snow Boots are boots: at least one and a half times as tall as a shoe', Object.values(drawn.boot).every(([b, s]) => s > 0 && b >= 1.5 * s), drawn.boot);
  ok('the ribbon on the boater and the floppy hat is a band round the crown, never out to the edge of the brim', ['straw', 'floppy'].every(h => Object.values(drawn.ribbon[h]).every(([n, e]) => n >= 10 && e === 0)), drawn.ribbon);
  ok('the Clubhouse Visor is open on top with its peak out in front', drawn.visor.front > 0.6 && drawn.visor.behind > 0.6 && drawn.visor.ahead >= 4 && drawn.visor.back <= 2, drawn.visor);
  ok('the Laurel sits close to the head on every hairstyle: at most four cells wider than the hair', Object.keys(drawn.laurel).length > 8 && Object.values(drawn.laurel).every(([w, n]) => w <= 4 && n >= 12), drawn.laurel); }

// THE HAIRLINE (the owner, 2026-12-26: "it is way too far back"). The course hair was cut straight across the top of the head, so from the camera
// above a bare brow took up half of what shows over the eyes. The menu's own art is the measure: a third of the head over the brows is forehead
// (0.34 on short hair, less on big hair), and no course view of a style may show more than its menu picture does (GRAIN: two points over, because the
// course picture is much coarser than the menu's and one row of cells is worth that much). The mohawk's sides are shaved, so it
// is held the other way: as bare as the menu's, give or take a tenth. No hairline may cover an eye.
{ const GRAIN = 0.02, V = ['front', 'corner', 'at address', 'putting'], B = drawn.brow, styles = Object.keys(B.menu).filter(k => k !== 'eyes'), back = [], eyes = []; let most = [0, ''];
  for (const v of V) for (const hs of styles) { const [sh, n] = B[v][hs], m = B.menu[hs][0], name = `${hs}, ${v}: ${Math.round(sh * 100)}% bare, menu ${Math.round(m * 100)}%`;
    if (hs === 'mohawk' ? Math.abs(sh - m) > 0.1 : sh > m + GRAIN) back.push(name); if (hs !== 'mohawk' && sh > most[0]) most = [sh, name]; if (n < B[v].eyes) eyes.push(`${hs}, ${v}: ${n} of ${B[v].eyes}`); }
  ok(`the hairline is as far forward as the menu's on every hairstyle (${styles.length}): front, corner, at address and putting (most: ${most[1]})`, styles.length > 10 && back.length === 0, { n: back.length, back: back.slice(0, 6) });
  ok('no hairline covers the eyes', V.every(v => B[v].eyes >= 2) && eyes.length === 0, eyes.slice(0, 6)); }

head('6. THE WORKER DRAWS THE SAME PICTURES: every store item and hairstyle, pixel for pixel');
// The menus draw their 3D pictures in a worker (g3wBoot in index.html), so a long list never freezes the page.
// The worker holds copies of the page globals golfer3d.js reads. A global it failed to copy would not always
// throw: a `typeof X !== 'undefined'` guard would quietly draw something else. So every picture is drawn both
// ways and compared.
const wk = await pg.evaluate(async () => {
  const r = { n: 0, same: 0, diff: [], err: [], boot: '' };
  const tag = [...document.scripts].find(x => /golfer3d\.js/.test(x.src)), g3url = new URL(tag.src, location.href).href;
  const src = await (await fetch(g3url)).text();
  let w; try { w = g3wBoot(g3url, src); } catch (e) { r.boot = 'build: ' + e.message; return r; }
  const pend = new Map(); let rdy; const ready = new Promise(res => rdy = res);
  w.onerror = e => rdy('error: ' + (e.message || 'worker'));
  w.onmessage = ev => { const m = ev.data; if ('ready' in m) return rdy(m.ready ? true : 'no RTT_G3D'); const f = pend.get(m.id); pend.delete(m.id); f && f(m); };
  const rd = await Promise.race([ready, new Promise(res => setTimeout(() => res('timeout'), 20000))]); if (rd !== true) { r.boot = String(rd); return r; }
  let seq = 0; const ask = (look, part) => new Promise(res => { const id = 'k' + (++seq); pend.set(id, res); w.postMessage({ id, look, part }); });
  const px = url => new Promise(res => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const x = c.getContext('2d'); x.drawImage(im, 0, 0); res({ w: im.width, h: im.height, d: x.getImageData(0, 0, im.width, im.height).data }); }; im.onerror = () => res(null); im.src = url; });
  const jobs = [];
  for (const h of ['cap', 'visor'].concat(Object.keys(PXG_HATS))) jobs.push(['hat', g3dItemLook({ cap: true, hatStyle: h }), h]);
  for (const e of Object.keys(PXG_EYEWEAR)) jobs.push(['ew', g3dItemLook({ eyewear: e }), e]);
  for (const c of Object.keys(PXG_CLUBS)) jobs.push(['club', g3dItemLook({ club: c }), c]);
  for (const t of Object.keys(PXG_TOPS)) jobs.push(['top', g3dItemLook({ top: t }), t]);
  for (const t of Object.keys(PXG_LEGS)) jobs.push(['leg', g3dItemLook({ leg: t }), t]);
  for (const t of Object.keys(PXG_BALL)) jobs.push(['ball', g3dItemLook({ ball: t }), t]);
  for (const t of Object.keys(PXPAT_BY)) jobs.push(['shirt', g3dItemLook({ shirtPat: t }), 'pattern ' + t]);
  for (const o of allShirts().slice(0, 12)) jobs.push(['shirt', g3dItemLook({ polo: o.id, shirtPat: 'none' }), 'shirt ' + o.id]);
  for (const o of PANTS) jobs.push(['pants', g3dItemLook({ pants: o.id }), 'trousers ' + o.id]);
  for (const c of Object.keys(PXG_CLEATS)) jobs.push(['shoe', g3dItemLook({ cleats: c }), c]);
  for (const b of Object.keys(BODY_SKINS)) jobs.push(['fig', Object.assign({}, DEFLOOK, { body: b }), 'body ' + b]);
  const hairs = Object.keys(PXG_HAIR), tops = Object.keys(PXG_TOPS);
  hairs.forEach((h, i) => { const L = Object.assign({}, DEFLOOK, { hairStyle: h, cap: i % 2 === 0, top: i % 3 === 1 ? tops[i % tops.length] : '', lefty: i % 2 === 1 }); jobs.push(['fig', L, h]); jobs.push(['chip', L, h]); });
  for (const [part, L, id] of jobs) { r.n++;
    const m = await ask(L, part); let p = null; try { p = RTT_G3D.pic(L, part); } catch (e) {}
    if (m.err) { r.err.push(part + ':' + id + ' ' + m.err); continue; }
    if (!!m.none !== !p) { r.diff.push(part + ':' + id + ' drawn on one side only'); continue; }
    if (!p) { r.same++; continue; }
    const A = await px(URL.createObjectURL(m.blob)), B = await px(p.url);
    if (!A || !B || A.w !== B.w || A.h !== B.h) { r.diff.push(part + ':' + id + ' size'); continue; }
    let n = 0; for (let i = 0; i < A.d.length; i++) if (A.d[i] !== B.d[i]) n++;
    if (n) r.diff.push(part + ':' + id + ' ' + n + ' bytes'); else r.same++; }
  w.terminate(); return r; });
ok('the worker starts with golfer3d.js and the page globals it reads', wk.boot === '', wk.boot);
ok(`every picture the worker draws matches the page's own, pixel for pixel (${wk.same} of ${wk.n})`, wk.n > 50 && wk.same === wk.n, wk.diff.slice(0, 4));
ok('the worker throws on no picture', wk.err.length === 0, wk.err.slice(0, 4));

ok('no page errors', errs.length === 0, errs.slice(0, 3));
await b.close();
console.log(bad ? `\n${bad} failed` : '\nall good');
process.exit(bad ? 1 : 0);
