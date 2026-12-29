/* BAKE THE PEOPLE (course/art/people/*.png).   node course/tools/bake-people.mjs
 *
 * The people of Run The Course are Run The Tour's golfer (the owner, 2026-12-14: "You can possible use some animations
 * and stuff we've already built in run the tour"). That golfer is a posed 3D model drawn into pixels by golf/golfer3d.js
 * with its own light, outline and contact shading. Run The Course never loads or changes anything in golf/ (course/CLAUDE.md),
 * so the golfer is not shipped: this tool opens Run The Tour in a headless browser on a developer's machine, draws every
 * pose once, and writes PICTURE SHEETS into course/art/people. Only those sheets are served.
 *
 * WHAT IS CHANGED IN THE COPY IT DRAWS FROM (in memory, in that browser, never on disk): seen from 24 degrees, not 42, so
 * a face shows under a brim; the head up when walking; the profile golfer's hair, hairline and caps on the posed golfer;
 * the head a little higher on the shoulders; a cap seated higher. (The owner, 2026-12-14: "Faces look weird and
 * hairline/hair looks off. And some hats are too big and the full shape is cut off".)
 *
 * A SHEET IS COLOURED IN THE GAME, NOT HERE. The renderer picks each pixel's colour as a step (0 to 4) of a five step
 * ramp for its material. So a pixel that takes the person's own colour is written as a CODE: red is the slot (its last four
 * bits * 16 + 8), green is the step (step * 40 + 20), blue is 250 for slots 0 to 15 and 220 for 16 to 31. The game reads the
 * code and gives the pixel that person's colour (render.js, pplRow has the list of slots). The rest (a belt, a club) is real colour.
 *   0 skin · 1 brow · 2 shirt · 3 trousers · 4 hat · 5 shoe · 6 beard on the jaw · 7 sleeve · 8 the stripe across the shirt ·
 *   9 collar · 10 shin (bare in shorts) · 11 hair at the sides · 12 hair on top (bare when balding) · 13 hat band and badge ·
 *   14 glove · 15 the face: eye, white of the eye, iris, lips, inside of the mouth · 16 moustache · 17 beard on the chin · 18 blush · 19 teeth ·
 *   20 the light in the eye on the course (a portrait's is slot 15's white) · 21 the stripe where it crosses the sleeve
 * One sheet so dresses everybody: a vest, a stripe, shorts, a goatee and a bald head cost no download at all.
 * GLASSES ARE ON EVERY SHEET, HIDDEN. Where a frame would cross a pixel its blue is 5 less, and where a lens would lie it is
 * 10 less. The game paints a frame or a lens there for whoever wears them, and what is underneath for everyone else.
 * One sheet is one head of hair under one kind of hat: 40 frames across, 8 facings down, each 56 by 72 with the feet at (28, 58).
 *   frames 0 to 7 the walk · 8 standing · 9 to 12 the swing (address, top, impact, finish) · 13 to 15 the putt
 *   frames 16 to 23 the walk with empty hands · 24 standing with empty hands (staff, and you) · 25 SITTING (carts, seats)
 *   frames 26 an arm out, the hand open, and 27 halfway there · 28 two hands out in front, holding something, and 29 to 36 the walk like that
 *   frames 37 to 39 an arm up, waving. (The hands at work: the staff, and the golfers they serve. render.js figure, anim 5, 6 and 7. Where the hand is, right of and up from
 *   the feet, for each facing, is `hands` in people.json: crew.js puts what they hold there)
 * A top knot under a closed hat is the short hair's sheet, so it is not written twice (render.js pplId knows).
 * A FACE IS PAINTED ON (the owner, 2026-12-14: "Can we paint the faces onto the characters"): eyes with a light in them,
 * brows, a mouth, and a beard's patches. Only where the head is turned to the eye.
 * A PORTRAIT GOES WITH EACH SHEET (<sheet>_p.png): the same golfer in the same codes, PK times finer, turned a little, four
 * times over: smiling, grinning, sad, and a straight mouth. The menus colour it with the person's own palette.
 *
 * The PNGs are written with a palette of their own (a sheet has under 256 colours), which is less than half the size.
 *
 * Re-run it after Run The Tour's golfer changes and you want the change here. It needs Playwright. It writes PNGs and
 * people.json; bump PEOPLE_V in render.js when the sheets change.   ... bake-people.mjs short_cowboy   does only the sheets named. */
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';
import { serve } from '../test/serve.mjs';
const require = createRequire(import.meta.url); let chromium = null;
for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright', '/root/node-tools/node_modules/playwright']) { try { ({ chromium } = require(p)); break; } catch (e) {} }
if (!chromium) { console.error('playwright is not installed'); process.exit(2); }
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../art/people'), only = process.argv.slice(2);
const HAIR = ['short', 'long', 'ponytail', 'topknot', 'afro', 'buzz'], HEAD = ['none', 'cap', 'visor', 'bucket', 'flatcap', 'cowboy'], PK = 2, PCELL = [56, 60];
/* an indexed PNG: d is one byte a pixel, pal is [r, g, b, a] a colour, the first one clear */
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const chunk = (t, b) => { const q = Buffer.concat([Buffer.from(t), b]); let c = 0xffffffff; for (const v of q) c = CRC[(c ^ v) & 255] ^ (c >>> 8); const o = Buffer.alloc(q.length + 8); o.writeUInt32BE(b.length, 0); q.copy(o, 4); o.writeUInt32BE((c ^ 0xffffffff) >>> 0, q.length + 4); return o; };
function png(w, h, d, pal) { const raw = Buffer.alloc((w + 1) * h); for (let y = 0; y < h; y++) d.copy(raw, y * (w + 1) + 1, y * w, y * w + w);
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 3;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('PLTE', Buffer.from(pal.flatMap(c => c.slice(0, 3)))), chunk('tRNS', Buffer.from([0])), chunk('IDAT', zlib.deflateSync(raw, { level: 9, memLevel: 9 })), chunk('IEND', Buffer.alloc(0))]); }
const s = await serve(0), br = await chromium.launch(), pg = await br.newPage({ viewport: { width: 390, height: 844 } });
pg.on('pageerror', e => console.log('page error', e.message.slice(0, 200)));
await pg.route(/supabase|googlesyndication|google-analytics|googletagmanager|jsdelivr|fonts\./, r => r.abort());
await pg.goto('http://localhost:' + s.port + '/golf/', { waitUntil: 'domcontentloaded' });
await pg.waitForFunction(() => window.RTT_G3D && typeof DEFLOOK !== 'undefined', null, { timeout: 40000 });
await pg.evaluate(async () => { let src = await (await fetch('/golf/golfer3d.js')).text(); const rep = (a, b) => { if (!src.includes(a)) throw new Error('the golfer changed; this no longer matches: ' + a.slice(0, 50)); src = src.replace(a, () => b); };
  rep('WALK_N=8, WALK_EL=42', 'WALK_N=8, WALK_EL=24');
  rep("let gaze=walk?norm(add(F,sc(U,-0.14)))", "let gaze=walk?norm(add(F,sc(U,0.06)))");
  rep("const M=MO?profileModel(aim,gear):model(", "const M=(MO&&!MO.pose)?profileModel(aim,gear):model(");
  rep("window.RTT_G3D={API_VERSION:2,", "window.__setMO=v=>{MO=v}; window.__cam=p=>cam(p); window.RTT_G3D={API_VERSION:2,");
  rep("POSES[poseKey],gear);", "POSES[poseKey],gear); window.__M=M;");
  rep("const hc=tp(Pu(kind==='putt'?6.2:5.4,34.2,0));", "const hc=tp(Pu(kind==='putt'?6.2:5.4,walk?37.4:35.6,0));");
  rep("cc=add(hc,sc(hup,hr*0.12))", "cc=add(hc,sc(hup,hr*0.27))");
  rep("CR=[hr*cw,hr*1.12,hr*cw]", "CR=[hr*cw,hr*1.05,hr*cw]");
  rep("out.push(over(cc,AXc,CR,cr,l=>rim(l)&&Math.abs(l[0]*Math.sin(a)", "out.push(over(cc,AXc,CR.map(v=>v*0.972),cr,l=>rim(l)&&Math.abs(l[0]*Math.sin(a)");   // a seam lies in the cloth, and does not stand out of the hat's edge
  /* the brim is shorter and sits higher than Run The Tour's, so the eyes show under it from up here */
  rep("Cb=add(hc,sc(hup,hr*0.24-", "Cb=add(hc,sc(hup,hr*0.56-");
  rep("foot=(Math.hypot((a-hr*0.9)/(hr*1.0),sd/(hr*(cw+0.09)))-1)*hr*1.0;", "foot=(Math.hypot((a-hr*0.9)/(hr*0.74),sd/(hr*(cw+0.03)))-1)*hr*0.74;");
  rep("out.push(ellipsoid(add(hc,sc(hup,hr*0.28)),[look,hup,Lf],[R,1.35,R],'hat',{gloss:1}));", "out.push(ellipsoid(add(hc,sc(hup,hr*0.44)),[look,hup,Lf],[R*0.97,1.35,R*0.97],'hat',{gloss:1}));");
  rep("out.push(ellipsoid(add(hc,sc(look,R*0.93),sc(hup,hr*0.24)),[look,hup,Lf],[hr*0.95,0.8,hr*0.95]", "out.push(ellipsoid(add(hc,sc(look,R*0.86),sc(hup,hr*0.44)),[look,hup,Lf],[hr*0.72,0.8,hr*0.95]");
  rep("if(carry){ const cdir=", "if(carry&&!window.__bare){ const cdir=");   // empty hands: the club is not there at all
  rep("if(MO&&!ONLY){ const ew=", "if(false){ const ew=");   // the face is painted here, in codes
  /* the parts of the clothes and the hair that a person may wear in a colour of their own: 'cloth#slot' */
  /* the stripe goes on across the sleeve at the height it has on the chest, whichever way the arm hangs: seen from the side the arm used
     to cut it in two. A sleeve has its own slot for it, since a vest's sleeves are the shirt under it. */
  rep("tryAt(0); tryAt(1); return best; }", "tryAt(0); tryAt(1); if(best&&P.o.band){ const v=dot(sub([x,y,best.D],P.o.band.c),P.o.band.u); if(Math.abs(v-0.15)<1.3) best.m='shirt#21'; } return best; }");
  rep("push(ellipsoid(tc,TAX,TR,body));", "const BAND={band:{c:cam(tc),u:camv(spine)}}; push(ellipsoid(tc,TAX,TR,body,{paint:l=>({m:l[0]>0.3&&Math.abs(l[2])<0.1&&l[1]>0.42?'shirt#9':Math.abs(l[1]-0.02)<0.17?'shirt#8':'shirt'})}));");
  rep("[3.6,1.3,4.3],body,{dt:1}", "[4.3,1.6,5.0],'shirt#9',{dt:1}");
  rep("push(capsule(sh,elb,2.6,body)); push(capsule(elb,hand,", "push(capsule(sh,elb,2.6,'shirt#7',BAND)); push(capsule(elb,hand,");
  rep("push(capsule(sh,elb,2.6,body)); push(capsule(elb,add(handsW,", "push(capsule(sh,elb,2.6,'shirt#7',BAND)); push(capsule(elb,add(handsW,");
  rep("push(capsule(knee,ank,2.7,'pants')); }", "push(capsule(knee,ank,2.45,'pants#10')); }");
  rep("const base=(R,c,o)=>out.push(ellipsoid(c||hc,AXh,R,'hair',Object.assign({", "const hm=style==='buzz'?'skin':'hair', base=(R,c,o)=>out.push(ellipsoid(c||hc,AXh,R,'hair',Object.assign({paint:l=>({m:hm+(l[1]>(l[0]>0?0.3:0.42)?'#12':'#11')}),");
  /* the hats: worn in the person's own hat colour, and cut down to size for a figure this small (the owner: "some hats are too big") */
  const hat = (id, next, body) => { const a = src.indexOf('    ' + id + '(M,c){'), b = src.indexOf(next, a); if (a < 0 || b < 0) throw new Error('the golfer changed; no hat ' + id); src = src.slice(0, a) + body + src.slice(b); };
  hat('cowboy', '    // a sombrero', `    cowboy(M,c){ const H=M.hr, rh=hairR(M);
      return [hatSolid(M,[
        HP.crown(H*0.44,H*1.36,rh,H*0.82,'hat',{rr:1.4,sq:1.1,dent:H*0.2,pinch:0.3}),
        HP.crown(H*0.44,H*1.36,rh,H*0.82,'hat#13',{rr:1.4,sq:1.1,grow:0.25,clip:[H*0.5,H*0.7]}),
        HP.brim(H*0.46,H*1.6,1.0,'hat',{r0:rh,lip:1.8,curl:(L,u)=>{ const sn=L.s/(L.r||1); return H*0.5*u*u*sn*sn-H*0.06*u*(1-sn*sn); }})],
        {tilt:0.02,R:H*2.5}) ]; },
`);
  hat('bucket', '    // a flat cap', `    bucket(M,c){ const H=M.hr, rh=hairR(M);
      return [hatSolid(M,[
        HP.crown(H*0.44,H*1.28,rh*1.02,H*0.88,'hat',{rr:2.0}),
        HP.crown(H*0.44,H*1.28,rh*1.02,H*0.88,'hat#13',{rr:2.0,grow:0.25,clip:[H*0.54,H*0.72]}),
        HP.brim(H*0.54,H*1.42,0.9,'hat',{r0:rh,curl:(L,u)=>-H*0.26*u})],
        {tilt:0.0,R:H*2.0}) ]; },
`);
  hat('flat', '    // a tweed newsboy', `    flat(M,c){ const H=M.hr, rh=hairR(M);
      return [hatSolid(M,[
        HP.crown(H*0.46,H*1.12,rh*1.03,rh*0.72,'hat',{rr:2.4,sq:1.1,a0:H*0.08}),
        HP.brim(H*0.6,H*1.4,1.0,'hat#13',{r0:H*0.9,Rth:th=>Math.cos(th)>0.5?1:0.5,curl:(L,u)=>-H*0.1*u})],
        {tilt:0.1,R:H*2.0}) ]; },
`);
  rep("const capTop=under?0.24:9;", "const capTop=under?0.5:9;");
  /* SITTING: the thighs forward from the hips, the feet on a floor below them, the hands out in front (a wheel, or their knees) */
  rep("if(key==='ws') return", "if(key==='sit') return {ph:0,stand:1,sit:1,phi:0,hinge:0,turn:0,hip:0,head:0,heel:0}; if(key==='ws') return");
  /* THE HANDS AT WORK (the owner, 2026-12-24): 'ro' one arm out with an open hand and 'rh' halfway there, 'co' two hands held out in front at
     the waist and 'c0' to 'c7' the same while walking, 'v0' to 'v2' an arm up high, waving. An arm is a hand and an elbow from its shoulder:
     [forward, up, outward]. Which arm, and how far round to the side it goes, is chosen for each facing (window.__aim, 0 to 7) so that it
     always stands clear of the body and the hat on the screen. The rest is the golfer's own body, standing or walking. */
  rep("if(key==='ws') return", `const HANDS=()=>{ const a=window.__aim, s=a===3||a===6||a===7?-1:1, th=(a%4===2?4:a%2?38:66)*D2R, at=(d,u)=>[Math.cos(th)*d,u,Math.sin(th)*d], both={1:[[9.4,-7.4,-0.4],[1.4,-7.2,2.0]],'-1':[[9.4,-7.4,-0.4],[1.4,-7.2,2.0]]};
    return key[0]==='c'?both:{[s]:key==='ro'?[at(15.4,1.4),at(7.4,-1.8)]:key==='rh'?[at(10.6,-4.8),at(3.6,-6.4)]:key==='v0'?[at(11.2,16.2),at(7.6,5.8)]:key==='v1'?[at(14.4,13.6),at(7.6,4.8)]:[at(17,10.4),at(7.8,3.8)]}; };
    if(/^(ro|rh|co|v[0-2])$/.test(key)) return {ph:0,stand:1,arms:HANDS(),phi:0,hinge:0,turn:0,hip:0,head:0,heel:0};
    if(/^c[0-7]$/.test(key)){ const q=walkPose('w'+key[1]); q.arms=HANDS(); q.turn=0; return q; }
    if(key==='ws') return`);
  rep("const ank=walk?P0(fw,3.2+lift,l)", "const ank=pose.sit?P0(8.6,5.6,l):walk?P0(fw,3.2+lift,l)");
  rep("knee=add(sc(add(hip,ank),0.5),sc(F,1.1+lift*0.9));", "knee=pose.sit?P0(7.8,14.2,l):add(sc(add(hip,ank),0.5),sc(F,1.1+lift*0.9));");
  rep("const hand=add(sh,rot(sc(U,-12.2),T,ang),sc(T,s*0.9))", "const hand=pose.sit?add(sh,sc(F,8.8),sc(U,-7.2),sc(T,-s*2.2)):ARM?add(sh,sc(F,ARM[0][0]),sc(U,ARM[0][1]),sc(T,s*ARM[0][2])):add(sh,rot(sc(U,-12.2),T,ang),sc(T,s*0.9))");
  rep("const hand=pose.sit?", "const ARM=pose.arms&&pose.arms[s]; const hand=pose.sit?");
  rep("elb=add(sc(add(sh,hand),0.5),sc(F,-0.7+Math.max(0,ang)*1.6),sc(T,s*0.5));", "elb=ARM?add(sh,sc(F,ARM[1][0]),sc(U,ARM[1][1]),sc(T,s*ARM[1][2])):add(sc(add(sh,hand),0.5),sc(F,-0.7+Math.max(0,ang)*1.6),sc(T,s*0.5)); if(ARM) window.__hands.push([s,cam(hand),cam(add(sh,sc(F,-2)))]);");
  rep("push(ellipsoid(hand,[F,U,T],[2.1,2.1,2.1],", "push(ellipsoid(hand,[F,U,T],!ARM?[2.1,2.1,2.1]:pose.arms[s*-1]?[2.3,1.9,2.1]:ARM[0][1]>9?[2.2,3.1,2.5]:[2.8,1.8,2.7],");
  delete window.RTT_G3D; const el = document.createElement('script'); el.textContent = src; document.head.append(el); if (!window.RTT_G3D) throw new Error('the copy did not load'); });
fs.mkdirSync(OUT, { recursive: true }); const sheets = []; let hands = null;
for (const hair of HAIR) for (const head of HEAD) {
  const id = hair + '_' + head; if (hair === 'topknot' && head !== 'none' && head !== 'visor') continue; sheets.push(id); if (only.length && !only.includes(id)) continue;
  const got = await pg.evaluate(({ hair, head, PK, PCELL }) => {
    const CW = 56, CH = 72, X0 = 4, Y0 = 14, SLOT = { skin: 0, hair: 1, shirt: 2, polo: 2, pants: 3, hat: 4, hatbtn: 4, shoe: 5, patch: 13, patchmark: 4, glove: 14 };
    const code = (slot, step) => 'rgb(' + ((slot & 15) * 16 + 8) + ',' + (step * 40 + 20) + ',' + (slot < 16 ? 250 : 220) + ')', RAMP = Array.from({ length: 22 }, (_, sl) => [0, 1, 2, 3, 4].map(st => code(sl, st)));
    RAMP[1] = RAMP[12];   // hair with no part named (a tail, curls) is the hair on top; slot 1 is kept for the brows
    const P = PXHD.Sprite.prototype; if (!P.__old) P.__old = P.paint; let bare = false, mood = 0, marks = new Map();
    const face = (ctx, g, K) => { const M = window.__M, cam = window.__cam; if (!M || !cam) return; const { hc, look: gz, hup, Lf, hr } = M;
      const at = (f, u, s2) => { const p = [0, 1, 2].map(i => hc[i] + gz[i] * hr * f + hup[i] * hr * u + Lf[i] * hr * s2), q = cam(p); return { x: Math.floor((q[0] + 32) * K), y: Math.floor((q[1] + 72) * K), z: q[2] }; };
      const cell = (x, y) => g[y] && g[y][x], bareSkin = c => c.m === 'skin' && c.sl === undefined;
      const skin = (x, y, z) => { const c = cell(x, y); return !!c && bareSkin(c) && Math.abs(c.z - z) < 2.6; }, px = (x, y, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); }, put = (x, y, z, col) => { if (skin(x, y, z)) px(x, y, col); };
      const mark = (x, y, z, m) => { const c = cell(x, y); if (c && (c.m === 'skin' || c.m === 'hair') && Math.abs(c.z - z) < 3.4 && (m === 2 || marks.get(x + ',' + y) !== 2)) marks.set(x + ',' + y, m); };
      const front = at(0.9, 0, 0), back = at(-0.9, 0, 0); if ((cell(front.x, front.y) ? Math.abs(cell(front.x, front.y).z - front.z) : 99) > Math.abs((cell(back.x, back.y) ? cell(back.x, back.y).z : 1e9) - back.z) + 4) return;
      /* the beard's patches: the jaw and cheeks, the moustache, the chin */
      const im = ctx.getImageData(0, 0, 64 * K, 94 * K).data, tone = (x, y) => Math.max(0, Math.min(4, (im[(y * 64 * K + x) * 4 + 1] - 20) / 40 | 0)), st = 0.05 / K; for (let u = -0.26; u > -0.98; u -= st) for (let s2 = -0.86; s2 <= 0.86; s2 += st) { const a = Math.abs(s2), c = at(Math.sqrt(Math.max(0.05, 1 - s2 * s2 - Math.min(0.9, u * u))) * 0.92, u, s2);
        const sl = u > -0.42 && u < -0.27 && a < 0.36 ? 16 : u < -0.58 && a < 0.3 ? 17 : (u < -0.6 || (a > 0.42 && u < -0.3 - (0.86 - a) * 0.5)) ? 6 : -1; if (sl >= 0) put(c.x, c.y, c.z, code(sl, tone(c.x, c.y))); }
      if (K === 1) { const e2 = [];
        for (const sd of [-1, 1]) { const e = at(0.84, -0.02, sd * 0.4); 
          for (let j = -1; j < 3; j++) for (let i = -1; i < 3; i++) { const ed = i < 0 || i > 1 || j < 0 || j > 1; if (!(ed && (i < 0 || i > 1) && (j < 0 || j > 1))) mark(e.x + i, e.y + j, e.z, ed ? 1 : 2); }
          for (let f = 0.7; f > -0.12; f -= 0.05) { const t = at(f * 0.99, 0.03, sd * Math.sqrt(1 - f * f) * 0.99); mark(t.x, t.y, t.z, 1); }
          e2.push(e); if (!skin(e.x, e.y, e.z)) continue;
          put(e.x, e.y + 1, e.z, code(15, 0)); put(e.x + 1, e.y, e.z, code(15, 0)); put(e.x + 1, e.y + 1, e.z, code(15, 2)); px(e.x, e.y, code(20, 1));   // the light in the eye: at this size its own slot, so it can be softer in a dark face

          const b = at(0.8, 0.3, sd * 0.42); for (let k = 0; k < 2; k++) put(b.x + k, b.y, b.z, code(1, 1)); }
        const br = at(0.96, 0.04, 0); for (let x = Math.min(e2[0].x, e2[1].x) + 3; x < Math.max(e2[0].x, e2[1].x) - 1; x++) mark(x, br.y, br.z, 1);
        const m = at(0.86, -0.46, 0); put(m.x, m.y, m.z, code(15, 3)); put(m.x + 1, m.y, m.z, code(15, 3)); return; }
      /* A PORTRAIT'S FACE, with room for a real one: eyes with a light and an iris, a nose, blush, and a mouth by mood */
      for (const sd of [-1, 1]) { const e = at(0.86, -0.06, sd * 0.38), ex = e.x - 1, ey = e.y - 1;
        for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) if (!((i === 0 || i === 2) && j === 3 && 0)) put(ex + i, ey + j, e.z, code(15, j === 3 ? 2 : 0)); put(ex, ey, e.z, code(15, 1)); put(ex + (sd > 0 ? 0 : 0), ey + 1, e.z, code(15, 1)); put(ex + 2, ey + 2, e.z, code(15, 2));
        for (let j = -2; j < 6; j++) for (let i = -2; i < 5; i++) { const ox = i === -2 || i === 4, oy = j === -2 || j === 5; if (ox && oy) continue; mark(ex + i, ey + j, e.z, ox || oy ? 1 : 2); }
        for (let f = 0.66; f > -0.12; f -= 0.02) { const t = at(f * 0.99, 0.05, sd * Math.sqrt(1 - f * f) * 0.99); mark(t.x, t.y, t.z, 1); }
        const b = at(0.8, 0.3, sd * 0.4), up = mood === 2 ? (sd > 0 ? 1 : -1) : 0; for (let k = -2; k < 3; k++) { const y = b.y + (mood === 2 ? (Math.abs(k * sd + 2) < 2 ? -1 : 0) : Math.abs(k) === 2 ? 1 : 0); put(b.x + k, y, b.z, code(1, 1)); if (Math.abs(k) < 2) put(b.x + k, y + 1, b.z, code(1, 1)); }
        const c = at(0.74, -0.4, sd * 0.6); for (let i = -1; i < 2; i++) { put(c.x + i, c.y, c.z, code(18, tone(c.x + i, c.y))); if (i < 1) put(c.x + i, c.y + 1, c.z, code(18, tone(c.x + i, c.y))); } }
      { const l = at(0.86, 0, 0.18), r = at(0.86, 0, -0.18); for (let x = Math.min(l.x, r.x); x <= Math.max(l.x, r.x); x++) mark(x, at(0.94, 0.0, 0).y, l.z, 1); }
      const n = at(0.96, -0.24, 0); put(n.x, n.y, n.z, code(0, 1)); put(n.x + 1, n.y, n.z, code(0, 1));
      const m = at(0.88, -0.5, 0), L = code(15, 3), D = code(15, 4), T = code(19, 2), row = (y, a, cols) => cols.forEach((q, i) => { if (q) put(m.x + a + i, m.y + y, m.z, q); });
      if (mood === 0) { row(0, -3, [D, 0, 0, 0, 0, 0, D]); row(1, -2, [D, D, D, D, D]); row(2, -1, [L, L, L]); }
      else if (mood === 1) { row(-1, -4, [D, 0, 0, 0, 0, 0, 0, 0, D]); row(0, -3, [D, T, T, T, T, T, D]); row(1, -2, [D, T, T, T, D]); row(2, -1, [D, D, D]); }
      else if (mood === 2) { row(0, -1, [D, D, D]); row(1, -2, [D, 0, 0, 0, D]); row(2, -1, [L, L, L]); }
      else { row(0, -2, [D, D, D, D, D]); row(1, -1, [L, L, L]); } };
    P.paint = function (c2, k, fn) { const K = this.W / 64; for (const row of this.g) for (let x = 0; x < row.length; x++) { const c = row[x]; if (!c) continue; const h = c.m.indexOf('#'); if (h > 0 && c.m[1] !== ':') { c.sl = +c.m.slice(h + 1); c.m = c.m.slice(0, h); }
        if (bare && c.m === 'glove') c.m = 'skin'; }
      const r = P.__old.call(this, c2, k, (c, x, y) => (c.sl !== undefined ? RAMP[c.sl] : SLOT[c.m] !== undefined ? RAMP[SLOT[c.m]] : fn(c, x, y))); marks = new Map(); if (k === 1) face(c2, this.g, K); return r; };
    const HATS = { bucket: 'bucket', flatcap: 'flat', cowboy: 'cowboy', visor: 'visor' };
    const look = Object.assign({}, DEFLOOK, { hairStyle: hair, cap: head !== 'none', hatStyle: HATS[head] || 'cap', gender: hair === 'long' || hair === 'ponytail' || hair === 'topknot' ? 'female' : 'male' });
    const W8 = ['w0', 'w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7'], K = [['walk', [...W8, 'ws'], 0], ['full', ['A', 'B', 'D', 'C'], 0], ['putt', ['pA', 'pB', 'pC'], 0], ['walk', [...W8, 'ws', 'sit', 'ro', 'rh', 'co', 'c0', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'v0', 'v1', 'v2'], 1]];
    /* a picture as one byte a pixel: hard edged (the soft ground shadow under each golfer is left out: the game lays its own), the glasses' marks taken off the blue */
    const pack = (g, cv, spots) => { const im = g.getImageData(0, 0, cv.width, cv.height), d = im.data, by = new Map([[-1, 0]]), pal = [[0, 0, 0, 0]], out = new Uint8Array(cv.width * cv.height);
      for (const [x, y, m] of spots) { const o = (y * cv.width + x) * 4; if (d[o + 3] >= 250 && (d[o + 2] === 250 || d[o + 2] === 220) && d[o] % 16 === 8 && d[o + 1] % 40 === 20) d[o + 2] -= m * 5; }
      for (let i = 0; i < out.length; i++) { const o = i * 4, k = d[o + 3] < 250 ? -1 : d[o] << 16 | d[o + 1] << 8 | d[o + 2]; let n = by.get(k); if (n === undefined) { by.set(k, n = pal.length); pal.push([d[o], d[o + 1], d[o + 2], 255]); } out[i] = n; }
      if (pal.length > 256) throw new Error('too many colours: ' + pal.length); let str = ''; for (let i = 0; i < out.length; i += 8192) str += String.fromCharCode.apply(null, out.subarray(i, i + 8192)); return { w: cv.width, h: cv.height, d: btoa(str), pal }; };
    const cell = (g, spots, a, kind, key, k, el, x0, y0, w, h, dx, dy) => { window.__bare = bare; window.__aim = Math.round(a / 45) % 8; window.__hands = []; window.__setMO({ K: k, EL: el, phase: 0, only: '', part: '', pose: 1 }); let f; try { f = RTT_G3D.draw(look, a, kind, key); } finally { window.__setMO(null); }
      g.drawImage(f.cv, x0, y0, w, h, dx, dy, w, h); for (const [q, m] of marks) { const [x, y] = q.split(',').map(Number); if (x >= x0 && x < x0 + w && y >= y0 && y < y0 + h) spots.push([x - x0 + dx, y - y0 + dy, m]); } };
    try { const cv = document.createElement('canvas'); cv.width = CW * 40; cv.height = CH * 8; const g = cv.getContext('2d'), sp = [], hands = {};
      for (let a = 0; a < 8; a++) { let c = 0; for (const [kind, keys, b] of K) for (const k of keys) { bare = !!b; cell(g, sp, a * 45, kind, k, 1, kind === 'walk' ? 24 : 26, X0, Y0, CW, CH, c * CW, a * CH); if (/^(r[oh]|co|v\d)$/.test(k)) (hands[k] || (hands[k] = [])).push([0, 1].map(q => Math.round(window.__hands.reduce((n, h) => n + h[1][q], 0) / window.__hands.length) * (q ? -1 : 1))); c++; } }
      const pv = document.createElement('canvas'), w = PCELL[0] * PK, h = PCELL[1] * PK; pv.width = w * 4; pv.height = h; const pc = pv.getContext('2d'), ps = []; bare = true;
      for (mood = 0; mood < 4; mood++) cell(pc, ps, 202, 'walk', 'ws', PK, 16, (32 - PCELL[0] / 2) * PK, (76 - PCELL[1]) * PK, w, h, mood * w, 0);
      return [pack(g, cv, sp), pack(pc, pv, ps), hands]; } finally { P.paint = P.__old; } }, { hair, head, PK, PCELL });
  hands = got.pop(); const size = got.map((r, i) => { const b = png(r.w, r.h, Buffer.from(r.d, 'base64'), r.pal); fs.writeFileSync(path.join(OUT, id + (i ? '_p' : '') + '.png'), b); return Math.round(b.length / 102.4) / 10; });
  console.log(id, size[0] + ' KB', 'portrait ' + size[1] + ' KB', got[0].pal.length + ' colours');
}
if (!hands) { console.error('no such sheet'); process.exit(1); }
fs.writeFileSync(path.join(OUT, 'people.json'), JSON.stringify({ cell: [56, 72], feet: [28, 58], frames: 40, facings: 8, hands, portrait: { cell: PCELL.map(v => v * PK), scale: PK, frames: 4 }, hair: HAIR, head: HEAD, slots: ['skin', 'brow', 'shirt', 'pants', 'hat', 'shoe', 'jaw', 'sleeve', 'stripe', 'collar', 'shin', 'hairSide', 'hairTop', 'hatBand', 'glove', 'face', 'moustache', 'chin', 'blush', 'teeth', 'eyeLight', 'sleeveStripe'], sheets }) + '\n');
await br.close(); process.exit(0);
