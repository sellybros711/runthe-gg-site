/* Finished social posts in the RunThe.GG brand system: direction A (Broadcast) as the frame, the pixel
   wordmark from direction B as the sign off. One function per named series. Every number on a card is in
   DATA below with where it was read from, and is read again from the live game on the day a post goes out.

   node scripts/marketing/brand/posts.mjs          writes marketing/drafts/posts/*.png (1080x1350) and the clip
   node scripts/marketing/brand/posts.mjs --no-clip stills only

   Needs Playwright (node_modules linked to the global copy) and ffmpeg for the clip. */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const OUT = path.join(ROOT, 'marketing/drafts/posts');
const CAP = (f) => 'file://' + path.join(OUT, 'captures', f);
const A = (f) => 'file://' + path.join(ROOT, f);
fs.mkdirSync(OUT, { recursive: true });

/* ---------- The data. Each block says where it came from. ---------- */
const DATA = {
  // Sportegories, Fri Dec 4 2026: shots/sportegories-data.mjs (the live board, played as a guest).
  // Puzzle number: arcade/share.js puzzleNo(), days since 2026-07-22 plus one.
  daily: { no: 136, date: 'FRI DEC 4', letter: 'P', clock: '2:00', cats: [
    ['Played in both the 1990s and the 2000s', 'ANCHOR'], ['NBA Forward', 'ANCHOR'], ['NFL Punter', 'MID'],
    ['Played for the Seattle SuperSonics / Oklahoma City Thunder', 'MID'], ['NBA All-Star who played for the Indiana Pacers', 'HARD'],
    ['NBA player who played in both the 1990s and the 2000s', 'MID'], ['MLB MVP winner', 'MID'], ['NFL Offensive Rookie of the Year', 'HARD']] },
  // The Perfect Season, a scripted guest run (marketing/drafts/sample-week/2-beat-this-11-6.mp4 and its poster).
  beat: { no: 1, date: 'FRI DEC 4', record: '11-6', verdict: 'MISSED THE PLAYOFFS', overall: '90.8', spent: '$139M', need: 12,
    lineup: [['QB', 'Lawrence', 'JAX 2022'], ['RB', 'Suggs', 'CLE 2004'], ['RB', 'Foster', 'HOU 2012'], ['WR', 'Jeudy', 'CLE 2024'], ['WR', 'Chosen', 'NYJ 2017'], ['TE', 'Rudolph', 'MIN 2013']] },
  // The Perfect Season, a second scripted guest run (sample-week/3-draft-take-5-12.png). PPG and salary per player
  // are the game's own (football/data/player_seasons.json fppg and price_musd); they add to $139.4M of the $140M cap.
  draft: { no: 1, date: 'FRI DEC 4', record: '5-12', overall: '83.1', cap: '$140M', rows: [
    ['QB', 'Andy Dalton', 'CIN 2019', '15.7', '$24.6M'], ['RB', 'Larry Johnson', 'KC 2007', '15.8', '$27.4M'],
    ['RB', 'Austin Ekeler', 'LAC 2022', '21.9', '$44.8M'], ['WR', 'Amari Cooper', 'CLE 2023', '15.1', '$24.7M'],
    ['WR', 'Bryan Gilmore', 'MIA 2004', '3.2', '$4.9M'], ['TE', 'Austin Hooper', 'ATL 2018', '10.2', '$13.0M']] },
  // Putt Putt Tour's Daily Hole, Fri Dec 4 2026: shots/putt-daily.mjs (captures/2026-12-04-putt-daily-hole.png).
  hole: { no: 1, date: 'FRI DEC 4', name: 'The North Pole', world: 'Frostbite Pines', feet: 38, slope: '2 IN UPHILL', img: '2026-12-04-putt-daily-hole.png' },
  // Run The Tour, Season 3: golf/index.html season 3 (Winter Wonderlinks, frost dress 20261204 to 20270201) and
  // WC_LAST_DOOR = 25 (the Winter Classic calendar). The lede is the season's own launch line.
  // Capture: shots/golf-winter.mjs on Dec 4.
  season: { date: 'FRI DEC 4', name: 'WINTER WONDERLINKS', from: 'DEC 4', to: 'FEB 1', doors: 25, lede: 'Holiday and winter pieces, all on one track. A Snowman waits at the top.', img: '2026-12-04-golf-winter-home.png' },
};

/* ---------- The frame (direction A) ---------- */
const CSS = `
@font-face{font-family:Anton;src:url('${A('shut-the-door/brand/fonts/Anton-Regular.ttf')}')}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1350px;overflow:hidden}
body{font-family:'Archivo',system-ui,sans-serif;position:relative;color:#f1f5fb;
  background:radial-gradient(900px 600px at 85% -5%,rgba(102,211,222,.16),transparent 60%),radial-gradient(800px 500px at 5% 105%,rgba(248,88,88,.10),transparent 55%),linear-gradient(180deg,#0d1128,#0a1426)}
.anton{font-family:Anton,Impact,sans-serif;font-weight:400}
.bug{position:absolute;left:0;right:0;top:0;height:132px;display:flex;align-items:stretch;background:#080d20;border-bottom:4px solid #6EE84E}
.bug .mk{width:132px;display:flex;align-items:center;justify-content:center;background:#0d1128}.bug .mk img{width:92px;height:92px;border-radius:20px}
.bug .ser{flex:1;display:flex;flex-direction:column;justify-content:center;padding-left:26px}
.bug .ser b{font-family:Anton;font-weight:400;font-size:60px;letter-spacing:.04em;line-height:1;color:#6EE84E;white-space:nowrap}
.bug .ser b em{font-style:normal;color:#f1f5fb}
.bug .ser span{font-weight:800;font-size:24px;letter-spacing:.18em;color:#c3cedd;margin-top:6px}
.bug .dt{width:230px;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:26px;letter-spacing:.14em;color:#8e9bb1;border-left:2px solid #1c2350}
.foot{position:absolute;left:0;right:0;bottom:0;height:100px;display:flex;align-items:center;justify-content:space-between;padding:0 56px;background:#080d20}
.foot img{height:40px;image-rendering:pixelated}
.foot .u{font-weight:900;font-size:30px;letter-spacing:.2em;color:#66D3DE}
.stripes{display:flex;gap:10px}.stripes i{display:block;width:56px;height:9px;border-radius:5px}
.stripes i:nth-child(1){background:#f85858}.stripes i:nth-child(2){background:#6EE84E}.stripes i:nth-child(3){background:#66D3DE}
.main{position:absolute;left:56px;right:56px;top:170px;bottom:134px}
.tile{background:#161c3f;border:2px solid #252e63;border-radius:22px}
.k{font-weight:900;font-size:21px;letter-spacing:.16em;color:#8e9bb1}
.ask{position:absolute;left:56px;right:56px;bottom:124px;text-align:center}
.crop{border-radius:26px;border:3px solid #252e63;background-repeat:no-repeat;overflow:hidden}
`;
const FONTS = `<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@500;700;800;900&display=swap" rel="stylesheet">`;
const bug = (series, no, sub, date) => `<div class="bug"><div class="mk"><img src="${A('assets/runthegames-icon_512.png')}"></div>
  <div class="ser"><b>${series}${no ? ` <em>#${no}</em>` : ''}</b><span>${sub}</span></div><div class="dt">${date}</div></div>`;
const foot = `<div class="foot"><div class="stripes"><i></i><i></i><i></i></div><img src="${A('assets/wm-horizontal.png')}"><div class="u">RUNTHE.GG</div></div>`;
// A crop of a real capture: show the source rectangle [sx, sy, sw, sh] (in capture pixels, 1080 wide) in a w x h box.
const crop = (img, [sx, sy, sw], w, h, extra = '') => { const s = w / sw;
  return `<div class="crop" style="width:${w}px;height:${h}px;background-image:url('${CAP(img)}');background-size:${1080 * s}px auto;background-position:${-sx * s}px ${-sy * s}px;${extra}"></div>`; };
const tierCol = { ANCHOR: '#6EE84E', MID: '#66D3DE', HARD: '#f85858' };

const CARDS = {
  // The Daily Card: today's Sportegories board, redrawn in the brand type.
  'daily-card-sportegories-136': (d = DATA.daily) => `${bug('THE DAILY CARD', null, `SPORTEGORIES #${d.no}`, d.date)}
  <div class="main">
    <div style="display:flex;gap:24px;height:300px">
      <div style="width:300px;background:#6EE84E;border-radius:30px;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#06210f">
        <div style="font-weight:900;font-size:22px;letter-spacing:.18em">TODAY'S LETTER</div><div class="anton" style="font-size:220px;line-height:1">${d.letter}</div></div>
      <div class="tile" style="flex:1;display:flex;flex-direction:column;justify-content:center;padding:0 40px;border-radius:30px">
        <div class="k">ON THE CLOCK</div><div class="anton" style="font-size:170px;line-height:1">${d.clock}</div>
        <div style="font-weight:700;font-size:27px;color:#c3cedd;margin-top:4px">8 categories. First or last name.</div></div></div>
    <div style="margin-top:20px;display:grid;grid-template-columns:1fr 1fr;gap:12px">
      ${d.cats.map(([c, t], i) => `<div class="tile" style="padding:16px 20px;min-height:128px;display:flex;flex-direction:column;justify-content:space-between">
        <div style="font-weight:800;font-size:${c.length > 44 ? 24 : 28}px;line-height:1.15">${c}</div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px"><span style="font-weight:900;font-size:18px;letter-spacing:.16em;color:${tierCol[t]}">${t}</span><span class="anton" style="font-size:28px;color:#3b4678">${i + 1}</span></div></div>`).join('')}
    </div></div>${foot}`,

  // Beat This: one real run as the number to beat.
  'beat-this-1': (d = DATA.beat) => `${bug('BEAT THIS', d.no, 'THE PERFECT SEASON', d.date)}
  <div class="main">
    <div class="tile" style="border-radius:30px;padding:24px 20px 26px;text-align:center">
      <div class="k" style="font-size:24px">FINAL RECORD</div>
      <div class="anton" style="font-size:300px;line-height:1">${d.record}</div>
      <div style="display:inline-block;background:#f85858;color:#fff;font-weight:900;font-size:28px;letter-spacing:.16em;padding:12px 26px;border-radius:12px">${d.verdict}</div></div>
    <div style="display:flex;gap:16px;margin-top:18px">
      ${[['TEAM OVERALL', d.overall], ['SPENT', d.spent], ['NEEDED', d.need + ' WINS']].map(([k, v]) => `<div class="tile" style="flex:1;padding:20px 10px;text-align:center"><div class="k" style="font-size:19px">${k}</div><div class="anton" style="font-size:60px;color:#6EE84E;line-height:1.1;margin-top:4px">${v}</div></div>`).join('')}</div>
    <div style="margin-top:16px;display:grid;grid-template-columns:repeat(3,1fr);gap:12px">
      ${d.lineup.map(([p, n, t]) => `<div style="background:#0d1330;border:2px solid #252e63;border-radius:18px;padding:10px;text-align:center"><div style="font-weight:900;font-size:19px;letter-spacing:.14em;color:#66D3DE">${p}</div><div class="anton" style="font-size:38px">${n.toUpperCase()}</div><div style="font-weight:700;font-size:20px;color:#8e9bb1">${t}</div></div>`).join('')}</div>
    <div class="anton" style="text-align:center;font-size:62px;color:#6EE84E;margin-top:12px;letter-spacing:.03em">GET ${d.need}.</div></div>${foot}`,

  // The Draft Room: a real roster, every salary and every points-per-game, and one question.
  'draft-room-1': (d = DATA.draft) => { const pay = d.rows.map((r) => parseFloat(r[4].slice(1))), ppg = d.rows.map((r) => +r[3]);
    const top = pay.indexOf(Math.max(...pay)), low = ppg.indexOf(Math.min(...ppg));
    return `${bug('THE DRAFT ROOM', d.no, 'THE PERFECT SEASON', d.date)}
  <div class="main">
    <div style="display:flex;gap:16px">
      ${[['FINAL RECORD', d.record, '#fff'], ['TEAM OVERALL', d.overall, '#6EE84E'], ['CAP', d.cap, '#66D3DE']].map(([k, v, c]) => `<div class="tile" style="flex:1;padding:18px 10px;text-align:center"><div class="k" style="font-size:19px">${k}</div><div class="anton" style="font-size:96px;line-height:1.1;color:${c}">${v}</div></div>`).join('')}</div>
    <div style="display:flex;justify-content:space-between;margin:24px 8px 10px" class="k"><span>THE SIX</span><span>PPG · SALARY</span></div>
    ${d.rows.map((r, i) => `<div class="tile" style="display:flex;align-items:center;gap:20px;padding:12px 22px;margin-bottom:10px;${i === top || i === low ? `border-color:${i === top ? '#66D3DE' : '#f85858'};border-width:3px` : ''}">
      <span style="width:64px;font-weight:900;font-size:22px;letter-spacing:.12em;color:#66D3DE">${r[0]}</span>
      <span style="flex:1"><span class="anton" style="font-size:42px;letter-spacing:.01em">${r[1].toUpperCase()}</span><br><span style="font-weight:700;font-size:21px;color:#8e9bb1">${r[2]}</span></span>
      <span class="anton" style="font-size:46px;color:${i === low ? '#f85858' : '#f1f5fb'};width:100px;text-align:right">${r[3]}</span>
      <span class="anton" style="font-size:46px;color:${i === top ? '#66D3DE' : '#c3cedd'};width:170px;text-align:right">${r[4]}</span></div>`).join('')}
    <div class="anton" style="text-align:center;font-size:58px;color:#6EE84E;margin-top:12px">WHICH ONE DO YOU CUT?</div></div>${foot}`; },

  // Daily Hole: a crop of the real hole, and its numbers.
  'daily-hole-1': (d = DATA.hole) => `${bug('DAILY HOLE', d.no, 'PUTT PUTT TOUR', d.date)}
  <div class="main" style="display:flex;gap:24px">
    ${crop(d.img, [150, 300, 780], 560, 1046)}
    <div style="flex:1;display:flex;flex-direction:column;gap:16px">
      <div class="tile" style="padding:22px 22px"><div class="k">TODAY'S HOLE</div><div class="anton" style="font-size:64px;line-height:1.05;margin-top:6px">${d.name.toUpperCase()}</div><div style="font-weight:800;font-size:24px;color:#c3cedd;margin-top:8px">${d.world}</div></div>
      <div class="tile" style="padding:22px;text-align:center"><div class="k">TO THE CUP</div><div class="anton" style="font-size:150px;line-height:1;color:#6EE84E">${d.feet} FT</div><div style="font-weight:900;font-size:24px;letter-spacing:.14em;color:#66D3DE;margin-top:6px">${d.slope}</div></div>
      <div class="tile" style="padding:22px;flex:1;display:flex;flex-direction:column;justify-content:center"><div class="anton" style="font-size:52px;line-height:1.1">SAME HOLE FOR EVERYBODY.</div><div style="font-weight:800;font-size:26px;color:#c3cedd;margin-top:12px">New one tomorrow.</div></div>
      <div style="background:#6EE84E;color:#06210f;border-radius:22px;padding:20px;text-align:center" class="anton"><span style="font-size:46px">POST YOUR STROKES</span></div>
    </div></div>${foot}`,

  // A season drop: Run The Tour's Season 3, with a crop of the live home screen in its winter look.
  'season-3-winter-wonderlinks': (d = DATA.season) => `${bug('SEASON 3', null, 'RUN THE TOUR', d.date)}
  <div class="main">
    ${crop(d.img, [0, 128, 1080], 968, 520)}
    <div class="anton" style="font-size:104px;line-height:1;margin-top:44px;text-align:center;color:#cfeeff;letter-spacing:.02em">${d.name}</div>
    <div style="text-align:center;font-weight:800;font-size:30px;color:#c3cedd;margin-top:14px">${d.lede}</div>
    <div style="display:flex;gap:16px;margin-top:20px">
      ${[['STARTS', d.from], ['RUNS TO', d.to], ['CALENDAR', d.doors + ' DOORS']].map(([k, v]) => `<div class="tile" style="flex:1;padding:22px 10px;text-align:center"><div class="k" style="font-size:19px">${k}</div><div class="anton" style="font-size:68px;color:#5fb0f0;line-height:1.1">${v}</div></div>`).join('')}</div>
  </div>${foot}`,
};

/* The clip's frame: the Beat This bug and footer around an empty window the gameplay is laid into. */
const CLIP_WINDOW = { x: 37, y: 136, w: 1006, h: 1114 };
const clipFrame = (d = DATA.beat) => `${bug('BEAT THIS', d.no, 'THE PERFECT SEASON · ONE REAL RUN', d.date)}
  <div style="position:absolute;left:${CLIP_WINDOW.x}px;top:${CLIP_WINDOW.y}px;width:${CLIP_WINDOW.w}px;height:${CLIP_WINDOW.h}px;background:#0a1426"></div>${foot}`;

const pw = await import('playwright');
const browser = await pw.chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
const render = async (name, body) => {
  const f = path.join(OUT, `${name}.html`);
  fs.writeFileSync(f, `<!doctype html><meta charset=utf-8>${FONTS}<style>${CSS}</style>${body}`);
  await page.goto('file://' + f, { waitUntil: 'networkidle' }); await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(OUT, `${name}.png`) }); fs.unlinkSync(f);
  console.log('wrote', `marketing/drafts/posts/${name}.png`);
};
for (const [name, fn] of Object.entries(CARDS)) await render(name, fn());
/* The X header, 1500x500. X lays the avatar over the bottom left on phones, so that corner stays empty.
   The five series names run along the bottom: the header says what the account posts. */
const SERIES = ['THE DAILY CARD', 'BEAT THIS', 'THE DRAFT ROOM', 'DAILY HOLE', 'SUNDAY BOARD'];
await page.setViewportSize({ width: 1500, height: 500 });
{
  const f = path.join(OUT, '_header.html');
  fs.writeFileSync(f, `<!doctype html><meta charset=utf-8>${FONTS}<style>${CSS}
    html,body{width:1500px;height:500px}
    body{background:radial-gradient(700px 400px at 80% -10%,rgba(102,211,222,.18),transparent 60%),linear-gradient(180deg,#0d1128,#0a1426)}</style>
    <img src="${A('assets/wm-horizontal.png')}" style="position:absolute;left:520px;top:70px;width:860px;image-rendering:pixelated">
    <div style="position:absolute;left:470px;top:182px;width:960px;text-align:center;font-weight:800;font-size:32px;white-space:nowrap;color:#c3cedd">Free sports games in your browser. A new daily every day.</div>
    <div class="stripes" style="position:absolute;left:861px;top:246px"><i></i><i></i><i></i></div>
    <div style="position:absolute;left:400px;right:40px;bottom:44px;display:flex;align-items:center;justify-content:flex-end;gap:12px">
      ${SERIES.map((n, i) => `<div style="background:#161c3f;border:2px solid #252e63;border-top:4px solid ${['#6EE84E', '#f85858', '#66D3DE', '#6EE84E', '#f85858'][i]};border-radius:14px;padding:12px 16px;white-space:nowrap" class="anton"><span style="font-size:28px;letter-spacing:.04em">${n}</span></div>`).join('')}</div>`);
  await page.goto('file://' + f, { waitUntil: 'networkidle' }); await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(OUT, 'profile-x-header_1500x500.png') }); fs.unlinkSync(f);
  console.log('wrote marketing/drafts/posts/profile-x-header_1500x500.png');
  await page.setViewportSize({ width: 1080, height: 1350 });
}
const clip = !process.argv.includes('--no-clip');
if (clip) await render('_clip-frame', clipFrame());
await browser.close();

/* The clip, 4:5. Payoff first (the result card), then the real season week by week, then the card to close.
   The game's own screen is cut in two: the scoreboard, and the season grid. The Skip button between them,
   the ad band under them and the sign in box on the result screen are all left out. */
if (clip) {
  const SRC = path.join(ROOT, 'marketing/drafts/sample-week/2-beat-this-11-6.mp4');
  const card = path.join(OUT, 'beat-this-1.png'), frame = path.join(OUT, '_clip-frame.png');
  const W = CLIP_WINDOW, h1 = 450, h2 = 750, scale = W.h / (h1 + h2), cw = Math.round(1080 * scale / 2) * 2;
  const ox = W.x + Math.round((W.w - cw) / 2);
  const fc = [
    `[0:v]trim=start=4:end=14.6,setpts=PTS-STARTPTS,split[a][b]`,
    `[a]crop=1080:${h1}:0:170[top]`, `[b]crop=1080:${h2}:0:800[grid]`,
    `[top][grid]vstack,scale=${cw}:-2,fps=30[game]`,
    `[1:v]loop=-1:1,trim=duration=10.6,fps=30,format=yuv420p[fr]`,
    `[fr][game]overlay=${ox}:${W.y}:shortest=1[mid]`,
    `[2:v]loop=-1:1,trim=duration=1.8,fps=30,format=yuv420p,setsar=1[c1]`,
    `[3:v]loop=-1:1,trim=duration=4,fps=30,format=yuv420p,setsar=1[c2]`,
    `[mid]setsar=1,format=yuv420p[m]`,
    `[c1][m][c2]concat=n=3:v=1:a=0[v]`,
  ].join(';');
  const out = path.join(OUT, 'beat-this-1-clip.mp4');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', SRC, '-i', frame, '-i', card, '-i', card, '-filter_complex', fc, '-map', '[v]',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-crf', '20', '-movflags', '+faststart', out], { stdio: 'inherit' });
  fs.unlinkSync(frame);
  console.log('wrote marketing/drafts/posts/beat-this-1-clip.mp4');
}
