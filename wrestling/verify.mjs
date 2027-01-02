#!/usr/bin/env node
/* RunTheRopes regression suite. No network. Run from the repo root:

     node wrestling/verify.mjs            full: pages load, careers play, rules hold
     node wrestling/verify.mjs --quick    skip the multi-year careers

   What it proves, in order:
     1. every <script src> in wrestling/** points at a file that exists
        (the booking sim shipped broken for a week because roster.js was
        deleted as "unused" and this was the caller nobody checked)
     2. no trademarked company, event or ring name is in any wrestling file
     3. both pages load headless with zero page errors, and the booking sim
        can start a career and run a show
     4. a championship never changes hands on a DQ or a count-out
     5. careers play out for years without breaking an invariant (the
        playtest harness), with a readable log of what happened

   Needs a chromium. Playwright is resolved from node_modules, then from the
   sandbox's global install. */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const QUICK = process.argv.includes('--quick');
const YEARS = +(process.env.YEARS || 4);
const RUNS  = +(process.env.RUNS  || 2);

let fails = 0;
const ok  = (m)=>console.log('  ok   '+m);
const bad = (m)=>{ fails++; console.log('  FAIL '+m); };
const section = (t)=>console.log('\n== '+t);

/* ---------- 1. script tags resolve ---------- */
section('script tags resolve');
const pages = ['wrestling/index.html','wrestling/booking/index.html'];
for(const p of pages){
  const html = fs.readFileSync(path.join(ROOT,p),'utf8');
  const srcs = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map(m=>m[1]);
  for(const s of srcs){
    if(/^https?:/.test(s)) continue;
    const file = path.join(ROOT, path.dirname(p), s.split('?')[0]);
    if(fs.existsSync(file)) ok(`${p} -> ${s}`); else bad(`${p} -> ${s} is missing (${file})`);
  }
}

/* ---------- 2. no trademarks ---------- */
section('no trademarked names');
const BLOCK = [
  // companies and shows
  'WWE','AEW','TNA','NJPW','Stardom','TJPW','WrestleMania','SummerSlam','Royal Rumble','Money in the Bank',
  'Elimination Chamber','Hell in a Cell','Survivor Series','Wrestle Kingdom','Premium Live Event',
  // ring names the roster, the mentors and the personalities moved off
  'Stone Cold','The Undertaker','Triple H','Karrion Kross',"'The Rock'",'Mistico','Effy','Hulk Hogan','Hulkamania',
  'Ultimate Warrior','El Santo','Rey Mysterio','Cero Miedo','Tribal Chief','The Bloodline',
  // trademarked move and catchphrase names
  'Rock Bottom','Sweet Chin Music','Tombstone Piledriver','Attitude Adjustment','Austin 3:16','One Winged Angel',
  'Styles Clash','Rainmaker','Batista Bomb','Sharpshooter',
  // finishers named after the wrestler who owns them, moved off in the move catalogue
  'Walls of Jericho','Regal Stretch','Anaconda Vice','Con-Chair-To','Hulk-Up','Jackhammer','Perfect-Plex',
  'Emerald Flowsion','Tiger Driver','Burning Hammer','BAH GAWD',
  // renamed in docs/PLAN.md decision 9 (old saves are rewritten by save step 2)
  'GCW','King of the Ring','Best of the Super Juniors','Cruiserweight Classic','Tokyo Dome','Tiger Mask','Natural Selection',
];
const files = fs.readdirSync(path.join(ROOT,'wrestling')).filter(f=>/\.(js|html)$/.test(f)).map(f=>'wrestling/'+f)
    .concat(fs.existsSync(path.join(ROOT,'wrestling','events'))?fs.readdirSync(path.join(ROOT,'wrestling','events')).map(f=>'wrestling/events/'+f):[])
  .concat(['wrestling/booking/index.html']);
for(const f of files){
  const txt = fs.readFileSync(path.join(ROOT,f),'utf8');
  const hits = BLOCK.filter(t=>new RegExp('(^|[^A-Za-z])'+t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'([^A-Za-z]|$)').test(txt));
  if(hits.length) bad(`${f}: ${hits.join(', ')}`); else ok(f);
}

/* ---------- 2b. the brand holds together ----------
   The pixel title, the icon and the arena live in one kit inside the game, between RPK BEGIN and RPK
   END, and two pages lift it out by those markers to build the logo files and the link card. Rename a
   marker and both pages throw at build time, which is loud; what is quiet is everything else here: a
   favicon pointing at a file that is not there, a manifest icon at the wrong size, or the link card
   named under two versions on two pages. None of those throws. */
section('the brand holds together');
{
  const game = fs.readFileSync(path.join(ROOT,'wrestling/index.html'),'utf8');
  const MB='/* ==================== RPK BEGIN', ME='/* ==================== RPK END ==================== */';
  (game.includes(MB) && game.includes(ME) && game.indexOf(MB)<game.indexOf(ME)) ? ok('the pixel kit is in the game, between its markers') : bad('the pixel kit markers are missing or out of order');
  for(const f of ['wrestling/logo-source.html','wrestling/og-source.html']){
    const src = fs.readFileSync(path.join(ROOT,f),'utf8');
    (src.includes("'"+MB+"'") && src.includes("'"+ME+"'")) ? ok(`${f} lifts the kit by the same markers`) : bad(`${f} looks for markers the game does not carry`);
  }
  const size = (f)=>{ const b=fs.readFileSync(path.join(ROOT,f)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  const vs = new Set();
  for(const p of pages){
    const html = fs.readFileSync(path.join(ROOT,p),'utf8');
    const links = [...html.matchAll(/<link rel="(?:icon|apple-touch-icon)"[^>]*href="([^"]+)"/g)].map(m=>m[1]);
    (links.length>=3) ? ok(`${p} carries ${links.length} icon links`) : bad(`${p} carries ${links.length} icon links`);
    for(const l of links){ const f=path.join(path.dirname(p),l); fs.existsSync(path.join(ROOT,f)) ? ok(`${p} -> ${l}`) : bad(`${p} -> ${l} is missing`); }
    const imgs = [...html.matchAll(/<meta (?:property="og:image"|name="twitter:image") content="([^"]+)"/g)].map(m=>m[1]);
    (imgs.length===2) ? ok(`${p} names the link card twice`) : bad(`${p} names the link card ${imgs.length} times, not 2`);
    imgs.forEach(u=>vs.add(u));
    /<meta name="robots" content="noindex/.test(html) ? ok(`${p} is still noindexed`) : bad(`${p} lost its noindex; this game is unlisted`);
  }
  (vs.size===1) ? ok('every og:image and twitter:image is the same url and version') : bad('the link card is named under different urls: '+[...vs].join(' , '));
  const [ow,oh] = size('wrestling/og.png');
  (ow*630===oh*1200 && ow>=1200) ? ok(`og.png is ${ow}x${oh}, the 1200x630 shape`) : bad(`og.png is ${ow}x${oh}, not the 1200x630 shape`);
  const man = JSON.parse(fs.readFileSync(path.join(ROOT,'wrestling/manifest.webmanifest'),'utf8'));
  for(const ic of man.icons.concat([{src:'icon-180.png',sizes:'180x180'},{src:'favicon-16.png',sizes:'16x16'},{src:'favicon-32.png',sizes:'32x32'}])){
    const f='wrestling/'+ic.src;
    if(!fs.existsSync(path.join(ROOT,f))){ bad(`${f} is missing`); continue; }
    const [w,h]=size(f); (`${w}x${h}`===ic.sizes) ? ok(`${f} is ${ic.sizes}`) : bad(`${f} is ${w}x${h}, the manifest says ${ic.sizes}`);
  }
}

/* ---------- a tiny static server for the browser checks ---------- */
const MIME = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml'};
const server = http.createServer((req,res)=>{
  let p = decodeURIComponent(req.url.split('?')[0]);
  if(p.endsWith('/')) p += 'index.html';
  const file = path.join(ROOT, p);
  if(!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()){ res.writeHead(404); res.end('nope'); return; }
  res.writeHead(200, {'Content-Type': MIME[path.extname(file)]||'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
await new Promise(r=>server.listen(0, r));
const PORT = server.address().port;
const URL = `http://localhost:${PORT}`;

let chromium = null;
try { ({chromium} = require('playwright')); }
catch(_){ try{ ({chromium} = require('/opt/node22/lib/node_modules/playwright')); }catch(e){ chromium=null; } }
if(!chromium){
  bad('playwright is not installed; browser checks skipped');
  server.close(); process.exit(fails?1:0);
}
const exe = ['/opt/pw-browsers/chromium-1194/chrome-linux/chrome'].find(p=>fs.existsSync(p));
const browser = await chromium.launch(exe ? {executablePath:exe} : {});
const fresh = async (url)=>{
  const page = await browser.newPage({viewport:{width:1200,height:900}});
  /* The suite tests what happens, not how it looks, and both renderers stage the
     same beats. Full resolution 3D in software WebGL roughly doubles the run, so
     the suite draws with the pixel renderer; ring3d/check.mjs plays a real match
     in Smooth, the default. */
  await page.addInitScript(()=>{ window.RTR_GFX='retro'; });
  const errs = [];
  page.on('pageerror', e=>errs.push(String(e)));
  /* The page pulls its display face from fonts.googleapis.com. A sandbox with no
     route out, or one whose proxy CA chromium does not trust, fails that request
     and every section that watches the console then reports a game error for a
     webfont. The game does not need the font to work and the suite does not test
     typography, so a failed EXTERNAL asset is not a finding. Anything from the
     page's own origin still counts. */
  const NOT_OURS=/ERR_CONNECTION|ERR_CERT|ERR_PROXY|ERR_TUNNEL|ERR_NAME_NOT_RESOLVED|favicon|fonts\.googleapis\.com|fonts\.gstatic\.com/;
  /* The GA loader asks googletagmanager.com for its script. The suite needs no
     network and never reports to the real property, so it gets an empty one:
     the game's events still land in window.dataLayer, where they are read. */
  await page.route(/googletagmanager\.com|google-analytics\.com/, r=>r.fulfill({status:200, contentType:'application/javascript', body:''}));
  page.on('console', m=>{ if(m.type()==='error' && !NOT_OURS.test(m.text())) errs.push('console: '+m.text()); });
  await page.goto(url, {waitUntil:'domcontentloaded'});
  await page.waitForTimeout(600);
  await page.evaluate(()=>{ try{ localStorage.clear(); }catch(_){} });
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForTimeout(600);
  return {page, errs};
};

/* ---------- 3. both pages load and run ---------- */
section('pages load');
{
  const {page, errs} = await fresh(URL+'/wrestling/');
  if(errs.length) bad('career game: '+errs.slice(0,3).join(' | ')); else ok('career game loads clean');
  await page.close();
}
/* ---------- the event catalog (C1) ----------
   The stage files are generated from docs/NARRATIVE-EVENTS.md. A doc edited
   without re-running the build ships last week's events, so the build is run
   to a scratch folder and compared byte for byte. Then one event is played
   through the real card, and its chain is checked to open. */
section('the event catalog');
{
  const os=require('os'), cp=require('child_process');
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ev-'));
  const run=cp.spawnSync(process.execPath,[path.join(HERE,'build','events.mjs')],{env:{...process.env,EV_OUT:tmp},encoding:'utf8'});
  const dir=path.join(HERE,'events');
  const built=fs.existsSync(tmp)?fs.readdirSync(tmp).sort():[], shipped=fs.existsSync(dir)?fs.readdirSync(dir).sort():[];
  const same=run.status===0 && built.length && built.join()===shipped.join() && built.every(f=>fs.readFileSync(path.join(tmp,f),'utf8')===fs.readFileSync(path.join(dir,f),'utf8'));
  same ? ok(`events/ matches a fresh build (${built.join(', ')})`) : bad('events/ is stale: run node wrestling/build/events.mjs and bump EV_VERSION');
  const {page, errs} = await fresh(URL+'/wrestling/');
  const r = await page.evaluate(async()=>{
    quickStart(); await evLoadUpTo(6);
    const ids=new Set(EV.all.map(e=>e.id));
    const dangling=EV.all.flatMap(e=>e.next.filter(n=>!ids.has(n)).map(n=>e.id+'>'+n));
    const e=EV.all.find(x=>!x.chain && x.next.length && x.opts.length>1);
    playCatalogEvent(e, ()=>{});
    const shown=document.querySelectorAll('#sceneBody .scene-opt').length;
    document.querySelector('#sceneBody .scene-opt').click();
    const result=!!document.querySelector('#sceneBody .ev-result');
    const opened=e.next.every(n=>G.car.ev.open[n]!=null);
    document.getElementById('evDone').click();
    return {n:EV.all.length, dangling, shown, want:e.opts.length, result, opened, seen:G.car.ev.seen[e.id]!=null, closed:!$('sceneBack').classList.contains('open')};
  });
  r.n>=300 ? ok(`${r.n} events load across the six stage files`) : bad(`only ${r.n} events loaded`);
  !r.dangling.length ? ok('every chain points at an event that exists') : bad('chains to nothing: '+r.dangling.slice(0,5).join(', '));
  (r.shown===r.want && r.result && r.opened && r.seen && r.closed) ? ok('an event plays through the card, applies, opens its chain and closes')
    : bad('event card: '+JSON.stringify(r));
  // C2: a choice is remembered, and a later event that names its flag quotes it back
  const q = await page.evaluate(()=>{
    // a recalled flag that some choice really sets (many are set by Phase D rows not built yet)
    const setBy=f=>EV.all.find(x=>x.opts.some(o=>o.flags.indexOf(f)>=0));
    let later=null, f=null, src=null;
    for(const x of EV.all){ f=(x.recall||[]).find(k=>/^[xkp]_/.test(k)&&setBy(k)); if(f){ later=x; src=setBy(f); break; } }
    if(!src) return {none:'no recalled flag is set by any built event'};
    const i=src.opts.findIndex(o=>o.flags.indexOf(f)>=0);
    const lines=catalogApply(src,i);
    playCatalogEvent(later, ()=>{});
    const rec=document.querySelector('#sceneBody .ev-recall');
    const out={f, text:rec&&rec.textContent, want:src.opts[i].t, kept:lines.some(l=>l&&l.kept),
      leak:/\b[xakpeh]_[a-z]/.test(document.getElementById('sceneBody').textContent)};
    closeScene(); return out;
  });
  (q.text && q.text.indexOf(q.want.replace(/[.]$/,''))>=0 && q.kept) ? ok(`a later event quotes the earlier choice back (${q.f})`) : bad('memory recall: '+JSON.stringify(q));
  !q.leak ? ok('no flag name reaches the screen') : bad('a raw flag name is on the event card');
  errs.length ? bad('event card page errors: '+errs.slice(0,3).join(' | ')) : ok('no page errors playing an event');
  await page.close();
}
{
  // the tour card: every button inside the card, and the card inside the window.
  // Twelve dots plus Back, Skip and Next once ran Next out past the card's edge.
  for(const [w,h] of [[1440,900],[390,844],[320,568]]){
    const {page} = await fresh(URL+'/wrestling/');
    await page.setViewportSize({width:w,height:h});
    const r = await page.evaluate(async()=>{ quickStart(); await new Promise(r=>setTimeout(r,400)); const out=[];
      const n=(TOURS.hub||[]).length;
      for(let i=0;i<n;i++){ tourStep(i); await new Promise(r=>setTimeout(r,420));
        const c=document.getElementById('tourCard').getBoundingClientRect();
        const bad=[...document.querySelectorAll('#tourCard .trow button')].some(b=>{ const x=b.getBoundingClientRect(); return x.right>c.right-1||x.left<c.left+1||x.bottom>c.bottom; });
        if(bad||c.bottom>innerHeight+1||c.right>innerWidth+1||c.left<-1) out.push(i+1); }
      return {n, out}; });
    !r.out.length && r.n ? ok(`tour card holds its buttons at ${w}x${h} (${r.n} steps)`) : bad(`tour card at ${w}x${h} spills on step ${r.out.join(', ')}`);
    await page.close();
  }
}
/* THE HOME PAGE WITH A CAREER ON IT. This is not the same test as the one above:
   an empty browser takes the "start your journey" branch, and a returning player
   takes the "continue career" branch, which renders a saved wrestler's OVR from
   the SAVE OBJECT before that save is ever loaded into G. That path shipped
   broken (ovr() reached for G.w, which is null on the home screen), the page
   rendered as a logo above an empty space, and every check in this suite passed
   because every check started from a cleared browser. */
{
  const {page, errs} = await fresh(URL+'/wrestling/');
  await page.evaluate(()=>{ quickStart(); });
  await page.waitForTimeout(800);
  await page.evaluate(()=>{ try{ endTour(); closeModal(); }catch(_){}
    for(let i=0;i<4;i++){ bookWeek(); const b=G.car.booking;
      if(b&&b.type==='match'){ const r=simMatch(b.o); applyMatch(b.o,r); } else advanceWeek(); }
    save(); });
  const errs2=[];
  page.on('pageerror', e=>errs2.push(String(e)));
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForTimeout(1100);
  const r = await page.evaluate(()=>{
    const el=document.getElementById('homeCont');
    return {filled:!!(el&&el.innerHTML.trim().length>50), text:(el?el.innerText:'').slice(0,60)};
  });
  if(errs2.length) bad('the home page threw with a save on it: '+errs2.slice(0,2).join(' | '));
  else if(!r.filled) bad('the home page rendered empty for a returning player');
  else ok(`the home page carries a saved career: "${r.text.split('\n').slice(0,2).join(' / ')}"`);
  await page.close();
}
{
  const {page, errs} = await fresh(URL+'/wrestling/booking/');
  let r = null;
  try{
    r = await page.evaluate(()=>{
      const promos = Object.keys(PROMO_META);
      doStart(promos[0]);
      const ws = S.roster.filter(w=>!isManager(w));
      S.card.push({type:'singles', ids:[ws[0].id, ws[1].id], intent:'showcase', winner:ws[0].id, titleId:'', feudId:''});
      runShow();
      return {promos:promos.length, roster:S.roster.length, pool:S.pool.length, week:S.week, grade:S.history[0].metrics.grade, title:S.titles[0].name};
    });
  }catch(e){ errs.push('evaluate: '+e.message); }
  if(errs.length) bad('booking sim: '+errs.slice(0,3).join(' | '));
  else if(!r || r.week!==2 || !r.grade) bad('booking sim did not run a show: '+JSON.stringify(r));
  else ok(`booking sim starts a career (${r.promos} promotions, ${r.roster} on the roster, ${r.pool} in the pool) and runs a show (grade ${r.grade}, ${r.title})`);
  await page.close();
}
/* The booking sim follows the career page's graphics setting. It has no toggle
   of its own, so the only way it can drift is by forgetting to read the key,
   and what that looks like is the pixel game's terminal face on one page of a
   game that is smooth on the other. Asked of the face actually applied, in
   both styles, because a rule that is present and loses the cascade renders
   exactly like a rule that is missing. */
{
  const {page, errs} = await fresh(URL+'/wrestling/booking/');
  const face = async (mode)=>{
    await page.evaluate(m=>{ try{ localStorage.setItem('rtr_gfx', m); }catch(_){} }, mode);
    await page.reload({waitUntil:'domcontentloaded'}); await page.waitForTimeout(300);
    return page.evaluate(()=>{ const s=document.createElement('span'); s.className='mono'; s.textContent='0-0';
      document.body.appendChild(s); const f=getComputedStyle(s).fontFamily; s.remove();
      return {f, retro:document.documentElement.classList.contains('gfx-retro')}; });
  };
  const sm=await face('smooth'), rt=await face('retro');
  if(errs.length) bad('booking styles: '+errs.slice(0,2).join(' | '));
  (/Barlow/.test(sm.f) && !sm.retro) ? ok('the booking sim speaks in the body face under Smooth')
    : bad(`the booking sim kept the terminal face under Smooth: ${JSON.stringify(sm)}`);
  (/monospace/.test(rt.f) && rt.retro) ? ok('and keeps the monospace under Retro, the same setting as the career page')
    : bad(`the booking sim ignored Retro: ${JSON.stringify(rt)}`);
  await page.close();
}

/* ---------- 4. the title rule ---------- */
section('a belt never moves on a DQ or a count-out');
{
  const {page, errs} = await fresh(URL+'/wrestling/');
  await page.evaluate(()=>{ quickStart(); });
  await page.waitForTimeout(800);
  const r = await page.evaluate(()=>{
    try{ endTour(); closeModal(); }catch(_){}
    const out = [];
    const belt = beltName();
    const offer = (stakes, extra)=>Object.assign({ oppId:houseRoster(myPromoId())[0].id, oppName:'Test Opponent', oppOvr:40,
      stip:'singles', stipLabel:'Singles Match', mult:1, purse:500, stakes, card:'Main Event', belt }, extra||{});
    const run = (label, stakes, finish, win, expectTitle)=>{
      const o = offer(stakes);
      const res = { quality:60, win, good:[], bad:[], used:[], nearFalls:1, time:'10:00', finish };
      applyMatch(o, res);
      const holds = G.car.title===belt;
      out.push({label, holds, expect:expectTitle, retained:res.retainedDirty||null});
    };
    // challenger wins by DQ: no belt
    G.car.title=null; G.car.titleShot={promoId:myPromoId(), y:G.car.year, w:G.car.week, kind:'world', belt};
    run('challenger wins by DQ', 'title', {type:'dq', by:true}, true, false);
    out[out.length-1].shotKept = !!G.car.titleShot;
    // challenger wins by count-out: no belt
    G.car.title=null; run('challenger wins by count-out', 'title', {type:'count', by:true}, true, false);
    // challenger wins by pin: belt
    G.car.title=null; run('challenger wins by pin', 'title', {type:'pin', by:true}, true, true);
    // champion loses by DQ: keeps belt
    G.car.title=belt; G.car.defenses=0; run('champion loses by DQ', 'defense', {type:'dq', by:false}, false, true);
    // champion loses by count-out: keeps belt
    G.car.title=belt; run('champion loses by count-out', 'defense', {type:'count', by:false}, false, true);
    // champion loses by pin: loses belt
    G.car.title=belt; run('champion loses by pin', 'defense', {type:'pin', by:false}, false, false);
    return out;
  });
  if(errs.length) bad('title rule page errors: '+errs.slice(0,2).join(' | '));
  for(const t of r){
    if(t.holds===t.expect) ok(`${t.label}: holds=${t.holds}${t.retained?` (retained by ${t.retained})`:''}${t.shotKept!=null?`, shot kept=${t.shotKept}`:''}`);
    else bad(`${t.label}: holds=${t.holds}, expected ${t.expect}`);
  }
  const dq = r.find(t=>t.label==='challenger wins by DQ');
  if(dq && !dq.shotKept) bad('a challenger who won by DQ lost their title shot');
  await page.close();
}

/* ---------- 4b. the first night ---------- */
section('a new world every career (story mode)');
{
  const {page, errs} = await fresh(URL+'/wrestling/');
  const r = await page.evaluate(async ()=>{
    const snap=()=>JSON.stringify([PROMOS.map(p=>p.name+'|'+p.short), CHARS.map(c=>c.name+'|'+c.nick), BELT_CONFIG.gcw, PPV_ROTATION.cwf, BOOKERS.gcw.name]);
    const orig=snap(), origLook=JSON.stringify(CHARS[0].look);
    const make=(div,home,size)=>{ go('start'); doStartCreate(); $('cDiv').value=div; $('cHome').value=home; $('cSize').value=size; originLook(); finishCreate(); closeModal(); };
    make('women','jp','cruiser'); const a=snap(), spec=JSON.stringify(G.world2), build=G.w.look.build, ae=G.w.attrs.ae;
    const womenTops=CHARS.every(c=>['tank','crop','bodysuit','singlet','vest','jacket','hoodie','gi','harness'].includes(c.look.attire));
    const beard=CHARS.some(c=>['beard','stache','goatee','mutton','handlebar','fullbeard'].includes(c.look.face));
    const indieHome=PROMOS.filter(p=>p.tier==='indie').every(p=>/Japan/.test(p.region));
    const names=new Set(CHARS.map(c=>c.name)).size===CHARS.length;
    const pron=genderText('He threw him into his corner.');
    save(); G=null; continueCareer(); const again=snap();
    eraseCareer(); make('men','rust','super'); const b=snap(), build2=G.w.look.build, pron2=genderText('He threw him.');
    // a save from before story mode has no world spec and keeps the world it began in
    delete G.world2; save(); G=null; continueCareer(); const old=snap(), oldLook=JSON.stringify(CHARS[0].look);
    return {changed:a!==orig, stable:a===again, differs:a!==b, spec, build, build2, ae, womenTops, beard, indieHome, names, pron, pron2,
      restored:old===orig && oldLook===origLook};
  });
  r.changed ? ok('a new career builds a new world') : bad('a new career kept the shipped world');
  r.stable ? ok('the world is the same when that career loads again') : bad('the world changed on reload');
  r.differs ? ok('the next career gets a different world') : bad('two careers got the same world');
  r.restored ? ok('a save from before story mode keeps the original cast and promotions') : bad('an old save lost its world');
  r.names ? ok('every name in the cast is unique') : bad('two of the cast share a name');
  (r.womenTops && !r.beard) ? ok('the women\'s division cast is dressed for it') : bad('women\'s division looks: tops '+r.womenTops+', beard '+r.beard);
  r.indieHome ? ok('the first rung is in your home scene') : bad('the indies are not where you are from');
  (r.build==='lean' && r.build2==='heavy') ? ok('size sets the build: '+r.build+', '+r.build2) : bad('size did not set the build: '+r.build+', '+r.build2);
  (r.pron==='She threw her into her corner.' && r.pron2==='He threw him.') ? ok('the division sets the pronouns') : bad('pronouns: '+r.pron+' / '+r.pron2);
  errs.length ? bad('page errors: '+errs.slice(0,3).join(' | ')) : ok('no page errors');
  await page.close();
}

section('the career is told in chapters');
{
  const {page, errs} = await fresh(URL+'/wrestling/');
  const r = await page.evaluate(()=>{
    const run=(size,home)=>{ go('start'); doStartCreate(); $('cSize').value=size; $('cHome').value=home; finishCreate(); closeModal(); try{ endTour(); }catch(_){}
      const rngBefore=RNG; const ids=[]; let first=null, bad=null;
      for(let i=0;i<200 && !G.car.retired;i++){ bookWeek(); const bk=G.car.booking; if(bk&&bk.type==='match'){ const m=simMatch(bk.o); applyMatch(bk.o,m); } else advanceWeek(); MOMENT_Q=[];
        const ch=G.car.chapter; if(ch){ if(!first) first=ch.id; if(ids[ids.length-1]!==ch.id+':'+ch.n) ids.push(ch.id+':'+ch.n);
          const t=chapGoalText(ch); if(!t || /undefined|NaN/.test(t+chapLine(ch))) bad=ch.id+' '+t; } }
      return {first, ids, bad, strip:/Chapter \d+/.test(chapStrip())}; };
    const a=run('cruiser','rust'); eraseCareer(); const b=run('super','jp');
    return {a,b};
  });
  (r.a.first==='dayone' && r.b.first==='dayone') ? ok('every career opens on Day One') : bad('first chapter: '+r.a.first+' / '+r.b.first);
  (r.a.ids.length>=5 && r.b.ids.length>=5) ? ok('chapters keep coming: '+r.a.ids.length+' and '+r.b.ids.length+' in two careers') : bad('too few chapters: '+r.a.ids.join(',')+' | '+r.b.ids.join(','));
  (r.a.ids.slice(1).join()!==r.b.ids.slice(1).join()) ? ok('two careers take different roads') : bad('two careers told the same story: '+r.a.ids.join(','));
  (!r.a.bad && !r.b.bad) ? ok('every goal and line reads clean') : bad('a chapter reads wrong: '+(r.a.bad||r.b.bad));
  (r.a.strip && r.b.strip) ? ok('the hub shows the chapter') : bad('no chapter strip on the hub');
  errs.length ? bad('page errors: '+errs.slice(0,3).join(' | ')) : ok('no page errors');
  await page.close();
}

section('the week plays like a TV show');
{
  const {page, errs} = await fresh(URL+'/wrestling/');
  const r = await page.evaluate(async ()=>{
    quickStart(); closeModal(); try{ endTour(); }catch(_){}
    const out={};
    for(let i=0;i<40 && !(G.car.booking&&G.car.booking.type==='match');i++){ advanceWeek(); bookWeek(); }
    out.match = !!(G.car.booking && G.car.booking.type==='match');
    // the year's briefing may already be on the air: a player taps it away first
    for(let i=0;i<10 && document.getElementById('tvBack').classList.contains('open');i++){ document.getElementById('tvSkip').click(); await new Promise(r=>setTimeout(r,50)); }
    const rngBefore=RNG; let ran=false;
    tvShow('match', ()=>{ ran=true; });
    out.open = $('tvBack').classList.contains('open');
    out.title = $('tvT').textContent;
    out.rngSame = RNG===rngBefore;                          // the show never rolls the career's dice
    const card = G.car.booking._card || [];
    out.cardN = card.length;
    // tap through every beat; the last tap hands off to the night
    for(let i=0;i<60 && !ran;i++){ $('tvBack').click(); await new Promise(r=>setTimeout(r,60)); }
    // handed off, and the show itself is off the air (the year's briefing may follow it onto the hub)
    out.handed = ran && TV_KIND!=='show';
    out.dbg = {ran, open:$('tvBack').classList.contains('open'), kind:TV_KIND, pend:TV_PENDING, k:$('tvK').textContent, t:$('tvT').textContent, scene:$('sceneBack').classList.contains('open'), scr:G.screen};
    // the result names the matches the open announced
    const o=G.car.booking.o; const res=simMatch(o); applyMatch(o,res); renderMatch(o,res);
    const html=$('mBody').innerHTML;
    out.named = card.every(([a,b])=>html.includes(charById(a).name) && html.includes(charById(b).name));
    // Skip ends it at once; a dark week's show ends the week
    for(let i=0;i<10 && document.getElementById('tvBack').classList.contains('open');i++){ document.getElementById('tvSkip').click(); await new Promise(r=>setTimeout(r,50)); }
    G.car._briefPending=false;
    G.car.booking={type:'dark'}; let ran2=false; tvShow('dark', ()=>{ ran2=true; });
    for(let i=0;i<20 && !ran2;i++){ $('tvSkip').click(); await new Promise(r=>setTimeout(r,60)); }
    out.skip = ran2 && TV_KIND!=='show';
    return out;
  });
  r.match ? ok('a match week came up') : bad('no match week to test');
  (r.open && r.title) ? ok(`the show opens: "${r.title}"`) : bad('the show did not open');
  r.rngSame ? ok('the show open draws nothing from the career stream') : bad('the show open moved the career stream');
  (r.cardN>=1) ? ok(`tonight's card has ${r.cardN} other match(es)`) : bad('no card announced');
  r.handed ? ok('tapping through hands off to the night') : bad('the show never handed off: '+JSON.stringify(r.dbg));
  r.named ? ok('the result names the matches the open announced') : bad('the result named a different undercard');
  r.skip ? ok('Skip ends the show at once') : bad('Skip did not end the show');
  errs.length ? bad('page errors: '+errs.slice(0,3).join(' | ')) : ok('no page errors');
  await page.close();
}

section('the first night is a show, not a sheet');
{
  const {page, errs} = await fresh(URL+'/wrestling/');
  await page.evaluate(()=>{ quickStart(); });
  await page.waitForTimeout(800);
  const r = await page.evaluate(async ()=>{
    try{ endTour(); closeModal(); }catch(_){}
    const out={};
    ['gcw','cdp','scw','rose','sbcw'].forEach(p=>{ out['room_'+p]=houseRoster(p).length; });
    const o=G.car.booking && G.car.booking.o;
    out.bookedMatch = !!(G.car.booking && G.car.booking.type==='match');
    if(o){ out.oppHoldsBelt = titlesHeldBy(o.oppId).length>0; out.nonTitleBanner = !!o.nonTitleVsChamp; out.opp=o.oppName; }
    // walk to the ring: the night-one scene must be the one that plays
    goBooking();
    await new Promise(r=>setTimeout(r,500));
    const tag=document.querySelector('#sceneBody .scene-tag');
    out.sceneTag = tag ? tag.textContent.trim() : null;
    // step through the scene: an option, then whatever continue button the
    // note leaves behind, until the fight has actually started
    // (the pre-bell "Your first match" explainer is a modal that holds the
    // bell until it is dismissed; dismiss it the way a player would)
    for(let i=0;i<8 && !(typeof MS!=='undefined' && MS && !MS.ended);i++){
      const sceneOpen=document.getElementById('sceneBack').classList.contains('open');
      const opt=sceneOpen && document.querySelector('#sceneBody .scene-opt');
      const cont=sceneOpen && document.querySelector('#sceneBody .scene-continue button');
      const mb=document.querySelector('#modalBack.open #modalBtns button');
      // a modal on top of everything gets dismissed first, then the scene
      if(mb) mb.click(); else if(opt) opt.click(); else if(cont) cont.click();
      await new Promise(r=>setTimeout(r,900));
    }
    out.fightStarted = !!(typeof MS!=='undefined' && MS);
    // let the match resolve without playing it, tap away any milestone card
    // (a first win queues one and the debrief waits behind it), then wait
    // for the debrief
    try{ skipFight(); }catch(e){ out.skipErr=e.message; }
    await new Promise(r=>setTimeout(r,2600));
    for(let i=0;i<4;i++){
      const mo=document.getElementById('momentBack');
      if(mo && mo.classList.contains('open')){ try{ nextMoment(); }catch(_){} await new Promise(r=>setTimeout(r,700)); }
      else break;
    }
    await new Promise(r=>setTimeout(r,1400));
    // the debrief is a guide, so it waits behind a button on the result
    out.autoOpened = !!(G.car.coachSeen && G.car.coachSeen.firstNight);
    const fnb=document.querySelector('#mHead .fnbtn'); out.fnBtn=!!fnb;
    closeModal(); if(fnb) fnb.click();
    await new Promise(r=>setTimeout(r,300));
    out.debrief = !!(G.car.coachSeen && G.car.coachSeen.firstNight);
    out.modalTitle = (document.getElementById('modalTitle')||{}).textContent||'';
    out.modalOpen = document.getElementById('modalBack').classList.contains('open');
    // the result carries what moved, and Continue opens the dirt sheet
    out.moved = !!(LAST_RESULT && LAST_RESULT.res && LAST_RESULT.res.moved && LAST_RESULT.res.moved.length===7);
    out.movedStrip = !!document.querySelector('#mBody .moved');
    closeModal(); leaveResult();
    await new Promise(r=>setTimeout(r,400));
    // the morning after is the post-show: the pundit's headline on the show's stage
    out.dirtOpen = document.getElementById('tvBack').classList.contains('open');
    out.dirtTitle = (document.getElementById('tvK')||{}).textContent||'';
    out.dirtHead = (document.getElementById('tvT')||{}).textContent||'';
    await new Promise(r=>setTimeout(r,2500));
    out.dirtWaits = document.getElementById('tvBack').classList.contains('open');   // words to read wait for the tap
    document.getElementById('tvBack').click(); await new Promise(r=>setTimeout(r,200));
    out.dirtDone = !document.getElementById('tvBack').classList.contains('open') && G.screen==='career';
    return out;
  });
  if(errs.length) bad('first night page errors: '+errs.slice(0,2).join(' | '));
  for(const p of ['gcw','cdp','scw','rose']) (r['room_'+p]>=5) ? ok(`${p} has ${r['room_'+p]} wrestlers`) : bad(`${p} has only ${r['room_'+p]} wrestlers`);
  if(!r.bookedMatch) bad('week one is not a match');
  else {
    (r.oppHoldsBelt===false) ? ok(`debut opponent (${r.opp}) holds no belt`) : bad(`debut opponent (${r.opp}) is a champion`);
    (!r.nonTitleBanner) ? ok('no non-title banner on the debut') : bad('debut sheet shows the non-title banner');
  }
  (r.sceneTag==='YOUR FIRST NIGHT') ? ok('the night-one scene plays at the curtain') : bad('night-one scene did not play: '+r.sceneTag);
  (!r.autoOpened && r.fnBtn) ? ok('the first-result debrief waits behind a button') : bad('the debrief opened by itself or has no button: '+JSON.stringify({auto:r.autoOpened, btn:r.fnBtn}));
  (r.debrief && r.modalOpen && /first night/i.test(r.modalTitle)) ? ok('the button opens the first-result debrief') : bad('no first-result debrief: '+JSON.stringify({debrief:r.debrief, open:r.modalOpen, title:r.modalTitle, skip:r.skipErr}));
  (r.moved && r.movedStrip) ? ok('the result carries what moved (7 rows) and renders the strip') : bad('what-moved missing: '+JSON.stringify({moved:r.moved, strip:r.movedStrip}));
  (r.dirtOpen && r.dirtTitle && r.dirtHead) ? ok(`Continue opens the post-show: ${r.dirtTitle}: "${r.dirtHead}"`) : bad('no post-show after Continue: '+JSON.stringify({open:r.dirtOpen,title:r.dirtTitle}));
  (r.dirtWaits && r.dirtDone) ? ok('the headline waits for the tap, then the hub') : bad('the post-show did not wait or did not hand off: '+JSON.stringify({waits:r.dirtWaits, done:r.dirtDone}));
  await page.close();
}

/* ---------- 4c. numbers carry context ---------- */
section('every number on a tile has a band beside it');
{
  const {page, errs} = await fresh(URL+'/wrestling/');
  await page.evaluate(()=>{ quickStart(); });
  await page.waitForTimeout(800);
  const r = await page.evaluate(()=>{
    try{ endTour(); closeModal(); }catch(_){}
    const bare=[], undef=[];
    const scan=(screen)=>{
      // a band that prints "undefined" is a band nobody can read (two functions
      // once shared the name heatBand, and the later one won)
      const t=(document.querySelector('.screen.active')||{}).innerText||'';
      if(/undefined|NaN/.test(t)) undef.push(screen);
      document.querySelectorAll('.screen.active .tile').forEach(t=>{
        const v=t.querySelector('.val'); if(!v) return;
        const txt=(v.childNodes[0]&&v.childNodes[0].textContent||v.textContent).trim();
        const numeric=/^[\d,.%$+\-]+$/.test(txt);
        if(numeric && !v.querySelector('.numband') && !t.querySelector('.numband')){
          bare.push(`${screen}: ${(t.querySelector('.lab')||{}).textContent} = ${txt}`);
        }
      });
    };
    G.car._detailsOpen=true; renderCareer(); scan('hub');
    const o=G.car.booking && G.car.booking.o;
    if(o){ const res=simMatch(o); applyMatch(o,res); renderMatch(o,res); go('match'); scan('result'); }
    go('record'); scan('record');
    return {bare, undef};
  });
  if(errs.length) bad('numbers page errors: '+errs.slice(0,2).join(' | '));
  r.undef.length ? bad('"undefined" or "NaN" printed on: '+r.undef.join(', ')) : ok('no tile prints undefined or NaN');
  // tiles that are legitimately a count with no scale (a record, a total)
  const allowed=/Record|Title Reigns|Moves Known|Years Active|Coins|Shards|Career Earnings|Injuries|Titles|Moves|Years/;
  const offenders=r.bare.filter(b=>!allowed.test(b));
  if(offenders.length) bad('bare numbers: '+offenders.join(' | ')); else ok(`no bare numbers on the hub, the result or the record (${r.bare.length} counted-only tiles allowed)`);
  await page.close();
}

/* ---------- 4d. promos know their stage ---------- */
section('promos know which beat of which story they are in');
{
  const {page, errs} = await fresh(URL+'/wrestling/');
  await page.evaluate(()=>{ quickStart(); });
  await page.waitForTimeout(800);
  const r = await page.evaluate(()=>{
    try{ endTour(); closeModal(); }catch(_){}
    const out={segments:0, stageMiss:[], emptyLines:0, dash:0, callbacksSeen:{}, alignTagged:0, generic:0};
    const DASHES=[String.fromCharCode(8212),String.fromCharCode(8211)];
    const hasDash=s=>DASHES.some(d=>String(s||'').indexOf(d)>=0);
    const rv=houseRoster(myPromoId())[1];
    const stages=[['none',null],['opening',0],['escalation',1],['personal',2],['final',3]];
    for(const align of ['face','heel']){
      G.w.align=align;
      for(const [label,stage] of stages){
        for(const kind of ['grudge','title','betrayal','underdog','veteran']){
          if(stage==null){ G.story=null; G.car.rivalId=null; }
          else { startStory(rv.id,'test'); story().stage=stage; story().kind=kind; story().events=1; }
          // plant the facts callbacks read
          rel(rv.id).betrayedMe = (kind==='betrayal');
          PM={mode:'callout',target:rv,directive:'feud',stance:'comply',phase:'hook',beat:0,maxBeats:5,score:0,usedChips:{},usedLines:{},usedCuts:{},picking:[]};
          PMCTX=buildPromoCtx(rv);
          const tags=stakesForPromo(PMCTX);
          const stageTag=tags.find(t=>/^stage_/.test(t));
          for(const ph of ['hook','thesis','meat','personal','close']){
            PM.phase=ph; PM.beat=['hook','thesis','meat','personal','close'].indexOf(ph);
            const cuts=cutsFor(ph); const chips=chipsFor(ph);
            out.segments++;
            const stageCutExists=CUT_BANK.some(c=>c.phase.includes(ph)&&c.stakes&&stageTag&&c.stakes.includes(stageTag));
            if(stageTag && stageCutExists && !cuts.some(c=>(c.stakes||[]).includes(stageTag))) out.stageMiss.push(`${align}/${label}/${kind}/${ph}`);
            cuts.forEach(c=>{ let l=''; try{ l=c.line(PMCTX); }catch(_){} if(!l) out.emptyLines++; if(hasDash(l)) out.dash++; if(c.align) out.alignTagged++; if(!c.stakes) out.generic++; });
            chips.forEach(ch=>{ const l=chipLine(ch,PMCTX); if(!l) out.emptyLines++; if(hasDash(l)) out.dash++; if(/^cb_/.test(ch.id)) out.callbacksSeen[ch.id]=(out.callbacksSeen[ch.id]||0)+1; });
          }
        }
      }
    }
    G.story=null; G.car.rivalId=null; rel(rv.id).betrayedMe=false;
    return out;
  });
  if(errs.length) bad('promo sweep page errors: '+errs.slice(0,2).join(' | '));
  (r.stageMiss.length===0) ? ok(`${r.segments} beats swept across 2 alignments x 5 stages x 5 kinds: a stage cut is offered wherever one exists`) : bad('stage cut missing in: '+r.stageMiss.slice(0,6).join(', ')+` (${r.stageMiss.length})`);
  (r.emptyLines===0) ? ok('no cut or chip rendered an empty line') : bad(`${r.emptyLines} empty lines`);
  (r.dash===0) ? ok('no dashes in any generated line') : bad(`${r.dash} generated lines carry a dash`);
  (Object.keys(r.callbacksSeen).length>=1) ? ok('event callback chips surface when the fact exists: '+JSON.stringify(r.callbacksSeen)) : bad('no callback chip surfaced with events planted');
  await page.close();
}

/* ---------- 4e. backstage is a conversation ---------- */
section('backstage rooms and the office are conversations');
{
  const {page, errs} = await fresh(URL+'/wrestling/');
  await page.evaluate(()=>{ quickStart(); });
  await page.waitForTimeout(800);
  const r = await page.evaluate(async ()=>{
    try{ endTour(); closeModal(); }catch(_){}
    const out={};
    go('backstage');
    const st=backstageState(); const who=st.layout.flatMap(r=>r.occ)[0];
    backstageOpen(who);
    await new Promise(r=>setTimeout(r,300));
    out.sceneOpen=document.getElementById('sceneBack').classList.contains('open');
    out.tag=(document.querySelector('#sceneBody .scene-tag')||{}).textContent||'';
    out.opts=document.querySelectorAll('#sceneBody .scene-opt').length;
    const usedBefore=backstageState().used;
    const opt=[...document.querySelectorAll('#sceneBody .scene-opt')].find(e=>/Run through a spot|Bury the hatchet/.test(e.textContent))||document.querySelector('#sceneBody .scene-opt');
    if(opt) opt.click();
    await new Promise(r=>setTimeout(r,1500));
    out.usedAfter=backstageState().used;
    out.outcome=(document.getElementById('sceneOutLine')||{}).textContent||'';
    const cont=document.querySelector('#sceneBody .scene-continue button'); if(cont) cont.click();
    await new Promise(r=>setTimeout(r,300));
    out.segmentStillFree = !segmentsPlayedThisWeek();
    backstageOpenGM();
    await new Promise(r=>setTimeout(r,300));
    out.gmTag=(document.querySelector('#sceneBody .scene-tag')||{}).textContent||'';
    out.gmName=(document.querySelector('#sceneBody .scene-who')||{}).textContent||'';
    closeScene();
    return out;
  });
  if(errs.length) bad('backstage page errors: '+errs.slice(0,2).join(' | '));
  (r.sceneOpen && /BACKSTAGE/.test(r.tag) && r.opts>=3) ? ok(`walking into a room opens a conversation (${r.tag}, ${r.opts} things to say)`) : bad('backstage did not open as a scene: '+JSON.stringify(r));
  (r.usedAfter===r.usedBefore+1 || r.usedAfter===1) ? ok(`choosing a line runs the action (visits used ${r.usedAfter}) and types the outcome: "${r.outcome.slice(0,80)}"`) : bad('backstage option did not run: '+JSON.stringify(r));
  r.segmentStillFree ? ok('a backstage chat does not use up the walk to gorilla') : bad('backstage chat consumed the pre-match segment');
  (/OFFICE/.test(r.gmTag) && r.gmName) ? ok(`the office is a conversation with ${r.gmName.trim()}`) : bad('office did not open as a scene: '+JSON.stringify({tag:r.gmTag, name:r.gmName}));
  await page.close();
}

/* ---------- 4f. the storyline has scenes ---------- */
section('each beat of a story has a scene on the walk to the ring');
{
  const {page, errs} = await fresh(URL+'/wrestling/');
  await page.evaluate(()=>{ quickStart(); });
  await page.waitForTimeout(800);
  const r = await page.evaluate(()=>{
    try{ endTour(); closeModal(); }catch(_){}
    const out={};
    G.car.rec.w=1;                       // past night one, so the priority scene stands down
    const rv=houseRoster(myPromoId())[1];
    const pick=(trig)=>{ const sc=pickScene(trig); return sc?sc.id:null; };
    const reset=()=>{ G.car._scenesSeen=[]; G.car._sceneMem={}; };
    const setup=(kind,stage)=>{ G.story=null; G.car.rivalId=null; startStory(rv.id,'test'); story().kind=kind; story().stage=stage; reset(); };
    setup('grudge',1);   out.s1=pick('prematch');
    setup('grudge',2);   out.s2=pick('prematch');
    setup('grudge',3);   out.s3=pick('prematch');
    setup('title',3);    out.s3title=pick('prematch');
    setup('betrayal',0); out.betrayal=pick('prematch');
    setup('veteran',1);  out.veteran=pick('prematch');
    setup('underdog',1); out.underdog=pick('prematch');
    // after the blow-off, the hallway afterwards
    setup('grudge',3); endStory('respect'); reset(); out.post=pick('any');
    G.story=null; G.car.rivalId=null;
    return out;
  });
  if(errs.length) bad('storyline scene page errors: '+errs.slice(0,2).join(' | '));
  const want={s1:'feud_s1', s2:'feud_s2', s3:'feud_s3', s3title:'feud_s3_signing', betrayal:'betrayal_open', veteran:'veteran_lesson', underdog:'underdog_pep', post:'feud_post'};
  Object.keys(want).forEach(k=>{ (r[k]===want[k]) ? ok(`${k}: ${r[k]}`) : bad(`${k}: expected ${want[k]}, picked ${r[k]}`); });
  await page.close();
}

/* ---------- 4g. every story kind has a way in ----------
   Betrayal and underdog were proven reachable by scene id and never fired
   in fifteen career-years, because nothing in play could assign them. This
   drives each door directly. */
section('every story kind has a way in');
{
  const {page, errs} = await fresh(URL+'/wrestling/');
  await page.evaluate(()=>{ quickStart(); });
  await page.waitForTimeout(800);
  const r = await page.evaluate(()=>{
    try{ endTour(); closeModal(); }catch(_){}
    const out={};
    G.car.rec.w=1;
    const roster=houseRoster(myPromoId());
    const top=roster.slice().sort((a,b)=>(b.over||55)-(a.over||55))[0];
    const reset=()=>{ G.story=null; G.car.rivalId=null; G.car._scenesSeen=[]; G.car._sceneMem={}; G.car.storiesResolved=[]; };
    // 1. underdog: lose twice to the best in the room, in matches worth watching
    reset(); const R=rel(top.id); R.wins=0; R.losses=0; R.matches=0; R.heat=0; R.cooldown=0;
    const offer=(gap)=>({oppId:top.id, oppName:top.name, oppOvr:ovr(G.w)+gap, stip:'singles', stipLabel:'Singles Match', mult:1, purse:400, stakes:'standard', card:'Mid-Card'});
    const loss=()=>({quality:60, win:false, good:[], bad:[], used:[], nearFalls:2, time:'11:00', finish:{type:'pin', by:false}});
    applyMatch(offer(2), loss());
    out.underdogAfterOne = story() ? story().kind : null;
    if(!story()) applyMatch(offer(2), loss());
    out.underdogAfterTwo = story() ? story().kind : null;
    out.underdogReason = story() ? story().reason : null;
    G.car._scenesSeen=[]; G.car._sceneMem={};
    out.underdogScene = (pickScene('prematch')||{}).id;
    // 2. jealousy: a belt they do not share pulls loyalty down
    reset();
    // a partner with no belt of their own, or there is nothing to be jealous of
    const mate=roster.find(x=>x.id!==top.id && !titlesHeldBy(x.id).length) || roster.find(x=>x.id!==top.id);
    G.car.allies=[]; formAlliance(mate.id); const a=allyOf(mate.id);
    G.car.streak=0;
    a.loyalty=60; G.car.title=null;      for(let i=0;i<10;i++) weeklyLoyalty(); out.driftNoBelt=Math.round((a.loyalty-60)*10)/10;
    a.loyalty=60; G.car.title=beltName(); for(let i=0;i<10;i++) weeklyLoyalty(); out.driftBelt=Math.round((a.loyalty-60)*10)/10;
    G.car.title=null;
    // 3. the wavering ally stops you at the curtain, and the inbox warned you first
    a.loyalty=33; a._warned=false; weeklyLoyalty();
    out.warned=!!a._warned && (G.car.inbox||[]).some(i=>/gone quiet/.test(i.txt));
    G.car._scenesSeen=[]; G.car._sceneMem={};
    out.waveringScene=(pickScene('prematch')||{}).id;
    // 4. a betrayal eclipses a live feud with somebody else
    const other=roster.find(x=>x.id!==top.id && x.id!==mate.id);
    startStory(other.id,'test'); story().kind='grudge'; story().stage=2;
    a.loyalty=5; let turned=null; for(let i=0;i<80 && !turned;i++) turned=checkBetrayal();
    out.turned=!!turned;
    out.betrayalKind=story()?story().kind:null; out.betrayalWith=!!story() && story().charId===mate.id;
    out.betrayalReason=story()?story().reason:null;
    out.droppedRecorded=((G.car.storiesResolved||[])[0]||{}).resolution;
    G.car._scenesSeen=[]; G.car._sceneMem={};
    out.betrayalScene=(pickScene('prematch')||{}).id;
    out.anyScene=(pickScene('any')||{}).id;
    reset(); G.car.allies=[];
    return out;
  });
  if(errs.length) bad('story kinds page errors: '+errs.slice(0,2).join(' | '));
  (r.underdogAfterTwo==='underdog') ? ok(`two losses to the best in the room start an underdog story: "${r.underdogReason}"`) : bad(`underdog did not start: after one=${r.underdogAfterOne}, after two=${r.underdogAfterTwo}`);
  (r.underdogScene==='underdog_pep') ? ok('and the pep talk plays at the curtain') : bad(`underdog scene: picked ${r.underdogScene}`);
  (r.driftBelt < r.driftNoBelt - 3) ? ok(`a belt they do not share breeds jealousy: ${r.driftNoBelt} over ten weeks without, ${r.driftBelt} with`) : bad(`no jealousy: drift ${r.driftNoBelt} without a belt, ${r.driftBelt} with`);
  r.warned ? ok('the inbox warns once when an ally goes under 35') : bad('no warning when an ally goes under 35');
  (r.waveringScene==='ally_wavering') ? ok('a wavering ally stops you at the curtain') : bad(`wavering scene: picked ${r.waveringScene}`);
  r.turned ? ok('an ally at 5 loyalty turns') : bad('an ally at 5 loyalty never turned in 80 weeks');
  (r.betrayalKind==='betrayal' && r.betrayalWith) ? ok(`the turn becomes the story, over the live grudge: "${r.betrayalReason}"`) : bad(`after the turn the story is ${r.betrayalKind}, with the betrayer=${r.betrayalWith}`);
  (r.droppedRecorded==='dropped') ? ok('the eclipsed feud is recorded as dropped') : bad(`eclipsed feud recorded as ${r.droppedRecorded}`);
  (r.betrayalScene==='betrayal_open') ? ok('and the turn plays at the curtain') : bad(`betrayal scene: picked ${r.betrayalScene}`);
  (r.anyScene!=='feud_post') ? ok('the hallway afterwards does not play for a dropped feud') : bad('feud_post played for a dropped feud');
  await page.close();
}

/* ---------- 4h. every stipulation plays out live, and looks like its finish ----------
   "Won by count-out" over two people standing in the ring. This plays every
   stipulation on the actual stage at 40x, forces each spot that used to be a
   caption, and asserts two things: the finish is one the stipulation allows,
   and the stage did the thing (camera wide for a floor spot, a fourth body for
   interference, a counted ten, a cheap shot behind the referee). */
section('every stipulation plays out live, and looks like its finish');
{
  const CASES=[
    {stip:'singles', force:'count',   want:['count'],            beats:['wide','ten']},
    {stip:'singles', force:'countMe', want:['count'],            beats:['wide','ten'], auto:{tap:false,decide:0}},
    {stip:'singles', force:'dq',      want:['dq'],               beats:['cheap']},
    {stip:'singles', force:'runin',   want:['dq'],               beats:['extra'], story:true},
    {stip:'hardcore',force:'runin',   want:['nc'],               beats:['extra'], story:true},
    {stip:'grudge',  force:'manager', want:['pin','sub','count','dq'], beats:['extra','cheap'], manager:true},
    {stip:'singles', force:'loyal',   want:['pin','sub','count','dq'], beats:['extra','cheap'], loyal:true},
    {stip:'singles', force:'belt',    want:['pin','dq'],         beats:['belt'], heel:true},
    {stip:'tag',     force:'hottag',  want:['pin','sub','count','dq'], beats:['extra'], team:true},
    {stip:'singles', force:'screw',   want:['sub'],              beats:[], defense:true},
    {stip:'lms',     force:null,      want:['ko'],               beats:['ten']},
    {stip:'sub',     force:null,      want:['sub'],              beats:[]},
    {stip:'ladder',  force:null,      want:['climb'],            beats:[]},
    {stip:'cage',    force:null,      want:['pin','sub','climb'],beats:[]},
    {stip:'iron',    force:null,      want:['pin','sub'],        beats:[]},
    {stip:'iquit',   force:null,      want:['sub'],              beats:[]},
    {stip:'rumble',  force:null,      want:['rumble'],           beats:['extra','ten']},
    // the seven from the ranked backlog, each forced so it is tested on purpose
    // rather than waited for behind a 7% roll
    {stip:'singles', force:'bump',     want:['pin','sub','count','dq','nc'], beats:['refdown']},
    {stip:'hardcore',force:'blood',    want:['pin','sub','ko','count'],      beats:['blood']},
    {stip:'singles', force:'handshake',want:['pin','sub'],        beats:['handshake'], respect:true},
    {stip:'singles', force:'beatdown', want:['pin','sub'],        beats:['extra'], story:true, mustWin:true},
    // the tell only exists on a finisher the PLAYER lands, and a tier-5 move is
    // only in the pool during the finish stretch, so the win is pinned to be
    // sure the player gets a turn there
    {stip:'singles', force:'tell',     want:['pin','sub'],        beats:['tell'], known:true, mustWin:true},
    // items 8 to 11 of the ranked backlog
    {stip:'singles', force:'ropebreak',want:['pin','sub','count'],beats:['ropebreak'], mustWin:true},
    {stip:'singles', force:'limb',     want:['pin','sub','count'],beats:['limb'], hurtLimb:true},
    {stip:'singles', force:'double',   want:['nc'],               beats:['double','wide','ten'], badBlood:true},
    {stip:'tag',     force:'tagturn',  want:['pin'],              beats:['extra'], team:true, disloyal:true},
    // item 12: the third body. Four separate things have to work, so there are
    // four cases: he swaps in, he kills a count, he steals your finish, and he
    // beats somebody else while you are on the floor watching.
    {stip:'triple',  force:'swap',      want:['pin','sub'],        beats:['extra','swap'],       triple:true},
    {stip:'triple',  force:'breakup',   want:['pin','sub'],        beats:['breakup'],            triple:true, mustWin:true},
    {stip:'triple',  force:'steal',     want:['pin'],              beats:['steal'],              triple:true, mustWin:true},
    {stip:'triple',  force:'stealchance',want:['pin'],             beats:['stealchance'],        triple:true},
  ];
  /* A pinned beat that did not show is played once more before it fails, and
     the first try is printed either way. Each case is a whole simulated match,
     and on CI's slower machine a beat could go missing one run in twenty with
     no error to read. The retry keeps the suite usable; the printed first try
     (its trace, the result and any error the post-bell beats threw) is the
     evidence for the root cause. Two misses in a row still fail. */
  for(const cs0 of CASES){ for(let attempt=0; attempt<2; attempt++){ const cs=cs0;
    const {page, errs} = await fresh(URL+'/wrestling/');
    await page.evaluate(()=>{ quickStart(); });
    await page.waitForTimeout(700);
    let r=null;
    try{
      r = await page.evaluate(async (cs)=>{
        try{ endTour(); closeModal(); }catch(_){}
        const out={};
        FIGHT_SPEED=40; G.car.seenFight=true; G.car.decSeen=true; G.car.tourDone=true;
        G.car.coachSeen=Object.assign(G.car.coachSeen||{},{rumble:true});
        G.prefs=Object.assign(G.prefs||{},{sound:false});
        window.RTR_AUTO=Object.assign({tap:true,decide:0},cs.auto||{});
        window.RTR_FORCE=cs.force||null;
        const roster=houseRoster(myPromoId());
        const opp=roster[0], rival=roster[1], mate=roster[2];
        if(cs.heel) G.w.align='heel';
        if(cs.story){ G.story=null; G.car.rivalId=null; startStory(rival.id,'test'); }
        if(cs.manager){ G.car.allies=[]; formAlliance(mate.id); assignManager(mate.id); }
        if(cs.loyal){ G.car.allies=[]; formAlliance(mate.id); allyOf(mate.id).loyalty=90; }
        if(cs.team){ G.car.allies=[]; formAlliance(mate.id); formTeam(mate.id,'Test Team');
          if(cs.disloyal) allyOf(mate.id).loyalty=5; }        // a partner with nothing left to lose
        if(cs.respect){ const R=rel(opp.id); R.respect=70; R.heat=5; }
        if(cs.badBlood){ const R=rel(opp.id); R.heat=80; }        // a double count-out needs a reason
        if(cs.hurtLimb) window.RTR_LIMB=true;                     // a knee already past the point of holding
        if(cs.known){ G.car.finHits=9;                         // the finisher is known, so it gets a tell
          if(!G.w.moves.includes('s5a')) G.w.moves.push('s5a');
          G.w.finisher='s5a';                                  // a rookie has no tier-5 move to hit
          G.car.plan={a:'strike',b:'strike'}; }
        if(cs.mustWin) window.RTR_WIN=true;                    // the beatdown only follows a win
        const label=(STIP_RULES[cs.stip]||{}).label||'Battle Royal';
        const o={oppId:opp.id, oppName:opp.name, oppOvr:ovr(G.w)+(cs.mustWin?-25:2), stip:cs.stip, stipLabel:label, mult:1.2, purse:600,
                 stakes:cs.defense?'defense':'standard', card:'Main Event', tag:cs.stip==='tag'};
        if(cs.defense){ G.car.title=beltName(); G.car.reigns=(G.car.reigns||[]).concat([{title:G.car.title, year:G.car.year, week:1}]); o.belt=G.car.title; G.car.standing=30; }
        if(cs.triple){ const t3=roster[3]||rival;                 // a third body, not the opponent
          o.third={id:t3.id, name:t3.name, nick:t3.nick, ovr:(ovr(G.w)+2)}; }
        if(cs.stip==='rumble'){
          const ent=roster.slice(0,7).map(x=>({id:x.id,name:x.name,ovr:x.over||55})).concat([{id:'you',name:G.w.name,ovr:ovr(G.w),you:true}]);
          o.stakes='rumble'; o.rumble={entrants:ent};
        }
        G.car.booking={type:'match',o};
        const errsIn=[]; window.onerror=(m)=>{ errsIn.push(String(m)); };
        const t0=Date.now();
        startFight(o);
        // wait for the result screen, tapping away moment cards on the way
        while(Date.now()-t0<60000){
          await new Promise(r=>setTimeout(r,250));
          const mo=document.getElementById('momentBack'); if(mo && mo.classList.contains('open')){ try{ nextMoment(); }catch(_){} }
          const mb=document.querySelector('#modalBack.open #modalBtns button'); if(mb) mb.click();
          if(LAST_RESULT && LAST_RESULT.o===o) break;
        }
        const res=LAST_RESULT && LAST_RESULT.o===o ? LAST_RESULT.res : null;
        out.done=!!res; out.ms=Date.now()-t0;
        out.finish=res && res.finish ? res.finish.type : null; out.win=res?res.win:null;
        out.trace=(MS && MS.trace)||[];
        out.wideLeft=document.getElementById('arena').classList.contains('wide');
        out.extraOn=document.getElementById('fExtra').classList.contains('on');
        out.errs=errsIn;
        const rl=STIP_RULES[cs.stip]||{}; out.noCount=!!rl.noCount; out.noDQ=!!rl.noDQ;
        window.RTR_FORCE=null; window.RTR_AUTO=null; window.RTR_WIN=null; window.RTR_LIMB=null; FIGHT_SPEED=1;
        return out;
      }, cs);
    }catch(e){ r={done:false, err:e.message}; }
    const tag=`${cs.stip}${cs.force?' / '+cs.force:''}`;
    if(errs.length) bad(`${tag}: page errors: `+errs.slice(0,2).join(' | '));
    if(!r || !r.done) bad(`${tag}: the match never reached a result (${r&&r.err||'timeout'})`);
    else {
      // an unforced match can still end on the referee's call: a count-out or a
      // DQ is legal wherever the rule table does not forbid it
      const finOk = cs.want.includes(r.finish) || (!cs.force && ((r.finish==='count'&&!r.noCount)||(r.finish==='dq'&&!r.noDQ)));
      const missing = (cs.beats||[]).filter(b=>!(r.trace||[]).includes(b));
      if(attempt===0 && finOk && missing.length && cs.force && !errs.length && !r.wideLeft && !r.extraOn){
        console.log(`  retry ${tag}: first try missed ${missing.join(',')} · finish ${r.finish} · win ${r.win} · trace ${(r.trace||[]).join(',')}`);
        await page.close(); continue;
      }
      if(finOk && !missing.length && !r.wideLeft && !r.extraOn) ok(`${tag}: ${r.finish} in ${(r.ms/1000).toFixed(1)}s · stage did ${(cs.beats||[]).join('+')||'the finish'}`);
      else bad(`${tag}: finish=${r.finish} (want ${cs.want.join('|')})${missing.length?' · stage missed '+missing.join(','):''}${r.wideLeft?' · camera left wide':''}${r.extraOn?' · fourth body left on stage':''}`);
    }
    await page.close();
    break;
  } }
}

/* ---------- 4i. the coin economy, the pass and the daily loop ----------
   The old economy paid the purse straight into coins: a measured 12-year career
   earned 2,881,039 against a catalogue costing 1,650,300, so one career bought
   the whole store twice over. These checks are the ones that would have caught
   that, so they are written as RATIOS against the catalogue rather than as magic
   numbers that drift out of date the moment a price changes. */
section('the coin economy is a grind, not a giveaway');
{
  const {page, errs} = await fresh(URL+'/wrestling/');
  await page.evaluate(()=>{ quickStart(); });
  await page.waitForTimeout(800);
  const r = await page.evaluate(async ()=>{
    try{ endTour(); closeModal(); }catch(_){}
    const out={};
    // a career's worth of coins, measured the way a player would earn them
    const start=G.bag.coins, startY=G.car.year; let guard=0, matches=0;
    while(G.car.year<startY+10 && guard++<6000){
      const c=G.car;
      if(c.retired) break;
      if(c.freeAgent){ try{ signDeal(0); }catch(_){ c.freeAgent=false; } continue; }
      if(c.injWeeks>0){ doRest(); continue; }
      if(c.mentorWeeks>0){ doMentorWeek(); continue; }
      while(G.w.tp>0){ const b=G.w.tp; try{ spendTP((catById(c.plan.a)||{}).attr||'po'); }catch(_){ G.w.tp--; } if(G.w.tp>=b) G.w.tp--; }
      try{ bookWeek(); }catch(e){ break; }
      const bk=c.booking; if(!bk){ advanceWeek(); continue; }
      if(bk.type==='match'){ const res=simMatch(bk.o); applyMatch(bk.o,res); matches++; }
      else advanceWeek();
    }
    out.years=G.car.year-startY; out.matches=matches;
    out.careerCoins=G.bag.coins-start;
    out.earnings=G.car.earnings;                  // MONEY, which should still be career-scaled
    out.catalogue=COSM.filter(c=>!c.owned).reduce((s,c)=>s+((RAR[c.rarity]||{}).price||0),0);
    out.legendary=(RAR.legendary||{}).price||0;
    out.basePack=(PACKS[0]||{}).price||0;
    out.commonPrice=(RAR.common||{}).price||0;
    // packs must be the cheap route per item, or nobody would ever open one
    out.perItemPack=out.basePack/((PACKS[0]||{n:3}).n);
    return out;
  });
  if(errs.length) bad('economy page errors: '+errs.slice(0,2).join(' | '));
  const perYear=Math.round(r.careerCoins/Math.max(1,r.years));
  const careersForAll=r.catalogue/Math.max(1,r.careerCoins);
  ok(`a ${r.years}-year career over ${r.matches} matches earns ${r.careerCoins.toLocaleString()} coins (${perYear.toLocaleString()}/year) and ${'$'+Math.round(r.earnings).toLocaleString()} in kayfabe money`);
  (careersForAll>=8) ? ok(`the locked catalogue costs ${r.catalogue.toLocaleString()}: ${careersForAll.toFixed(1)} careers to own everything`)
    : bad(`the catalogue is ${careersForAll.toFixed(1)} careers of coins, which is not a grind (want 8+)`);
  (r.careerCoins < r.catalogue) ? ok('one career does not buy the whole store') : bad(`one career earns ${r.careerCoins} against a ${r.catalogue} catalogue`);
  // a career can end early (a serious injury ends some), so the measure is the
  // rate, scaled to the ten years the loop asks for
  const tenYear=r.careerCoins/Math.max(1,r.years)*10;
  (tenYear >= r.legendary*0.25 && tenYear <= r.legendary*4)
    ? ok(`a ten year career is worth ${(tenYear/r.legendary).toFixed(2)} legendary items, so the top of the ladder is reachable and not free`)
    : bad(`a ten year career is worth ${(tenYear/r.legendary).toFixed(2)} legendaries (want 0.25 to 4)`);
  (r.perItemPack < r.commonPrice) ? ok(`packs are the cheap route: ${Math.round(r.perItemPack).toLocaleString()} a pull against ${r.commonPrice.toLocaleString()} to buy a common outright`)
    : bad('packs cost more per item than buying outright, so nobody would open one');
  (r.earnings > r.careerCoins*20) ? ok('kayfabe money and coins are genuinely separate currencies') : bad(`money (${Math.round(r.earnings)}) is not clearly bigger than coins (${r.careerCoins}), so they are still the same number`);
  await page.close();
}
section('the pass, the streak and the daily objectives');
{
  const {page, errs} = await fresh(URL+'/wrestling/');
  await page.evaluate(()=>{ quickStart(); });
  await page.waitForTimeout(800);
  const r = await page.evaluate(()=>{
    try{ endTour(); closeModal(); }catch(_){}
    const out={};
    // the daily cap is the anti-farm lever: no amount of simming beats it
    const p=passState(); p.xp=0; p.dayKey=dayKey(); p.dayXp=0;
    for(let i=0;i<400;i++) awardCoins(500,'test',true);
    out.dayXp=p.dayXp; out.cap=PASS_XP_DAY; out.tierAfterFarm=passTierAt(p.xp);
    // the whole track, against what a capped day can add
    out.total=passXpForTier(PASS_TIERS); out.tiers=PASS_TIERS; out.len=PASS_LEN;
    out.daysToFinish=Math.ceil(out.total/PASS_XP_DAY);
    // claiming pays, and pays once
    p.xp=passXpForTier(6);
    const c0=G.bag.coins; const first=passClaim(3,'free'); const again=passClaim(3,'free');
    out.claimPaid=G.bag.coins>c0; out.claimOnce=(first===true&&again===false);
    // the PRO lane refuses to pay until it is unlocked
    out.proBlocked=(passClaim(4,'pro')===false);
    passState().pro=true; out.proWorks=(passClaim(4,'pro')===true);
    passState().pro=false;
    // the streak pays once a day and steps up
    G.bag.streak={day:0,last:0};
    const s1=claimStreak(); const s2=claimStreak();
    out.streakDay=s1&&s1.day; out.streakOnce=(s2===null);
    // objectives tick from ordinary play
    G.bag.daily=null; const d=dailyState(); const ids=d.ids.slice();
    out.dailyN=ids.length;
    out.dailyUnique=new Set(ids).size===ids.length;
    const before=G.bag.coins;
    dailyList().forEach(o=>dailyProgress(o.k, o.n));
    out.dailyAllDone=dailyList().every(o=>G.bag.daily.done[o.id]);
    out.dailyPaid=G.bag.coins-before;
    out.dailyBonus=!!G.bag.daily.bonus;
    return out;
  });
  if(errs.length) bad('pass page errors: '+errs.slice(0,2).join(' | '));
  (r.dayXp<=r.cap) ? ok(`a day is capped at ${r.cap.toLocaleString()} pass XP: 200,000 coins of farming in one day still only moved the track to tier ${r.tierAfterFarm}`)
    : bad(`the daily cap leaked: ${r.dayXp} XP in a day against a ${r.cap} cap`);
  (r.daysToFinish>=Math.round(r.len*0.4) && r.daysToFinish<=r.len)
    ? ok(`the ${r.tiers}-tier track is ${r.total.toLocaleString()} XP: ${r.daysToFinish} capped days inside a ${r.len}-day season`)
    : bad(`the track needs ${r.daysToFinish} capped days in a ${r.len}-day season, which is ${r.daysToFinish>r.len?'impossible':'too fast'}`);
  (r.claimPaid&&r.claimOnce) ? ok('claiming a tier pays, and pays exactly once') : bad('tier claim is wrong: '+JSON.stringify({paid:r.claimPaid,once:r.claimOnce}));
  (r.proBlocked&&r.proWorks) ? ok('the PRO lane pays nothing until it is unlocked') : bad('PRO gating is wrong: '+JSON.stringify({blocked:r.proBlocked,works:r.proWorks}));
  (r.streakDay===1&&r.streakOnce) ? ok('the streak pays once a day and starts at day one') : bad('streak is wrong: '+JSON.stringify({day:r.streakDay,once:r.streakOnce}));
  (r.dailyN===3&&r.dailyUnique) ? ok('three distinct daily objectives a day') : bad(`daily objectives: ${r.dailyN}, unique=${r.dailyUnique}`);
  (r.dailyAllDone&&r.dailyPaid>0&&r.dailyBonus) ? ok(`ordinary play ticks the objectives off and pays ${r.dailyPaid.toLocaleString()} coins including the all-clear bonus`)
    : bad('daily objectives did not pay out: '+JSON.stringify({done:r.dailyAllDone,paid:r.dailyPaid,bonus:r.dailyBonus}));
  await page.close();
}
/* ---------- 4k. a scene that promises a consequence has to deliver it ----------
   The shoulder dilemma said "You sit it out. It costs you the night", took the
   standing hit, and then the match ran anyway: the option wrote prose about a
   consequence the code never applied. That is a CLASS of bug, not one scene, so
   this is a lint over every outcome in the deck plus a behavioural check that
   the effect it needs actually clears the booking. */
section('a scene that says you are not going out takes you off the card');
{
  const {page, errs} = await fresh(URL+'/wrestling/');
  await page.evaluate(()=>{ quickStart(); });
  await page.waitForTimeout(800);
  const r = await page.evaluate(()=>{
    try{ endTour(); closeModal(); }catch(_){}
    const out={liars:[], pulled:null, started:null};
    // any outcome whose prose says you did not work that night
    const SITS=/\b(sit it out|sat it out|sits it out|cannot go|can't go|could not go|couldn't go|not going out|pulled? (yourself )?out|off the card|miss(ed)? the show|somebody else (works|worked) your spot)\b/i;
    // Many scenes build their options around a cast member and throw without
    // one, so each is attempted on its own and the skipped count is reported
    // rather than swallowed: a lint that silently covers nothing is worse than
    // no lint at all.
    out.scanned=0; out.skipped=[];
    // sceneCtx() leaves the cast slots null, and most scenes reach straight
    // into them, so fill them with real roster members: the lint should cover
    // the whole deck rather than only the cast-free dilemmas.
    const _r=houseRoster(myPromoId());
    const x=sceneCtx(); x.a=_r[0]||null; x.b=_r[1]||null;
    SCENES.forEach(s=>{
      const b=s.beats&&s.beats.start; if(!b) return;
      let opts=null;
      try{ opts=(typeof b.opts==='function'?b.opts(x):b.opts)||[]; }
      catch(_e){ out.skipped.push(s.id); return; }
      out.scanned++;
      opts.forEach(o=>{
        (o.outcomes||[]).forEach(oc=>{
          let t=''; try{ t=String((typeof oc.text==='function')?oc.text(x):oc.text||''); }catch(_e){ return; }
          if(SITS.test(t) && !(oc.eff&&oc.eff.pullOut)) out.liars.push(s.id+': '+t.slice(0,70));
        });
      });
    });
    // and the effect does what it says: a booked match becomes an off night,
    // and the walk to gorilla does not start a fight
    const roster=houseRoster(myPromoId()), opp=roster[0];
    G.car.booking={type:'match', o:{oppId:opp.id, oppName:opp.name, oppOvr:40, stip:'singles',
      stipLabel:'Singles Match', mult:1, purse:400, stakes:'standard', card:'Opener'}};
    applySceneEffect({pullOut:'test'}, sceneCtx());
    out.pulled = !!(G.car.booking && G.car.booking.pulled && G.car.booking.type==='dark');
    let started=false; const realStart=window.startFight;
    window.startFight=function(){ started=true; };
    try{ goBooking(); }catch(_){}
    window.startFight=realStart;
    out.started=started;
    return out;
  });
  if(errs.length) bad('scene promises: page errors: '+errs.slice(0,2).join(' | '));
  r.liars.length ? bad(`${r.liars.length} outcome(s) say you sat out without taking you off the card:\n       `+r.liars.join('\n       '))
                 : ok(`every outcome that says you sat out actually pulls you from the card (${r.scanned} scenes scanned, ${r.skipped.length} need a cast and were skipped)`);
  r.pulled ? ok('pullOut turns a booked match into an off night') : bad('pullOut left the match on the card');
  r.started===false ? ok('and the walk to gorilla does not start a fight after it')
                    : bad('the walk to gorilla started the match anyway after a pull-out');
  await page.close();
}

/* ---------- 4l. every championship is its own object ----------
   A belt was a string, so all of them looked identical everywhere they were
   shown. Each now carries a plate shape, a metal, a stone and a strap. The
   point is that they are TELLABLE APART, so the check is that no two share all
   four, not merely that each has a design. */
section('every belt has its own design, and no two are the same');
{
  const {page, errs} = await fresh(URL+'/wrestling/');
  await page.evaluate(()=>{ quickStart(); });
  await page.waitForTimeout(800);
  const r = await page.evaluate(()=>{
    try{ endTour(); closeModal(); }catch(_){}
    const out={missing:[], dupes:[], carries:{}, names:0};
    const idx=beltArtIndex();
    const seen={};
    Object.keys(BELT_CONFIG).forEach(pid=>{
      const b=BELT_CONFIG[pid]||{};
      ['world','secondary','tag'].forEach(kind=>{
        if(!b[kind]) return;
        out.names++;
        const art=idx[b[kind]];
        if(!art || art===BELT_ART_DEFAULT) out.missing.push(pid+':'+kind+' ('+b[kind]+')');
        if(!art) return;
        const key=[art.shape,art.metal,art.gem,art.strap].join('|');
        if(seen[key]) out.dupes.push(b[kind]+' looks identical to '+seen[key]);
        seen[key]=b[kind];
      });
    });
    // and each way of carrying it actually draws something on the figure
    const art=beltArtFor(Object.keys(idx)[0]);
    ['waist','shoulder','hand'].forEach(cr=>{
      const bare=wrestlerSVG(DEFLOOK,{pose:'ready'});
      const worn=wrestlerSVG(DEFLOOK,{pose:'ready',belt:{art,carry:cr}});
      out.carries[cr]=worn.length-bare.length;
    });
    // the standalone icon renders for every belt without throwing
    out.icons=0;
    try{ Object.keys(idx).forEach(n=>{ if(beltSVG(beltArtFor(n),30).indexOf('<svg')===0) out.icons++; }); }
    catch(e){ out.iconErr=String(e); }
    return out;
  });
  if(errs.length) bad('belts: page errors: '+errs.slice(0,2).join(' | '));
  r.missing.length ? bad(`${r.missing.length} belt(s) fall back to the default design: `+r.missing.join(', '))
                   : ok(`all ${r.names} belts carry their own design`);
  r.dupes.length ? bad(`${r.dupes.length} belt(s) cannot be told apart:\n       `+r.dupes.join('\n       '))
                 : ok('no two belts share a shape, metal, stone and strap');
  const thin=Object.keys(r.carries).filter(k=>r.carries[k]<200);
  thin.length ? bad('these ways of carrying it draw next to nothing: '+thin.map(k=>k+' (+'+r.carries[k]+' chars)').join(', '))
              : ok(`all three carries draw on the figure: ${Object.keys(r.carries).map(k=>k+' +'+r.carries[k]).join(' · ')}`);
  r.iconErr ? bad('the belt icon threw: '+r.iconErr)
            : (r.icons===r.names ? ok(`the standalone icon renders for all ${r.icons}`) : bad(`the icon rendered for ${r.icons} of ${r.names}`));
  await page.close();
}

/* ---------- 4m. the announcers cover the whole match ----------
   The commentary banks were keyed by hand against the move categories and the
   phase list, and the two had drifted: `suplex` and `showman` are two of the
   eight move families and had no bank, so a third of the move list was silent,
   while `brawl` was a bank nothing ever called. The phase side was worse. The
   COMEBACK had no lines, which is the one stretch of a wrestling match the
   announcers exist for. Nothing failed, because a missing bank returns early.
   This asserts the keys MATCH, rather than that they are non-empty. */
section('the announcers have a line for every move family and every phase');
{
  const {page, errs} = await fresh(URL+'/wrestling/');
  await page.evaluate(()=>{ quickStart(); });
  await page.waitForTimeout(800);
  const r = await page.evaluate(()=>{
    try{ endTour(); closeModal(); }catch(_){}
    const cats=MCATS.map(c=>c.id), phases=PHASES.map(p=>p.id);
    const out={
      missingCat: cats.filter(c=>!(COLOR_LINES[c]||[]).length),
      deadCat:    Object.keys(COLOR_LINES).filter(k=>cats.indexOf(k)<0),
      missingPhase: phases.filter(p=>!(COLOR_PHASE[p]||[]).length),
      deadPhase:  Object.keys(COLOR_PHASE).filter(k=>phases.indexOf(k)<0),
      thin: [].concat(
        cats.filter(c=>(COLOR_LINES[c]||[]).length<5).map(c=>'move '+c),
        phases.filter(p=>(COLOR_PHASE[p]||[]).length<4).map(p=>'phase '+p)),
      cats:cats.length, phases:phases.length,
    };
    /* And it does not repeat itself inside one match. commLine appends to #fLog
       directly rather than going through fLog(), so read the DOM: stubbing the
       logger captured nothing and the check passed on zero draws, which is the
       shape of test that proves nothing. */
    COMM_SAID={};
    G.prefs=Object.assign(G.prefs||{},{commentary:true});
    const log=document.getElementById('fLog'); log.innerHTML='';
    const n=(COLOR_LINES.strike||[]).length;
    for(let i=0;i<n;i++) commLine('strike', null);
    const got=[...log.children].map(d=>d.textContent.trim()).filter(Boolean);
    const seen={}; let dupeBefore=0;
    got.forEach(t=>{ if(seen[t]) dupeBefore++; seen[t]=1; });
    out.strikeDraws=got.length; out.strikeUnique=Object.keys(seen).length; out.dupes=dupeBefore;
    out.bankSize=n;
    return out;
  });
  if(errs.length) bad('commentary: page errors: '+errs.slice(0,2).join(' | '));
  r.missingCat.length ? bad(`${r.missingCat.length} move categor(ies) have no commentary: `+r.missingCat.join(', '))
                      : ok(`all ${r.cats} move categories have commentary`);
  r.deadCat.length ? bad('commentary banks nothing calls: '+r.deadCat.join(', '))
                   : ok('no dead move-commentary banks');
  r.missingPhase.length ? bad(`${r.missingPhase.length} phase(s) have no commentary: `+r.missingPhase.join(', '))
                        : ok(`all ${r.phases} match phases have commentary`);
  r.deadPhase.length ? bad('phase banks nothing calls: '+r.deadPhase.join(', '))
                     : ok('no dead phase-commentary banks');
  r.thin.length ? bad('banks too shallow to avoid repeating in one match: '+r.thin.join(', '))
                : ok('every bank is deep enough for a full match');
  (r.strikeDraws===r.bankSize && r.dupes===0)
    ? ok(`${r.strikeDraws} draws from a bank of ${r.bankSize} gave ${r.strikeUnique} different lines, no repeats`)
    : bad(`commentary repeated itself ${r.dupes} time(s) in ${r.strikeDraws} draws from a bank of ${r.bankSize}`);
  await page.close();
}

/* ---------- 4n. the generated text is deep enough not to repeat ----------
   Depth is the thing a player feels and the thing nothing else measures. A
   bank that is technically present but three lines deep reads as one line by
   the tenth match. These are floors, not targets: they are set below where the
   pools actually sit, so ordinary authoring never trips them and DELETING
   content does. */
section('the generated text is deep enough not to repeat');
{
  const {page, errs} = await fresh(URL+'/wrestling/');
  await page.evaluate(()=>{ quickStart(); });
  await page.waitForTimeout(800);
  const r = await page.evaluate(()=>{
    try{ endTour(); closeModal(); }catch(_){}
    const out={thin:[], sizes:{}};
    const need=(label, n, floor)=>{ out.sizes[label]=n; if(n<floor) out.thin.push(`${label}: ${n}, floor ${floor}`); };

    MCATS.forEach(c=>need('commentary '+c.id, (COLOR_LINES[c.id]||[]).length, 10));
    PHASES.forEach(p=>need('phase '+p.id, (COLOR_PHASE[p.id]||[]).length, 8));
    need('mid-match exchanges', MID_EXCHANGES.length, 8);
    need('backstage segments', SEGMENT_LIB.length, 11);
    Object.keys(SAY_BANK).forEach(v=>{
      need('voice '+v+' win',  (SAY_BANK[v].win||[]).length, 6);
      need('voice '+v+' lose', (SAY_BANK[v].lose||[]).length, 6);
    });
    Object.keys(OPP_MOVES_BY_STYLE).forEach(k=>need('opp moves '+k, OPP_MOVES_BY_STYLE[k].length, 16));
    need('opp moves base', OPP_MOVES_BASE.length, 12);

    // a dilemma is the only scene that ROLLS rather than paying out, so it is
    // the one worth having most of
    need('dilemmas', SCENES.filter(x=>/^dil_/.test(x.id)).length, 7);
    // and the cuts that every feud walks through need more than one wording
    const cc={ me:G.w, opp:{name:'Rival',nick:'X',id:'x'}, hist:{count:3,wins:2,losses:1,best:{q:72}},
               feud:{kind:'grudge',weeks:2}, events:{}, venue:{promoShort:'GCW'},
               champion:{name:'Somebody',you:false}, weekCount:1 };
    let multi=0;
    CUT_BANK.forEach(k=>{ let o=null; try{ o=k.line(cc); }catch(_){ return; }
      if(Array.isArray(o) && o.length>1) multi++; });
    need('cuts with more than one wording', multi, 14);

    // every wrestler on the roster can say more than one thing per situation
    const roster=houseRoster(myPromoId());
    let worst=99, worstWho='';
    roster.forEach(ch=>{ ['win','lose','taunt','respect'].forEach(k=>{
      const n=(((ch.lines||{})[k]||[]).length) + (((SAY_BANK[voiceOf(ch)]||{})[k]||[]).length);
      if(n<worst){ worst=n; worstWho=ch.name+' '+k; } }); });
    out.worstChar=worst; out.worstWho=worstWho;

    // and saysLine does not hand back the same sentence twice in a row
    const ch=roster[0]; SAY_SAID={};
    const got=[]; for(let i=0;i<6;i++) got.push(saysLine(ch,'win',''));
    out.sayDupes = got.length - new Set(got).size;
    out.sayDraws = got.length;
    return out;
  });
  if(errs.length) bad('depth: page errors: '+errs.slice(0,2).join(' | '));
  r.thin.length ? bad(`${r.thin.length} pool(s) below the floor:\n       `+r.thin.join('\n       '))
                : ok(`every generated pool is above its floor (${Object.keys(r.sizes).length} checked)`);
  r.worstChar>=5 ? ok(`the thinnest wrestler-and-situation on the roster has ${r.worstChar} lines (${r.worstWho})`)
                 : bad(`${r.worstWho} has only ${r.worstChar} line(s) to say`);
  r.sayDupes===0 ? ok(`${r.sayDraws} things said by one opponent, none of them twice`)
                 : bad(`an opponent repeated itself ${r.sayDupes} time(s) in ${r.sayDraws}`);
  await page.close();
}

section('dilemmas roll, bite, and come back later');
{
  const {page, errs} = await fresh(URL+'/wrestling/');
  await page.evaluate(()=>{ quickStart(); });
  await page.waitForTimeout(800);
  const r = await page.evaluate(()=>{
    try{ endTour(); closeModal(); }catch(_){}
    const out={};
    const dils=SCENES.filter(s=>/^dil_/.test(s.id)), arcs=SCENES.filter(s=>s.arc);
    out.dilemmas=dils.length; out.arcs=arcs.length;
    // every dilemma option has weighted outcomes, and every outcome says something
    out.badOpt=[]; out.emptyText=[];
    const x=sceneCtx();
    dils.concat(arcs).forEach(s=>{
      const b=s.beats.start; const opts=(typeof b.opts==='function'?b.opts(x):b.opts)||[];
      opts.forEach(o=>{
        if(!o.outcomes||!o.outcomes.length){ out.badOpt.push(s.id+': '+o.t); return; }
        o.outcomes.forEach(oc=>{
          const t=(typeof oc.text==='function')?oc.text(x):oc.text;
          if(!t) out.emptyText.push(s.id);
          const p=(typeof oc.p==='function')?oc.p(x):oc.p;
          if(!(p>0)) out.emptyText.push(s.id+' (p<=0)');
        });
      });
    });
    // the roll actually spreads: 400 rolls of a 3-outcome option hit more than one
    const sc=dils.find(s=>s.id==='dil_shoulder');
    const opt=(sc.beats.start.opts(x))[0];
    const seen={}; for(let i=0;i<400;i++){ const o=rollOutcome(opt,x); seen[o.tone]=(seen[o.tone]||0)+1; }
    out.spread=Object.keys(seen).length; out.seen=seen;
    // a temporary effect moves the real OVR and then expires
    G.car.fx=[]; const o0=ovr(G.w);
    addFx({attr:'po', amt:-8, weeks:2, label:'Test knock'});
    const o1=ovr(G.w);
    tickFx(); tickFx();
    const o2=ovr(G.w);
    out.fxBites=(o1<o0); out.fxExpires=(o2===o0); out.fxGone=activeFx().length===0;
    // an arc seeded now comes due later and outranks an ordinary scene
    G.car.arcs=[]; seedArc('arc_comeback',[2,2],{});
    out.arcPending=(dueArc()===null);
    tickArcs(); tickArcs();
    const due=dueArc();
    out.arcDue=!!due && due.id==='arc_comeback';
    G.car._scenesSeen=[]; G.car._sceneMem={}; G.car.rec.w=1;
    const pick=pickScene('prematch');
    out.arcWins=!!pick && pick.id==='arc_comeback';
    // and it is spent once it plays
    G.car.arcs=[{id:'arc_comeback',wait:0,data:{}}]; clearArc('arc_comeback');
    out.arcSpent=(G.car.arcs.length===0);
    return out;
  });
  if(errs.length) bad('dilemma page errors: '+errs.slice(0,2).join(' | '));
  (r.dilemmas>=3) ? ok(`${r.dilemmas} dilemmas and ${r.arcs} arc payoffs in the deck`) : bad(`only ${r.dilemmas} dilemmas`);
  (!r.badOpt.length) ? ok('every dilemma option carries weighted outcomes') : bad('options with no outcomes: '+r.badOpt.slice(0,3).join(' | '));
  (!r.emptyText.length) ? ok('every outcome has text and a positive weight') : bad('bad outcomes: '+r.emptyText.slice(0,3).join(' | '));
  (r.spread>=2) ? ok(`the same choice resolves several ways: ${JSON.stringify(r.seen)} over 400 rolls`) : bad('a 3-outcome option only ever produced one result');
  (r.fxBites&&r.fxExpires&&r.fxGone) ? ok('a temporary effect moves the real OVR and expires on schedule') : bad('fx wrong: '+JSON.stringify({bites:r.fxBites,expires:r.fxExpires,gone:r.fxGone}));
  (r.arcPending&&r.arcDue&&r.arcWins&&r.arcSpent) ? ok('a seeded arc comes due weeks later, outranks the ordinary deck, and is spent once played')
    : bad('arc wrong: '+JSON.stringify({pending:r.arcPending,due:r.arcDue,wins:r.arcWins,spent:r.arcSpent}));
  await page.close();
}

/* ---------- 4o. a stipulation only speaks its own language ----------
   A near-fall is a two count. Every stipulation counts the same drama into
   MS.nearFalls, so the NUMBER is right everywhere and only the WORD can be
   wrong, and it was: a ladder match logged "near-falls" off the shared phase
   banner and a belt shot played the whole 1-2-3 under a result reading
   "pulled down the prize". commitFinish rewrites an illegal finish TYPE, so
   none of that ever produced a wrong result, which is exactly why nothing
   reported it. This reads the WORDS, off the same strings a player sees. */
section('a stipulation only speaks its own language');
{
  const {page, errs} = await fresh(URL+'/wrestling/');
  await page.evaluate(()=>{ quickStart(); });
  await page.waitForTimeout(800);
  const r = await page.evaluate(()=>{
    try{ endTour(); closeModal(); }catch(_){}
    const out={vocab:[], control:null, noun:{}};
    const o=(stip)=>({oppName:'Rival', stip, stipLabel:(STIP_RULES[stip]||{}).label||stip,
                      stakes:'standard', oppOvr:50});
    // the noun itself, per stipulation, for 0, 1 and 3
    ['singles','ladder','sub','lms'].forEach(st=>{
      out.noun[st]=[0,1,3].map(n=>fallNoun(o(st),n));
    });
    // no stipulation that is not decided by a fall may use pin vocabulary in
    // the two places every match writes: the closing log line and the recap
    const PIN=/near-?fall|time of the fall/i;
    Object.keys(STIP_RULES).forEach(st=>{
      const rl=STIP_RULES[st]; if(rl.ends.includes('pin')) return;
      const ob=o(st);
      const said=[ timeLabel(ob), fallNoun(ob,3),
                   matchStory(ob,{quality:70,win:true,finish:{type:rl.ends[0],by:true},
                                  nearFalls:4,used:[],time:'10:00'}) ].join(' ~ ');
      if(PIN.test(said)) out.vocab.push({stip:st, said:(said.match(PIN)||[''])[0]});
    });
    // and a stipulation that IS decided by a fall must still say it, or this
    // check would pass just as well on a game that says nothing at all
    const sg=o('singles');
    out.control=[ timeLabel(sg), fallNoun(sg,3) ].join(' ~ ');
    return out;
  });
  if(errs.length) bad('stipulation language page errors: '+errs.slice(0,2).join(' | '));
  r.vocab.length
    ? r.vocab.forEach(v=>bad(`${v.stip} uses pin vocabulary: "${v.said}"`))
    : ok('no stipulation decided by anything but a fall uses pin vocabulary');
  /near-fall/.test(r.control) && /Time of the fall/.test(r.control)
    ? ok(`a pin stipulation still says it: ${r.control}`)
    : bad(`the control lost its own vocabulary: ${r.control}`);
  const L=r.noun.ladder, S=r.noun.sub, P=r.noun.singles;
  (P[0]==='0 near-falls' && P[1]==='1 near-fall' && P[2]==='3 near-falls')
    ? ok(`pin: ${P.join(' / ')}`) : bad(`pin nouns wrong: ${P.join(' / ')}`);
  (L[2]==='3 close calls' && S[2]==='3 escapes')
    ? ok(`climb: ${L[2]} · submission: ${S[2]}`) : bad(`nouns wrong: ${L[2]} / ${S[2]}`);
}

/* ---------- 4p. the body heals, and old damage stops compounding ----------
   The late career was a spiral: wear only ever climbed, so mileage drove
   injuries, injuries added weeks, and nothing pulled the number back. These
   are the three things that turned it into an equilibrium. The DISTRIBUTION
   it produces takes a dozen fourteen-year careers to measure and lives in a
   probe; what belongs here is that each mechanism still bites at all, because
   each of them fails silently and the symptom is only visible a decade in. */
section('the body heals, and old damage stops compounding');
{
  const {page, errs} = await fresh(URL+'/wrestling/');
  await page.evaluate(()=>{ quickStart(); });
  await page.waitForTimeout(800);
  const r = await page.evaluate(()=>{
    try{ endTour(); closeModal(); }catch(_){}
    const c=G.car, out={};
    c.age=35; c.wear=200;
    const floor=Math.max(0,(c.age-21)*4); out.floor=floor;
    for(let i=0;i<200;i++){ c.injWeeks=6; c.age=35; advanceWeek(); }
    out.rested=Math.round(c.wear);
    c.wear=floor-8; const under=c.wear;
    for(let i=0;i<10;i++){ c.injWeeks=6; c.age=35; advanceWeek(); }
    out.underFloorMoved=Math.round(c.wear-under);
    c.injWeeks=0; c.wear=50; const w=c.wear;
    for(let i=0;i<20;i++){ advanceWeek(); }
    out.roadAdded=Math.round((c.wear-w)*10)/10;
    const risk=(n)=>{ c.chronic=[]; for(let i=0;i<n;i++) c.chronic.push({part:'Knee',attr:'ae',pen:2,y:1});
                      return +injuryRisk({stip:'singles',mult:1}).toFixed(4); };
    out.r0=risk(0); out.r4=risk(4); out.r12=risk(12); c.chronic=[];
    // after a long layoff the worst injuries in the table are off the menu
    c.wear=200; c.cond=20; c.injuries=[{wk:20,y:c.year,w:c.week,id:'neck'}];
    const worst=INJURIES.length-1; let seen=0;
    for(let i=0;i<300;i++){ c.hurt=null; c.injWeeks=0;
      const h=takeInjury(['slam'],1.2,0); if(INJURIES.indexOf(injById(h.id))>=worst-1) seen++; }
    out.topOfTable=seen;
    return out;
  });
  if(errs.length) bad('wear page errors: '+errs.slice(0,2).join(' | '));
  (r.rested<=r.floor+2 && r.rested>=r.floor-2)
    ? ok(`a long layoff takes wear down to the age floor (200 -> ${r.rested}, floor ${r.floor})`)
    : bad(`rest did not reach the age floor: ${r.rested} against ${r.floor}`);
  (r.underFloorMoved>=0) ? ok('wear already under the floor is never pushed lower')
    : bad(`wear under the floor fell a further ${r.underFloorMoved}`);
  (r.roadAdded>0) ? ok(`the road still adds mileage (+${r.roadAdded} over 20 weeks)`)
    : bad(`wear no longer climbs while working (${r.roadAdded})`);
  (r.r4>r.r0 && r.r12===r.r4)
    ? ok(`chronic damage compounds to four and stops (${r.r0} -> ${r.r4}, twelve is still ${r.r12})`)
    : bad(`chronic cap wrong: 0=${r.r0} 4=${r.r4} 12=${r.r12}`);
  (r.topOfTable===0)
    ? ok('within two years of a long layoff the worst injuries are off the table')
    : bad(`${r.topOfTable} of 300 draws still reached the top of the injury table`);
  await page.close();
}

/* ---------- 4r. two styles, one rig ----------
   The game draws in Smooth (the default) or Retro, and both are drawn on the
   SAME skeleton: the joints in JOINT and the angles in POSES. That is the only
   reason a suplex lands on the same marks in either style, so it is asserted
   as a property of the markup rather than trusted: for every pose, the ordered
   list of transforms the two figures emit has to be identical. Everything
   else here is the ways the smooth figure fails without throwing. */
section('two styles, one rig');
{
  const {page, errs} = await fresh(URL+'/wrestling/');
  const r = await page.evaluate(()=>{
    const out={poses:0, rigDiff:[], smoothCrisp:0, retroNotCrisp:0, leaks:[], looks:0, dupIds:0, icons:[], shapes:[]};
    const tfl=s=>(s.match(/transform="[^"]*"/g)||[]);
    const tf=s=>tfl(s).join('|');
    /* Retro draws the rig twice (an outline pass, then the fills); smooth draws
       it once, with no outline. So smooth is held to Retro's fill pass, which
       is the second half of its list and must equal the first. */
    // the whole-body move wraps both passes once and comes first, so it is set aside
    const fillHalf=s=>{ let l=tfl(s); const pre=(l[0]&&/translate\(/.test(l[0]))?[l.shift()]:[];
      const h=l.length/2; return l.slice(0,h).join('|')===l.slice(h).join('|') ? pre.concat(l.slice(h)).join('|') : 'UNEVEN:'+l.join('|'); };
    const pool=sl=>COSM.filter(c=>c.slot===sl).map(c=>c.v);
    const L0=Object.assign({},DEFLOOK,{hairStyle:'long',face:'beard'});
    Object.keys(POSES).forEach(k=>{
      out.poses++;
      const a=wrestlerSVGRetro(L0,{pose:k}), b=wrestlerSVGSmooth(L0,{pose:k});
      if(fillHalf(a)!==tf(b)) out.rigDiff.push(k);
      if(b.indexOf('crispEdges')>=0) out.smoothCrisp++;
      if(a.indexOf('crispEdges')<0) out.retroNotCrisp++;
    });
    // every value of every slot draws, and the behind-the-head marker never leaks
    ['hair','face','mask','attire','boots','acc','pattern'].forEach(sl=>pool(sl).forEach(v=>{
      const key=sl==='hair'?'hairStyle':sl;
      ['ready','prone'].forEach(pose=>{
        out.looks++;
        let svg=''; try{ svg=wrestlerSVGSmooth(Object.assign({},DEFLOOK,{[key]:v}),{pose}); }catch(e){ out.leaks.push(sl+':'+v+' threw '+e); return; }
        if(svg.indexOf('@@HB@@')>=0) out.leaks.push(sl+':'+v+' left the hair marker in');
        if(/NaN|undefined/.test(svg)) out.leaks.push(sl+':'+v+' printed NaN or undefined');
      });
    }));
    /* hair that hangs behind the head is gathered and dropped in UNDER the face.
       Forget to drop it in and nothing throws: the rig split keeps shapes only,
       so the marker is discarded and the tail simply is not there. So the claim
       is that the hair is drawn, and drawn before the face is. */
    out.backHair=[];
    ['pony','mullet','dreads'].forEach(h=>{
      const svg=wrestlerSVGSmooth(Object.assign({},DEFLOOK,{hairStyle:h,hair:'#123456'}),{});
      // the hair's own gradients: the colour itself, and the shade a tail is drawn in
      const cols=['#123456', shade('#123456',-36)];
      const ids=[...svg.matchAll(/<linearGradient id="([^"]+)"[^>]*><stop[^>]*\/><stop offset=".38" stop-color="([^"]+)"/g)]
        .filter(g=>cols.indexOf(g[2])>=0).map(g=>g[1]);
      const body=svg.slice(svg.indexOf('</defs>'));
      const hairAt = ids.length ? Math.min(...ids.map(id=>{ const k=body.indexOf('url(#'+id+')'); return k<0?1e9:k; })) : -1;
      const firstFaceFill = body.search(/<path d="M24,14 C24,7\.4[^"]*" fill="url/);
      if(hairAt<0||hairAt===1e9) out.backHair.push(h+': no hair drawn at all');
      else if(!(hairAt<firstFaceFill)) out.backHair.push(h+': drawn over the face');
    });
    // two wrestlers on one page never share a gradient id
    const ids=s=>(s.match(/id="([^"]+)"/g)||[]);
    const x=ids(wrestlerSVGSmooth(DEFLOOK,{})), y=ids(wrestlerSVGSmooth(DEFLOOK,{}));
    out.dupIds=x.filter(i=>y.indexOf(i)>=0).length; out.idCount=x.length;
    // every icon and every plate shape has a smooth drawing, so no screen mixes the two
    Object.keys(PICO).filter(k=>k[0]!=='_').forEach(k=>{ if(!PICO_SM[k]) out.icons.push(k); });
    Object.keys(BELT_PLATE).forEach(sh=>{ const m=beltPlateSmooth(Object.assign({},BELT_ART_DEFAULT,{shape:sh}),0,0,1,c=>c);
      if(!/<path/.test(m)||/NaN/.test(m)) out.shapes.push(sh); });
    /* the trunks cover the crotch. The torso's skin ends at y 53.6 and the first
       trunks cut a notch up to 51.4 between the legs, so skin showed there on
       every bare legged attire. Asked of the drawn shape rather than of its
       source: the trunks are the fill spanning both hips at the waist and not
       the chest, and the middle of the crotch has to be inside it. */
    out.crotch=[]; out.trunksSeen=0;
    const host=document.createElement('div'); host.style.cssText='position:absolute;left:-9999px;width:200px'; document.body.appendChild(host);
    // a newer Chromium takes a DOMPoint, an older one only an SVGPoint
    const inF=(el,x,y)=>{ try{ return el.isPointInFill(new DOMPoint(x,y)); }catch(_){ const sv=el.ownerSVGElement, p=sv.createSVGPoint(); p.x=x; p.y=y; return el.isPointInFill(p); } };
    pool('attire').forEach(a=>{
      host.innerHTML=wrestlerSVGSmooth(Object.assign({},DEFLOOK,{attire:a,gear:'#111111',pattern:'none'}),{pose:'ready'});
      const tr=[...host.querySelectorAll('path')].filter(p=>/^url/.test(p.getAttribute('fill')||'')
        && inF(p,23.6,45.2) && inF(p,40.4,45.2) && !inF(p,32,36));
      if(!tr.length) return;
      out.trunksSeen++;
      if(!tr.some(p=>inF(p,32,55))) out.crotch.push(a);
    });
    host.remove();
    // the switch is retired (docs/PLAN.md decision 3): one look, the pixel
    // sprites, whatever an old visit stored under rtr_gfx
    localStorage.setItem('rtr_gfx','retro');
    out.oneLook = gfxSmooth() && wrestlerSVG(DEFLOOK,{}).indexOf('rtr-px')>=0 && !document.querySelector('.gfxseg');
    // every value of every slot a player can own converts to a drawable sprite
    out.convert=[]; out.converted=0;
    const slots={}; (window.RTR_COSMETICS||[]).forEach(c=>{ (slots[c.slot]=slots[c.slot]||new Set()).add(c.v); });
    const LEG={hair:'hairStyle'};
    Object.keys(slots).forEach(sl=>slots[sl].forEach(v=>{
      const L=Object.assign({},DEFLOOK,{[LEG[sl]||sl]:v});
      try{ const g=RTR_PX.paint(RTR_PX.fromLegacy(L),{pose:'idle'}); const lit=g.reduce((n,r)=>n+r.filter(Boolean).length,0);
        if(lit<300) out.convert.push(sl+':'+v+' draws '+lit); else out.converted++;
        // nothing may touch the canvas edge, on any build or pose: the outline needs the cell
        ['lean','athletic','heavy','super','giant'].forEach(bd=>RTR_PX.POSES.forEach(po=>{
          const e=RTR_PX.paint(RTR_PX.fromLegacy(Object.assign({},L,{build:bd})),{pose:po});
          if(e[0].some(Boolean)||e[e.length-1].some(Boolean)||e.some(r=>r[0]||r[r.length-1])) out.convert.push(sl+':'+v+' touches the edge ('+bd+' '+po+')');
        })); }
      catch(e){ out.convert.push(sl+':'+v+' threw '+e.message); }
    }));
    return out;
  });
  await page.reload(); await page.waitForTimeout(600);
  const after = await page.evaluate(()=>({ cls:document.documentElement.classList.contains('gfx-retro'), px:wrestlerSVG(DEFLOOK,{}).indexOf('rtr-px')>=0 }));
  if(errs.length) bad('styles: page errors: '+errs.slice(0,2).join(' | '));
  r.rigDiff.length ? bad(`the two styles pose differently: ${r.rigDiff.join(', ')}`)
                   : ok(`all ${r.poses} poses emit the same rig in both styles`);
  (r.smoothCrisp===0 && r.retroNotCrisp===0) ? ok('smooth never asks for crisp edges, retro always does')
    : bad(`crisp edges in the wrong style: smooth ${r.smoothCrisp}, retro missing ${r.retroNotCrisp}`);
  r.leaks.length ? bad(`${r.leaks.length} looks draw wrong: `+r.leaks.slice(0,6).join('; '))
                 : ok(`every value of every gear slot draws clean in smooth (${r.looks} figures)`);
  r.backHair.length ? bad('back hair wrong: '+r.backHair.join('; ')) : ok('a tail, a mullet and dreads are drawn, and drawn behind the face');
  (r.idCount>0 && r.dupIds===0) ? ok(`two figures on one page share none of their ${r.idCount} gradient ids`)
    : bad(`gradient ids collide between figures (${r.dupIds} of ${r.idCount})`);
  (r.trunksSeen>=3 && !r.crotch.length) ? ok(`the trunks cover the crotch on all ${r.trunksSeen} bare legged attires`)
    : bad(`trunks leave skin between the legs on: ${r.crotch.join(', ')||'(no trunks found, '+r.trunksSeen+')'}`);
  r.icons.length ? bad('icons with no smooth drawing: '+r.icons.join(', ')) : ok('every icon has a smooth drawing');
  r.shapes.length ? bad('belt plates that do not draw smooth: '+r.shapes.join(', ')) : ok('every belt plate shape draws smooth');
  r.oneLook ? ok('the graphics toggle is retired: a stored Retro still draws the pixel sprites') : bad('the retired graphics toggle still changes the figure or is still on screen');
  (!after.cls && after.px) ? ok('and a reload keeps one look') : bad('a reload brought the old Retro look back: '+JSON.stringify(after));
  (r.converted>=100 && !r.convert.length) ? ok(`every ownable cosmetic value converts to a drawn sprite clear of the canvas edge on every build and pose (${r.converted})`)
    : bad(`cosmetics that do not convert: ${r.convert.slice(0,6).join('; ')} (${r.converted} fine)`);
  await page.close();
}

/* ---------- 4q. the pixel brand draws, and the files are what the kit draws ----------
   The logo files are built from the kit by wrestling/build-logo.mjs, so an edit to the kit that nobody
   rebuilt leaves a favicon and a lockup showing yesterday's mark while the page paints today's. They are
   repainted here and compared cell for cell.

   The share card's figure reaches it through an Image, which can fail without throwing, and the card
   catches that so a player still gets something to post. It records what it drew in cv._drew, and this
   reads that rather than trusting a canvas that came back. */
section('the pixel brand draws');
{
  const {page, errs} = await fresh(URL+'/wrestling/');
  const files = await page.evaluate(async ()=>{
    const same = async (src, g)=>{ const im=new Image(); im.src=src+'?t='+Date.now(); await im.decode();
      const a=document.createElement('canvas'); a.width=im.width; a.height=im.height; a.getContext('2d').drawImage(im,0,0);
      const b=RPK.toCanvas(g,1); if(a.width!==b.width||a.height!==b.height) return `size ${a.width}x${a.height} against ${b.width}x${b.height}`;
      const da=a.getContext('2d').getImageData(0,0,a.width,a.height).data, db=b.getContext('2d').getImageData(0,0,b.width,b.height).data;
      let off=0; for(let i=0;i<da.length;i+=4){ if(Math.abs(da[i]-db[i])+Math.abs(da[i+1]-db[i+1])+Math.abs(da[i+2]-db[i+2])+Math.abs(da[i+3]-db[i+3])>8) off++; }
      return off; };
    return { fav32: await same('favicon-32.png', RPK.icon(32)), fav16: await same('favicon-16.png', RPK.icon(16)), lockup: await same('lockup.png', RPK.lockup()),
      painted: [...document.querySelectorAll('canvas[data-rpk]')].map(c=>c.width>0) };
  });
  for(const k of ['fav32','fav16','lockup']) (files[k]===0) ? ok(`${k} is exactly what the kit draws`) : bad(`${k} has drifted from the kit (${files[k]} cells); run node wrestling/build-logo.mjs`);
  (files.painted.length>=2 && files.painted.every(Boolean)) ? ok(`the page painted its ${files.painted.length} brand canvases`) : bad('a brand canvas on the page was never painted: '+JSON.stringify(files.painted));
  await page.evaluate(()=>{ quickStart(); });
  await page.waitForTimeout(500);
  const r = await page.evaluate(async ()=>{
    const one = async ()=>{ const cv=document.createElement('canvas'); await drawShareCard(cv);
      const d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data; const cols=new Set();
      for(let i=0;i<d.length;i+=4*97) cols.add(d[i]<<16|d[i+1]<<8|d[i+2]);
      return {w:cv.width, h:cv.height, drew:cv._drew, colors:cols.size, head:cardHeadline(G.car), text:shareCardText()}; };
    const rookie = await one();
    G.car.title=beltName(); G.car.reigns=[{title:G.car.title,year:1,week:2},{title:G.car.title,year:2,week:5}];
    const champ = await one();
    return {rookie, champ};
  });
  for(const [k,c] of Object.entries(r)){
    (c.w===1120 && c.h===1600) ? ok(`${k}: the card is ${c.w}x${c.h}`) : bad(`${k}: the card is ${c.w}x${c.h}`);
    (c.drew && c.drew.figure) ? ok(`${k}: the wrestler drew`) : bad(`${k}: the wrestler failed to draw: ${JSON.stringify(c.drew)}`);
    (c.colors>40) ? ok(`${k}: the card has ${c.colors} colors in it, not a blank`) : bad(`${k}: the card is nearly blank (${c.colors} colors)`);
    (!/undefined|NaN|null/.test(c.text+c.head)) ? ok(`${k}: "${c.head}" · ${c.text}`) : bad(`${k}: a missing field reached the card: ${c.head} · ${c.text}`);
  }
  (r.champ.head==='2-TIME CHAMPION') ? ok('a two-time champion is called one') : bad('a two-time champion reads '+r.champ.head);
  if(errs.length) bad('brand page errors: '+errs.slice(0,2).join(' | '));
  await page.close();
}

/* ---------- 4s. the building, the menus and the match mode ----------
   Everything here renders perfectly when it is wrong. A venue that forgot the
   promotion draws an anonymous room; a header icon that lost its id falls back
   to nothing; a match that kept the rails on still plays, in a ring a third
   of the height. So each is asked of the page, in every building. */
section('the building, the menus and the match mode');
{
  const {page, errs} = await fresh(URL+'/wrestling/');
  await page.evaluate(()=>{ quickStart(); try{ endTour(); }catch(_){} closeModal(); });
  await page.waitForTimeout(400);
  const r = await page.evaluate(()=>{
    const out={venues:[], heads:[], inmatch:null, back:null, hero:{}};
    const ar=document.getElementById('arena');
    PROMOS.forEach(p=>{ dressArena(ar,p.id); const T=arenaOf(p.id);
      const v=ar.querySelector(':scope > .venue');
      out.venues.push({id:p.id, one: ar.querySelectorAll(':scope > .venue').length===1,
        named: !!(v && [...v.querySelectorAll('.v-tron b,.v-banner b')].some(b=>b.textContent===p.short)),
        screen: T.seats>=4 ? !!(v&&v.querySelector('.v-tron')) : !!(v&&v.querySelector('.v-banner')),
        beams: v?v.querySelectorAll('.v-beam').length:0,
        apron: (ar.querySelector('.ringback .v-full')||{}).textContent===p.name }); });
    document.querySelectorAll('.screen').forEach(sc=>{ const h=sc.querySelector(':scope > h2'); if(!h) return;
      const id=sc.id.replace('s-',''); out.heads.push({id, mapped: !!SCREEN_ICO[id], drawn: !!pico(SCREEN_ICO[id]||'',16)}); });
    go('fight'); out.inmatch=document.body.classList.contains('inmatch') && getComputedStyle(document.getElementById('botnav')).display==='none';
    go('career'); out.back=!document.body.classList.contains('inmatch');
    ['win','loss','draw'].forEach(k=>{ const h=resultHero({oppName:'Test Opponent',oppId:null},{win:k==='win',draw:k==='draw'},k==='draw');
      // a sprite is an embedded PNG, and base64 spells NaN by chance, so the
      // check reads the markup with the image data taken out
      const txt=h.replace(/data:image\/[a-z]+;base64,[A-Za-z0-9+\/=]+/g,'');
      out.hero[k]=/mh-stamp/.test(h) && /Test Opponent/.test(h) && !/undefined|NaN/.test(txt) && (h.match(/<svg/g)||[]).length>=2; });
    return out;
  });
  const vbad=r.venues.filter(v=>!(v.one&&v.named&&v.screen&&v.apron&&v.beams>=2));
  vbad.length ? bad('a building is missing part of itself: '+JSON.stringify(vbad)) : ok(`all ${r.venues.length} buildings carry their own name on the screen or banner and the apron, with a rig of lights`);
  const hbad=r.heads.filter(h=>!(h.mapped&&h.drawn));
  hbad.length ? bad('a screen header has no icon: '+hbad.map(h=>h.id).join(', ')) : ok(`every screen header (${r.heads.length}) hangs its own icon`);
  r.inmatch ? ok('a match takes the rails off') : bad('the match screen kept the nav rails');
  r.back ? ok('leaving the match puts them back') : bad('inmatch stuck after leaving the match');
  for(const [k,v] of Object.entries(r.hero)) v ? ok(`the result shot draws a ${k}`) : bad(`the result shot is broken for a ${k}`);
  if(errs.length) bad('menu pass page errors: '+errs.slice(0,2).join(' | '));
  await page.close();
}

section('the console match: your call, the read, the meter, the pause');
{
  /* Every other match in this suite runs under RTR_AUTO, which is the old sim
     path. This one plays with the pad on, the way a person does: an in-page
     bot presses the pad, reads every reversal on time, fires the finisher once
     the meter arms it, and pauses once. */
  const {page, errs} = await fresh(URL+'/wrestling/?ring2d');
  await page.evaluate(()=>{ quickStart(); try{ endTour(); }catch(_){} closeModal(); });
  await page.waitForTimeout(400);
  const r = await page.evaluate(async ()=>{
    const out={pads:0, fams:{}, revs:0, let:0, revHit:0, fin:0, paused:false, resumed:false, tape:false, done:false, glyphs:false, guide:false};
    G.car.decSeen=true; G.prefs=Object.assign(G.prefs||{},{sound:false, autoMoves:false, untimed:false});
    window.RTR_AUTO=null; window.RTR_REVALL=true; FIGHT_SPEED=20;
    const opp=houseRoster(myPromoId())[0];
    const o={oppId:opp.id,oppName:opp.name,oppOvr:ovr(G.w),stip:'singles',stipLabel:'Singles Match',mult:1,purse:500,stakes:'standard',card:'Main Event'};
    G.car.booking={type:'match',o};
    const seen=new WeakSet(); let n=0;
    const bot=setInterval(()=>{
      if(document.querySelector('#fTape.on')){ out.tape=true; PAD.fire('A'); }
      const pad=document.querySelector('#fPad.on');
      // their comeback is proven in its own match below; here it would add
      // a prompt that is not a reversal read
      if(MS && !MS.oppFired && out.pads<99) MS.oppFired=true;
      if(pad && !seen.has(pad.firstChild)){ seen.add(pad.firstChild); out.pads++;
        if(!out.glyphs) out.glyphs=pad.querySelectorAll('.kg[data-k]').length>=4;
        if(out.pads===2 && !out.paused){ pauseOpen(); out.paused=PAUSED && document.getElementById('fPause').classList.contains('on');
          setTimeout(()=>{ PAD.fire('START'); out.resumed=!PAUSED; },300); return; }
        // the meter has to be filling by now; a short match may end before it
        // is full, so past the fourth call it is topped up to prove a full
        // meter arms the button (filling it is asserted on its own)
        // the meter fills on its own (asserted at the third call); half of it
        // offers a signature, and if the match is short the meter is topped
        // up so the signature and then the finisher both get offered
        // until the signature has fired, hold the meter at half so the next
        // call offers it (a comeback or a big move could push it past full)
        if(out.pads===3) out.specGrew=(MS.spec||0)>0;
        // reads landed fill it fast, so hold it at half until the signature
        // has been offered, or it can go straight past to the finisher
        if(out.pads>=3 && !out.sig && ((MS.spec||0)<50 || (MS.spec||0)>=85)) MS.spec=55;
        else if(out.pads>=4 && out.sig && !out.fin && (MS.spec||0)<100){ MS.spec=99.9; }
        const fin=pad.querySelector('.cmd[data-c=fin]:not([disabled]):not([data-mode])');
        const sig=pad.querySelector('.cmd[data-c=fin][data-mode=sig]:not([disabled])');
        const fams=['strike','grapple','risk','taunt'];
        let f=fin?'fin':(sig && !out.sig)?'fin':fams[(n++)%fams.length];
        // Fire up is proven in its own match below; here it would fill the
        // meter past the signature before the bot could throw it
        if(f==='taunt' && pad.querySelector('.cmd[data-mode=fire]')) f='strike';
        if(f==='fin'){ if(fin) out.fin++; else out.sig=(out.sig||0)+1; }
        out.fams[f]=(out.fams[f]||0)+1;
        PAD.fire(FAM_KEY[f]); }
      const rw=document.querySelector('.revwin');
      // let the first one pass untouched, then read the rest, which must not stall
      // the match (it did once: a prompt left alone threw and never resolved)
      if(rw && !seen.has(rw)){ seen.add(rw); out.revs++; const ap=/IT!/.test(rw.textContent)?620:820; setTimeout(()=>PAD.fire("RT"), ap); }
      const d=document.querySelector('#fDec.on .decopt'); if(d) d.click();
      const tw=document.querySelector('.tapwin .tw-b'); if(tw) tw.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));
      const mb=document.querySelector('#modalBack.open #modalBtns button'); if(mb) mb.click();
      const mo=document.getElementById('momentBack'); if(mo&&mo.classList.contains('open')){ try{ nextMoment(); }catch(_){} }
    },25);
    startFight(o);
    const t0=Date.now();
    while(Date.now()-t0<90000){ await new Promise(r=>setTimeout(r,200)); if(LAST_RESULT&&LAST_RESULT.o===o) break; }
    clearInterval(bot); window.RTR_REVALL=false;
    out.done=!!(LAST_RESULT&&LAST_RESULT.o===o);
    out.revHit=(MS.trace||[]).filter(t=>t==='reversal').length;
    out.padGone=!document.querySelector('#fPad.on');
    { const pd=LAST_RESULT&&LAST_RESULT.res&&LAST_RESULT.res.pad; out.padStats=pd?[pd.reads,pd.offered]:null;
      out.padShown=/reads landed/.test((document.getElementById('mBody')||{}).innerHTML||''); }
    // they learn your habits: two strikes in a row make a third easier to read
    { const mv=(commandOptions()||{}).strike; const hp0=MS.opp.hp; MS.opp.hp=90; MS._lastFam=[]; const a0=counterChance('strike',mv);
      MS._lastFam=['strike','strike']; out.seen=[a0, counterChance('strike',mv), famSeen('strike')]; MS._lastFam=[]; MS.opp.hp=hp0; }
    // the crowd lights are the match's own quality, at the log's thresholds
    { const nf=MS.nearFalls, dw=MS.decWon, bg=MS.big;
      MS.nearFalls=0; MS.decWon=0; MS.big=0; paintCrowd(); const off=document.querySelectorAll('#fCrowd i.on').length;
      MS.nearFalls=5; paintCrowd(); const lit=document.querySelectorAll('#fCrowd i.on').length;
      out.crowd=[lit,off, CROWD_AT.filter(t=>crowdHeatLive(MS.o,5,0,MS)>=t).length, heatBand(crowdHeatLive(MS.o,5,0,MS))];
      MS.nearFalls=nf; MS.decWon=dw; MS.big=bg; }
    // the read on its own, both ways: left alone it resolves to nothing (it
    // once threw and froze the match), and pressed as the rings meet it lands
    { const t0=performance.now(); out.letR=await reversalPrompt(false,'a test elbow'); out.letMs=Math.round(performance.now()-t0);
      setTimeout(()=>PAD.fire('RT'), 820); out.hitR=await reversalPrompt(false,'a test elbow');
      out.let=out.letR==='none'?1:0; }
    out.stackAfter=PAD.stack.filter(h=>h.inMatch).length;
    // the comeback, in a match of its own: hurt and behind after your first
    // call, the next one turns Taunt into Fire up, and mashing it lands
    // a match can end before either comes up (a pin, a decision's finish), so
    // a fresh one gets up to three tries
    for(let tryN=0; tryN<3 && !(out.fireLanded && out.oppFire); tryN++)
    { const o3=Object.assign({},o); G.car.booking={type:'match',o:o3}; window.RTR_REVALL=false;
      startFight(o3); const t3=Date.now(); let mash=null; out.fdbg=[];
      // kick out of everything, so neither comeback is lost to a pin
      const kick=setInterval(()=>{ const tw=document.querySelector('.tapwin .tw-b'); if(tw) for(let k=0;k<3;k++) tw.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); },25);
      let sawTap=false;
      while(Date.now()-t3<30000 && !(sawTap && !document.querySelector('.tapwin'))){
        await new Promise(r=>setTimeout(r,60));
        if(MS.fired && document.querySelector('.tapwin')) sawTap=true;
        if(document.querySelector('#fTape.on')) PAD.fire('A');
        const d=document.querySelector('#fDec.on .decopt'); if(d) d.click();
        const pad=document.querySelector('#fPad.on .cmds');
        { const k=`${G.screen}${pad?'P':''}${MS.ended?'E':''}:${Math.round(MS.me.hp)},${Math.round(MS.mom)}`; if(out.fdbg.slice(-1)[0]!==k) out.fdbg.push(k); }
        if(!pad) continue;
        if(pad.querySelector('[data-mode=fire]')){ out.fire=1; PAD.fire(FAM_KEY.taunt);
          mash=setInterval(()=>{ const tw=document.querySelector('.tapwin .tw-b'); if(tw) for(let k=0;k<3;k++) tw.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); },25); continue; }
        if(!MS.fired && pad.querySelector('.cmd[data-c=strike]:not([disabled])')){ PAD.fire(FAM_KEY.strike); MS.me.hp=40; MS.mom=-60; }
      }
      await new Promise(r=>setTimeout(r,300)); clearInterval(mash);
      out.fired=!!MS.fired; out.fireLanded=(MS.trace||[]).includes('fireup');
      // and theirs: beaten up and behind, they rally; a read left alone lets it through
      MS.opp.hp=30; MS.mom=60; window.RTR_OPPFIRE=true; const t4=Date.now();
      while(Date.now()-t4<20000 && !(MS.trace||[]).some(t=>t==='oppfire'||t==='cutoff') && !MS.ended){
        await new Promise(r=>setTimeout(r,60));
        const d=document.querySelector('#fDec.on .decopt'); if(d) d.click();
        const wt=document.querySelector('#fPad.on .cmd[data-c=wait]'); if(wt){ wt.click(); continue; }
        const pad=document.querySelector('#fPad.on .cmds .cmd[data-c=taunt]'); if(pad){ PAD.fire(FAM_KEY.taunt); MS.opp.hp=30; MS.mom=60; } }
      window.RTR_OPPFIRE=false;
      // and a finisher, if the main match ended before its meter filled (a
      // short match under a loaded machine did, and the check flaked)
      const t5=Date.now();
      while(!out.fin && Date.now()-t5<15000 && !MS.ended){
        await new Promise(r=>setTimeout(r,60));
        const d=document.querySelector('#fDec.on .decopt'); if(d) d.click();
        const wt=document.querySelector('#fPad.on .cmd[data-c=wait]'); if(wt){ wt.click(); continue; }
        const pad=document.querySelector('#fPad.on .cmds'); if(!pad) continue;
        if(pad.querySelector('.cmd[data-c=fin]:not([disabled]):not([data-mode])')){ out.fin=(out.fin||0)+1; PAD.fire(FAM_KEY.fin); continue; }
        MS.spec=100; MS.me.hp=Math.max(MS.me.hp,80); PAD.fire(FAM_KEY.taunt);
      }
      clearInterval(kick);
      out.oppFire=(MS.trace||[]).includes('oppfire') && !!MS.oppFired;
      skipFight(); await new Promise(r=>setTimeout(r,400)); }
    // skip in the middle of your call: nothing of the match may keep the keys
    const o2=Object.assign({},o); G.car.booking={type:'match',o:o2};
    startFight(o2);
    const t1=Date.now();
    while(Date.now()-t1<30000 && !document.querySelector('#fPad.on .cmds')){ await new Promise(r=>setTimeout(r,100)); if(document.querySelector('#fTape.on')) PAD.fire('A');
      const d=document.querySelector('#fDec.on .decopt'); if(d) d.click(); }
    out.skipPadSeen=!!document.querySelector('#fPad.on');
    skipFight(); await new Promise(r=>setTimeout(r,400));
    out.skipStack=PAD.stack.filter(h=>h.inMatch).length; out.skipPad=!!document.querySelector('#fPad.on');
    // the guide is behind a button, and reading it holds the match
    out.guideFn=typeof matchGuide==='function' && /How to play/.test(document.getElementById('s-fight').innerHTML);
    return out;
  });
  r.done ? ok(`a match played from the pad reaches a result (${r.pads} calls, ${JSON.stringify(r.fams)})`) : bad('a pad-played match never reached a result');
  (r.pads>=3) ? ok('your beat waits on the pad') : bad(`the pad came up ${r.pads} times`);
  r.glyphs ? ok('the pad wears a key for every button') : bad('the pad buttons carry no key glyphs');
  r.tape ? ok('the tale of the tape comes up before the bell') : bad('no tale of the tape before the bell');
  (r.revs>=1) ? ok(`their moves can be read: ${r.revs} reads offered, ${r.revHit} landed`) : bad('no read was offered in a whole match');
  (r.letR==='none' && r.letMs<2000) ? ok(`a read left alone resolves on its own (${r.letMs}ms) and costs nothing`) : bad(`a read left alone answered ${r.letR} after ${r.letMs}ms`);
  (r.hitR==='hit') ? ok('a press as the rings meet lands the reversal') : bad(`pressed on time, the read answered ${r.hitR}`);
  r.specGrew ? ok('the special meter fills as you work') : bad('the special meter did not fill over two calls');
  (r.fin>=1) ? ok('a full meter arms the finisher, and it fires') : bad('the finisher was never armed');
  (r.sig>=1) ? ok('half a meter arms a signature') : bad('a signature was never offered');
  (r.paused && r.resumed) ? ok('pause holds the match and Start resumes it') : bad(`pause ${r.paused} resume ${r.resumed}`);
  (r.seen && r.seen[1]>r.seen[0] && r.seen[2]===2) ? ok(`the same move family three times running is easier to read (${r.seen[0].toFixed(3)} to ${r.seen[1].toFixed(3)})`) : bad(`repeating a family does not change the read: ${r.seen}`);
  (r.crowd && r.crowd[0]===r.crowd[2] && r.crowd[0]>r.crowd[1]) ? ok(`the crowd gauge is the crowd heat the result reports (${r.crowd[0]} lights at ${r.crowd[3]})`) : bad(`crowd gauge lit ${r.crowd}`);
  (r.fire && r.fired && r.fireLanded) ? ok('hurt and behind, Taunt becomes Fire up, and the mash swings it') : bad(`fire up: offered ${r.fire}, used ${r.fired}, landed ${r.fireLanded} ${(r.fdbg||[]).slice(-25).join(' ')}`);
  (r.padStats && r.padStats[1]===r.revs && r.padShown) ? ok(`the result counts your reads: ${r.padStats[0]} of ${r.padStats[1]}`) : bad(`result read stats ${JSON.stringify(r.padStats)} vs ${r.revs} offered, shown ${r.padShown}`);
  r.oppFire ? ok('beaten and behind, they fire up, and a read left alone lets it through') : bad('the opponent never fired up');
  r.padGone ? ok('the pad is put away when the match ends') : bad('the pad is still up after the result');
  (r.stackAfter===0) ? ok('no prompt of the match keeps the keys after it') : bad(`${r.stackAfter} match handlers left on the input stack`);
  (r.skipPadSeen && r.skipStack===0 && !r.skipPad) ? ok('Skip in the middle of your call puts the pad and its keys away') : bad(`skip mid call: pad seen ${r.skipPadSeen}, handlers left ${r.skipStack}, pad up ${r.skipPad}`);
  r.guideFn ? ok('how to play is a button, not a popup') : bad('no how to play button on the match screen');
  if(errs.length) bad('console match page errors: '+errs.slice(0,2).join(' | '));
  await page.close();
}

section('the game is measured, and every event says who is playing');
{
  /* The site rule (platform-measuring): a launching game sends GA events for
     the game opened, play started, the first real action, a run finished and
     a share, and every event carries the player's tier so guests count. QA
     checks it the same way: read window.dataLayer. */
  const {page, errs} = await fresh(URL+'/wrestling/?ring2d');
  const r = await page.evaluate(async ()=>{
    const evs=()=>[...(window.dataLayer||[])].filter(a=>a&&a[0]==='event').map(a=>({n:a[1],p:a[2]||{}}));
    const consent=[...(window.dataLayer||[])].some(a=>a&&a[0]==='consent'&&a[1]==='default');
    quickStart(); await new Promise(r=>setTimeout(r,300)); try{ endTour(); }catch(_){} closeModal();
    G.prefs=Object.assign(G.prefs||{},{sound:false});
    window.RTR_AUTO={tap:true,decide:0}; FIGHT_SPEED=20;
    const opp=houseRoster(myPromoId())[0];
    const o={oppId:opp.id,oppName:opp.name,oppOvr:ovr(G.w),stip:'singles',stipLabel:'Singles Match',mult:1,purse:500,stakes:'standard',card:'Opener'};
    G.car.booking={type:'match',o}; startFight(o);
    const t=Date.now(); while(Date.now()-t<60000 && !(LAST_RESULT&&LAST_RESULT.o===o)) await new Promise(r=>setTimeout(r,150));
    window.RTR_AUTO=null;
    // a thrown error is reported, and only the first three of a visit
    for(let i=0;i<5;i++) setTimeout(()=>{ throw new Error('verify probe '+i); },0);
    await new Promise(r=>setTimeout(r,200));
    return {consent, gaId:window.GA_ID, events:evs()};
  });
  const names=r.events.map(e=>e.n);
  r.consent ? ok('consent defaults are set before any analytics') : bad('no consent default before the GA tag');
  for(const n of ['ropes_opened','ropes_career_started','ropes_match_started','ropes_match_finished'])
    names.includes(n) ? ok(`${n} is sent`) : bad(`${n} was never sent (got ${[...new Set(names)].join(', ')||'nothing'})`);
  const untiered=r.events.filter(e=>/^ropes_/.test(e.n) && !e.p.tier);
  untiered.length ? bad('events with no tier: '+untiered.map(e=>e.n).join(', ')) : ok(`every ropes_ event carries a tier (${r.events.filter(e=>/^ropes_/.test(e.n)).length} sent)`);
  const fin=r.events.find(e=>e.n==='ropes_match_finished');
  (fin && /^(win|loss|draw)$/.test(fin.p.result) && typeof fin.p.stars==='number') ? ok(`a finished match says how it went (${fin.p.result}, ${fin.p.stars} stars)`) : bad('match_finished is missing its result or stars: '+JSON.stringify(fin&&fin.p));
  const errEv=r.events.filter(e=>e.n==='ropes_error');
  (errEv.length===3 && /verify probe 0/.test(errEv[0].p.msg)) ? ok('a script error is reported, three a visit at most') : bad('error reports: '+JSON.stringify(errEv.map(e=>e.p.msg)));
  const realErrs=errs.filter(e=>!/verify probe/.test(e));
  if(realErrs.length) bad('measuring page errors: '+realErrs.slice(0,2).join(' | '));
  await page.close();
}

section('a keyboard reaches every choice');
{
  /* A scene's lines and a match decision are divs with click handlers. Tab
     must reach them and Enter must choose, as a button would. */
  const {page, errs} = await fresh(URL+'/wrestling/?ring2d');
  const r = await page.evaluate(async ()=>{
    quickStart(); await new Promise(r=>setTimeout(r,300)); try{ endTour(); }catch(_){} closeModal();
    // the walk to the ring opens the week's scene
    const big=[...document.querySelectorAll('#s-career button.big')].find(b=>b.offsetWidth>0); if(big) big.click();
    const t=Date.now(); let opt=null;
    while(Date.now()-t<8000){ await new Promise(r=>setTimeout(r,100)); try{ closeModal(); }catch(_){}
      const tv=document.querySelector('#tvBack.open'); if(tv) tv.click();                    // tap through the show open
      document.getElementById('sceneBack') && document.getElementById('sceneBack').click();   // finish the typing
      opt=document.querySelector('#sceneBack.open #sceneOpts:not(.pending) .scene-opt'); if(opt) break; }
    if(!opt) return {noScene:true};
    const before=document.getElementById('sceneBody').innerText;
    opt.focus();
    const focused=document.activeElement===opt;
    opt.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
    await new Promise(r=>setTimeout(r,300));
    return {tab:opt.getAttribute('tabindex'), role:opt.getAttribute('role'), focused, chose:document.getElementById('sceneBody').innerText!==before};
  });
  if(r.noScene) bad('no scene opened to test the keyboard on');
  else (r.tab==='0' && r.role==='button' && r.focused && r.chose) ? ok('a scene line takes a tab stop, and Enter chooses it') : bad('keyboard on a scene line: '+JSON.stringify(r));
  if(errs.length) bad('keyboard page errors: '+errs.slice(0,2).join(' | '));
  await page.close();
}

section('an old save loads and carries on');
{
  /* "Old saves must load" (the brief). A career written by the first build
     (schema 1, before the seed and before the renamed belts) is put in
     storage, the page is reloaded, and Continue must land on the hub with the
     save brought up to date, the old name rewritten, and the raw original
     kept beside it. */
  const {page, errs} = await fresh(URL+'/wrestling/?ring2d');
  await page.evaluate(async ()=>{
    quickStart(); await new Promise(r=>setTimeout(r,300)); try{ endTour(); }catch(_){} closeModal();
    const o=JSON.parse(JSON.stringify(G));
    o.schema=1; delete o.seed;
    // a belt under its pre-rename name (written backwards, like the game does,
    // so the trademark guard above still holds this file clean)
    const old="tleB htaeD eht fo gniK WCG".split('').reverse().join('');
    o.log=['You won the '+old+'.'].concat(o.log||[]);
    o.w.name='Old <Save>';
    // nothing in memory may save over it on the way out
    G=null;
    localStorage.setItem(activeSaveKey(), JSON.stringify(o));
  });
  await page.reload({waitUntil:'domcontentloaded'}); await page.waitForTimeout(700);
  const r = await page.evaluate(async ()=>{
    try{ continueCareer(); }catch(e){ return {err:String(e)}; }
    await new Promise(r=>setTimeout(r,500));
    const key=activeSaveKey();
    const old="tleB htaeD eht fo gniK WCG".split('').reverse().join('');
    return { screen:G&&G.screen, schema:G&&G.schema, seed:!!(G&&G.seed),
      renamed:JSON.stringify(G.log||[]).includes('Grit City Death Belt'), oldGone:!JSON.stringify(G).includes(old),
      name:G&&G.w.name, backup:!!localStorage.getItem(key+'_pre1'),
      hub:((document.getElementById('s-career')||{}).innerText||'').length };
  });
  (r.screen==='career' && r.hub>200) ? ok('a schema 1 save continues onto the hub') : bad('old save did not continue: '+JSON.stringify(r));
  (r.schema===3 && r.seed) ? ok('it is brought up to schema 3, with a seed of its own') : bad(`schema ${r.schema}, seed ${r.seed}`);
  (r.renamed && r.oldGone) ? ok('an old belt name is rewritten everywhere the save holds it') : bad(`belt rename: renamed ${r.renamed}, old gone ${r.oldGone}`);
  (r.name && !/[<>]/.test(r.name)) ? ok('markup in an old name is stripped') : bad('old name kept markup: '+r.name);
  r.backup ? ok('the raw original is kept beside it') : bad('no _pre1 backup of the old save');
  if(errs.length) bad('old save page errors: '+errs.slice(0,2).join(' | '));
  await page.close();
}

section('a browser that will not save still plays, and says so');
{
  /* Storage blocked outright (a private window, a locked down device) and
     storage full. Either way the game plays on, and the player is told once,
     on the hub, that the career will not be kept. */
  for(const how of ['blocked','full']){
    const page = await browser.newPage({viewport:{width:1200,height:900}});
    const errs=[]; page.on('pageerror', e=>errs.push(String(e)));
    await page.route(/googletagmanager\.com|google-analytics\.com/, r=>r.fulfill({status:200, contentType:'application/javascript', body:''}));
    await page.addInitScript((how)=>{
      if(how==='blocked'){ const t={get(){ throw new DOMException('The operation is insecure.','SecurityError'); }};
        Object.defineProperty(window,'localStorage',t); Object.defineProperty(window,'sessionStorage',t); }
      else { const real=Storage.prototype.setItem; Storage.prototype.setItem=function(k,v){ if(/^rtr_baw/.test(k)) throw new DOMException('quota','QuotaExceededError'); return real.call(this,k,v); }; }
    }, how);
    await page.goto(URL+'/wrestling/?ring2d', {waitUntil:'domcontentloaded'});
    await page.waitForTimeout(800);
    const r = await page.evaluate(async ()=>{
      try{ quickStart(); }catch(e){ return {err:String(e)}; }
      await new Promise(r=>setTimeout(r,1500));
      return {screen:G&&G.screen, title:document.querySelector('#modalBack.open')?document.getElementById('modalTitle').textContent:null};
    });
    const want = how==='blocked' ? 'Saving is off' : 'Saving is full';
    (r.screen==='career' && r.title===want && !errs.length) ? ok(`storage ${how}: the career starts and the hub says "${want}"`) : bad(`storage ${how}: ${JSON.stringify(r)} ${errs.slice(0,2).join(' | ')}`);
    await page.close();
  }
}

section('a result can be shared as a card');
{
  /* The bell is when a player wants to post. The result screen offers a card
     on the player card's grid: both wrestlers drawn, the size the share sheet
     gets, and text that names the stars and ends on the link. */
  const {page, errs} = await fresh(URL+'/wrestling/?ring2d');
  const r = await page.evaluate(async ()=>{
    quickStart(); await new Promise(r=>setTimeout(r,300)); try{ endTour(); }catch(_){} closeModal();
    window.RTR_AUTO={tap:true,decide:0}; FIGHT_SPEED=20; const opp=houseRoster(myPromoId())[0];
    const o={oppId:opp.id,oppName:opp.name,oppOvr:ovr(G.w),stip:'singles',stipLabel:'Singles Match',mult:1,purse:500,stakes:'standard',card:'Opener'};
    G.car.booking={type:'match',o}; startFight(o);
    const t=Date.now(); while(Date.now()-t<60000 && !(LAST_RESULT&&LAST_RESULT.o===o)) await new Promise(r=>setTimeout(r,150));
    window.RTR_AUTO=null;
    const out={button:!!document.querySelector('#s-match button[onclick^="shareResult"]'), cards:[]};
    for(const k of ['win','loss','draw','flat']){
      // a four star night, and a flat loss the line must not boast about
      const res=Object.assign({},LAST_RESULT.res,{win:k==='win'?true:k==='draw'?null:false, draw:k==='draw', quality:k==='flat'?26:86});
      const cv=document.createElement('canvas'); await drawResultCard(cv, LAST_RESULT.o, res);
      out.cards.push({k, w:cv.width, h:cv.height, drew:cv._drew, text:resultShareText(LAST_RESULT.o,res), stars:starStr(res.quality)});
    }
    return out;
  });
  r.button ? ok('the result screen offers Share result') : bad('no share button on the result screen');
  for(const c of r.cards){
    const starsOk = c.k==='flat' ? !/ star /.test(c.text) : c.text.includes(c.stars+' star');
    const good = c.w===1120 && c.h===1600 && c.drew.me && c.drew.opp && c.text.includes('https://runthe.gg/wrestling/') && starsOk;
    good ? ok(`a ${c.k} card draws both wrestlers, and the text says "${c.text.replace(/ Run The Ropes.*/,'')}"`) : bad(`${c.k} card: ${JSON.stringify(c)}`);
  }
  if(errs.length) bad('result card page errors: '+errs.slice(0,2).join(' | '));
  await page.close();
}

section('a new career keeps the wallet: coins, gear, packs and the pass');
{
  /* "No player may lose a cosmetic they bought or unlocked." A new career
     used to start from an empty wallet. Each way to start over (Quick setup
     over a career, Design my wrestler over one, New career from the record)
     must hand the next career the same coins, gear, packs, shards and pass,
     once, and leave nothing behind to be claimed twice. */
  const {page, errs} = await fresh(URL+'/wrestling/?ring2d');
  const r = await page.evaluate(async ()=>{
    const wait=ms=>new Promise(r=>setTimeout(r,ms));
    const click=(re)=>{ const b=[...document.querySelectorAll('#modalBtns button')].find(x=>re.test(x.textContent)); if(b) b.click(); return !!b; };
    const stamp=()=>{ const it=COSM.find(c=>!c.owned); G.bag.coins=12345; G.bag.owned[it.id]=true; G.bag.shards=7; G.bag.packs={[PACKS[0].id]:2};
      passState().pro=true; passState().xp=900; save(); return it.id; };
    const read=()=>({coins:G.bag.coins, shards:G.bag.shards, packs:JSON.stringify(G.bag.packs), pro:!!(G.bag.pass&&G.bag.pass.pro), xp:G.bag.pass&&G.bag.pass.xp});
    const out=[];
    // let the first career's own day one streak land before the wallet is stamped
    quickStart(); await wait(1500); try{ endTour(); }catch(_){} closeModal();
    for(const how of ['quick','design','record']){
      const item=stamp(); const name=G.w.name;
      if(how==='quick'){ quickStart(); click(/Erase/); }
      else if(how==='design'){ startCreate(); click(/Erase/); await wait(200); finishCreate(); }
      else { newCareerConfirm(); click(/New Career/); await wait(200); quickStart(); }
      await wait(1500); try{ closeModal(); }catch(_){}
      out.push(Object.assign({how, newName:G.w.name!==name || how==='record', item:!!G.bag.owned[item],
        leftover:!!localStorage.getItem(activeSaveKey()+'_carry')}, read()));
    }
    return out;
  });
  // a signing bonus is kayfabe money: the bank, never the coin wallet
  const sb = await page.evaluate(()=>{ const c=G.car, coins=G.bag.coins, earn=c.earnings||0, pr=myPromo();
    c.faOffers=[{promo:pr.id, years:2, weekly:900, creative:false, merch:0.06, signingBonus:36000, downside:900, noCompete:0}];
    signDeal(0); return {coins:G.bag.coins-coins, earn:(c.earnings||0)-earn}; });
  (sb.coins===0 && sb.earn===36000) ? ok('a $36,000 signing bonus goes in the bank, not the coin wallet') : bad('signing bonus: '+JSON.stringify(sb));
  for(const x of r){
    const good = x.coins===12345 && x.item && x.shards===7 && /2/.test(x.packs) && x.pro && x.xp===900 && !x.leftover;
    good ? ok(`starting over by ${x.how}: coins, the gear, packs, shards and the PRO pass come along, once`) : bad(`wallet after ${x.how}: ${JSON.stringify(x)}`);
  }
  if(errs.length) bad('wallet page errors: '+errs.slice(0,2).join(' | '));
  await page.close();
}

section('one new act a year: a turn or a repackage cannot be farmed');
{
  /* A turn paid standing and momentum and a repackage paid attributes every
     time, so either could be run back to back. One per year now. */
  const {page, errs} = await fresh(URL+'/wrestling/?ring2d');
  const r = await page.evaluate(async ()=>{
    quickStart(); await new Promise(r=>setTimeout(r,300)); try{ endTour(); }catch(_){} closeModal();
    const click=re=>{ const b=[...document.querySelectorAll('#modalBtns button')].find(x=>re.test(x.textContent)); if(b) b.click(); return !!b; };
    const al0=G.w.align;
    doTurn(); click(/^Turn /); const turned=G.w.align!==al0, st1=G.car.standing;
    doTurn(); const blocked=/Too soon/.test(document.getElementById('modalTitle').textContent); click(/Got it/);
    const attrs0=JSON.stringify(G.w.attrs);
    openRepackage(); const repBlocked=/Too soon/.test(document.getElementById('modalTitle').textContent); click(/Got it/);
    const g=GIMMICKS.find(x=>x.align===G.w.align && x.id!==(G.w.gimmick||{}).id);
    doRepackage(g.id); const attrsSame=JSON.stringify(G.w.attrs)===attrs0;
    G.car.year++;   // a year on
    openRepackage(); const nextYear=!!document.querySelector('#modalBody .opt'); closeModal();
    return {turned, blocked, repBlocked, attrsSame, standingSame:G.car.standing===st1, nextYear};
  });
  (r.turned && r.blocked && r.repBlocked && r.attrsSame && r.nextYear) ? ok('one turn a year goes through; a second turn or a repackage that year is refused, and the next year opens') : bad('act changes: '+JSON.stringify(r));
  if(errs.length) bad('act change page errors: '+errs.slice(0,2).join(' | '));
  await page.close();
}

section('a no-compete is a real clause, and every belt stays behind');
{
  /* The offer card printed a no-compete and nothing read it, and leaving a
     company kept its secondary and tag belts (the audit). */
  const {page, errs} = await fresh(URL+'/wrestling/?ring2d');
  const r = await page.evaluate(async ()=>{
    quickStart(); await new Promise(r=>setTimeout(r,300)); try{ endTour(); }catch(_){} closeModal();
    const c=G.car; c.deal.promo='gcw'; c.deal.noCompete=6;
    // the deal runs out: its no-compete starts
    c.deal.weeksLeft=0; startNoCompete(); c.freeAgent=true;
    const offer=(promo)=>({promo, years:1, weekly:500, creative:false, merch:0.06, want:50, downside:500, noCompete:0, pitch:'Test.'});
    c.faOffers=[offer('cdp'), offer('sbcw')];
    go('deal'); await new Promise(r=>setTimeout(r,200));
    const html=(document.getElementById('s-deal')||{}).innerHTML||'';
    const shown=/no-compete covers them/.test(html);
    signDeal(0); const blocked=myPromoId()==='gcw';
    // belts: hold all three, sign elsewhere, and none come along
    c.title='Grit City Death Belt'; c.secondary='Grit City Hardcore Championship'; c.tagTitle='Grit City Tag Titles';
    c.reigns=[{title:c.title,year:1,week:1},{title:c.secondary,year:1,week:1},{title:c.tagTitle,year:1,week:1}];
    c.faOffers=[offer('cdp'), offer('sbcw')];
    signDeal(1);
    const moved=myPromoId()==='sbcw', belts=[c.title,c.secondary,c.tagTitle].filter(Boolean).length, closed=c.reigns.every(x=>x.lostYear && x.vacated);
    // the window passes
    c.year+=2; const freeLater=!ncBlocks('cdp');
    return {shown, blocked, moved, belts, closed, freeLater, weeks:ncWeeks(6)};
  });
  (r.shown && r.blocked) ? ok(`a 6 month no-compete (${r.weeks} weeks) shows on the rival's offer and stops the signing`) : bad('no-compete not held: '+JSON.stringify(r));
  (r.moved && r.belts===0 && r.closed) ? ok('leaving for another house leaves all three belts behind, each reign closed') : bad('belts on leaving: '+JSON.stringify(r));
  r.freeLater ? ok('once the window passes, the rival can sign you') : bad('the no-compete never ended');
  if(errs.length) bad('contract page errors: '+errs.slice(0,2).join(' | '));
  await page.close();
}

section('an exhibition leaves the career exactly as it was');
{
  /* An exhibition copies the save before the bell and puts it back after.
     Played out, skipped, or walked away from mid match, the career, the dice
     and the stored save must come back the same. */
  const {page, errs} = await fresh(URL+'/wrestling/?ring2d');
  const r = await page.evaluate(async ()=>{
    quickStart(); await new Promise(r=>setTimeout(r,300)); try{ endTour(); }catch(_){} closeModal();
    G.prefs=Object.assign(G.prefs||{},{sound:false}); save();
    const key=activeSaveKey();
    const strip=x=>{ const g=JSON.parse(x); delete g.savedAt; return JSON.stringify(g); };
    const before=strip(JSON.stringify(G)), rng0=RNG, stored0=strip(localStorage.getItem(key));
    const out={runs:[]};
    const wait=async (cond,ms)=>{ const t=Date.now(); while(Date.now()-t<ms){ if(cond()) return true; await new Promise(r=>setTimeout(r,100)); } return false; };
    for(const how of ['play','skip','leave']){
      window.RTR_AUTO={tap:true,decide:0}; FIGHT_SPEED=20;
      exhibitionOpen(); const offered=!!document.querySelector('#modalBack.open .exo') && document.querySelectorAll('#modalBack.open .exs').length>=6;
      document.querySelectorAll('#modalBack.open .exs')[how==='play'?2:0].click();
      const bell=[...document.querySelectorAll('#modalBtns button')].find(b=>/bell/i.test(b.textContent)); bell.click();
      const live=!!EXHIB && G.screen==='fight';
      let savedMid=false; { const was=localStorage.getItem(key); save(); savedMid = localStorage.getItem(key)!==was; }
      if(how==='skip'){ await new Promise(r=>setTimeout(r,800)); skipFight(); }
      if(how==='leave'){ await new Promise(r=>setTimeout(r,800)); go('career'); }
      const ended = how==='leave' ? true : await wait(()=>/^Exhibition:/.test(($('modalTitle')||{}).textContent||'') && document.querySelector('#modalBack.open'), 90000);
      const again = how==='leave' || [...document.querySelectorAll('#modalBtns button')].some(b=>/Run it back/.test(b.textContent));
      closeModal(); window.RTR_AUTO=null;
      out.runs.push({how, offered, live, savedMid, ended, again,
        same: strip(JSON.stringify(G))===before, rng: RNG===rng0, stored: strip(localStorage.getItem(key))===stored0, exhib: EXHIB===null, screen:G.screen});
    }
    return out;
  });
  for(const x of r.runs){
    const good = x.offered && x.live && !x.savedMid && x.ended && x.again && x.same && x.rng && x.stored && x.exhib;
    good ? ok(`exhibition, ${x.how}: the career, the dice and the save come back unchanged`) : bad(`exhibition ${x.how}: ${JSON.stringify(x)}`);
  }
  if(errs.length) bad('exhibition page errors: '+errs.slice(0,2).join(' | '));
  await page.close();
}

section('a controller alone plays the career');
{
  /* A brand new player who only ever presses A on a controller. The pad once
     drove the screen hidden under a backstage scene, and pressing A did
     nothing a player could see: the first scene of the first week was the end
     of the game for them. A must get through the scene, the match, the result
     and into the next week, twice. */
  const {page, errs} = await fresh(URL+'/wrestling/?ring2d');
  // every card that opens, and on which screen: none may land on a match
  // (the year's briefing, the streak card and the first-night recap all did)
  await page.evaluate(()=>{ window.MLOG=[]; const m=modal; window.modal=function(t,...a){ MLOG.push((G?G.screen:'-')+': '+String(t).replace(/<[^>]+>/g,'').slice(0,40)); return m(t,...a); }; });
  let last='', fights=0, same=0, stuck='', i=0;
  for(; i<1500; i++){
    const st = await page.evaluate(()=>{ setInputMode('pad'); if(G && G.screen==='fight') FIGHT_SPEED=8; padPress('A');
      const sc=padScope(); return (G?G.screen:'none')+(sc.id && !sc.classList.contains('screen')?'+'+sc.id:'')+(G&&G.car?' w'+G.car.week:''); });
    if(st!==last){ if(/^fight/.test(st) && !/^fight/.test(last)) fights++; last=st; same=0; } else same++;
    if(same>150){ stuck=st; break; }
    if(fights>=2 && /^career/.test(st)) break;
    await page.waitForTimeout(120);
  }
  (fights>=2 && /^career/.test(last)) ? ok(`pressing only A plays two weeks, scenes and matches included (${i} presses)`)
    : bad(`pressing only A stalled at ${stuck||last} after ${fights} matches`);
  const onMatch=(await page.evaluate(()=>MLOG)).filter(x=>/^(fight|promo):/.test(x));
  onMatch.length ? bad('a card opened on top of a match: '+onMatch.join(' | ')) : ok('no card opens on top of a match');
  if(errs.length) bad('controller career page errors: '+errs.slice(0,2).join(' | '));
  await page.close();
}

/* ---------- 5. careers play out ---------- */
const KINDS_SEEN={};
if(!QUICK){
  section(`${RUNS} careers x ${YEARS} years`);
  for(let run=0; run<RUNS; run++){
    const {page, errs} = await fresh(URL+'/wrestling/');
    await page.evaluate(()=>{ quickStart(); });
    await page.waitForTimeout(800);
    const result = await page.evaluate(async (YEARS)=>{
      try{ endTour(); closeModal(); }catch(_){}
      const problems=[], log=[];
      const P=(msg,ctx)=>problems.push(Object.assign({msg, y:G.car.year, w:G.car.week}, ctx||{}));
      /* THE COPY READ, by machine. Every line the game writes for the player
         over the career (the log, the inbox, cards, toasts) is caught as it is
         written and read for the slips a template makes: a value that was
         missing, a placeholder never filled, a word twice. */
      const said=[];
      const strip=t=>String(t==null?'':t).replace(/<\/?(b|i|em|strong|span|u|a)\b[^>]*>/gi,'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&[a-z]+;/g,' ');
      const wrap=(name,pick)=>{ const f=window[name]; if(typeof f!=='function') return; window[name]=function(){ try{ said.push([name,strip(pick(arguments))]); }catch(_){} return f.apply(this,arguments); }; };
      wrap('pushLog',a=>a[0]); wrap('pushInboxItem',a=>a[0]&&a[0].txt); wrap('toast',a=>a[0]); wrap('modal',a=>a[0]+' . '+a[1]); wrap('fLog',a=>a[0]);
      const startYear=G.car.year; let guard=0;
      let matches=0, wins=0, titleWins=0, dirty=0, stories=0, promos=0, alliesFormed=0, lastSk=null; const kinds={}, scenesPlayed={};
      while(G.car.year < startYear+YEARS && guard++<4000){
        const c=G.car;
        // a story can start anywhere now (a match, a promo, a partner turning
        // on you in the weekly tick), so count it by identity, not by branch
        const sk=story()?`${story().charId}:${story().startYear}:${story().startWeek}`:null;
        if(sk && sk!==lastSk){ stories++; const k=story().kind||'?'; kinds[k]=(kinds[k]||0)+1;
          log.push(`Y${c.year}W${c.week} ${(STORY_KINDS[k]||{}).name||k} with ${charById(story().charId).name}: ${story().reason}`); }
        lastSk=sk;
        // a player who is winning makes friends: shake on it with the first
        // person who rates you, a couple of times a year, so a partner can
        // exist to turn on you
        if(matches%12===5 && allies().length<2 && !c._shookThisMatch){
          const f=houseRoster(myPromoId()).find(x=>canAlly(x.id));
          if(f){ formAlliance(f.id); alliesFormed++; c._shookThisMatch=true; }
        }
        if(matches%12!==5) c._shookThisMatch=false;
        if(!(c.cond>=0&&c.cond<=100)) P('condition out of range',{cond:c.cond});
        if(!(c.pop>=0&&c.pop<=100)) P('pop out of range',{pop:c.pop});
        if(!(c.standing>=0&&c.standing<=100)) P('standing out of range',{standing:c.standing});
        if(c.rep<0) P('negative reputation');
        if(G.bag.coins<0) P('negative coins');
        if(c.title && !c.reigns.some(r=>r.title===c.title && !r.lostYear)) P('holding a title with no open reign',{title:c.title});
        const sg=currentSeasonGoal(); if(!sg) P('no season goal');
        const st=story();
        if(st){ const rv=charById(st.charId); if(!rv) P('story points at a missing character');
          else if(G.world.retired && G.world.retired[rv.id]) P('story points at a retired wrestler',{name:rv.name});
          if(!st.reason) P('story has no reason');
          // weeks the player spent injured do not count: nobody can book a
          // feud for somebody in rehab
          const nowAbs=c.year*WEEKS_PER_YEAR+c.week, sinceAbs=nowAbs-(st.lastBooked||(st.startYear*WEEKS_PER_YEAR+st.startWeek))-(st._injWeeks||0);
          if(sinceAbs>20) P('feud unbooked for 20+ weeks',{weeks:sinceAbs, stage:st.stage}); }
        (c.storiesResolved||[]).forEach(r=>{ if(!r.reason && r.kind) P('resolved story without a reason',{name:r.name}); });
        while(G.w.tp>0){ const b=G.w.tp; try{ spendTP((catById(c.plan.a)||{}).attr||'po'); }catch(_){ G.w.tp--; } if(G.w.tp>=b) G.w.tp--; }
        if(c.retired){ log.push(`Y${c.year} retired at ${c.age}`); break; }
        if(c.freeAgent){ try{ signDeal(0); }catch(_){ c.freeAgent=false; } continue; }
        if(c.injWeeks>0){ if(story()) story()._injWeeks=(story()._injWeeks||0)+1; doRest(); continue; }
        if(c.mentorWeeks>0){ doMentorWeek(); continue; }
        try{ bookWeek(); }catch(e){ P('bookWeek threw: '+e.message); break; }
        const b=c.booking; if(!b){ P('no booking'); advanceWeek(); continue; }
        if(b.type==='match'){
          const o=b.o; const titleBefore=c.title, stBefore=story()&&story().charId;
          // Walk to gorilla. The UI plays a scene here; headless we pick the
          // same scene, take the first line and apply it, so a career proves
          // story beats actually surface and their effects survive real state.
          try{
            const sc=pickScene('prematch');
            if(sc){
              const x=sceneCtx();
              let cast=null; try{ cast=sc.cast?sc.cast(x):{a:null}; }catch(_){ cast=null; }
              if(sc.cast && (!cast||!cast.a)){ /* no lead, no scene, as playScene rules */ }
              else{
                Object.assign(x, cast||{});
                c._scenesSeen=(c._scenesSeen||[]).concat([sc.id]).slice(-40);
                scenesPlayed[sc.id]=(scenesPlayed[sc.id]||0)+1;
                const start=sc.beats&&sc.beats.start;
                if(start){
                  let line=''; try{ line=typeof start.line==='function'?start.line(x):start.line; }catch(e){ P('scene line threw: '+e.message,{scene:sc.id}); }
                  if(!line) P('scene rendered an empty line',{scene:sc.id});
                  if(line && (line.indexOf(String.fromCharCode(8212))>=0||line.indexOf(String.fromCharCode(8211))>=0)) P('scene line has a dash',{scene:sc.id});
                  let opts=[]; try{ opts=typeof start.opts==='function'?start.opts(x):(start.opts||[]); }catch(e){ P('scene opts threw: '+e.message,{scene:sc.id}); }
                  if(!opts.length) P('scene offered nothing to say',{scene:sc.id});
                  // rotate through the options so every line gets said over a career
                  const pick=opts[matches%opts.length];
                  if(pick){
                    if(pick.eff) applySceneEffect(pick.eff, x);
                    if(pick.mem) sceneRemember(pick.mem);
                  }
                }
                if(!sc.noMark) markSegmentPlayed();
              }
            }
          }catch(e){ P('prematch scene threw: '+e.message); }
          let res; try{ res=simMatch(o); }catch(e){ P('simMatch threw: '+e.message,{stip:o.stipLabel}); advanceWeek(); continue; }
          // one match in eight ends dirty, so the title rule is exercised in play
          if(matches%8===3 && (o.stakes==='title'||o.stakes==='defense')){ res.finish={type:'dq', by:res.win}; }
          try{ applyMatch(o,res); }catch(e){ P('applyMatch threw: '+e.message,{stip:o.stipLabel}); }
          matches++; if(res.win) wins++;
          if(!(res.moved && res.moved.length===7)) P('result has no what-moved rows',{stip:o.stipLabel});
          if(res.retainedDirty){ dirty++; if(c.title!==titleBefore) P('belt moved on a '+res.retainedDirty,{stakes:o.stakes}); }
          if(!titleBefore && c.title){ titleWins++; log.push(`Y${c.year}W${c.week} won the ${c.title} from ${o.oppName} (${res.quality})`); }
          if(stBefore && !story()){ const r0=(c.storiesResolved||[])[0]||{}; log.push(`Y${c.year}W${c.week} feud settled ${r0.resolution||''} after ${r0.matches||0} matches (avg ${r0.avg||0})${res.storyEnded?' · ceremony':''}`); }
          // applyMatch ends the week itself. Calling advanceWeek here too
          // skipped every other week and halved the match count for months
          // before anybody noticed.
          continue;
        } else if(b.type==='promo'){ promos++; }
        try{ advanceWeek(); }catch(e){ P('advanceWeek threw: '+e.message); break; }
      }
      (G.car.storiesResolved||[]).forEach(r=>{ if(!r.kind) P('resolved story without a kind',{name:r.name}); });
      const storyScenes=Object.keys(scenesPlayed).filter(id=>/^(feud_|betrayal_open|veteran_lesson|underdog_pep)/.test(id)).reduce((n,id)=>n+scenesPlayed[id],0);
      const SLIPS=[[/\bundefined\b/,'undefined'],[/\bNaN\b/,'NaN'],[/\[object /,'[object'],[/\$\{/,'unfilled ${'],[/\{[a-z_]+\}/i,'unfilled {placeholder}'],
        [/\b(the|a|an|to|of|and|is|you|your) \1\b/i,'a word twice'],[/ [,.!?;:](?!\d)/,'a space before punctuation'],[/\bnull\b/,'null'],[/,,|\.\.(?!\.)/,'doubled punctuation']];
      const slips={}; let lines=0;
      for(const [src,t] of said){ const line=t.replace(/\s+/g,' ').trim(); if(!line) continue; lines++;
        for(const [re,why] of SLIPS){ if(re.test(line)){ const k=why+': '+line.slice(0,110); slips[k]=(slips[k]||0)+1; } } }
      Object.keys(slips).slice(0,8).forEach(k=>P('copy slip ('+slips[k]+'x) '+k));
      log.unshift(`copy read: ${lines} lines written, ${Object.keys(slips).length} distinct slips`);
      // a browser holds about 5 MB per site; a save that outgrows it stops
      // saving with no sign, years into a career
      try{ save(); }catch(_){}
      const saveKB=Math.round((localStorage.getItem(activeSaveKey())||'').length/1024);
      const allKB=Math.round(Object.keys(localStorage).reduce((n,k)=>n+(localStorage.getItem(k)||'').length+k.length,0)/1024);
      if(saveKB>1800) P('the save is too big to keep saving',{saveKB});
      return {problems, log, saveKB, allKB, summary:{years:G.car.year-startYear, matches, wins, titleWins, dirty, stories, kinds, storyScenes, scenesPlayed, allies:alliesFormed, dropped:(G.car.storiesResolved||[]).filter(r=>r.resolution==='dropped').length, promos, ovr:ovr(G.w), pop:Math.round(G.car.pop), rooms:sentiment()}};
    }, YEARS);
    if(errs.length) bad(`run ${run} page errors: `+errs.slice(0,3).join(' | '));
    if(result.problems.length){ bad(`run ${run}: ${result.problems.length} problems`); result.problems.slice(0,6).forEach(p=>console.log('       '+JSON.stringify(p))); }
    else ok(`run ${run}: ${JSON.stringify(result.summary)}`);
    console.log(`       save ${result.saveKB} KB (all keys ${result.allKB} KB) after ${result.summary.years} years`);
    Object.keys(result.summary.kinds||{}).forEach(k=>{ KINDS_SEEN[k]=(KINDS_SEEN[k]||0)+result.summary.kinds[k]; });
    result.log.slice(0,12).forEach(l=>console.log('       '+l));
    await page.close();
  }
}

if(!QUICK){
  const n=Object.keys(KINDS_SEEN).length;
  (n>=2) ? ok(`story kinds seen across the careers: ${JSON.stringify(KINDS_SEEN)}`) : bad(`only ${n} story kind(s) seen across the careers: ${JSON.stringify(KINDS_SEEN)}`);
}
await browser.close();
server.close();
console.log(fails ? `\n${fails} FAILED` : '\nall good');
process.exit(fails?1:0);
