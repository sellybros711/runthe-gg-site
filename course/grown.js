/* Run The Course: what a course only has once it has grown, drawn by the renderer.
 *
 * A new player's course needs none of this, so it is not in the way of the start: render.js asks for it once the game is
 * running, or straight away for a course that already has any of it (render.js, askGrown). Drawing only, like the rest of
 * the renderer. Each function is handed the renderer's own tools by name (its kit) and keeps nothing of its own but the
 * cart paths' last answer.
 *   late(kit)       the late builds and the tournament ropes
 *   ladders(kit)    what each level of a place adds
 *   seaside(kit)    a shore's lighthouse, bridge, dunes and rocks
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
  if (PIXEL) [[2, -3.0, -1.3], [3, -1.2, -2.6], [4, -0.2, -2.8], [5, 0.8, -2.5], [5, 1.8, -2.7], [6, -2.4, -2.8]].forEach(([lv, dx, dy], i) => { if ((L['caddies:lv'] || 1) >= lv) IDLE.push({ x: kx + dx, y: ky + dy, lift: 0, sit: false, yaw: 0, look: 640 + i * 7, over: caddieWear(lv === 6), i, roam: true, cad: lv === 6 ? undefined : i }); });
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

/* SIGNATURE HOLES (config economy.signature): what makes one look like no other hole on the course. A stone terrace round the tee between
   two blossom trees, with a carved stone that carries its name; a fairway mown in broad stripes; long borders in full flower beside it;
   and a green set in a crescent of flowers under a low stone wall, with blossom behind. The flowers are each hole's own colours.
   `signature` draws what stands up, `signatureGround` what lies on the land (render.js clubGround), and `works` and `worksGround` are
   the same hole while it is being made: turned earth, a rope round it, a digger and two of the crew. */
const BEDS = [[0xff5c93, 0xffd3e2], [0xffc02e, 0xfff3c4], [0xa65cf0, 0xe9d2ff], [0xf0473c, 0xffd9a8], [0x3f78f0, 0xd3e2ff]];
const STONES = 0xb9b2a4, CAP = 0xf1ead9, EARTH = 0x8f6640, EARTH2 = 0xa67a4e, EARTH3 = 0x76512f;
/* where its borders run: down both sides, from past the tee to short of the green, broken for a walk, a pad, a pond or sand */
function borders(h, kit) {
  const { alongLine, map, clearOf } = kit, d = map.draw, out = []; let len = 0; for (let k = 1; k < h.line.length; k++) len += Math.hypot(h.line[k].x - h.line[k - 1].x, h.line[k].y - h.line[k - 1].y);
  for (const sg of [-1, 1]) { let run = []; const flush = () => { if (run.length > 3) out.push(run); run = []; };
    for (let s = 6.5; s <= len - d.greenR - 4.5; s += 0.85) { const p = alongLine(h.line, s), o = d.fairwayHalf + 2.6 + 0.35 * Math.sin(s * 0.45 + sg), x = p.x - p.fy * sg * o, y = p.y + p.fx * sg * o;
      if (!clearOf(h, x, y)) { flush(); continue; }
      const was = run[run.length - 1], gap = was ? Math.hypot(x - was.x, y - was.y) : 0; for (let k = 1; k < Math.round(gap / 0.85) && gap < 6; k++) { const q = k / Math.round(gap / 0.85); run.push({ x: was.x + (x - was.x) * q, y: was.y + (y - was.y) * q }); }   // round the outside of a bend
      run.push({ x, y }); } flush(); }
  return out;
}
/* the crescent behind the green, as points at a distance from the pin */
function crescent(h, r, kit) {
  const { alongLine, clearOf } = kit, g = h.line[h.line.length - 1], e = alongLine(h.line, 1e9), a0 = Math.atan2(e.fy, e.fx), runs = []; let run = [];
  for (let i = -14; i <= 14; i++) { const a = a0 + i / 14 * 1.45, x = g.x + Math.cos(a) * r, y = g.y + Math.sin(a) * r; if (clearOf(h, x, y)) run.push({ x, y }); else { if (run.length > 2) runs.push(run); run = []; } }
  if (run.length > 2) runs.push(run); return runs;
}
/* a border in full bloom: heads of flowers at three heights, crowded enough to hide the bed. A head is one flat round shape, which is all the camera
   sees of it, so a hole in flower costs little more to draw than a tree. They go with the fine things of the rough: on the Map the bed under them, in
   the same colour, stands for them */
function bloom(B, pts, seed, hash, half) {
  const [c0, c1] = BEDS[seed % BEDS.length];
  for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(c.x - a.x, c.y - a.y) || 1, nx = -(c.y - a.y) / l, ny = (c.x - a.x) / l;
    for (let k = 0; k < 3; k++) { const j = hash(seed + i * 7 + k), o = (k - 1) * half * 0.85 + (j - 0.5) * 0.25, x = pts[i].x + nx * o + (hash(seed * 3 + i + k * 11) - 0.5) * 0.6, y = pts[i].y + ny * o, r = 0.3 + j * 0.16, h = 0.2 + hash(i * 5 + k * 3) * 0.34, col = (i + k * 2) % 5 < 2 ? c1 : j > 0.6 ? LIGHTER(c0) : c0, v = q => [x + Math.cos(q * 1.2566) * r, h, -(y + Math.sin(q * 1.2566) * r)];
      for (let q = 1; q < 4; q++) B.tri(...v(0), ...v(q), ...v(q + 1), col); } }
}
const mix = (c, to, k) => { let o = 0; for (const s of [16, 8, 0]) o |= Math.round((c >> s & 255) + ((to >> s & 255) - (c >> s & 255)) * k) << s; return o; }, LIGHTER = c => mix(c, 0xffffff, 0.28);
export function signature(h, kit) {
  const { C, F, S, WS, alongLine, beam, clearOf, hAt, hash, map, piece, pic, stonePier } = kit, d = map.draw, tee = h.line[0], g = h.line[h.line.length - 1], f = alongLine(h.line, 0), e = alongLine(h.line, 1e9), id = 'sig:' + h.ord + ':', lx = -f.fy, ly = f.fx;
  const at = (fw, sd) => ({ x: tee.x + f.fx * fw + lx * sd, y: tee.y + f.fy * fw + ly * sd });
  /* a blossom tree that stands on the Map too (`big`: the small props are left off it) */
  const tree = (B, x, y) => { if (!clearOf(h, x, y)) return; const n = WS.want.length; kit.blossom(B, x, y); for (let i = n; i < WS.want.length; i++) WS.want[i].big = true; };
  /* the tee: a low wall on three sides of the terrace, a pier at each front corner, and the name stone beside it */
  piece(id + 'tee', (B) => { const W = d.teeR * 1.5 + 1.25, D = d.teeR * 1.15 + 1.25, q = [at(W, D), at(-W, D), at(-W, -D), at(W, -D)];
    for (let k = 0; k < 3; k++) beam(B, q[k].x, q[k].y, q[k + 1].x, q[k + 1].y, 0, 0.42, 0.34, STONES, CAP);
    for (const p of [q[0], q[3]]) { stonePier(B, p.x, p.y, 0.62, 0.95); B.cyl(p.x, p.y, 0.42, 0.2, 1.09, 0.45, BEDS[h.ord % BEDS.length][0], 5); } });
  piece(id + 'stone', (B) => { const p = nameSpot(h, kit); B.box(p.x, p.y, 2.5, 0.9, 0, 0.3, STONES, CAP); B.box(p.x, p.y + 0.05, 2.0, 0.55, 0.3, 1.25, 0xa9a192, CAP); B.box(p.x, p.y - 0.24, 1.6, 0.05, 0.55, 0.75, C.gold, C.gold); B.box(p.x, p.y - 0.28, 1.4, 0.04, 0.63, 0.59, 0x173d25, 0x173d25);
    bloom(B, [-1.4, -0.9, -0.4, 0.1, 0.6, 1.1].map(o => ({ x: p.x + 0.15 + o, y: p.y - 0.85 })), h.ord, hash, 0.35); });
  piece(id + 'trees', (B) => { for (const [fw, sd] of [[-3.4, 3.6], [-3.4, -3.6]]) { const p = at(fw, sd); tree(B, p.x, p.y); } });
  /* the borders */
  borders(h, kit).forEach((run, i) => piece(id + 'bed' + i, (B) => bloom(B.pics ? F : B, run, h.ord, hash, 0.85)));
  /* the green: the crescent, the wall behind it, and blossom over the wall */
  piece(id + 'green', (B) => { for (const run of crescent(h, d.greenR + 1.75, kit)) bloom(B.pics ? F : B, run, h.ord, hash, 0.62);
    for (const run of crescent(h, d.greenR + 2.95, kit)) { for (let i = 0; i < run.length - 1; i += 3) { const q = run[Math.min(run.length - 1, i + 3)]; beam(B, run[i].x, run[i].y, q.x, q.y, 0, 0.62, 0.42, STONES, CAP); } for (const p of [run[0], run[run.length - 1]]) stonePier(B, p.x, p.y, 0.66, 0.95); } });
  piece(id + 'blossom', (B) => { const a0 = Math.atan2(e.fy, e.fx); for (const a of [-1.1, -0.4, 0.4, 1.1]) { const r = d.greenR + 4.9; tree(B, g.x + Math.cos(a0 + a) * r, g.y + Math.sin(a0 + a) * r); } });
}
/* the name stone stands by the tee on the side with more room (its words are drawn with the other signs: render.js buildLabels) */
export function nameSpot(h, kit) { const { alongLine, clearOf } = kit, t = h.line[0], f = alongLine(h.line, 0); let best = null;
  for (const [fw, sd] of [[1.2, 5.2], [1.2, -5.2], [-1.6, 5.4], [-1.6, -5.4], [4.2, 5.4], [4.2, -5.4]]) { const p = { x: t.x + f.fx * fw - f.fy * sd, y: t.y + f.fy * fw + f.fx * sd }; if (!best) best = p; if (clearOf(h, p.x, p.y)) return p; } return best; }
export function signatureGround(U, h, sub, wave, kit) {
  const { G, alongLine, tc, map } = kit, d = map.draw, fh = d.fairwayHalf, tee = h.line[0], f = alongLine(h.line, 0), ang = Math.atan2(f.fy, f.fx);
  /* broad stripes across the line of play, light over the fairway's own green */
  const n = sub.length, at = (i, s) => { const a = sub[Math.max(0, i - 1)], c = sub[Math.min(n - 1, i + 1)], l = Math.hypot(c.x - a.x, c.y - a.y) || 1, w = fh * wave(i) * Math.min(1, 0.5 + i / (n - 1) * 4) * s; return { x: sub[i].x - (c.y - a.y) / l * w, y: sub[i].y + (c.x - a.x) / l * w }; };
  U.as('fair'); for (let i = 1; i + 3 < n; i += 6) U.quad(at(i, -1), at(i, 1), at(i + 3, 1), at(i + 3, -1), 0.061, tc(0xa4de74));
  /* the terrace the tee is set in, and the beds under the flowers, in the flowers' own colour */
  U.as('slab').rect(tee.x, tee.y, d.teeR * 3 + 2.5, d.teeR * 2.3 + 2.5, ang, 0.061, tc(G.plaza));
  const bed = mix(BEDS[h.ord % BEDS.length][0], 0x2a5a24, 0.25); U.as('plain'); for (const [runs, w] of [[borders(h, kit), 1.0], [crescent(h, d.greenR + 1.75, kit), 0.78]]) for (const run of runs) U.band(run, () => w, 0.064, () => tc(bed));
}
export function worksGround(U, h, line, wave, kit) {
  const { tc, land, map } = kit, d = map.draw, fh = d.fairwayHalf, tee = h.line[0], g = h.line[h.line.length - 1];
  U.as('plain').band(line, (t, i) => (fh + 0.7) * wave(i), 0.058, () => tc(EARTH3)); U.band(line, (t, i) => (fh + 0.35) * wave(i), 0.06, i => tc(Math.floor(i / 3) % 2 ? EARTH : EARTH2));
  for (const [p, r] of [[tee, 2.7], [g, d.greenR + 1.6]]) { U.fan(land.blobPts(p.x, p.y, r + 0.3, h.ord * 5, 0.14, 28), p.x, p.y, 0.062, tc(EARTH3)); U.fan(land.blobPts(p.x, p.y, r, h.ord * 5, 0.14, 28), p.x, p.y, 0.064, tc(EARTH2)); }
  U.fan(land.blobPts(g.x, g.y, d.greenR * 0.7, h.ord * 5 + 2, 0.14, 24), g.x, g.y, 0.066, tc(EARTH));
}
export function works(h, kit) {
  const { B, C, IDLE, alongLine, beam, clearOf, crewWear, hash, map, piece } = kit, d = map.draw, g = h.line[h.line.length - 1], tee = h.line[0]; let len = 0; for (let k = 1; k < h.line.length; k++) len += Math.hypot(h.line[k].x - h.line[k - 1].x, h.line[k].y - h.line[k - 1].y);
  /* a rope on stakes, all round, open where a walk crosses it */
  const o = d.fairwayHalf + 1.7; for (const sg of [-1, 1]) { let last = null; for (let s = 1; s <= len - 2; s += 2.6) { const p = alongLine(h.line, s), x = p.x - p.fy * sg * o, y = p.y + p.fx * sg * o; if (!clearOf(h, x, y)) { last = null; continue; }
    B.cyl(x, y, 0.1, 0.1, 0, 1.0, C.white, 5); B.cyl(x, y, 0.13, 0.13, 0.72, 0.2, C.accent, 5); if (last) beam(B, last.x, last.y, x, y, 0.78, 0.09, 0.08, C.accent); last = { x, y }; } }
  /* the digger, at work by the green, with what it has dug */
  const s0 = Math.max(4, len - d.greenR - 5), q = alongLine(h.line, s0);
  piece('works:' + h.ord + ':digger', (B) => { const x = q.x, y = q.y, Y = 0xf2b01e, Y2 = 0xd8930f, K = C.dark;
    for (const sy of [-0.75, 0.75]) B.box(x, y + sy, 2.6, 0.55, 0, 0.55, K, 0x47525e);
    B.box(x - 0.1, y, 2.1, 1.7, 0.55, 0.7, Y, Y2); B.box(x - 0.5, y - 0.15, 1.1, 1.2, 1.25, 1.15, C.glass, Y); B.box(x - 0.5, y - 0.15, 1.25, 1.35, 2.4, 0.14, Y, Y2);
    beam(B, x + 0.7, y - 0.2, x + 2.1, y - 0.5, 1.9, 0.34, 0.34, Y, Y2); beam(B, x + 2.0, y - 0.5, x + 3.1, y - 0.7, 1.35, 0.3, 0.3, Y2, Y); B.box(x + 3.2, y - 0.72, 0.7, 0.8, 0.45, 0.8, K, 0x47525e); });
  piece('works:' + h.ord + ':earth', (B) => { for (const [fw, sd, r] of [[-3.4, 1.3, 1.25], [-5.2, 0.7, 0.9], [-4.3, -0.6, 0.75]]) { const x = q.x + q.fx * fw - q.fy * sd, y = q.y + q.fy * fw + q.fx * sd; B.cyl(x, y, r, r * 0.3, 0, r * 0.9, 0xb5885a, 8); }
    /* new turf in rolls, and stone for the wall, by the tee */
    for (let i = 0; i < 4; i++) B.box(tee.x + 0.4 + (i % 2) * 0.95, tee.y - 0.6, 0.85, 1.6, i > 1 ? 0.5 : 0, 0.5, C.fairB, C.fairA); B.box(tee.x - 1.3, tee.y + 0.3, 1.4, 1.1, 0, 0.75, STONES, CAP); });
  IDLE.push({ x: q.x - q.fy * 1.9 - 0.4, y: q.y + q.fx * 1.9 + 1.0, lift: 0, sit: false, yaw: 0, look: 655, over: crewWear, i: h.ord, roam: true }, { x: g.x + 0.8, y: g.y - 0.6, lift: 0, sit: false, yaw: 0, look: 668, over: crewWear, i: h.ord + 3, roam: true });
}
/* THE SEASIDE (the Links, 2026-12-07): a lighthouse on the point, a footbridge over the inlet, marram grass on the
   dunes and rocks at the water's edge. Drawn into the world like any other fixed thing. */
export function seaside(kit) {
  const { AO, B, F, O, hash, land, map } = kit;
  const hA = (x, y) => land.H(x, y), b0 = map.bounds;
  if (map.lighthouse) { const { x, y } = map.lighthouse, h0 = hA(x, y), W0 = 0xf4f1e8, RED = 0xc8402f;
    B.cyl(x, y, 3.1, 2.7, h0 - 0.4, 1.3, 0x8d8f93, 12);                                 // the stone base
    for (let k = 0; k < 5; k++) B.cyl(x, y, 2.0 - k * 0.2, 1.8 - k * 0.2, h0 + 0.9 + k * 2.3, 2.3, k % 2 ? RED : W0, 12);   // the tower, banded
    B.cyl(x, y, 1.7, 1.7, h0 + 12.4, 0.3, 0x2c3137, 12);                                // the gallery
    B.cyl(x, y, 0.85, 0.85, h0 + 12.7, 1.5, 0xffe9a0, 10);                              // the lamp
    B.cyl(x, y, 1.25, 0.1, h0 + 14.2, 1.3, RED, 10);                                    // the cap
    B.box(x, y - 2.0, 0.9, 0.2, h0 + 0.9, 1.7, 0x5a3a22);                               // the door
    AO.push(x, y - 0.6, 4.2, 0.4); }
  if (map.bridge) { const a = map.bridge.a, c = map.bridge.b, n = 9, vx = c.x - a.x, vy = c.y - a.y, l = Math.hypot(vx, vy) || 1, nx = -vy / l, ny = vx / l, top = 0.55;
    for (let i = 0; i <= n; i++) { const t = i / n, px = a.x + vx * t, py = a.y + vy * t, arch = Math.sin(t * Math.PI) * 0.35;
      B.box(px, py, l / n * 0.92, 2.6, top + arch - 0.12, 0.12, 0xb07a45, 0xc48a50);                                  // the planks
      if (i % 3 === 0) for (const sd of [-1.25, 1.25]) B.box(px + nx * sd, py + ny * sd, 0.16, 0.16, -1.2, top + arch + 2.0, 0x6b4a2e); }   // posts down to the bed
    for (const sd of [-1.25, 1.25]) for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, px = a.x + vx * t + nx * sd, py = a.y + vy * t + ny * sd; B.box(px, py, l / n, 0.1, top + Math.sin(t * Math.PI) * 0.35 + 0.7, 0.1, 0x6b4a2e); } }
  /* marram grass: pale tufts on the dunes, thick where the dune is high */
  for (let i = 0; i < 2600; i++) {
    const gx = b0.x0 + hash(i * 3 + 5011) * (b0.x1 + 12 - b0.x0), gy = map.road.y + 6 + hash(i * 3 + 5012) * (b0.y1 + 12 - map.road.y - 6), sd = land.shoreD(gx, gy);
    if (sd < 3.5 || sd > 17 || hash(i + 5013) > 0.35 + land.H(gx, gy) * 0.5) continue;
    const h0 = hA(gx, gy), col = [0xb9b56a, 0xa3a85c, 0xcdc47a][i % 3];
    for (let k = 0; k < 4; k++) { const a = hash(i * 7 + k) * 6.28, r = 0.1 + hash(i + k * 5) * 0.22, hh = 0.45 + hash(i * 3 + k) * 0.5, bx = gx + Math.cos(a) * r, by = gy + Math.sin(a) * r;
      F.tri(bx - 0.05, h0, -by, bx + 0.05, h0, -by, bx + Math.cos(a) * 0.28, h0 + hh, -(by + Math.sin(a) * 0.28), col); }
  }
  /* rocks where the water meets the sand, in a few clusters */
  for (let i = 0; i < 260; i++) {
    const gx = b0.x0 + hash(i * 3 + 6011) * (b0.x1 + 12 - b0.x0), gy = map.road.y + 6 + hash(i * 3 + 6012) * (b0.y1 + 12 - map.road.y - 6), sd = land.shoreD(gx, gy);
    if (sd < -2.5 || sd > 1.5 || land.noise(gx / 18, gy / 18, 61) < 0.56) continue;
    land.rock(O, gx, gy, i + 600, 0.35 + hash(i + 6013) * 0.7, true);
  }
}
