/* Run The Pub: AWARDS NIGHT, every season, after close. A small stage goes up on the pavement under your own sign, five drinks stand on five barrels with
 * whoever made them behind, and the places are counted down. And the trophy, which stands in the pub from then on.
 *
 * It loads late, from making.js, for a pub with a night to play or a trophy to stand. Drawing only: who came where is settled before the curtain.
 *   night.play(a, then)   `a` is { title, entries: [{ name, drink, score, mine, ink, glass }], of, pay, won }, the entries in any order
 *   night.stand(n, S)     `n` trophies stand on the back bar. Called every frame, and does its work once */
import * as THREE from './three.min.js?v=1';
import { W, Zof, Prop, PLAIN, WOOD, painted, polished, glowing, glow, canvasTex } from './room.js?v=132';
import { U } from './figure.js?v=16';
import { late } from './late.js?v=3';
const { clamp, ease, easeOut, back, mix, swell, placesOf, ordinal, beats } = await late('./tally.js?v=1');

const PI = Math.PI, TAU = PI * 2, GOLD = 0xf6c04a, DEEP = 0xb9741c, CREAM = 0xf6efdc, INK = 0x2a1c18, VELVET = 0x8a1c2c;
const MID = 2.7, DECK = 0.62, BACK = -1.2, FRONT = -3.75;   // the stage: its middle, its height, and from where to where it stands (metres north and south)
const pub = (n) => /pub|inn|tap|arms/i.test(n || '');

/* ================================================================ THE TROPHY: a coupe with two handles and a slice on its rim, all gold, on a walnut block with a plate. `n` is on the plate from two up */
const DIGIT = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111'];
export function trophy(B, M, n = 1) {
  B.as(WOOD); B.bx(-0.17, 0.17, 0, 0.05, -0.17, 0.17, 0x3a2014, { r: 0.012 }); B.bx(-0.145, 0.145, 0.05, 0.19, -0.145, 0.145, 0x6a3c20, { r: 0.012 }); B.as(PLAIN); B.bx(-0.105, 0.105, 0.072, 0.168, 0.14, 0.152, 0xf3cf74, { r: 0.004 });
  const txt = n > 1 ? 'x' + Math.min(99, n) : ''; [...txt].forEach((c, i) => { const g = c === 'x' ? '000101010101000' : DIGIT[+c]; for (let k = 0; k < 15; k++) if (g[k] === '1') { const x = (i - txt.length / 2) * 0.054 + (k % 3) * 0.0135 + 0.007, y = 0.153 - (k / 3 | 0) * 0.0135; B.quad([x, y - 0.013, 0.1535], [x + 0.013, y - 0.013, 0.1535], [x + 0.013, y, 0.1535], [x, y, 0.1535], INK); } }); if (!txt) for (const [a, b] of [[-0.07, 0.135], [-0.045, 0.112]]) B.quad([a, b - 0.008, 0.1535], [-a, b - 0.008, 0.1535], [-a, b, 0.1535], [a, b, 0.1535], 0x8a5a1c);
  M.lathe([[0.105, 0.19, DEEP], [0.11, 0.205], [0.07, 0.225], [0.028, 0.25], [0.022, 0.3], [0.04, 0.315, DEEP], [0.04, 0.335, DEEP], [0.022, 0.35], [0.026, 0.4], [0.09, 0.425], [0.17, 0.48], [0.205, 0.55], [0.21, 0.62], [0.195, 0.62, 0xffe7a0], [0.185, 0.57, DEEP], [0, 0.55, 0xffd766]], 22, GOLD);
  for (const s of [-1, 1]) M.tube([[s * 0.16, 0.47, 0], [s * 0.25, 0.46, 0], [s * 0.3, 0.52, 0], [s * 0.28, 0.6, 0], [s * 0.2, 0.6, 0]], [0.014, 0.017, 0.017, 0.015, 0.012], GOLD, 6);
  M.push(0.13, 0.65, 0.02, PI / 2, 0, -0.35).lathe([[0, -0.012, 0xffe7a0], [0.062, -0.012, 0xffe7a0], [0.082, -0.01], [0.082, 0.01], [0.062, 0.012, 0xffe7a0], [0, 0.012, 0xffe7a0]], 14, DEEP).pop();
}
export const trophyArt = (n = 1) => '<svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="anG" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#d98f1e"/><stop offset=".3" stop-color="#ffe08a"/><stop offset=".62" stop-color="#f3b437"/><stop offset="1" stop-color="#a86512"/></linearGradient></defs><ellipse cx="60" cy="114" rx="30" ry="3.500" fill="#000" opacity=".3"/><path d="M26 30C8 28 8 54 34 52M94 30c18-2 18 24-8 22" fill="none" stroke="url(#anG)" stroke-width="6.500" stroke-linecap="round"/><circle cx="86" cy="18" r="12.500" fill="#d8861c"/><circle cx="86" cy="18" r="10" fill="#ffe9ac"/><path d="M86 18V9M86 18l8-4M86 18l8 5M86 18v9M86 18l-8 5M86 18l-8-4" stroke="#e6a02e" stroke-width="2.200" stroke-linecap="round"/><path d="M22 22h76c0 24-14 40-32 43v11q0 5 10 8H44q10-3 10-8V65C36 62 22 46 22 22z" fill="url(#anG)"/><ellipse cx="60" cy="22" rx="38" ry="4.500" fill="#fff0bb"/><path d="M31 30c1 13 6 21 13 25" fill="none" stroke="#fff6d2" stroke-width="4" stroke-linecap="round" opacity=".85"/><path d="M60 32l3.500 7.500 8 1-6 5.500 1.600 8-7.100-4-7.100 4 1.600-8-6-5.500 8-1z" fill="#fff3c8" opacity=".95"/><rect x="36" y="84" width="48" height="25" rx="4" fill="#6a3c20"/><rect x="32" y="104" width="56" height="9" rx="3" fill="#3a2014"/><rect x="45" y="89" width="30" height="13" rx="2" fill="#f3cf74"/>' + (n > 1 ? '<text x="60" y="99.500" font-family="Figtree,system-ui,sans-serif" font-weight="900" font-size="11" text-anchor="middle" fill="#3a2014">x' + Math.min(99, n) + '</text>' : '<path d="M50 93.500h20M53 97.500h14" stroke="#8a5a1c" stroke-width="2" stroke-linecap="round"/>') + '</svg>';

const CSS = `
.anTitle{position:absolute;left:0;right:0;top:calc(62px + var(--st,0px));text-align:center;font:900 30px/1.05 Fraunces,Georgia,serif;color:#ffe08a;-webkit-text-stroke:6px #3a1408;paint-order:stroke fill;filter:drop-shadow(0 4px 8px rgba(0,0,0,.6))}
.anBoard{position:absolute;left:10px;right:10px;bottom:calc(14px + var(--sb,0px));max-width:430px;margin:0 auto;box-sizing:border-box;padding:11px 14px 9px;border-radius:12px;color:#f6f1e4;font-family:Figtree,system-ui,sans-serif;background:radial-gradient(ellipse at 30% 20%,rgba(255,255,255,.08),transparent 60%),linear-gradient(180deg,#2e3d37,#1a2521);box-shadow:inset 0 0 0 4px #7c5232,inset 0 0 0 5px rgba(0,0,0,.45),0 8px 22px rgba(0,0,0,.55)}
.anRow{display:grid;grid-template-columns:38px 1fr auto;align-items:center;height:35px;border-top:1px dashed rgba(246,241,228,.2)}.anRow:first-child{border-top:0}.anRow>*{transform-origin:0 50%}.anRow b{font:900 17px/1 Fraunces,Georgia,serif;color:#ffcf86}.anRow span{min-width:0;font-weight:800;font-size:15px;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.anRow small{display:block;font-weight:600;font-size:12.500px;color:#cfd8c8;overflow:hidden;text-overflow:ellipsis}.anRow em{font:900 19px/1 Fraunces,Georgia,serif;font-style:normal;color:#fff3df;padding-left:8px}.anRow.mine span{color:#ffe08a}.anRow.win b,.anRow.win em{color:#ffe08a}
.anTag{position:absolute;left:0;top:0;display:none;font:900 21px/1 Fraunces,Georgia,serif;color:#fff3df;-webkit-text-stroke:5px #2a120a;paint-order:stroke fill;transform-origin:50% 100%;white-space:nowrap}
@media (orientation:landscape){.anTitle{left:16px;right:auto;top:calc(16px + var(--st,0px));text-align:left}.anBoard{left:auto;right:16px;bottom:auto;top:50%;transform:translateY(-50%);width:272px}}
@media (orientation:landscape) and (max-height:520px){.anTitle{font-size:24px}.anRow{height:39px}}
@media (min-width:900px) and (min-height:521px){.anTitle{font-size:52px;left:36px;top:32px}.anBoard{width:400px;max-width:none;right:40px;padding:18px 22px 14px}.anRow{height:62px;grid-template-columns:58px 1fr auto}.anRow b{font-size:26px}.anRow span{font-size:19px}.anRow small{font-size:16px;margin-top:3px}.anRow em{font-size:28px}.anTag{font-size:34px}}`;

export function createNight(api) {
  const { css, div, noise, renderer, calm, lent } = api, T3 = api.stage3, world = T3.world; document.head.appendChild(document.createElement('style')).textContent = CSS;
  const wood = painted({ roughness: 0.62 }), gold = polished(), lit = glowing(), clean = (g) => { g.traverse(o => { if (o.geometry && !o.isSprite) o.geometry.dispose(); }); world.remove(g); };

  /* ---------------------------------------------------------------- on the back bar */
  let cup = null, cupKey = '', fresh = false;
  function stand(n, S) {
    const k = n > 0 ? String(n) : ''; if (k === cupKey) return; cupKey = k; if (cup) { clean(cup); cup = null; } if (!n) return;
    const B = new Prop(300), M = new Prop(500); trophy(B, M, n); cup = new THREE.Group(); cup.name = 'cast:trophy'; for (const m of [B.mesh(wood), M.mesh(gold)]) { m.castShadow = true; cup.add(m); }
    cup.position.set(W(0.44), 1.0, Zof(5.5)); cup.rotation.y = 1.05; cup.scale.setScalar(1.25); const g = glow(0xffcf7a, 1.5, 0.34); g.position.set(0.05, 0.45, 0); cup.add(g); world.add(cup); fresh = true;
  }

  /* ---------------------------------------------------------------- the stage */
  const coneTex = () => canvasTex(64, 128, (g, w, h) => { const d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = y / h, r = 0.09 + 0.4 * v, u = Math.abs(x / w - 0.5) / r, a = Math.max(0, 1 - u * u) * (0.95 - 0.62 * v) * Math.min(1, v * 9) * Math.min(1, (1 - v) * 7); d.data.set([255, 255, 255, 255 * a], (y * w + x) * 4); } g.putImageData(d, 0, 0); });
  let kit = null;
  /* what every night has: made once, the first time it is wanted */
  function build(tall, entries) {
    if (kit) clean(kit.group); const g = new THREE.Group(); g.name = 'cast:stage'; const n = entries.length, B = new Prop(5200), M = new Prop(1500), L = [new Prop(400), new Prop(400)], w2 = tall ? 1.5 : 3.35, x0 = MID - w2, x1 = MID + w2, step = DECK + 0.8;
    /* where each stands: on a wide screen a row of them, on a tall one three in front and two on a step behind */
    const spot = (i) => { if (!tall) return { x: MID + (i - (n - 1) / 2) * 1.16, y: -2.35, h: DECK, by: -3.12 }; const f = i % 2 === 0; return f ? { x: MID + (i / 2 - 1) * 0.98, y: -2.7, h: DECK, by: -3.3 } : { x: MID + (i - 2) * 0.49, y: -1.62, h: step, by: -2.06 }; };
    const at = entries.map((_, i) => spot(i));
    /* the deck: planks, a skirt of boards, a brass edge */
    B.as(WOOD); for (let k = 0; k < 12; k++) { const a = mix(FRONT, BACK, k / 12), b = mix(FRONT, BACK, (k + 1) / 12); B.rbox(x0, x1, a + 0.012, b - 0.004, DECK - 0.06, DECK, k % 3 === 1 ? 0x7c4626 : k % 3 ? 0x8a5230 : 0x844c2a); } B.rbox(x0 + 0.05, x1 - 0.05, FRONT + 0.07, BACK, -0.1, DECK - 0.06, 0x3a2014);
    for (let k = 0; k < 26; k++) { const a = mix(x0 + 0.05, x1 - 0.05, k / 26); B.rbox(a + 0.008, a + (x1 - x0 - 0.1) / 26 - 0.008, FRONT + 0.03, FRONT + 0.075, -0.1, DECK - 0.08, k % 2 ? 0x5a3018 : 0x6a3a1e); } if (tall) { B.rbox(MID - 1.05, MID + 1.05, -2.36, BACK, DECK, step, 0x74421f, { top: 0x8a5230 }); }
    B.as(PLAIN); M.bx(W(x0) - 0.02, W(x1) + 0.02, DECK - 0.055, DECK + 0.012, Zof(FRONT) - 0.015, Zof(FRONT) + 0.03, 0xe7ae3f, { r: 0.012 });
    /* velvet: folds from side to side, a swag of it over the top with a gold fringe */
    const top = tall ? 3.62 : 2.92, folds = tall ? 34 : 46, zb = Zof(BACK) + 0.06; for (let k = 0; k < folds; k++) { const a = k / folds, b = (k + 1) / folds, q = (u) => [mix(W(x0), W(x1), u), Math.sin(u * folds * PI) * 0.07], [ax, az] = q(a + 0.0001), [bx, bz] = q(a + 0.5 / folds), [cx, cz] = q(b); for (const [px, pz, qx, qz, c] of [[ax, az, bx, bz, k % 2 ? 0x74142a : 0x8c1e30], [bx, bz, cx, cz, k % 2 ? 0x82192b : 0x781728]]) B.quad([px, DECK, zb + pz], [qx, DECK, zb + qz], [qx, top, zb + qz], [px, top, zb + pz], c); }
    const sw = tall ? 4 : 6; for (let k = 0; k < sw; k++) { const a = mix(W(x0) - 0.05, W(x1) + 0.05, k / sw), b = mix(W(x0) - 0.05, W(x1) + 0.05, (k + 1) / sw), N = 10; for (let j = 0; j < N; j++) for (let r = 0; r < 4; r++) { const f = (u, v) => { const d = Math.sin(u * PI) * 0.4 + 0.1; return [mix(a, b, u), top + 0.14 - d * v, zb + 0.13 + Math.sin(u * PI) * 0.13 + Math.sin(v * 9) * 0.02]; }, c = [0xb02c3c, 0x9a2234, 0xa62838, 0x861a2a][r]; B.quad(f(j / N, (r + 1) / 4), f((j + 1) / N, (r + 1) / 4), f((j + 1) / N, r / 4), f(j / N, r / 4), c); } for (let j = 0; j < N * 2; j++) { const u = (j + 0.5) / N / 2, y = top + 0.04 - Math.sin(u * PI) * 0.4, x = mix(a, b, u), z = zb + 0.15 + Math.sin(u * PI) * 0.13; B.rod([x, y, z], [x, y - 0.065, z], 0.016, j % 2 ? 0xffd766 : 0xe2a63a, 4); } }
    /* two posts with a gold ball on each, and bulbs on a wire between them, every other one on its own switch */
    const bulbs = []; for (const s of [-1, 1]) { const x = W(MID + s * (w2 + 0.02)); M.lathe([[0.075, 0, DEEP], [0.05, 0.1], [0.042, 0.2], [0.042, top + 0.3], [0.08, top + 0.34], [0.09, top + 0.43], [0.06, top + 0.51], [0, top + 0.53]].map(([r, y, c]) => [r, y, c]), 10, 0xd99a30); }
    for (const s of [-1, 1]) { M.push(W(MID + s * (w2 + 0.02)), 0, Zof(FRONT + 0.12)); M.lathe([[0.09, -0.1, DEEP], [0.055, 0.02], [0.045, 0.2], [0.045, top + 0.3], [0.085, top + 0.34], [0.095, top + 0.44], [0.06, top + 0.52], [0, top + 0.54]], 10, 0xd99a30); M.pop(); }
    const zf = Zof(FRONT + 0.12), runN = tall ? 13 : 19; for (let k = 0; k <= runN; k++) { const u = k / runN, x = mix(W(x0), W(x1), u), y = top + 0.3 - Math.sin(u * PI) * (tall ? 0.24 : 0.3); if (k) { const v = (k - 1) / runN; B.rod([mix(W(x0), W(x1), v), top + 0.3 - Math.sin(v * PI) * (tall ? 0.24 : 0.3), zf], [x, y, zf], 0.012, INK, 4); } if (k && k < runN) { B.rod([x, y, zf], [x, y - 0.05, zf], 0.022, INK, 5); L[k % 2].ball(x, y - 0.1, zf, 0.058, 0xffdf9a, 8, 6); bulbs.push([x, y - 0.1, zf, k % 2]); } }
    for (let k = 0; k < (tall ? 15 : 23); k++) { const x = mix(W(x0) + 0.12, W(x1) - 0.12, k / (tall ? 14 : 22)); L[k % 2].ball(x, DECK - 0.16, Zof(FRONT) + 0.035, 0.036, 0xffd98a, 7, 5); }
    /* a barrel each: oak staves, brass hoops, a dark lid */
    for (const p of at) { B.push(W(p.x), p.h, Zof(p.by)); B.as(WOOD).lathe([[0.2, 0, 0x6a3a1e], [0.245, 0.16], [0.255, 0.27], [0.24, 0.4], [0.2, 0.54, 0x6a3a1e], [0.17, 0.54, INK], [0.17, 0.52, 0x4a2814], [0, 0.52, 0x4a2814]], 16, 0x9a5c30).as(PLAIN); B.pop(); M.push(W(p.x), p.h, Zof(p.by)); for (const [y, r] of [[0.07, 0.226], [0.17, 0.252], [0.37, 0.25], [0.47, 0.226]]) M.lathe([[r, y - 0.018], [r + 0.008, y], [r, y + 0.018]], 16, 0xe0a83a); M.pop(); }
    if (!tall) { M.push(W(x0 + 0.42), DECK, Zof(-3.0)); M.lathe([[0.13, 0, DEEP], [0.13, 0.03], [0.02, 0.05], [0.016, 1.1], [0, 1.1]], 10, 0xc8ccd2); M.lathe([[0.03, 1.08, 0x3a3e46], [0.055, 1.14, 0xc8ccd2], [0.06, 1.2, 0x9aa2ac], [0.035, 1.26, 0xc8ccd2], [0, 1.27]], 10, 0xc8ccd2); M.pop(); }
    const wm = B.mesh(wood), mm = M.mesh(gold); wm.receiveShadow = true; g.add(wm, mm); const lamps = L.map(l => { const m = l.mesh(lit.clone()); g.add(m); return m; });
    const halos = bulbs.filter((_, i) => i % 2 === 0).map(([x, y, z, k]) => { const s = glow(0xffb84a, 0.8, 0.34); s.position.set(x, y, z); s.userData.k = k; g.add(s); return s; });
    /* the five drinks, each in its own glass */
    const cups = entries.map((e, i) => { const b = new Prop(300); b.as(PLAIN); pour(b, e.glass, e.ink == null ? 0xd8862e : e.ink); const m = b.mesh(wood); m.position.set(W(at[i].x), at[i].h + 0.54, Zof(at[i].by)); m.scale.setScalar(1.55); g.add(m); return m; });
    /* a lamp's beam on each, all one draw: a sheet facing the street with the light painted on it */
    const cone = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: coneTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), n); cone.frustumCulled = false; cone.renderOrder = 5; for (let i = 0; i < n; i++) cone.setColorAt(i, new THREE.Color(0)); g.add(cone);
    const N = 130, paper = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N); paper.frustumCulled = false; paper.count = N; const cols = [0xffd24a, 0xff6a5a, 0x5fc8ff, 0x6fdc7a, 0xfff3df, 0xf59ad0].map(c => new THREE.Color(c)); for (let i = 0; i < N; i++) paper.setColorAt(i, cols[i % 6]); paper.visible = false; g.add(paper);
    const crown = glow(0xffc24a, 3, 0); g.add(crown); world.add(g); fresh = true; return (kit = { group: g, at, cups, cone, paper, lamps, halos, crown, top, tall, N });
  }
  /* the glass a drink is served in, a hand high, with its garnish. The same few shapes the room's own glasses have */
  function pour(B, kind, ink) {
    const c = new THREE.Color(ink), lo = c.clone().multiplyScalar(0.7).getHex(), hi = c.clone().lerp(new THREE.Color(0xffffff), 0.35).getHex(), rim = 0xf4fafc, foot = 0xcfe0ea;
    if (kind === 'coupe' || kind === 'stem' || kind === 'martini') { B.lathe([[0.075, 0, foot], [0.075, 0.012, rim], [0.012, 0.03, rim], [0.012, 0.13, rim], [0.05, 0.15, lo], [0.105, 0.2, ink], [0.115, 0.225, hi], [0.122, 0.25, rim], [0.112, 0.25, rim], [0.108, 0.226, hi], [0, 0.226, hi]], 16, ink); B.push(0.1, 0.262, 0.03, PI / 2 - 0.3, 0, 0.3).lathe([[0, -0.006, 0xd9f08a], [0.034, -0.006, 0xd9f08a], [0.044, 0, 0x6fb52e], [0.034, 0.006, 0xd9f08a], [0, 0.006, 0xd9f08a]], 10, 0x6fb52e).pop(); return; }
    const t = kind === 'tall'; B.lathe(t ? [[0.055, 0, foot], [0.06, 0.02, foot], [0.066, 0.12, lo], [0.072, 0.215, ink], [0.074, 0.23, hi], [0.077, 0.27, rim], [0.068, 0.27, rim], [0.066, 0.222, hi], [0, 0.222, hi]] : [[0.075, 0, foot], [0.08, 0.025, foot], [0.086, 0.08, lo], [0.09, 0.12, ink], [0.092, 0.13, hi], [0.096, 0.175, rim], [0.086, 0.175, rim], [0.084, 0.126, hi], [0, 0.126, hi]], 16, ink);
    const y = t ? 0.215 : 0.12; B.bx(-0.045, 0.012, y, y + 0.05, -0.03, 0.026, 0xf2fafd, { r: 0.006 }); if (t) B.rod([0.02, 0.1, 0], [0.05, 0.36, -0.01], 0.008, 0xe8463c, 6); B.push(0.075, y + 0.06, 0.02, PI / 2 - 0.2, 0, 0.2).lathe([[0, -0.006, 0xffc85a], [0.036, -0.006, 0xffc85a], [0.046, 0, 0xf07d14], [0.036, 0.006, 0xffc85a], [0, 0.006, 0xffc85a]], 10, 0xf07d14).pop();
  }

  /* ---------------------------------------------------------------- the people */
  /* the bars we know, by name: what they pour, in what, who stands behind it, and what is said when they beat you. One we do not know gets the next glass along and the plain line */
  const BARS = {
    'The Damp Otter': ['Pond Life', 0x6fae5a, 'tall', 7311, 'The Damp Otter won. The trophy is already wet.'], 'Two Left Shoes': ['Wrong Foot First', 0xc9622c, 'rocks', 5127, 'Two Left Shoes won. They tripped on the way up.'], 'The Polite Goose': ['After You', 0xe8d98a, 'coupe', 90412, 'The Polite Goose won. They said sorry four times.'],
    'Grandma\'s Other Basement': ['Do Not Open', 0x8a5aa8, 'rocks', 33871, 'Grandma\'s Other Basement won. Nobody has seen the first one.'], 'The Overdressed Pigeon': ['Black Tie Crumbs', 0x3a4a6a, 'coupe', 12099, 'The Overdressed Pigeon won. Somebody threw bread.'], 'Mostly Olives': ['Brine and Dandy', 0xb9c25a, 'coupe', 64023, 'Mostly Olives won. It was entirely olives.'],
    'The Third Stool Leans': ['Mind the Wobble', 0xd8862e, 'tall', 21877, 'The Third Stool Leans won. The trophy leans too now.'], 'Sorry About Dave': ['The Apology', 0xd8455a, 'coupe', 48213, 'Sorry About Dave won. Dave gave the speech. Sorry.'], 'The Nervous Flamingo': ['One Leg Up', 0xff7aa8, 'tall', 70519, 'The Nervous Flamingo won. They had to sit down.'],
    'Last Time We Promise': ['Just the One', 0xe0b04a, 'rocks', 15530, 'Last Time We Promise won. They said the same last year.'], 'The Soggy Umbrella': ['Forecast: Wet', 0x5fa8d8, 'tall', 82904, 'The Soggy Umbrella won. It rained on them. They like that.'], 'Not That Kevin\'s': ['The Other Kevin', 0x5fc0a0, 'rocks', 39466, 'Not That Kevin\'s won. Both Kevins cried.'],
  }, SPARE = [['House Special', 0xe8a03a, 'rocks'], ['The Usual', 0xd8455a, 'tall'], ['Table Nine', 0x6fae8a, 'coupe'], ['Last Orders', 0x8a6ac8, 'tall']];
  const known = (e, k) => { if (e.mine) return e; const b = BARS[e.name], q = b || SPARE[k & 3]; return { ...e, drink: e.drink || q[0], ink: e.ink == null ? q[1] : e.ink, glass: e.glass || q[2], look: e.look == null && b ? b[3] : e.look, line: b && b[4] }; };
  const LOOKS = [7311, 5127, 90412, 33871, 12099, 64023], FOLK = [1187, 2391, 6120, 7741, 8233, 9310, 1555, 4807];
  const hold = (R, t, s) => { R.reach(R.L, R.chest, -4, 7.5, 13, 1); R.reach(R.Rt, R.chest, 4, 8, 13.5, 1); R.spine.rotation.z += Math.sin(t * 1.7 + s) * 0.03; };
  const clap = (R, t, s, y = 15) => { const q = Math.abs(Math.sin(t * 9 + s)); R.reach(R.L, R.chest, -1.5 - q * 6, y, 15, 1); R.reach(R.Rt, R.chest, 1.5 + q * 6, y + 0.5, 15.5, 1); };
  const leap = (R, t, s) => { const h = Math.abs(Math.sin(t * 6.4 + s)); R.root.position.y += h * 0.19; for (const Z of [R.L, R.Rt]) { Z.knee.rotation.x += h * 0.5; Z.thigh.rotation.x -= h * 0.25; } R.reach(R.L, R.chest, -17, 40 + h * 2, 5, 1); R.reach(R.Rt, R.chest, 17, 40 + h * 2, 5, 1); };

  function play(a, then) {
    const all = placesOf(a.entries.map((e, k) => ({ ...known(e, k), k }))), n = all.length, mine = all.find(e => e.mine), won = mine && mine.place === 1, of = a.of || 40, B = beats(n);
    /* who stands where: you in the middle, the rest as they came in the door */
    const row = all.filter(e => e !== mine).sort((p, q) => p.k - q.k); if (mine) row.splice(n >> 1, 0, mine);
    const slot = (p) => row.findIndex(e => e.place === p), tall = innerWidth < innerHeight; let near0 = 0, T = 0, called = 0, rolled = false, crowned = false, carded = -1, done = false, title, board, rows, tags, boxes = null, K = null; const vec = { x: 0, y: 0 }, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), col = new THREE.Color(), WARM = new THREE.Color(1, 0.86, 0.6);
    const light = row.map(() => 0.0), conf = Array.from({ length: 130 }, (_, i) => ({ x: ((i * 0.618) % 1 - 0.5) * (tall ? 5.2 : 8.4), y: (i * 0.387) % 1, z: ((i * 0.271) % 1) * 2.6, s: 0.055 + (i % 4) * 0.012, a: i, v: 0.75 + (i * 0.173) % 1 * 0.5 }));
    const me = api.crew()[0], crowd = Array.from({ length: tall ? 5 : 8 }, (_, i) => tall ? [MID + (i - 2) * 0.72, -4.5 - (i % 2) * 0.3] : [MID + (i - 3.5) * 0.98 + (i % 2) * 0.12, -4.6 - (i % 2) * 0.4]);
    const state = (i) => { const e = row[i]; return crowned ? (e.place === 1 ? 'win' : 'clap') : T >= (B.calls.find(c => c[1] === e.place) || [1e9])[0] ? 'out' : rolled ? 'tense' : 'wait'; };
    const act = (i) => (R, t) => {
      const st = state(i), e = row[i]; api.seen('n' + i, R);
      if (st === 'win') { leap(R, t, i); return { eyes: 3, mouth: 2, lift: 1, holdL: 2, holdR: 2 }; }
      if (st === 'clap') { const u = T - B.win; if (e.mine && u < 0.8) { hold(R, t, i); const k = ease(u / 0.3) * ease((0.85 - u) / 0.2); R.neck.rotation.x += 0.3 * k; R.spine.rotation.x += 0.1 * k; return { eyes: 2, mouth: 0, lift: 0 }; } clap(R, t, i); R.head.rotation.y += clamp((slot(1) - i) * 0.35, -0.7, 0.7); return { eyes: e.mine ? 3 : 0, mouth: 1, lift: 0.7 }; }
      if (st === 'out') { const u = T - B.calls.find(c => c[1] === e.place)[0]; if (u < 0.85) { const k = ease(u / 0.15) * ease((0.85 - u) / 0.2); for (const Z of [R.L, R.Rt]) R.reach(Z, R.chest, Z.s * 19, 12, 9, k); R.head.rotation.z += 0.15 * k * (i % 2 ? 1 : -1); return { eyes: 0, mouth: u < 0.3 ? 2 : 0, lift: 0.8, holdL: 2, holdR: 2 }; } clap(R, t, i, 12); return { eyes: 0, mouth: 1, lift: 0.4 }; }
      hold(R, t, i); if (st === 'tense') { const j = Math.sin(t * 31 + i) * 0.012; R.hips.position.x += j; for (const Z of [R.L, R.Rt]) Z.sh.rotation.z -= Z.s * 0.12; R.neck.rotation.x += 0.05; return { eyes: Math.sin(t * 2 + i) > 0.7 ? 2 : 0, mouth: 3, lift: 0.9 }; } return { eyes: 0, mouth: 1, lift: 0.3 };
    };
    const host = (R, t) => { const u = crowned ? 1 : 0; if (rolled && !crowned) { R.reach(R.L, R.chest, -7, 17, 13, 1); R.reach(R.Rt, R.chest, 5, 16, 14, 1); return { eyes: 0, mouth: 0, lift: 1 }; } if (u) { R.reach(R.L, R.chest, -20, 30, 8, 1); clap(R, t, 0, 14); return { eyes: 3, mouth: 2, lift: 1 }; } R.reach(R.L, R.chest, -14 + Math.sin(t * 2) * 3, 19, 11, 1); return { eyes: 0, mouth: Math.sin(t * 11) > 0 ? 2 : 1, lift: 0.7, holdL: 2 }; };
    const watch = (i) => (R, t) => { const up = crowned ? 1 : 0; if (up && i % 3 !== 1) { const h = Math.abs(Math.sin(t * 5.2 + i * 2)); R.root.position.y += h * 0.1; R.reach(R.L, R.chest, -14, 36 + h * 4, 6, 1); R.reach(R.Rt, R.chest, 14, 34 + h * 4, 6, 1); return { eyes: 3, mouth: 2, lift: 1, holdL: 2, holdR: 2 }; } if (up || T < 1.1) clap(R, t, i); else { R.head.rotation.y *= 0.4; } return null; };
    /* the camera: in from the street, a slow push on the roll, and a little nearer to whoever won. It holds everybody on the stage in what the board leaves free, and the crowd stands low enough in the road to look over */
    let view = null, low = [];
    const frame = () => {
      const W0 = innerWidth, H = innerHeight, b = board.getBoundingClientRect(), side = W0 >= H, pts = K.at.flatMap(p => [[p.x, p.y, p.h + 1.5, 0.46], [p.x, p.by, p.h + 0.1, 0.1]]); if (side) pts.push([MID - 3.0, -2.78, DECK + 1.5, 0.4]);
      view = api.fit({ a: -PI / 2, tilt: side ? 0.12 : 0.2, fov: 30, W: W0, H, min: 6, pts, rect: side ? [18, H < 521 ? 74 : 200, b.left - 18, H - (H < 521 ? 64 : 150)] : [14, 150, W0 - 14, b.top - 92] });
      low = crowd.map(([x, y], i) => { const to = side ? H - (H < 521 ? 100 : 255) : b.top - 78; let a = -2, z = 0.4; for (let n = 0; n < 24; n++) { const h = (a + z) / 2; if (view.px(x, y, h + 1.95)[1] > to + (i % 2) * 5) a = h; else z = h; } return Math.min(0, a); });
    };
    const cam = () => {
      const inn = easeOut(T / 2.4), r = ease((T - B.roll) / 2.3), w = ease((T - B.win) / 1.1), near = mix(1.3, 1.02, inn) * mix(1, 0.985, r) * mix(1, 0.985, w), sway = Math.sin(T * 0.5) * 0.06, V = view;
      const nr = Math.max(0.5, V.D * near - (tall ? 5.4 : 6.6)), C3 = T3.camera; if (Math.abs(C3.near - nr) > 0.01) { near0 = near0 || C3.near; C3.near = nr; C3.updateProjectionMatrix(); }   // the park's trees and the far side's lamp posts are between us and the stage: what is nearer than the crowd is not drawn
      return { at: V.at.map((v, k) => V.look[k] + (v - V.look[k]) * near + (k ? 0 : sway) + (k === 2 ? (1 - inn) * 1.4 : 0)), look: V.look, fov: 30 };
    };
    const st1 = (i) => row[i].place === 1 && T > B.win;   // the winner's arms are up, and the number goes over their hands
    const paint = (dt) => {
      const top = K.top + 1.1, calls = B.calls; let vis = 0;
      row.forEach((e, i) => { const st = state(i), c = calls.find(x => x[1] === e.place), u = c ? T - c[0] : -1; let to = st === 'win' ? 1.05 : st === 'clap' ? 0.1 : st === 'out' ? (u < 0.55 ? 1.05 : 0.12) : st === 'tense' ? 0.32 + 0.7 * Math.max(0, Math.sin((T - B.roll) * (4 + (T - B.roll) * 2.4) + (e.place === 1 ? 0 : PI))) : 0.32 * ease((T - 0.5 - i * 0.12) / 0.3); if (calm() && st === 'tense') to = 0.7; light[i] += (to - light[i]) * Math.min(1, dt * (st === 'tense' ? 22 : 9)); const p = K.at[i], sway = st === 'tense' && !calm() ? Math.sin(T * 5 + i) * 0.06 : 0, h = top - p.h; m.compose(p3.set(W(p.x) + sway * h * 0.5, p.h + h / 2 - 0.1, Zof(p.by) + 0.42), q.setFromEuler(e3.set(0, 0, sway)), s3.set(1.9, h + 0.2, 1)); K.cone.setMatrixAt(i, m); K.cone.setColorAt(i, col.copy(WARM).multiplyScalar(light[i] * 0.43));
        const cu = K.cups[i], rise = st === 'win' ? back(clamp((T - B.win) / 0.6), 1.4) : 0; cu.position.y = p.h + 0.54 + rise * 0.34 + (rise ? Math.sin(T * 2.6) * 0.03 : 0); cu.rotation.y = rise ? (T - B.win) * 1.5 : 0.3; cu.scale.setScalar(1.55 + rise * 0.75); });
      K.cone.instanceMatrix.needsUpdate = true; K.cone.instanceColor.needsUpdate = true;
      K.lamps.forEach((l, i) => { const on = crowned && !calm() ? ((T * 5 | 0) + i) % 2 ? 1 : 0.42 : 0.92; l.material.color.setScalar(l.userData.v = mix(l.userData.v == null ? on : l.userData.v, on, Math.min(1, dt * 14))); }); for (const s of K.halos) s.material.opacity = 0.34 * K.lamps[s.userData.k].userData.v;
      const w = K.at[slot(1)], cr = crowned ? ease((T - B.win) / 0.4) : 0; K.crown.position.set(W(w.x), w.h + 1.15, Zof(w.y) - 0.35); K.crown.material.opacity = 0.26 * cr; K.crown.visible = cr > 0.01; K.crown.scale.setScalar(2.4 + cr * 0.8);
      K.paper.visible = crowned && !calm(); if (K.paper.visible) { const u = T - B.win, N = won ? K.N : K.N >> 1; for (let i = 0; i < N; i++) { const c = conf[i], f = u * c.v - c.y * 1.4; const y = K.top + 1.7 - Math.max(0, f) * 1.55, on = f > 0 && y > 0.02 ? 1 : 0; q.setFromEuler(e3.set(c.a + u * (3 + c.a % 3), c.a * 2 + u * 2.4, c.a)); m.compose(p3.set(W(MID) + c.x + Math.sin(u * 2.1 + c.a) * 0.22, y, Zof(FRONT) + 0.5 - c.z), q, s3.set(c.s * on, c.s * 1.7 * on, 1)); K.paper.setMatrixAt(vis++, m); } K.paper.count = vis; K.paper.instanceMatrix.needsUpdate = true; }
    };
    const showRow = (p, big) => { const r = rows[p - 1]; r.t = 0; if (big) r.el.classList.add('win'); };
    const crownIt = () => { if (crowned) return; crowned = true; rolled = true; for (let p = n; p > 0; p--) if (rows[p - 1].t < 0) showRow(p, p === 1); called = B.calls.length; if (won) noise.win(); else noise.lose(); };
    const finish = () => {
      if (carded >= 0) return; carded = 1; const w = all[0], art = won ? trophyArt((a.won | 0) || 1) : K.art;
      api.note(won ? { small: a.title || 'Awards Night', head: 'You won!', line: mine.drink + ' took it with ' + mine.score + ' of ' + of + '. ' + (a.pay ? lent.money(a.pay) + ' and a trophy for the back bar.' : 'The trophy goes on the back bar.'), art, ok: 'Cheers!' }
        : { small: a.title || 'Awards Night', head: mine ? 'You came ' + ordinal(mine.place) : 'Next time', line: a.line || (w.line || w.name + ' won. Now you know what to beat.') + ' They got ' + w.score + '.' + (mine ? ' You got ' + mine.score + '.' : ''), art, ok: 'We\'ll get them' }, () => { done = true; if (api.scene) api.scene.over = true; });
    };
    api.play({ len: 0, who: () => row.map((_, i) => 'n' + i),
      wait: () => false,
      start() {
        K = build(tall, row); K.art = '<svg viewBox="0 0 120 120" aria-hidden="true"><ellipse cx="60" cy="113" rx="30" ry="3.500" fill="#000" opacity=".3"/><path d="M42 12l18 34 18-34" fill="none" stroke="#7a9ad8" stroke-width="13"/><path d="M42 12l18 34 18-34" fill="none" stroke="#dfe8ff" stroke-width="4"/><circle cx="60" cy="74" r="34" fill="#c98a4c"/><circle cx="60" cy="74" r="27" fill="#e8b878"/><circle cx="60" cy="74" r="27" fill="none" stroke="#a86a30" stroke-width="2.500" stroke-dasharray="3 4"/><text x="60" y="85" font-family="Fraunces,Georgia,serif" font-weight="900" font-size="30" text-anchor="middle" fill="#5a2c10">' + (mine ? mine.place : '?') + '</text></svg>';
        title = div('anTitle', api.stage, ''); title.textContent = a.title || 'Awards Night'; board = div('anBoard', api.stage); rows = all.map(e => { const el = div('anRow' + (e.mine ? ' mine' : ''), board, '<b></b><span><i style="font-style:normal"></i><small></small></span><em></em>'); el.children[0].textContent = ordinal(e.place); el.querySelector('i').textContent = e.name; el.querySelector('small').textContent = e.drink; el.children[2].textContent = e.score; return { el, t: -1, kids: [...el.children] }; });
        frame(); tags = row.map((e) => { const t = div('anTag', api.stage); t.textContent = ordinal(e.place); return { el: t, t: -1, e }; });
      },
      step(dt, t) {
        T += dt; for (const m2 of T3.street() ? T3.street().group.children : []) if (m2.position.z && [-3.75, -4.9, -7.4].some(y => Math.abs(m2.position.z - Zof(y)) < 0.01)) m2.visible = false; K.group.visible = true;
        while (called < B.calls.length && T >= B.calls[called][0]) { const p = B.calls[called++][1]; showRow(p); noise.knock(p); tags[slot(p)].t = 0; }
        if (!rolled && T >= B.roll) { rolled = true; noise.drumroll(B.win - B.roll); } if (!crowned && T >= B.win) crownIt(); if (T >= B.end) finish(); if (crowned && tags[slot(1)].t < 0) { tags[slot(1)].t = 0; if (n > 1) tags[slot(2)].t = 0; }
        paint(Math.max(dt, 0.001)); css(title, 'opacity', String(ease(T / 0.5).toFixed(3))); css(title, 'transform', 'scale(' + (calm() ? 1 : back(clamp(T / 0.6), 1.6)).toFixed(3) + ')'); css(board, 'opacity', String(ease((T - 0.3) / 0.5).toFixed(3)));
        for (const r of rows) { if (r.t >= 0) r.t += dt; const k = r.t < 0 ? 0 : calm() ? 1 : clamp(r.t / 0.3); r.kids.forEach((c, i) => { css(c, 'opacity', String(ease(k * 1.4 - i * 0.2).toFixed(3))); css(c, 'transform', 'translateX(' + ((1 - easeOut(k)) * (14 + i * 8)).toFixed(1) + 'px)' + (r.el.classList.contains('win') && !calm() ? ' scale(' + (1 + 0.16 * swell(r.t, 0.7, 0.15, 0.5)).toFixed(3) + ')' : '')); }); }
        tags.forEach((g, i) => { if (g.t < 0) return; g.t += dt; const f = api.faceOf('n' + i); if (!f) return; css(g.el, 'display', 'block'); const w = g.el.offsetWidth, h = g.el.offsetHeight, first = g.e.place === 1, k = calm() ? 1 : back(clamp(g.t / 0.3), 1.7), z = first ? 1.3 : 1, y = f[1] - f[2] - h * 1.05 - (first ? 8 : 4) - (st1(i) ? f[2] * 1.5 : 0); css(g.el, 'display', 'block'); css(g.el, 'color', first ? '#ffe08a' : ''); css(g.el, 'transform', 'translate(' + clamp(f[0] - w / 2, 6, innerWidth - w - 6).toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + Math.max(0.01, k * z).toFixed(3) + ')'); });
        const c = cam(), face = (x, y, k = 0.6) => Math.atan2(c.at[0] - x, -(c.at[1] - y)) * k, cast = row.map((e, i) => { const p = K.at[i], look = e.mine ? me.look : e.look != null ? e.look : LOOKS[(i * 5 + (e.name || '').length) % LOOKS.length]; return { key: 'n' + i, x: p.x, y: p.y, yaw: face(p.x, p.y), mode: 'stand', look, lift: p.h, wear: { ...(e.mine ? me.wear : { apron: i % 2 === 0, ...(e.wear || {}) }), act: act(i) } }; });
        if (!tall) cast.push({ key: 'nh', x: MID - 3.0, y: -2.78, yaw: 0.55, mode: 'stand', look: 5511, lift: DECK, wear: { outfit: 8, shirt: 0x23242c, act: host } });
        crowd.forEach(([x, y], i) => cast.push({ key: 'nf' + i, x, y, yaw: PI + (i % 3 - 1) * 0.15, mode: 'stand', look: FOLK[i], lift: low[i], wear: { act: watch(i) } }));
        return { cam: c, lit: true, cut: true, front: true, night: 1, cast };
      },
      /* one tap: straight to who won, and then the card. The card takes the next */
      tap() { if (!crowned) { T = Math.max(T, B.win); crownIt(); } if (T < B.end - 1.4) T = B.end - 1.4; else if (T > B.end - 0.8) finish(); return !done; },
      stop() { if (near0) { T3.camera.near = near0; T3.camera.updateProjectionMatrix(); } if (kit) { clean(kit.group); kit = null; } },
    }, then);
  }
  /* while it plays the traffic is stopped and nobody walks through it: `begin` runs after the street has moved */
  /* the street's own two lamps come round to the front of the stage for it, so every face is lit before its spotlight is. Moved, never made: a new light would build every shader again */
  const lamps0 = new Map();
  api.look({ begin() { const S = T3.street(); if (S) { const two = S.group.children.filter(o => o.isPointLight); if (kit) two.forEach((L, i) => { if (!lamps0.has(L)) lamps0.set(L, [L.position.clone(), L.distance]); L.position.set(W(MID + (i ? 2.6 : -2.6)), 3.0, Zof(-6.1)); L.intensity = 15; }); else if (lamps0.size) { for (const [L, [p]] of lamps0) L.position.copy(p); lamps0.clear(); } if (kit) for (const w of S.walkers) w.at = 400; else if (hid) { for (const m of S.group.children) m.visible = true; } } hid = !!kit; const f = fresh; fresh = false; return f; } }); let hid = false;
  return { play, stand };
}
