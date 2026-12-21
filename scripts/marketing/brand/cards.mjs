/* Brand directions for RunThe.GG social cards: three looks for each format, drawn from real game data in the
   site's own type (Anton, Archivo), colours and logo files. Needs Playwright (node_modules linked or global).
   node scripts/marketing/brand/cards.mjs   writes marketing/drafts/brand/<direction>-<format>.png (1080x1350) */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const OUT = path.join(ROOT, 'marketing/drafts/brand');
fs.mkdirSync(OUT, { recursive: true });
const pw = await import('playwright');
const FILES = { 'icon.png': 'assets/runthegames-icon_512.png', 'wm-stacked.png': 'assets/wm-stacked.png', 'Anton-Regular.ttf': 'shut-the-door/brand/fonts/Anton-Regular.ttf' };
const IMG = (f) => 'file://' + path.join(ROOT, FILES[f]);

const DAILY = { series: 'THE DAILY CARD', game: 'SPORTEGORIES', date: 'THU DEC 3', letter: 'D', clock: '2:00', tag: 'One letter. Eight categories. Two minutes.',
  cats: [['NFL Defensive Lineman', 1], ['Active player who has played for 3+ teams', 1], ['Played for the Indianapolis Colts and 3 other franchises', 2], ['Pro Bowler who played for the Chicago Bears', 2],
    ['MLB Starting Pitcher', 3], ['Gold Glove winner who played in the 1990s', 2], ['NBA player from an SEC school', 2], ['15,000+ NBA points', 3]] };
const BEAT = { series: 'BEAT THIS', game: 'THE PERFECT SEASON', date: 'THU DEC 3', record: '11-6', verdict: 'MISSED THE PLAYOFFS', overall: '90.8', spent: '$139M', cap: '$140M cap',
  need: '12', lineup: [['QB', 'Lawrence', 'JAX 2022'], ['RB', 'Suggs', 'CLE 2004'], ['RB', 'Foster', 'HOU 2012'], ['WR', 'Jeudy', 'CLE 2024'], ['WR', 'Chosen', 'NYJ 2017'], ['TE', 'Rudolph', 'MIN 2013']] };

const BASE = `
@font-face{font-family:Anton;src:url('${IMG('Anton-Regular.ttf')}')}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1350px;overflow:hidden}
body{font-family:'Archivo',system-ui,sans-serif;position:relative}
.anton{font-family:Anton,Impact,sans-serif;font-weight:400}
.stripes{display:flex;gap:10px}.stripes i{display:block;width:64px;height:9px;border-radius:5px}
.stripes i:nth-child(1){background:#f85858}.stripes i:nth-child(2){background:#6EE84E}.stripes i:nth-child(3){background:#66D3DE}
`;
const FONTS = `<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@500;700;800;900&display=swap" rel="stylesheet">`;
const dots = (n) => [1, 2, 3].map((i) => `<b style="opacity:${i <= n ? 1 : .22}"></b>`).join('');
const diff = (n) => ['', 'ANCHOR', 'MID', 'HARD'][n];

/* ---------- A: BROADCAST. Scorebug up top, scoreboard tiles, dark navy. ---------- */
const A = {
  css: `
  body{background:radial-gradient(900px 600px at 85% -5%,rgba(102,211,222,.18),transparent 60%),radial-gradient(800px 500px at 5% 105%,rgba(248,88,88,.12),transparent 55%),linear-gradient(180deg,#0d1128,#0a1426);color:#f1f5fb}
  .bug{position:absolute;left:0;right:0;top:0;height:132px;display:flex;align-items:stretch;background:#080d20;border-bottom:4px solid #6EE84E}
  .bug .mk{width:132px;display:flex;align-items:center;justify-content:center;background:#0d1128}.bug .mk img{width:92px;height:92px;border-radius:20px}
  .bug .ser{flex:1;display:flex;flex-direction:column;justify-content:center;padding-left:26px}
  .bug .ser b{font-family:Anton;font-weight:400;font-size:62px;letter-spacing:.04em;line-height:1;color:#6EE84E}
  .bug .ser span{font-weight:800;font-size:25px;letter-spacing:.18em;color:#c3cedd;margin-top:6px}
  .bug .dt{width:250px;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:26px;letter-spacing:.14em;color:#8e9bb1;border-left:2px solid #1c2350}
  .foot{position:absolute;left:0;right:0;bottom:0;height:100px;display:flex;align-items:center;justify-content:space-between;padding:0 56px;background:#080d20}
  .foot .u{font-weight:900;font-size:32px;letter-spacing:.2em;color:#66D3DE}
  .main{position:absolute;left:56px;right:56px;top:176px;bottom:136px}
  `,
  daily: (d) => `
  <div class="bug"><div class="mk"><img src="${IMG('icon.png')}"></div><div class="ser"><b>${d.series}</b><span>${d.game}</span></div><div class="dt">${d.date}</div></div>
  <div class="main">
    <div style="display:flex;gap:24px;height:330px">
      <div style="width:330px;background:#6EE84E;border-radius:30px;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#06210f">
        <div style="font-weight:900;font-size:24px;letter-spacing:.18em">TODAY'S LETTER</div>
        <div class="anton" style="font-size:250px;line-height:1">${d.letter}</div></div>
      <div style="flex:1;background:#161c3f;border:3px solid #252e63;border-radius:30px;display:flex;flex-direction:column;justify-content:center;padding:0 40px">
        <div style="font-weight:900;font-size:24px;letter-spacing:.18em;color:#8e9bb1">TIME</div>
        <div class="anton" style="font-size:190px;line-height:1;color:#fff">${d.clock}</div>
        <div style="font-weight:700;font-size:28px;color:#c3cedd;margin-top:6px">8 categories to fill</div></div></div>
    <div style="margin-top:22px;display:grid;grid-template-columns:1fr 1fr;gap:14px">
      ${d.cats.map(([c, n], i) => `<div style="background:#161c3f;border:2px solid #252e63;border-radius:20px;padding:18px 22px;min-height:118px;display:flex;flex-direction:column;justify-content:space-between">
        <div style="font-weight:800;font-size:29px;line-height:1.15">${c}</div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px"><span style="font-weight:900;font-size:19px;letter-spacing:.16em;color:#6EE84E">${diff(n)}</span><span class="anton" style="font-size:30px;color:#3b4678">${i + 1}</span></div></div>`).join('')}
    </div></div>
  <div class="foot"><div class="stripes"><i></i><i></i><i></i></div><div class="u">RUNTHE.GG</div></div>`,
  beat: (d) => `
  <div class="bug"><div class="mk"><img src="${IMG('icon.png')}"></div><div class="ser"><b>${d.series}</b><span>${d.game}</span></div><div class="dt">${d.date}</div></div>
  <div class="main">
    <div style="background:#161c3f;border:3px solid #252e63;border-radius:30px;padding:26px 20px 24px;text-align:center">
      <div style="font-weight:900;font-size:26px;letter-spacing:.2em;color:#8e9bb1">FINAL RECORD</div>
      <div class="anton" style="font-size:320px;line-height:1;color:#fff;margin:0">${d.record}</div>
      <div style="display:inline-block;background:#f85858;color:#fff;font-weight:900;font-size:30px;letter-spacing:.16em;padding:12px 28px;border-radius:12px">${d.verdict}</div></div>
    <div style="display:flex;gap:16px;margin-top:18px">
      ${[['TEAM OVERALL', d.overall], ['SPENT', d.spent], ['NEEDED', d.need + ' WINS']].map(([k, v]) => `<div style="flex:1;background:#161c3f;border:2px solid #252e63;border-radius:22px;padding:22px 10px;text-align:center"><div style="font-weight:900;font-size:20px;letter-spacing:.16em;color:#8e9bb1">${k}</div><div class="anton" style="font-size:64px;color:#6EE84E;line-height:1.1;margin-top:6px">${v}</div></div>`).join('')}</div>
    <div style="margin-top:18px;display:grid;grid-template-columns:repeat(3,1fr);gap:12px">
      ${d.lineup.map(([p, n, t]) => `<div style="background:#0d1330;border:2px solid #252e63;border-radius:18px;padding:10px 10px;text-align:center"><div style="font-weight:900;font-size:20px;letter-spacing:.14em;color:#66D3DE">${p}</div><div class="anton" style="font-size:40px;letter-spacing:.02em">${n.toUpperCase()}</div><div style="font-weight:700;font-size:21px;color:#8e9bb1">${t}</div></div>`).join('')}</div>
    <div class="anton" style="text-align:center;font-size:60px;color:#6EE84E;margin-top:14px;letter-spacing:.03em">GET 13.</div></div>
  <div class="foot"><div class="stripes"><i></i><i></i><i></i></div><div class="u">RUNTHE.GG</div></div>`,
};

/* ---------- B: ARCADE. The pixel wordmark, stepped pixel panels, grid floor. ---------- */
const px = (c, bg = '#161c3f') => `background:${bg};box-shadow:0 -6px 0 0 ${c},0 6px 0 0 ${c},-6px 0 0 0 ${c},6px 0 0 0 ${c}`;
const B = {
  css: `
  body{background:#0a1626;color:#eaf1f8;background-image:linear-gradient(rgba(102,211,222,.07) 2px,transparent 2px),linear-gradient(90deg,rgba(102,211,222,.07) 2px,transparent 2px),radial-gradient(900px 500px at 50% -10%,rgba(102,211,222,.25),transparent 60%);background-size:54px 54px,54px 54px,100% 100%}
  .scan{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.14) 0 2px,transparent 2px 5px);pointer-events:none}
  .top{position:absolute;left:0;right:0;top:34px;text-align:center}.top img{width:430px}
  .stamp{position:absolute;left:56px;right:56px;top:190px;display:flex;justify-content:space-between;align-items:center}
  .stamp b{font-family:Anton;font-weight:400;font-size:70px;letter-spacing:.05em;color:#6EE84E;text-shadow:5px 5px 0 #0a1626,7px 7px 0 #f85858}
  .stamp span{font-weight:900;font-size:26px;letter-spacing:.16em;color:#66D3DE}
  .main{position:absolute;left:66px;right:66px;top:290px;bottom:150px}
  .foot{position:absolute;left:0;right:0;bottom:36px;display:flex;flex-direction:column;align-items:center;gap:14px}
  .foot .u{font-weight:900;font-size:30px;letter-spacing:.22em;color:#66D3DE}
  .dots{display:inline-flex;gap:6px}.dots b{display:block;width:16px;height:16px;background:#6EE84E}
  `,
  daily: (d) => `<div class="top"><img src="${IMG('wm-stacked.png')}"></div>
  <div class="stamp"><b>${d.series}</b><span>${d.game} · ${d.date}</span></div>
  <div class="main">
    <div style="display:flex;gap:34px;height:260px;margin-top:8px">
      <div style="width:260px;${px('#6EE84E', '#6EE84E')};display:flex;flex-direction:column;align-items:center;justify-content:center;color:#06210f"><div style="font-weight:900;font-size:20px;letter-spacing:.14em">LETTER</div><div class="anton" style="font-size:190px;line-height:1">${d.letter}</div></div>
      <div style="flex:1;${px('#66D3DE')};display:flex;flex-direction:column;justify-content:center;padding:0 36px"><div style="font-weight:900;font-size:22px;letter-spacing:.16em;color:#8e9bb1">TIME LEFT</div><div class="anton" style="font-size:150px;line-height:1">${d.clock}</div></div></div>
    <div style="margin-top:34px;${px('#252e63')};padding:10px 30px">
      ${d.cats.map(([c, n], i) => `<div style="display:flex;align-items:center;gap:18px;padding:10px 0;${i ? 'border-top:2px dashed #252e63' : ''}"><span class="anton" style="font-size:34px;color:#f85858;width:36px">${i + 1}</span><span style="flex:1;font-weight:800;font-size:28px;line-height:1.1">${c}</span><span class="dots">${dots(n)}</span></div>`).join('')}</div></div>
  <div class="foot"><div class="stripes"><i></i><i></i><i></i></div><div class="u">RUNTHE.GG</div></div><div class="scan"></div>`,
  beat: (d) => `<div class="top"><img src="${IMG('wm-stacked.png')}"></div>
  <div class="stamp"><b>${d.series}</b><span>${d.game} · ${d.date}</span></div>
  <div class="main">
    <div style="${px('#6EE84E')};padding:26px 10px 30px;text-align:center;margin-top:8px"><div style="font-weight:900;font-size:24px;letter-spacing:.2em;color:#8e9bb1">FINAL RECORD</div>
      <div class="anton" style="font-size:300px;line-height:1;color:#fff;text-shadow:8px 8px 0 #f85858">${d.record}</div>
      <div style="font-weight:900;font-size:30px;letter-spacing:.18em;color:#f85858">${d.verdict}</div></div>
    <div style="display:flex;gap:30px;margin-top:36px">
      ${[['OVERALL', d.overall], ['SPENT', d.spent], ['NEEDED', d.need + ' W']].map(([k, v]) => `<div style="flex:1;${px('#66D3DE')};padding:20px 6px;text-align:center"><div style="font-weight:900;font-size:19px;letter-spacing:.14em;color:#8e9bb1">${k}</div><div class="anton" style="font-size:58px;color:#6EE84E;line-height:1.15">${v}</div></div>`).join('')}</div>
    <div style="margin-top:34px;${px('#252e63')};padding:8px 24px;display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px 10px">
      ${d.lineup.map(([p, n]) => `<div style="padding:8px 0"><span style="font-weight:900;font-size:18px;letter-spacing:.1em;color:#66D3DE">${p}</span> <span class="anton" style="font-size:36px;letter-spacing:.02em">${n.toUpperCase()}</span></div>`).join('')}</div>
    <div class="anton" style="text-align:center;font-size:60px;color:#6EE84E;margin-top:18px;text-shadow:4px 4px 0 #0a1626,6px 6px 0 #f85858">GET 13.</div></div>
  <div class="foot"><div class="stripes"><i></i><i></i><i></i></div><div class="u">RUNTHE.GG</div></div><div class="scan"></div>`,
};

/* ---------- C: PROGRAMME. Light, editorial, big numerals. Stands out in a dark feed. ---------- */
const C = {
  css: `
  body{background:#f3efe6;color:#0d1128}
  .top{position:absolute;left:0;right:0;top:0;height:120px;background:#0d1128;display:flex;align-items:center;justify-content:space-between;padding:0 52px}
  .top img{height:78px;border-radius:16px}.top .ser{font-family:Anton;font-size:52px;letter-spacing:.05em;color:#fff;white-space:nowrap}.top .ser em{font-style:normal;color:#6EE84E}
  .top .dt{font-weight:900;font-size:22px;letter-spacing:.14em;color:#8e9bb1;text-align:right;line-height:1.35}
  .main{position:absolute;left:56px;right:56px;top:160px;bottom:130px}
  .foot{position:absolute;left:0;right:0;bottom:0;height:96px;background:#0d1128;display:flex;align-items:center;justify-content:space-between;padding:0 56px}
  .foot .u{font-weight:900;font-size:30px;letter-spacing:.2em;color:#6EE84E}
  .rule{height:8px;background:#0d1128;border-radius:4px}
  `,
  daily: (d) => `<div class="top"><img src="${IMG('icon.png')}"><div class="ser">${d.series.replace('THE ', '')}</div><div class="dt">${d.game}<br>${d.date}</div></div>
  <div class="main">
    <div style="display:flex;align-items:flex-end;gap:30px"><div class="anton" style="font-size:380px;line-height:.82;color:#0d1128">${d.letter}</div>
      <div style="padding-bottom:18px"><div style="font-weight:900;font-size:26px;letter-spacing:.2em;color:#6b6a62">TODAY'S LETTER</div><div class="anton" style="font-size:96px;line-height:1.05">${d.clock} ON THE CLOCK</div><div style="height:12px;width:150px;background:#2fbf4f;border-radius:6px;margin-top:10px"></div></div></div>
    <div class="rule" style="margin:28px 0 6px"></div>
    ${d.cats.map(([c, n], i) => `<div style="display:flex;align-items:center;gap:22px;padding:9px 0;border-bottom:2px solid #d8d2c2"><span class="anton" style="font-size:42px;color:#2fbf4f;width:46px">${i + 1}</span><span style="flex:1;font-weight:800;font-size:31px;line-height:1.12">${c}</span><span style="font-weight:900;font-size:18px;letter-spacing:.14em;color:#fff;background:${n == 3 ? '#e04848' : n == 2 ? '#0d1128' : '#2fbf4f'};padding:7px 12px;border-radius:8px">${diff(n)}</span></div>`).join('')}</div>
  <div class="foot"><div class="stripes"><i></i><i></i><i></i></div><div class="u">RUNTHE.GG</div></div>`,
  beat: (d) => `<div class="top"><img src="${IMG('icon.png')}"><div class="ser">${d.series}</div><div class="dt">${d.game}<br>${d.date}</div></div>
  <div class="main">
    <div style="font-weight:900;font-size:28px;letter-spacing:.2em;color:#6b6a62">FINAL RECORD</div>
    <div class="anton" style="font-size:400px;line-height:.9;color:#0d1128;margin-top:6px">${d.record}</div>
    <div style="display:inline-block;background:#e04848;color:#fff;font-weight:900;font-size:34px;letter-spacing:.16em;padding:12px 26px;border-radius:10px;margin-top:6px">${d.verdict}</div>
    <div class="rule" style="margin:30px 0 8px"></div>
    <div style="display:flex">${[['TEAM OVERALL', d.overall], ['SPENT', d.spent], ['NEEDED', d.need + ' WINS']].map(([k, v], i) => `<div style="flex:1;padding:12px 0 12px ${i ? 26 : 0}px;${i ? 'border-left:2px solid #d8d2c2' : ''}"><div style="font-weight:900;font-size:20px;letter-spacing:.16em;color:#6b6a62">${k}</div><div class="anton" style="font-size:78px;line-height:1.1">${v}</div></div>`).join('')}</div>
    <div class="rule" style="margin:8px 0 14px;height:3px;background:#d8d2c2"></div>
    <div style="font-weight:800;font-size:26px;line-height:1.5;color:#3b3a34">${d.lineup.map(([p, n, t]) => `<b style="color:#2fbf4f">${p}</b> ${n}`).join(' &nbsp;·&nbsp; ')}</div>
    <div class="anton" style="font-size:84px;color:#0d1128;margin-top:14px">GET 13.</div></div>
  <div class="foot"><div class="stripes"><i></i><i></i><i></i></div><div class="u">RUNTHE.GG</div></div>`,
};

const DIRS = { a_broadcast: A, b_arcade: B, c_programme: C };
const browser = await pw.chromium.launch({ ...(fs.existsSync(process.env.PS_CHROME || '') ? { executablePath: process.env.PS_CHROME } : {}) });
const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
for (const [name, D] of Object.entries(DIRS)) for (const [fmt, data] of [['daily', DAILY], ['beat', BEAT]]) {
  const html = `<!doctype html><meta charset=utf-8>${FONTS}<style>${BASE}${D.css}</style>${D[fmt](data)}`;
  const f = path.join(OUT, `${name}-${fmt}.html`); fs.writeFileSync(f, html);
  await page.goto('file://' + f, { waitUntil: 'networkidle' }); await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(OUT, `${name}-${fmt}.png`) });
  console.log('wrote', `${name}-${fmt}.png`);
}
await browser.close();
for (const f of fs.readdirSync(OUT)) if (f.endsWith('.html')) fs.unlinkSync(path.join(OUT, f));
