/* Run The Course: what a course only has once it has grown, drawn by the renderer.
 *
 * A new player's course needs none of this, so it is not in the way of the start: render.js asks for it once the game is
 * running, or straight away for a course that already has any of it (render.js, askGrown). Drawing only, like the rest of
 * the renderer. Each function is handed the renderer's own tools by name (its kit) and keeps nothing of its own but the
 * cart paths' last answer.
 *   late(kit)       the late builds and the tournament ropes
 *   ladders(kit)    what each level of a place adds
 *   cartEnds(...)   where each hole's cart path goes once it has passed the green */

export function late(kit) {
  const { AO, B, BUNK, C, HOLES, L, S, SEATS, WATER, WS, WS_LATE, bench, car, club, fan, flowers, hAt, hash, house, lamp, map, pic, piece,
    place } = kit;
  /* THE LATE BUILDS (config economy.late): a building beside each pad once it is built, and something more every level */
  const LATE = map.late || {};
  const tday = S.event === 'tourney';   // a tournament day: fans in the stands, on the ropes and in the field
  for (const id in LATE) {
    const at = LATE[id], st = L[id + ':st'], lv = L[id + ':lv'] || 1;
    if (st === 'building') { piece(id + ':plot', (B) => { B.rect(at.x, at.y, 6, 5, 0.04, C.gravel); B.cyl(at.x - 2.6, at.y, 0.1, 0.1, 0, 1.2, C.wood, 5); B.cyl(at.x + 2.6, at.y, 0.1, 0.1, 0, 1.2, C.wood, 5); }); continue; }
    if (st !== 'done') continue;
    AO.push(at.x + 0.4, at.y - 0.4, 4.5, 0.3);
    if (WS_LATE[id]) WS.want.push({ g: id, m: WS_LATE[id], x: at.x, y: at.y, h: hAt(at.x, at.y) });
    if (id === 'bar') {
      piece('bar:built', (B) => { house(B, at.x, at.y, 6, 4, 2.6, C.brick, C.roof, 1.1); B.box(at.x, at.y - 2.3, 4.6, 0.5, 2.3, 0.3, C.gold, C.gold); });
      for (let i = 0; i < Math.min(lv, 8); i++) piece('bar:table:' + i, (B) => { const side = i % 2 ? 1 : -1, tx = at.x + side * (5 + Math.floor(i / 4) * 2.4), ty = at.y + 1.2 - (Math.floor(i / 2) % 2) * 2.6; B.cyl(tx, ty, 0.6, 0.6, 0.75, 0.1, C.deck, 10); B.cyl(tx, ty, 0.08, 0.08, 0, 0.75, C.dark, 5); bench(B, tx, ty - 1); });
      if (lv >= 4) piece('bar:lamps', (B) => { lamp(B, at.x - 3.6, at.y - 2.8); lamp(B, at.x + 3.6, at.y - 2.8); });
    } else if (id === 'short_game') {
      piece('short_game:built', (B) => { B.disc(at.x, at.y, 3.6, 0.05, C.puttGreen, 20); B.disc(at.x + 4.6, at.y - 0.6, 1.5, 0.04, C.sand, 14); B.cyl(at.x + 0.6, at.y + 0.4, 0.04, 0.04, 0, 1.6, C.white, 4); B.box(at.x + 0.9, at.y + 0.4, 0.6, 0.05, 1.3, 0.35, C.accent, C.accent); });
      for (let i = 0; i < Math.min(lv - 1, 6); i++) piece('short_game:extra:' + i, (B) => { const a = Math.PI / 2 + i / 5 * Math.PI, x = at.x + Math.cos(a) * 5.4, y = at.y + Math.sin(a) * 4.2;   /* the west half: the pad is to the east */ if (i % 2) B.disc(x, y, 1.1, 0.04, C.sand, 12); else flowers(B, x, y, 0.8, 70 + i); });
    } else if (id === 'irrigation') {
      piece('irrigation:built', (B) => { house(B, at.x, at.y, 2.6, 2.4, 1.8, C.white, C.water, 0.7); B.cyl(at.x + 2.2, at.y, 0.7, 0.7, 0, 2.4, C.rock, 10); });
      for (let i = 0; i < Math.min(lv, 9); i++) piece('irrigation:head:' + i, (B) => { const x = at.x - 3 + (i % 3) * 3, y = at.y + 2.6 + Math.floor(i / 3) * 1.6; B.cyl(x, y, 0.12, 0.1, 0, 0.35, C.dark, 5); B.disc(x, y, 0.5, 0.36, C.water2, 8); });
    } else if (id === 'halfway') {
      piece('halfway:built', (B) => { house(B, at.x, at.y, 5, 4, 2.4, C.cream, C.barn, 1.1); });
      SEATS.halfway.slice(0, lv).forEach((q, i) => piece('halfway:table:' + i, (B) => { const tx = q.x, ty = q.y; if (place(i % 2 ? 'detail-parasol-b' : 'detail-parasol-a', tx, ty, 5, 0)) return; B.cyl(tx, ty, 0.7, 0.7, 0.75, 0.1, C.white, 10); B.cyl(tx, ty, 0.08, 0.08, 0, 2.3, C.dark, 5); B.cyl(tx, ty, 1.3, 0.1, 2.0, 0.6, i % 2 ? C.bad : C.water, 8); }));
    } else if (id === 'fleet') {
      piece('fleet:built', (B) => { house(B, at.x, at.y, 7, 5, 3.2, C.barn, C.roof, 1.4); });
      for (let i = 0; i < Math.min(lv, 6); i++) piece('fleet:mower:' + i, (B) => { const mx = at.x - 3 + (i % 3) * 3, my = at.y - 4.4 - Math.floor(i / 3) * 2.2; B.box(mx, my, 1.1, 1.6, 0.25, 0.5, C.mower); B.box(mx, my + 0.3, 0.8, 0.5, 0.75, 0.5, C.dark); });
    } else if (id === 'pavilion') {
      piece('pavilion:built', (B) => {
        B.box(at.x, at.y, 9, 6, 0, 0.3, C.deck, C.deck);
        for (const sx of [-1, 1]) for (const sy of [-1, 0, 1]) B.box(at.x + sx * 4.2, at.y + sy * 2.6, 0.3, 0.3, 0.3, 2.8, C.white, C.white);
        B.gable(at.x, at.y, 9.6, 6.6, 3.1, 1.6, C.white);
      });
      for (let i = 0; i < Math.min(lv, 10); i++) piece('pavilion:deco:' + i, (B) => { const x = at.x - 4.5 + (i % 5) * 2.25, y = at.y - 4.6 - Math.floor(i / 5) * 1.8; if (i % 2) lamp(B, x, y); else flowers(B, x, y, 0.8, 90 + i); });
    } else if (id === 'grandstands') {
      /* THE TOURNAMENT GROUNDS (config championship.needs). Five rows of seats facing the 18th green, south of them */
      piece('grandstands:built', (B) => {
        for (let i = 0; i < 5; i++) B.box(at.x, at.y - 1.8 + i * 0.9, 10, 0.9, 0, 0.5 + i * 0.55, C.rock, C.white);
        B.box(at.x, at.y + 2.75, 10, 0.2, 0, 4.3, C.roof, C.roof);
        for (const sx of [-1, 1]) { B.box(at.x + sx * 5.06, at.y, 0.12, 4.6, 0, 1.3, C.dark); B.cyl(at.x + sx * 4.8, at.y + 2.75, 0.06, 0.05, 4.3, 1.7, C.white, 4); B.box(at.x + sx * 4.8 + 0.5, at.y + 2.75, 0.9, 0.05, 5.4, 0.5, club, club); }
      });
      if (tday) for (let i = 0; i < 5; i++) for (let j = 0; j < 13; j++) if (hash(i * 31 + j + 7) < 0.86) fan(B, at.x - 4.5 + j * 0.75, at.y - 1.8 + i * 0.9, 0.5 + i * 0.55, i * 13 + j, true, 0);
    } else if (id === 'tv_tower') {
      piece('tv_tower:built', (B) => {
        for (const sx of [-1, 1]) for (const sy of [-1, 1]) B.cyl(at.x + sx * 1.1, at.y + sy * 1.1, 0.09, 0.09, 0, 5, C.rock, 4);
        for (const h of [1.6, 3.3]) { B.box(at.x, at.y - 1.1, 2.3, 0.08, h, 0.1, C.rock); B.box(at.x + 1.1, at.y, 0.08, 2.3, h, 0.1, C.rock); }
        B.box(at.x, at.y, 2.8, 2.8, 5, 0.2, C.deck, C.deck);
        B.box(at.x, at.y - 1.36, 2.8, 0.08, 5.2, 0.7, C.white); B.box(at.x + 1.36, at.y, 0.08, 2.8, 5.2, 0.7, C.white);
        B.cyl(at.x - 0.3, at.y + 0.3, 0.07, 0.07, 5.2, 0.8, C.dark, 4); B.box(at.x - 0.3, at.y + 0.3, 0.5, 1.0, 6.0, 0.45, C.dark);
        /* the leaderboard, south of the tower and facing the camera */
        const bx = at.x, by = at.y - 4.5;
        for (const sx of [-1, 1]) B.cyl(bx + sx * 2.2, by, 0.1, 0.1, 0, 1.4, C.dark, 4);
        B.box(bx, by, 5.4, 0.3, 1.4, 3.4, C.dark, C.dark);
        B.box(bx, by - 0.17, 5.0, 0.04, 4.15, 0.5, club, club);
        for (let i = 0; i < 5; i++) { B.box(bx - 0.6, by - 0.17, 3.4, 0.04, 1.6 + i * 0.5, 0.36, C.white, C.white); B.box(bx + 1.9, by - 0.17, 0.9, 0.04, 1.6 + i * 0.5, 0.36, i > 2 ? C.bad : C.white, C.white); }
      });
    } else if (id === 'ropes') {
      /* the fan gate; the ropes themselves run down the last hole (below) */
      piece('ropes:built', (B) => B.rect(at.x, at.y, 4.2, 7, 0.045, C.path));
      piece('ropes:gate', (B) => pic(B, [['fangate', at.x, at.y]], () => {
        for (const sx of [-1, 1]) { B.box(at.x + sx * 2.6, at.y, 0.5, 0.5, 0, 3.6, C.white, C.white); B.cyl(at.x + sx * 2.6, at.y, 0.05, 0.04, 4.5, 1.2, C.white, 4); B.box(at.x + sx * 2.6 + 0.45, at.y, 0.8, 0.05, 5.2, 0.45, club, club); }
        B.box(at.x, at.y, 5.7, 0.5, 3.6, 0.9, club, club); B.box(at.x, at.y - 0.27, 4.4, 0.04, 3.8, 0.5, C.white, C.white);
      }));
    } else if (id === 'hospitality') {
      /* a marquee, and a mown field for more cars by the drive */
      const lx = at.x - 27, ly = at.y + 2;
      piece('hospitality:built', (B) => {
        B.box(at.x, at.y, 10, 6, 0, 0.2, C.deck, C.deck);
        for (const sx of [-1, 0, 1]) for (const sy of [-1, 1]) B.box(at.x + sx * 4.7, at.y + sy * 2.8, 0.25, 0.25, 0.2, 2.6, C.white, C.white);
        B.box(at.x, at.y + 2.9, 10, 0.12, 0.2, 2.6, C.white, C.white);
        B.box(at.x, at.y, 10.6, 6.6, 2.8, 0.15, C.white, C.white); B.box(at.x, at.y - 3.3, 10.6, 0.08, 2.4, 0.4, club, club);
        for (const sx of [-1, 1]) { B.cyl(at.x + sx * 2.6, at.y, 3.2, 0.12, 2.95, 2.1, C.white, 10); B.cyl(at.x + sx * 2.6, at.y, 0.05, 0.04, 5.0, 1.0, C.white, 4); B.box(at.x + sx * 2.6 + 0.4, at.y, 0.7, 0.05, 5.55, 0.4, club, club); }
        for (let i = 0; i < 3; i++) { const tx = at.x - 3 + i * 3, ty = at.y - 0.8; B.cyl(tx, ty, 0.07, 0.07, 0.2, 0.7, C.dark, 4); B.cyl(tx, ty, 0.65, 0.65, 0.9, 0.08, C.white, 10); }
        B.rect(lx, ly, 13, 8, 0.04, C.fairB); B.rect(lx + 9.6, ly, 6.2, 2.2, 0.04, C.gravel);
        for (let i = 0; i < 5; i++) B.rect(lx - 6 + i * 3, ly, 0.12, 7.2, 0.045, C.white);
        for (const sx of [-0.55, 0.55]) B.cyl(lx + 7 + sx, ly - 2.4, 0.06, 0.06, 0, 1.3, C.wood, 4);
        B.box(lx + 7, ly - 2.4, 1.5, 0.1, 0.75, 0.6, club, club);
      });
      if (tday) { for (let i = 0; i < 8; i++) if (i !== 5) car(B, lx - 4.5 + (i % 4) * 3, ly + (i < 4 ? 1.9 : -1.9), i + 3); for (let i = 0; i < 7; i++) fan(B, at.x - 4 + i * 1.3 + hash(i + 40) * 0.5, at.y - 0.6 - hash(i + 41) * 1.6, 0.2, i + 60); }
    }
  }
  /* THE ROPES run down both sides of the last hole open and round the back of its green. A post that would stand on a
     pad or a build is left out. On a tournament day the fans line them. */
  if (L['ropes:st'] === 'done') {
    let last = null; for (const h of HOLES) if (S.open.includes(h.ord) && (!last || h.ord > last.ord)) last = h;
    if (last) {
      const ln = last.line, g = ln[ln.length - 1], off = 4.2, posts = [];
      let len = 0; for (let k = 1; k < ln.length; k++) len += Math.hypot(ln[k].x - ln[k - 1].x, ln[k].y - ln[k - 1].y);
      const run = Math.min(len * 0.6, 42);
      const back = (s) => { let k = ln.length - 1; for (; k > 0; k--) { const dx = ln[k].x - ln[k - 1].x, dy = ln[k].y - ln[k - 1].y, l = Math.hypot(dx, dy) || 1; if (s <= l || k === 1) return { x: ln[k].x - dx / l * s, y: ln[k].y - dy / l * s, fx: dx / l, fy: dy / l }; s -= l; } return { x: g.x, y: g.y, fx: 1, fy: 0 }; };
      const clear = (x, y) => { for (const pid in map.places) if (Math.hypot(map.places[pid].x - x, map.places[pid].y - y) < 3.4) return false; for (const k in LATE) if (Math.hypot(LATE[k].x - x, LATE[k].y - y) < 6) return false; for (let i = 0; i < BUNK.length; i += 4) if (Math.hypot(BUNK[i] - x, BUNK[i + 1] - y) < BUNK[i + 2] * 1.3 + 0.7) return false; for (const z of WATER) if (Math.hypot(z.x - x, z.y - y) < z.r + 1) return false; return true; };
      const add = (x, y, ox, oy) => posts.push({ x: x + ox * off, y: y + oy * off, ox, oy, ok: clear(x + ox * off, y + oy * off) });
      for (let s = run; s >= 0; s -= 2.4) { const p = back(s); add(p.x, p.y, -p.fy, p.fx); }
      const e = back(0);
      for (let k = 1; k < 6; k++) { const a = k / 6 * Math.PI, c = Math.cos(a), sn = Math.sin(a); add(g.x, g.y, -e.fy * c + e.fx * sn, e.fx * c + e.fy * sn); }
      for (let s = 0; s <= run; s += 2.4) { const p = back(s); add(p.x, p.y, p.fy, -p.fx); }
      piece('ropes:line:' + last.ord, (B) => {
        for (let i = 0; i < posts.length; i++) {
          const p = posts[i], q = posts[i + 1];
          if (!p.ok) continue;
          B.cyl(p.x, p.y, 0.07, 0.07, 0, 0.9, C.white, 4);
          if (q && q.ok) { B.quad(p.x, 0.82, -p.y, q.x, 0.82, -q.y, q.x, 0.7, -q.y, p.x, 0.7, -p.y, C.rope); B.quad(q.x, 0.82, -q.y, p.x, 0.82, -p.y, p.x, 0.7, -p.y, q.x, 0.7, -q.y, C.rope); }
        }
      });
      if (tday) for (let i = 0; i + 1 < posts.length; i++) { const p = posts[i], q = posts[i + 1]; if (!p.ok || !q.ok) continue;
        if (hash(i + 21) < 0.8) fan(B, p.x + p.ox * 0.8, p.y + p.oy * 0.8, 0, i + 100, false, Math.atan2(-p.ox, p.oy));
        if (hash(i + 71) < 0.6) fan(B, (p.x + q.x) / 2 + (p.ox + q.ox) * 0.75, (p.y + q.y) / 2 + (p.oy + q.oy) * 0.75, 0, i + 200, false, Math.atan2(-p.ox - q.ox, p.oy + q.oy)); }
    }
  }
}

/* THE LADDERS (config economy.looks): what each level of a place adds, by name. The levels where a building changes
   its look (every tierEvery) are drawn with the building (render.js); these are the levels between. Nothing here is a
   planter or a barrel: each piece is the thing its name says, where a real club would put it. */
export function ladders(kit) {
  const { AO, BAGS2, C, D, GLASSC, H, HOLES, IDLE, L, PIXEL, ROOF, ROOF2, S, SHUT, SROOF, STONE, TRIM, W, WALL, WS, alongLine, blossom,
    caddie, caddieWear, ch, club, cx0, cy0, ex, fence, hAt, hfy, house, hw, lamp, map, pd, pic, pk, pw, sb, sh, signBoard, st,
    step, stonePier, sx0, sy0, xe, yc } = kit;
  /* THE CLUBHOUSE grows as a building: a stone terrace, dormers, a balcony, a bay window, a second storey, a forecourt */
  const cz = ch.y - D / 2, PAVE = 0xddd3bd;
  step('clubhouse', 2, (B) => { const x = ch.x - 3.1, y = cz - 1.5; B.box(x, y, 6.6, 2.6, 0, 0.16, STONE, PAVE); B.box(x - 3.2, y, 0.25, 2.6, 0.16, 0.5, STONE, TRIM); B.box(x - 2.1, y - 1.2, 2.3, 0.25, 0.16, 0.5, STONE, TRIM); B.box(x + 2.2, y - 1.2, 2.2, 0.25, 0.16, 0.5, STONE, TRIM); });
  step('clubhouse', 3, (B) => { for (const yy of [-1.9, 1.7]) {
    B.box(ch.x + 3.7, ch.y + yy, 2.0, 1.3, H + 1.0, 1.5, WALL, WALL); B.box(ch.x + 4.7, ch.y + yy, 0.04, 1.0, H + 1.3, 1.05, TRIM, TRIM); B.box(ch.x + 4.73, ch.y + yy, 0.04, 0.78, H + 1.42, 0.8, GLASSC, GLASSC);
    B.box(ch.x + 3.6, ch.y + yy, 2.5, 1.7, H + 2.5, 0.14, ROOF2, ROOF); } });
  step('clubhouse', 5, (B) => { const by = cz - 1.36;
    for (const sx of [-1, 1]) B.box(ch.x + sx * 1.6, cz - 1.1, 0.14, 0.7, H - 0.25, 0.55, TRIM, TRIM);
    B.box(ch.x, by, 3.8, 1.1, H + 0.3, 0.14, C.deck, C.wood);
    B.box(ch.x, cz - 0.87, 1.36, 0.05, H + 0.44, 1.95, TRIM, TRIM); B.box(ch.x, cz - 0.91, 1.06, 0.05, H + 0.5, 1.75, GLASSC, GLASSC); B.box(ch.x, cz - 0.94, 0.07, 0.04, H + 0.5, 1.75, TRIM, TRIM);
    for (let i = 0; i <= 8; i++) B.box(ch.x - 1.86 + i * 0.465, by - 0.52, 0.06, 0.06, H + 0.44, 0.72, TRIM, TRIM);
    B.box(ch.x, by - 0.52, 3.8, 0.07, H + 1.16, 0.08, TRIM, TRIM); for (const sx of [-1, 1]) B.box(ch.x + sx * 1.87, by, 0.07, 1.1, H + 1.16, 0.08, TRIM, TRIM); });
  step('clubhouse', 6, (B) => { const y = ch.y + 2.3; B.box(ex + 0.45, y, 1.0, 3.1, 0, 0.5, STONE, STONE); B.box(ex + 0.45, y, 0.9, 3.0, 0.5, 2.7, WALL, WALL);
    B.box(ex + 0.91, y, 0.04, 2.5, 1.1, 1.8, TRIM, TRIM); B.box(ex + 0.94, y, 0.04, 2.3, 1.2, 1.6, GLASSC, GLASSC); for (const sy of [-0.4, 0.4]) B.box(ex + 0.97, y + sy, 0.03, 0.07, 1.2, 1.6, TRIM, TRIM);
    B.box(ex + 0.45, y - 1.52, 0.6, 0.04, 1.2, 1.6, GLASSC, GLASSC); B.box(ex + 0.5, y, 1.25, 3.35, 3.2, 0.16, ROOF2, ROOF); });
  step('clubhouse', 8, (B) => { const y0 = H - 2.4 + 0.75;   // the upper floor's windows, and a band where the old eaves were
    B.box(ch.x, ch.y, W + 0.14, D + 0.14, H - 2.4, 0.14, TRIM, TRIM);
    for (const wx of [-4.6, -2.5, -0.4, 1.7, 3.8]) { B.box(ch.x + wx, cz - 0.04, 1.2, 0.08, y0, 1.35, TRIM, TRIM); B.box(ch.x + wx, cz - 0.07, 0.96, 0.06, y0 + 0.1, 1.15, GLASSC, GLASSC); B.box(ch.x + wx, cz - 0.1, 0.07, 0.04, y0 + 0.1, 1.15, TRIM, TRIM); for (const sx of [-1, 1]) B.box(ch.x + wx + sx * 0.78, cz - 0.02, 0.3, 0.06, y0, 1.35, SHUT, SHUT); }
    for (const wy of [-2.4, 0, 2.4]) { B.box(ex + 0.04, ch.y + wy, 0.08, 1.2, y0, 1.35, TRIM, TRIM); B.box(ex + 0.07, ch.y + wy, 0.06, 0.96, y0 + 0.1, 1.15, GLASSC, GLASSC); } });
  step('clubhouse', 9, (B) => { const x = ch.x - 3, y = cz - 7; B.disc(x, y, 4.6, 0.056, 0xa99f8c, 28); B.disc(x, y, 4.3, 0.06, 0xf3ead2, 28); B.disc(x, y, 2.5, 0.064, 0xa99f8c, 22); B.disc(x, y, 2.2, 0.068, 0xf3ead2, 22); B.disc(x, y, 0.95, 0.072, club, 16); B.disc(x, y, 0.62, 0.076, C.cream, 14); });

  /* THE PRO SHOP becomes a shop: a sign, a glass counter, an extension with a shopfront, a stone base, wall lanterns */
  step('shop', 2, (B) => { B.box(cx0, cy0 + 0.5, 3.2, 0.08, 3.25, 0.8, club, club); B.box(cx0, cy0 + 0.45, 2.8, 0.04, 3.38, 0.54, C.cream, C.cream); B.box(cx0, cy0 + 0.42, 1.9, 0.03, 3.58, 0.14, C.dark, C.dark); });
  step('shop', 3, (B) => { B.box(cx0, cy0 - 0.57, 3.4, 0.03, 0.28, 0.72, GLASSC, GLASSC); for (let k = 0; k < 4; k++) B.box(cx0 - 1.7 + k * 1.13, cy0 - 0.585, 0.06, 0.03, 0.28, 0.72, TRIM, TRIM); B.box(cx0, cy0, 4.3 + st * 0.5, 1.16, 1.2, 0.05, 0xd9b36a, 0xd9b36a); });
  step('shop', 5, (B) => { B.box(xe, yc, 1.7, 3.5, 0, 0.4, STONE, STONE); B.box(xe, yc, 1.6, 3.4, 0.4, 2.5, WALL, WALL); B.box(xe + 0.1, yc - 0.1, 2.0, 3.8, 2.9, 0.16, ROOF2, ROOF);
    B.box(xe, cz - 0.03, 0.9, 0.05, 0.4, 1.9, TRIM, TRIM); B.box(xe, cz - 0.06, 0.7, 0.05, 0.4, 1.75, C.wood, C.wood); });
  step('shop', 6, (B) => { B.box(xe, cz - 0.09, 0.7, 0.04, 0.5, 1.6, GLASSC, GLASSC); B.box(ex + 1.62, yc, 0.04, 2.6, 1.0, 1.5, TRIM, TRIM); B.box(ex + 1.65, yc, 0.04, 2.4, 1.1, 1.3, GLASSC, GLASSC);
    for (const sy of [-0.6, 0.6]) B.box(ex + 1.68, yc + sy, 0.03, 0.07, 1.1, 1.3, TRIM, TRIM); [BAGS2[0], C.white, BAGS2[1]].forEach((c, k) => B.box(ex + 1.675, yc - 0.9 + k * 0.9, 0.02, 0.4, 1.25, 0.7, c, c)); });
  step('shop', 8, (B) => { B.box(cx0, cy0, 4.4 + st * 0.5, 1.26, 0, 0.36, STONE, STONE); B.box(xe, yc, 1.84, 3.64, 0, 0.62, STONE, STONE); });
  step('shop', 9, (B) => { for (const [x, y, h] of [[cx0 - 2.7, cy0 + 0.46, 3.0], [cx0 + 2.7, cy0 + 0.46, 3.0], [xe - 0.62, cz - 0.1, 2.3], [xe + 0.62, cz - 0.1, 2.3]]) { B.box(x, y, 0.2, 0.16, h, 0.34, C.glow, C.glow); B.box(x, y, 0.26, 0.22, h + 0.34, 0.07, C.dark, C.dark); B.box(x, y, 0.08, 0.2, h - 0.08, 0.08, C.dark, C.dark); } });

  /* THE STARTER'S BOX becomes a starter's house: a canopy over the desk, a stone plinth, a hatch, a veranda, a bigger house, a cupola */
  const tr = map.teeRing;
  if (sb === 0) step('starter', 2, (B) => { for (const sx of [-0.62, 0.62]) B.cyl(sx0 + sx, sy0 + 0.3, 0.05, 0.05, 0, 2.0, C.wood, 4); B.box(sx0, sy0 + 0.1, 1.7, 1.3, 2.0, 0.12, C.accentDark, C.accentDark); });
  step('starter', 3, (B) => { B.box(sx0, sy0 - 0.5, hw + 1.6, hw + 2.2, 0, 0.12, STONE, PAVE); });   // a stone plinth under the desk, and under the hut that replaces it
  if (sb >= 1) step('starter', 5, (B) => { const x = sx0 + hw * 0.12; B.box(x, hfy - 0.2, 1.3, 0.4, 0.82, 0.08, C.wood, C.wood); for (const sx of [-1, 1]) B.box(x + sx * 0.72, hfy - 0.04, 0.22, 0.05, 0.9, 1.0, 0x2f8a5a, 0x2f8a5a); });
  if (sb >= 1) step('starter', 6, (B) => { for (const sx of [-1, 1]) B.cyl(sx0 + sx * (hw / 2 + 0.1), hfy - 1.15, 0.06, 0.06, 0, 2.15, 0xfffdf6, 5); B.box(sx0, hfy - 0.62, hw + 0.5, 1.25, 2.15, 0.1, SROOF, SROOF); });
  step('starter', 8, (B) => { B.box(sx0 + hw * 0.3, sy0 + 0.4, 0.42, 0.42, 2.4, 1.7, C.brick, 0x8d4636); B.box(sx0 + hw * 0.3, sy0 + 0.4, 0.54, 0.54, 4.1, 0.12, STONE, STONE); });
  step('starter', 9, (B) => { const top = 2.5 + 0.16 + 0.9 + hw * 0.12; B.box(sx0, sy0 - 0.3, 0.6, 0.6, top - 0.15, 0.5, 0xfffdf6, 0xfffdf6); B.cyl(sx0, sy0 - 0.3, 0.56, 0.04, top + 0.35, 0.45, SROOF, 4); B.cyl(sx0, sy0 - 0.3, 0.03, 0.03, top + 0.8, 0.5, C.gold, 4); B.box(sx0 + 0.12, sy0 - 0.3, 0.36, 0.03, top + 1.1, 0.1, C.gold, C.gold); });

  /* THE MOWER SHED becomes a maintenance yard: barn doors, a concrete apron, a lean-to, a fuel store, a loft, sand and soil bays */
  const fy = sh.y - sh.d / 2, e2 = sh.x + sh.w / 2, slv2 = L['shed:lv'] || 1, shH = sh.h + (slv2 >= 8 ? 0.9 : 0), DOOR = 0x2f5c3c;
  step('shed', 2, (B) => { for (const sx of [-1, 1]) { B.box(sh.x + sx * 1.72, fy - 0.05, 1.14, 0.06, 0.06, 2.2, DOOR, DOOR); B.box(sh.x + sx * 1.72, fy - 0.085, 1.14, 0.02, 1.1, 0.1, 0xfffdf6, 0xfffdf6); B.box(sh.x + sx * 1.72, fy - 0.085, 0.1, 0.02, 0.06, 2.2, 0xfffdf6, 0xfffdf6); } B.box(sh.x, fy - 0.07, 4.7, 0.07, 2.28, 0.1, C.dark, C.dark); });
  step('shed', 3, (B) => { B.rect(sh.x, fy - 1.6, sh.w + 1.2, 3.2, 0.042, 0x9a9ea2); B.rect(sh.x, fy - 1.6, sh.w + 0.8, 2.8, 0.046, 0xb8bcc0); });
  step('shed', 5, (B) => { const lx = sh.x - sh.w / 2 - 1.6; for (const sy of [-1, 1]) B.cyl(lx - 1.4, sh.y + sy * 1.8, 0.1, 0.1, 0, 2.3, 0xfffdf6, 5); B.box(lx, sh.y, 3.2, 4.0, 2.3, 0.14, C.roof, C.roof); });
  step('shed', 6, (B) => { const x = e2 + 0.55, y = sh.y - 0.7; B.box(x, y, 1.1, 1.7, 0, 0.3, 0xb8bcc0, 0xb8bcc0); B.box(x, y, 1.0, 1.6, 0.3, 1.5, C.bad, 0xc23a2e); B.box(x + 0.51, y, 0.02, 0.7, 0.4, 1.3, 0xc23a2e, 0xc23a2e); B.box(x, y - 0.81, 0.5, 0.02, 1.1, 0.34, C.white, C.white); B.box(x + 0.05, y, 1.25, 1.8, 1.8, 0.1, C.roof, C.roof); });
  step('shed', 8, (B) => { const y0 = sh.h + 0.55; B.box(sh.x, fy - 0.03, 1.2, 0.05, y0, 0.95, 0xfffdf6, 0xfffdf6); B.box(sh.x, fy - 0.06, 1.0, 0.05, y0 + 0.05, 0.85, DOOR, DOOR); B.box(sh.x, fy - 0.55, 0.12, 1.0, y0 + 1.25, 0.12, C.dark, C.dark); });
  step('shed', 9, (B) => { const x = sh.x - 8.4, y = sh.y + 1.9, CON = 0xb8bcc0; B.box(x, y + 0.9, 3.6, 0.2, 0, 1.1, CON, CON); for (const sx of [-1.7, 0, 1.7]) B.box(x + sx, y, 0.2, 1.8, 0, 1.1, CON, CON);
    B.cyl(x - 0.85, y + 0.1, 0.72, 0.1, 0, 0.75, C.sand, 7); B.cyl(x + 0.85, y + 0.1, 0.72, 0.1, 0, 0.7, C.soil, 7); });

  /* THE PARKING LOT becomes an arrival: a sign on the road, a rail fence, lamps, tree islands, a covered gate, stone pillars */
  const en = map.entrance, gt0 = map.gate;
  step('parking', 2, (B) => { const x = en.x + 3.6, y = map.road.y + 5; pic(B, [['arr-sign', x, y]], () => { B.box(x, y, 3.3, 0.8, 0, 0.5, 0xb9b2a4, 0xb9b2a4); B.box(x, y, 2.9, 0.3, 0.5, 1.3, club, club); B.box(x, y - 0.16, 2.5, 0.03, 0.68, 0.9, C.cream, C.cream); B.box(x, y - 0.18, 1.7, 0.03, 1.0, 0.16, C.dark, C.dark); B.box(x, y, 3.1, 0.4, 1.8, 0.12, C.white, C.white); }); });
  step('parking', 3, (B) => { const x0 = pk.x - pw / 2 - 0.6, x1 = pk.x + pw / 2 + 0.6, y0 = pk.y - pd / 2 - 0.3, y1 = pk.y + pd / 2 + 0.6; fence(B, x0, y0, x0, y1); fence(B, x0, y1, gt0.x - 2.2, y1); fence(B, gt0.x + 2.2, y1, x1, y1); });
  step('parking', 5, (B) => { for (const sx of [-1, 1]) for (const sy of [-1, 1]) lamp(B, pk.x + sx * (pw / 2 - 0.4), pk.y + sy * (pd / 2 - 0.4)); });
  step('parking', 6, (B, O) => { for (const sx of [-1, 1]) { const x = pk.x + sx * (pw / 2 + 1.7), y = pk.y; B.box(x, y, 1.5, 3.4, 0, 0.18, C.kerb, C.soil); blossom(B, x, y + 0.9); blossom(B, x, y - 1.0); } });
  step('parking', 8, (B) => pic(B, [['arr-gate', gt0.x, gt0.y + 0.2]], () => { B.gable(gt0.x, gt0.y + 0.2, 3.6, 0.8, 2.6, 0.9, C.roof); for (const sx of [-1.6, 1.6]) B.cyl(gt0.x + sx, gt0.y + 0.2, 0.15, 0.15, 0, 2.6, C.wood, 5); B.box(gt0.x, gt0.y + 0.2, 3.0, 0.1, 2.25, 0.3, club, club); }));
  step('parking', 9, (B) => { const y = map.road.y + 3.4; for (const sx of [-1, 1]) { const x = en.x + sx * 2.5; pic(B, [[sx < 0 ? 'pier-w' : 'pier-e', x, y]], () => { stonePier(B, x, y, 0.9, 2.0); B.cyl(x, y, 0.2, 0.26, 2.14, 0.34, C.glow, 6); B.box(x + sx * 1.6, y, 2.3, 0.4, 0, 0.9, 0xb9b2a4, 0xfffdf6); }); } });

  /* THE MEMBERS' LOUNGE: its own building on the west lawn, then a deck, an awning, a roof lantern, a gold crest */
  const lx = ch.x - 17.6, ly = ch.y - 10;
  if ((L['lounge:lv'] || 1) >= 2) WS.want.push({ g: 'lounge', m: 'lounge-' + Math.min(6, L['lounge:lv']), x: lx, y: ly, h: hAt(lx, ly) });
  step('lounge', 2, (B) => { house(B, lx, ly, 4.2, 3.4, 2.8, WALL, ROOF, 1.0); B.rect(lx + 2.9, ly - 0.6, 1.8, 1.2, 0.045, C.path); AO.push(lx + 0.4, ly - 0.4, 4, 0.3); });
  step('lounge', 3, (B) => { B.box(lx, ly - 2.7, 4.6, 1.8, 0, 0.25, C.deck, C.deck); for (const sx of [-2.2, 2.2]) B.box(lx + sx, ly - 2.7, 0.1, 1.8, 0.25, 0.6, TRIM, TRIM); });
  step('lounge', 4, (B) => { for (let i = 0; i < 6; i++) B.box(lx - 1.75 + i * 0.7, ly - 2.55, 0.7, 1.6, 2.5, 0.12, i % 2 ? C.white : club); for (const sx of [-2.0, 2.0]) B.cyl(lx + sx, ly - 3.3, 0.07, 0.07, 0.25, 2.25, TRIM, 5); });
  step('lounge', 5, (B) => { const h = 5.05; B.box(lx, ly, 1.0, 1.0, h - 0.5, 0.75, GLASSC, GLASSC); for (const sx of [-0.5, 0.5]) for (const sy of [-0.5, 0.5]) B.box(lx + sx, ly + sy, 0.1, 0.1, h - 0.5, 0.75, TRIM, TRIM); B.cyl(lx, ly, 0.95, 0.05, h + 0.25, 0.6, ROOF, 4); B.cyl(lx, ly, 0.05, 0.05, h + 0.85, 0.4, C.gold, 4); });
  step('lounge', 6, (B) => { B.box(lx, ly, 4.44, 3.64, 3.18, 0.1, C.gold, C.gold); B.box(lx, ly - 2.33, 0.6, 0.05, 3.75, 0.6, C.gold, C.gold); });

  /* THE CADDIE PROGRAMME: a shack on the plaza that grows, and more caddies waiting by it. The shack is one picture, by its
     level (its later levels only add their shapes to it); the caddies are drawn outside it, so they always show. */
  const kx = ch.x + 16.5, ky = ch.y - 13;
  if (PIXEL) [[2, -3.0, -1.3], [3, -1.2, -2.6], [4, -0.2, -2.8], [5, 0.8, -2.5], [5, 1.8, -2.7], [6, -2.4, -2.8]].forEach(([lv, dx, dy], i) => { if ((L['caddies:lv'] || 1) >= lv) IDLE.push({ x: kx + dx, y: ky + dy, lift: 0, sit: false, yaw: 0, look: 640 + i * 7, over: caddieWear(lv === 6), i, roam: true }); });
  step('caddies', 2, (B) => { pic(B, [['caddies-' + Math.min(6, L['caddies:lv']), kx, ky]], () => { house(B, kx, ky, 2.6, 2.2, 2.0, WALL, ROOF, 0.8); }); caddie(B, kx - 2.0, ky - 1.5); });
  step('caddies', 3, (B) => { pic(B, [], () => { for (const sx of [-1.3, 1.3]) B.cyl(kx + sx, ky - 2.1, 0.06, 0.06, 0, 2.1, 0xfffdf6, 5); B.box(kx, ky - 1.6, 3.0, 1.2, 2.1, 0.1, ROOF, ROOF); }); caddie(B, kx - 0.9, ky - 2.6); });
  step('caddies', 4, (B) => { pic(B, [], () => { B.box(kx + 2.3, ky + 0.2, 2.0, 1.9, 0, 1.8, WALL, WALL); B.box(kx + 2.3, ky + 0.1, 2.3, 2.2, 1.8, 0.12, ROOF, ROOF); B.box(kx + 2.3, ky - 0.77, 1.5, 0.04, 0.1, 1.45, C.dark, C.dark); }); caddie(B, kx + 0.3, ky - 2.8); });
  step('caddies', 5, (B) => { caddie(B, kx + 1.4, ky - 2.5); caddie(B, kx + 2.6, ky - 2.2); });
  step('caddies', 6, (B) => { caddie(B, kx - 2.2, ky - 2.9, 0x24405a); pic(B, [], () => { B.box(kx, ky - 1.72, 1.9, 0.06, 2.6, 0.4, club, club); B.box(kx, ky - 1.76, 1.3, 0.03, 2.72, 0.14, C.white, C.white); }); });

  /* THE CHAMPIONSHIP TEES, beside tee 1: a back tee, a stone surround, a plinth, a stand, a board */
  const h1 = HOLES[0];
  if (h1 && S.open.includes(h1.ord)) {
    const t0 = h1.line[0], a = alongLine(h1.line, 0), rx = a.fy, ry = -a.fx, at1 = (r, f) => ({ x: t0.x + rx * r + a.fx * f, y: t0.y + ry * r + a.fy * f });
    const ax = Math.abs(rx) >= Math.abs(ry) ? [Math.sign(rx) || 1, 0] : [0, Math.sign(ry) || 1], fa = Math.abs(a.fx) >= Math.abs(a.fy) ? [Math.sign(a.fx) || 1, 0] : [0, Math.sign(a.fy) || 1];
    const tn = (B, m, p, fn) => { if (ax[0] === 1 && fa[1] === 1) pic(B, [[m, p.x, p.y]], fn); else fn(); };   // the pictures are painted for a first hole that plays north; one that does not keeps its shapes
    step('first_tee', 2, (B) => { const p = at1(2.9, -1.4), q = at1(2.9, -0.7); B.box(p.x, p.y, 2.5, 2.5, 0, 0.14, C.wild, C.fairA);
      for (const sg of [-0.8, 0.8]) B.cyl(q.x + rx * sg, q.y + ry * sg, 0.14, 0.14, 0.14, 0.2, C.gold, 6); });
    step('first_tee', 3, (B) => { const p = at1(2.9, -1.4); tn(B, 'tee-wall', p, () => { B.box(p.x - fa[0] * 1.38, p.y - fa[1] * 1.38, fa[0] ? 0.26 : 2.76, fa[0] ? 2.76 : 0.26, 0, 0.5, 0xb9b2a4, 0xfffdf6); B.box(p.x + ax[0] * 1.38, p.y + ax[1] * 1.38, ax[0] ? 0.26 : 2.76, ax[0] ? 2.76 : 0.26, 0, 0.5, 0xb9b2a4, 0xfffdf6); }); });
    step('first_tee', 4, (B) => { const p = at1(5.0, -1.4); tn(B, 'tee-plinth', p, () => { B.box(p.x, p.y, 0.9, 0.55, 0, 0.95, 0xb9b2a4, 0xfffdf6); B.box(p.x, p.y - 0.29, 0.62, 0.03, 0.4, 0.4, C.gold, C.gold); }); });
    step('first_tee', 5, (B) => { const p = at1(5.6, 3.4); tn(B, 'tee-stand', p, () => { for (let i = 0; i < 3; i++) B.box(p.x + ax[0] * i * 0.85, p.y + ax[1] * i * 0.85, ax[0] ? 0.85 : 4.2, ax[0] ? 4.2 : 0.85, 0, 0.45 + i * 0.45, C.rock, C.white);
      B.box(p.x + ax[0] * 2.15, p.y + ax[1] * 2.15, ax[0] ? 0.08 : 4.2, ax[0] ? 4.2 : 0.08, 1.75, 0.08, C.white, C.white); for (const sg of [-2, 0, 2]) B.box(p.x + ax[0] * 2.15 + (ax[0] ? 0 : sg), p.y + ax[1] * 2.15 + (ax[0] ? sg : 0), 0.08, 0.08, 1.35, 0.45, C.white, C.white); }); });
    step('first_tee', 6, (B) => { const p = at1(5.6, -1.0); tn(B, 'tee-board', p, () => { signBoard(B, p.x, p.y, 2.4, 1.2, 1.6, C.dark, club); for (let i = 0; i < 3; i++) { B.box(p.x - 0.25, p.y - 0.07, 1.6, 0.03, 1.35 + i * 0.45, 0.32, C.white, C.white); B.box(p.x + 0.9, p.y - 0.07, 0.4, 0.03, 1.35 + i * 0.45, 0.32, i ? C.white : C.bad, C.white); } }); });
  }
}

/* WHERE A CART PATH ENDS (2026-12-22, "a few grey paths stop dead in the grass"). The driven line (cartLine) is left as it is. Each
   of its two ends is carried on to the nearest walk, or to another hole's cart path, by the shortest way round the holes, the
   sand, the water, the buildings and the trees: a search over a grid of one unit squares. An end with no way out inside CEND_R
   gets a turning circle. Worked out again only when the holes or what is open change. */
const CEND_R = 26, CIRCLE_R = 2.1;
let cendKey = '', cendWas = null;
export function cartEnds(S, HOLES, runs, WATER, BUNK, kit) {
  const { ROOM, WS, cartLine, homesOf, land, map, offBox, offLine, pathPts } = kit;
  const open = HOLES.filter(h => S.open.includes(h.ord)), key = homesOf + '|' + S.open.join() + '|' + runs.length;
  if (key === cendKey) return cendWas;
  const fh = map.draw.fairwayHalf, trees = WS.want.filter(w => w.g === 'tree' || w.g === 'props' && /^(bench|finger|bin)$/.test(w.m)), out = new Map(), done = [];
  const inWay = (x, y, h) => {
    for (const b of ROOM.box) if (offBox(b, x, y) < 1.3) return true;
    for (const z of WATER) if (Math.hypot(z.x - x, z.y - y) < z.r + 1.8) return true;
    for (let k = 0; k < BUNK.length; k += 4) if (Math.hypot(BUNK[k] - x, BUNK[k + 1] - y) < BUNK[k + 2] + 1.4) return true;
    for (const o of map.obstacles || []) if (Math.hypot(o.x - x, o.y - y) < 3) return true;
    for (const t of trees) { const m = t.kind ? 1.7 : 1.4; if (Math.abs(t.x - x) < m && Math.abs(t.y - y) < m) return true; }   // (no kind: a bush, a stone, a bench)
    if (land.coast && land.shoreD(x, y) < 3) return true;
    return offLine([h], x, y) < fh + 1.4 || offLine(open.filter(o => o !== h), x, y) < fh + 1; };
  const clear = (p, q, h) => { const l = Math.hypot(q.x - p.x, q.y - p.y), n = Math.ceil(l / 0.5); for (let i = 1; i < n; i++) if (inWay(p.x + (q.x - p.x) * i / n, p.y + (q.y - p.y) * i / n, h)) return false; return true; };
  const wayOut = (q, h) => { const N = CEND_R * 2 + 1, at = (x, y) => y * N + x, D = new Float32Array(N * N).fill(1e9), from = new Int32Array(N * N).fill(-1), shut = new Int8Array(N * N), goal = new Map();
    const mark = (p, extra) => { const x = Math.round(p.x - q.x) + CEND_R, y = Math.round(p.y - q.y) + CEND_R; if (x < 0 || y < 0 || x >= N || y >= N) return; const was = goal.get(at(x, y)); if (!was || extra < was.extra) goal.set(at(x, y), { p, extra }); };
    let by = null, bl = 3; for (const r of runs) for (const p of r) { const l = Math.hypot(p.x - q.x, p.y - q.y); if (l < bl) { bl = l; by = p; } } if (by) return [q, by];   // beside a walk already
    for (const r of runs) for (const p of r) mark(p, 0);
    for (const o of done) if (o.h !== h) for (const p of o.pts) mark(p, 5);   // a walk is better than another cart path, if they are much the same way off
    const list = [at(CEND_R, CEND_R)]; D[list[0]] = 0; let best = -1, bd = CEND_R * 1.5;
    for (let i = 0; i < list.length; i++) { const c = list[i], cx = c % N, cy = (c - cx) / N; if (D[c] >= bd) continue; const g = goal.get(c); if (g) { if (D[c] + g.extra < bd) { bd = D[c] + g.extra; best = c; } continue; }
      for (let k = 0; k < 9; k++) { const dx = k % 3 - 1, dy = (k / 3 | 0) - 1, x = cx + dx, y = cy + dy, n = at(x, y); if (k === 4 || x < 0 || y < 0 || x >= N || y >= N) continue;
        if (!shut[n]) shut[n] = !goal.has(n) && inWay(q.x + x - CEND_R, q.y + y - CEND_R, h) ? 2 : 1; const w = D[c] + (dx && dy ? 1.414 : 1); if (shut[n] === 1 && w < D[n] - 0.001) { D[n] = w; from[n] = c; list.push(n); } } }
    if (best < 0) return null;
    const to = goal.get(best).p; if (bd > 1.8 * Math.hypot(to.x - q.x, to.y - q.y) + 3) return null;   // a way that doubles back on itself looks worse than a circle
    const way = [to]; for (let c = from[best]; c >= 0; c = from[c]) way.unshift({ x: q.x + c % N - CEND_R, y: q.y + (c - c % N) / N - CEND_R });
    const tight = [way[0]]; for (let i = 0; i < way.length - 1;) { let j = way.length - 1; while (j > i + 1 && !clear(way[i], way[j], h)) j--; tight.push(way[j]); i = j; }   // pulled tight
    return soften(tight); };
  /* corners cut twice, then in short lengths, so it lies on the hills */
  const soften = l => { for (let r = 0; r < 2; r++) { const o = [l[0]]; for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i]; if (i > 1) o.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 }); if (i < l.length - 1) o.push({ x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 }); } o.push(l[l.length - 1]); l = o; }
    const o = [l[0]]; for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 1.5)); for (let k = 1; k <= n; k++) o.push({ x: a.x + (b.x - a.x) * k / n, y: a.y + (b.y - a.y) * k / n }); } return o; };
  const circle = (q, dx, dy, h) => { let mx = q.x, my = q.y, least = 1e9; const a0 = Math.atan2(dy, dx);
    for (const t of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2]) { const x = q.x + Math.cos(a0 + t) * CIRCLE_R, y = q.y + Math.sin(a0 + t) * CIRCLE_R; let bad = 0; for (let k = 0; k < 8; k++) if (inWay(x + Math.cos(k * 0.785) * CIRCLE_R, y + Math.sin(k * 0.785) * CIRCLE_R, h)) bad++; if (bad < least) { least = bad; mx = x; my = y; } }
    const o = []; for (let k = 0; k <= 20; k++) o.push({ x: mx + Math.cos(k * 0.31416) * CIRCLE_R, y: my + Math.sin(k * 0.31416) * CIRCLE_R }); return o; };
  for (const h of open) done.push({ h, pts: pathPts(cartLine(h)) });
  for (const { h, pts } of done) { const n = pts.length - 1, more = [];
    for (const [q, b] of [[pts[0], pts[1]], [pts[n], pts[n - 1]]]) { const w = wayOut(q, h), ox = q.x - b.x, oy = q.y - b.y; if (w) more.push(w);
      /* no way out, or one that turns straight back beside the path: a turning circle */
      if (!w || w.length > 2 && (w[1].x - q.x) * ox + (w[1].y - q.y) * oy < -0.35 * Math.hypot(w[1].x - q.x, w[1].y - q.y) * Math.hypot(ox, oy)) more.push(circle(q, ox, oy, h)); }
    out.set(h.ord, more); }
  cendKey = key; return (cendWas = out); }
