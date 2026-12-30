/* Run The Pub: the Staff page and the hire screen. Its own file because nobody hires in the first seconds: `main.js` asks for it a little
 * after the pub is up, or as soon as the page is opened or June has a list. `lent` is what main.js lends: the night (`lent.S`, never kept,
 * it changes), the job whose ads are open, who is about to be let go, and the page's own rows and pictures. */
import { command, statsOf, careerOf, payOf, needsOf, actNeeds, actPlace, unlockInfo, chapterName, jobOf, slotFor, agentIn, glassFor, glassSpace, onMenu, rackSize, played } from './sim.js?v=138';
import { late } from './late.js?v=7';
/* late files of their own: asked for as main.js asked for this one, so a failed one is tried again (late.js) */
const { glassArt } = await late('./icons.js?v=42');
const { LOOKS } = await late('./acts.js?v=70');
const { createCareers } = await late('./careers.js?v=1');

export function createStaff(lent) {
  const { $, CONFIG, snap, money, cash, portrait, row, itemCard, pricePill, checklist, an, dayShort, chapLive, banner, render, later, juneIn } = lent;
  /* STAFF (the owner, 2026-12-03: "you pay recruiters to go out and look for hires, and they come back with a list of
     employees that have different strengths and weaknesses"). Each role: who you have, or how to look for one, then
     the applicants an ad brought. Then the glass shelves. */
  const R = CONFIG.recruit;
  const bars = (role, st) => barsOf(CONFIG.hires[role].stats, st);
  const barsOf = (stats, st) => '<span class="stats">' + stats.map(k => '<span class="st"><i>' + R.names[k] + '</i><u><s style="width:' + st[k] * 10 + '%"></s></u><b>' + Math.round(st[k] * 10) / 10 + '</b></span>').join('') + '</span>';
  const traits = (st) => { const t = []; for (const k in st) { if (st[k] >= R.goodAt) t.push('<i class="good">' + R.good[k] + '</i>'); else if (st[k] <= R.badAt) t.push('<i class="bad">' + R.bad[k] + '</i>'); } return t.length ? '<span class="traits">' + t.join(' ') + '</span>' : ''; };
  const does = (role) => { const h = CONFIG.hires[role]; return h.stats.map(k => R.names[k] + ' ' + h.does[k]).join('. ') + '.'; };
  /* the clothes a hire works in: the same as they wear in the room (render.js) */
  const UNIFORM = { server: { shirt: 0xb8262b, apron: true }, bartender: { shirt: 0x24508f, apron: true }, security: { shirt: 0x111111, apron: false }, barback: { shirt: 0x3f6b3a, apron: true }, cook: { shirt: 0xf3efe6, apron: true } };
  const uniform = (role) => ({ ...UNIFORM[jobOf(CONFIG, role)], pants: 0x1c1c1c });
  const roleLook = (role) => ({ server: 9001, bartender: 9002, security: 9003, barback: 9004, cook: 9005 })[jobOf(CONFIG, role)];
  /* their job, how far along they are, and what else they could be */
  const careers = createCareers({ get S() { return lent.S; }, CONFIG, money, row, an, portrait, uniform, roleLook, banner, render, later, snap, $ });
  const ADI = { sign: '🪧', paper: '📰', online: '💻', agency: '🤝' };
  const adCards = (id) => '<div class="ads">' + Object.keys(R.ads).map(ad => {
    const A = R.ads[ad], soon = (A.chapter || 1) > lent.S.chapter;
    return itemCard(A.name, (soon ? 'Opens in Chapter ' + A.chapter + '.' : A.blurb) + '<span class="adMeta">' + (id === 'act' ? 'Up to ' : '') + A.n + ' applicants · rated ' + A.lo + '-' + A.hi + '</span>' + stars(A.lo, A.hi), soon ? 'Locked' : money(A.cost), 'data-ad="' + id + ':' + ad + '"', soon || cash() < A.cost, '<span class="emo">' + ADI[ad] + '</span>');
  }).join('') + '</div>';
  function staffRows() {
    const out = [], ch = lent.S.chapter, L = lent.S.applicants;
    out.push('<p class="note">' + (lent.S.phase === 'open' ? 'Post a job now. The hiring agent brings you a list tomorrow, not tonight.' : 'Post a job tonight. The hiring agent brings you a list tomorrow before you open.') + ' Better ads bring better people.</p>');
    if (Object.keys(lent.S.hires).length) out.push('<p class="note">Got a full crew? One more hire makes the night easier, but it won\'t make you much more.</p>');
    /* a second pair of hands sits right under the job it doubles */
    const jobs = Object.keys(CONFIG.hires).filter(k => !CONFIG.hires[k].same).flatMap(k => [k, ...Object.keys(CONFIG.hires).filter(j => CONFIG.hires[j].same === k)]);
    for (const id of jobs) {
      const h = CONFIG.hires[id], have = !!lent.S.hires[id], job = jobOf(CONFIG, id);
      /* a second pair of hands is a job only once the first is filled */
      if (h.same && !lent.S.hires[h.same]) continue;
      if (have) {
        const c = lent.S.crew[id], st = statsOf(lent.S, CONFIG, id), job_ = careerOf(lent.S, CONFIG, id), nm = c ? c.name : 'Your ' + h.name.toLowerCase();
        out.push('<div class="staff on"><div class="sPic">' + portrait(c ? c.look : roleLook(id), uniform(id)) + '</div><div class="sMain"><small class="role">' + (job_ ? job_.name : h.name) + (lent.S.hires[id] > 1 ? ' · Trained' : '') + '</small><b>' + nm + '</b>' +
          '<span class="wage">' + money(payOf(lent.S, CONFIG, id)) + (id === 'security' && lent.S.rules ? ' a night you tick' : ' a night') + '</span>' + bars(id, st) + '</div></div>' + careers.box(id));
        /* THE DOOR is paid for the nights it is ticked, as a house act is */
        if (id === 'security' && lent.S.rules) {
          out.push('<div class="gigs" role="group" aria-label="Nights on the door">' + CONFIG.week.days.map((d, i) => '<button class="gig' + (lent.S.door.includes(i) ? ' on' : '') + '" data-gig="' + i + '" data-door="1" aria-pressed="' + lent.S.door.includes(i) + '" aria-label="' + d + '">' + dayShort(i) + '</button>').join('') + '</div>');
          out.push('<p class="note">' + (lent.S.door.length ? 'A friendly face on the door means better tips. Best on a busy night.' : 'Tick the nights you want them on the door.') + '</p>');
        }
        const T = CONFIG.train[id], acts = [];
        if (T) { const done = lent.S.hires[id] > 1; acts.push(row(done ? 'Trained' : 'Train ' + (c ? c.name : 'them'), T.blurb + (job_ && job_.need != null && !done ? ' Worth a level.' : ''), done ? 'Trained' : money(T.cost), 'data-train="' + id + '"', done || cash() < T.cost)); }
        /* training after hours would go here, beside the class that costs money */
        acts.push(row(lent.letGo === id ? 'Tap again to let them go' : 'Let ' + (c ? c.name : 'them') + ' go', 'Opens the job up again. You won\'t get the hiring fee back.', lent.letGo === id ? 'Sure?' : 'Let go', 'data-fire="' + id + '"', false));
        out.push('<div class="acts">' + careers.jobs(id) + acts.join('') + '</div>');
        continue;
      }
      const later_ = (h.chapter || 1) > ch, needs = h.needs && !lent.S.built[h.needs];
      const hn = needsOf(CONFIG, h.unlock, unlockInfo(CONFIG, played(lent.S), lent.S.built, lent.S.hires, lent.S.layout, lent.S.chapter, chapLive())), short = hn.some(n => !n.ok);
      const shut = later_ || needs || short;
      const why = later_ ? 'Opens in Chapter ' + h.chapter + ': ' + chapterName(CONFIG, h.chapter) + '.' : needs ? 'Needs the ' + CONFIG.economy.upgrades[h.needs].name.toLowerCase() + '.' : h.blurb + checklist(hn);
      out.push('<div class="staff open' + (shut ? ' shut' : '') + '"><div class="sPic empty">' + lent.icon + '</div><div class="sMain"><small class="role">Open job' + (h.same ? ' · a second one' : '') + '</small><b>' + h.name + '</b><small>' + (shut ? why : h.blurb + ' ' + does(id)) + '</small></div></div>');
      if (shut) continue;
      const list_ = L && L.role === job && !L.agent ? L.list : null;
      /* an ad is out: the agent brings its list in the morning, and one ad is out at a time */
      if (lent.S.adOut || lent.S.actOut) { const O = lent.S.adOut || {}; out.push(row(O.role === job ? 'Ad posted' : 'Post a job', O.role === job ? R.ads[O.ad].name + '. The hiring agent brings the list tomorrow.' : 'The agent comes tomorrow. One ad at a time.', O.role === job ? 'Posted' : 'Post', 'data-none="1"', true)); continue; }
      if (list_) out.push('<button class="item see buy" data-see="' + id + '"><span><b>See ' + list_.length + ' applicant' + (list_.length > 1 ? 's' : '') + '</b><small>From the ' + R.ads[L.ad].name.toLowerCase() + '.</small></span>' + pricePill('Open', 'buy') + '</button>');
      out.push(row(lent.find === id ? 'Close' : list_ ? 'Post a new ad' : 'Post a job', 'Pick where to post it. The agent brings the list tomorrow.', lent.find === id ? 'Close' : 'Post', 'data-find="' + id + '"', false));
      if (lent.find === id) {
        out.push(adCards(id));
      }
    }
    /* THE ENTERTAINMENT: the house act.  */
    out.push(...actRows());
    /* GLASSES: buy more of a kind while the shelves have room */
    const space = glassSpace(CONFIG, lent.S.layout), kinds = [];
    for (const d of onMenu(CONFIG, lent.S.built, lent.S.layout)) { const g = CONFIG.drinks[d] && glassFor(CONFIG, CONFIG.drinks[d]); if (g && !kinds.includes(g)) kinds.push(g); }
    out.push('<h4>Glasses</h4>');
    out.push('<p class="note">You can buy ' + space + ' extra sets of each glass. Every room you add fits ' + CONFIG.glasses.buy.perRoom + ' more.</p>');
    for (const g of kinds) {
      const G = CONFIG.glasses.racks[g], n = lent.S.glassBuy[g] || 0, full = n >= space;
      out.push(row(G.one, rackSize(CONFIG, lent.S.built, g, lent.S.glassBuy) + ' on the rack. ' + (full ? 'The shelf\'s full.' : n + ' of ' + space + ' extra sets.') + '<span class="meter">' + '<i></i>'.repeat(n) + '<u></u>'.repeat(Math.max(0, space - n)) + '</span>', full ? 'Full' : '+' + CONFIG.glasses.buy.n + ' · ' + money(G.cost), 'data-glass="' + g + '"', full || cash() < G.cost, glassArt(g)));
    }
    return out;
  }
  /* THE ENTERTAINMENT: the house act, the nights they play, and the job when it is open */
  const kindNeeds = (kind) => actNeeds(CONFIG, kind, unlockInfo(CONFIG, played(lent.S), lent.S.built, lent.S.hires, lent.S.layout, lent.S.chapter, chapLive()));
  const missing = (kind) => kindNeeds(kind).filter(n => !n.ok).map(n => n.label.replace(/^A /, 'a ')).join(' and ');
  function actRows() {
    const S = lent.S, cfg = CONFIG, find = lent.find === 'act', sure = lent.letGo === 'act', A = cfg.acts, J = A.job, a = S.act, out = ['<h4>Entertainment</h4>'];
    if (a) {
      const w = A.who[a.id], kind = A.kinds[w.kind], gone = !actPlace(cfg, S.layout, w.kind), left = A.photoAt - a.n;
      out.push('<div class="staff on"><div class="sPic">' + portrait(...LOOKS[a.id]) + '</div><div class="sMain"><small class="role">' + J.name + ' · ' + kind.name + '</small><b>' + w.name + '</b><span class="wage">' + money(a.wage) + ' a night they play</span>' + barsOf(J.stats, a.st) + '</div></div>');
      out.push('<div class="gigs" role="group" aria-label="Nights they play">' + cfg.week.days.map((d, i) => '<button class="gig' + (a.days.includes(i) ? ' on' : '') + '" data-gig="' + i + '" aria-pressed="' + a.days.includes(i) + '" aria-label="' + d + '">' + dayShort(i) + '</button>').join('') + '</div>');
      out.push('<p class="note">' + (gone ? 'Needs ' + missing(w.kind) + '. They can\'t play until then, so you don\'t pay them.' : a.days.length ? 'Busy nights bring the best tips. If you book something else, they get the night off, unpaid.' : 'Tick the nights you want them to play.') + (a.photo ? (S.layout.items.some(o => o.id === 'frame' && o.fin === a.id) ? ' Their photo is on the wall.' : ' Their photo is put away.') : left > 0 ? ' ' + (a.n ? a.n + (a.n === 1 ? ' night' : ' nights') + ' in. ' : '') + left + ' more and their photo goes on the wall.' : ' Clear a spot on the wall for their photo.') + '</p>');
      out.push('<div class="acts">' + row(sure ? 'Tap again to let them go' : 'Let ' + w.name + ' go', 'Opens the job up again. You won\'t get the hiring fee back.', sure ? 'Sure?' : 'Let go', 'data-gigfire="1"', false) + '</div>');
      return out;
    }
    const kinds = Object.keys(A.kinds).filter(k => kindNeeds(k).every(n => n.ok)), late = J.chapter > S.chapter, list = S.actList;
    out.push('<div class="staff open' + (late || !kinds.length ? ' shut' : '') + '"><div class="sPic empty">' + lent.icon + '</div><div class="sMain"><small class="role">Open job</small><b>' + J.name + '</b><small>' + (late ? 'Opens in Chapter ' + J.chapter + '.' : !kinds.length ? 'Needs a piano or a stage in the pub.' : J.blurb + ' ' + R.names.talent + ' ' + J.does.talent + '. ' + R.names.charm + ' ' + J.does.charm + '.') + '</small></div></div>');
    if (late || !kinds.length) return out;
    if (S.actOut || S.adOut) { out.push(row(S.actOut ? 'Ad posted' : 'Post a job', S.actOut ? R.ads[S.actOut.ad].name + '. The hiring agent brings the list tomorrow.' : 'The agent comes tomorrow. One ad at a time.', S.actOut ? 'Posted' : 'Post', 'data-none="1"', true)); return out; }
    if (list) out.push(row('See ' + list.list.length + (list.list.length === 1 ? ' act' : ' acts'), 'From the ' + R.ads[list.ad].name.toLowerCase() + '.', 'Open', 'data-see="act"', false));
    out.push(row(find ? 'Close' : list ? 'Post a new ad' : 'Post a job', 'Pick where to post it. The agent brings the list tomorrow.', find ? 'Close' : 'Post', 'data-find="act"', false));
    if (find) {
      /* the acts this pub is not ready for, and what each asks: an ad never brings one of them, so it is said before you pay */
      const shut = Object.keys(A.kinds).filter(k => !kinds.includes(k)); if (shut.length) out.push('<p class="note">Ads only bring acts your pub has room for. Not yet:</p>', ...shut.map(k => '<div class="nextch"><b>' + A.kinds[k].name + '</b>' + checklist(kindNeeds(k)) + '</div>'));
      out.push(adCards('act'));
    }
    return out;
  }
  /* THE HIRE SCREEN (the owner, 2026-12-03, of Game Dev Story's: "a good layout and I like it"). One applicant at a
     time: their name and wage up top, their portrait, their ratings as bars with the number, an overall bar, what
     they say, the fee, and Hire. Arrows or a swipe page through the list; the dots show where you are. */
  const hire = (() => {
    const H = $('hire'); let role = null, at = 0, key = '';
    const SI = { speed: '<svg viewBox="0 0 24 24"><path d="M13 2L4 14h7l-1 8 9-12h-7z" fill="currentColor"/></svg>', skill: '<svg viewBox="0 0 24 24"><path d="M7 3h10l-1.5 17h-7z" fill="currentColor"/></svg>', talent: '<svg viewBox="0 0 24 24"><path d="M9 18a3 3 0 1 1-2-2.800V5l12-2v11.500a3 3 0 1 1-2-2.800V7.400L9 9z" fill="currentColor"/></svg>', charm: '<svg viewBox="0 0 24 24"><path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z" fill="currentColor"/></svg>' };
    const saysOf = (c) => { const k = Object.keys(c.st).sort((a, b) => c.st[b] - c.st[a])[0], avg = Object.values(c.st).reduce((a, b) => a + b, 0) / Object.keys(c.st).length; const L = R.says[avg < 4 ? 'green' : k]; return L[c.look % L.length]; };
    let wait = 0;
    /* an act is hired on this screen too: the same card, drawn from who they are (acts.js) */
    const acts = () => { const L = lent.S.actList; if (!L || lent.S.act) return null; return { role: 'act', ad: L.ad, list: L.list.map((c, i) => ({ ...c, i })).filter(c => CONFIG.acts.who[c.id] && LOOKS[c.id]).map(c => ({ ...c, name: CONFIG.acts.who[c.id].name, look: LOOKS[c.id][0], wear: LOOKS[c.id][1], kind: CONFIG.acts.kinds[CONFIG.acts.who[c.id].kind].name, needs: checklist(kindNeeds(CONFIG.acts.who[c.id].kind)) })) }; };   // one from a newer page is passed over, and the rest keep their place in the list (`i`)
    function draw() {
      const A = role === 'act' ? acts() : lent.S.applicants;
      /* a new ad lands on the next step of the sim: wait for it a moment before giving up */
      if (!A || A.role !== role) { if (role && (!ag || role === 'act' && !lent.S.act) && wait++ < (role === 'act' ? 60 : 12)) setTimeout(draw, 100); else close(); return; }
      wait = 0;
      /* the job this list fills next: the job itself, or its second pair of hands. None left: the list is done. */
      const slot = role === 'act' ? 'act' : slotFor(lent.S, CONFIG, role);
      if (ag && !slot && A.hired) { close(); return; }
      if (!A.list.length) { close(); return; }
      const list = A.list, n = list.length; at = Math.max(0, Math.min(n - 1, at));
      const c = list[at], h = role === 'act' ? CONFIG.acts.job : CONFIG.hires[role], ks = h.stats, avg = ks.reduce((a, k) => a + c.st[k], 0) / ks.length, can = cash() >= c.fee && !!slot;
      $('hireTitle').textContent = ag ? 'Who applied' : 'Hire ' + an(h.name.toLowerCase());
      $('hireSub').textContent = (ag ? h.name + ' · from the ' : 'From the ') + R.ads[A.ad].name.toLowerCase() + ' · ' + money(cash()) + ' in the till';
      $('hireBack').textContent = ag ? (A.hired ? 'Done' : 'Decline') : '‹ Back';
      $('hireCard').innerHTML =
        '<div class="apTop"><div class="apName"><b>' + c.name + '</b><small>' + (c.kind || h.name) + ' · ' + (at + 1) + ' of ' + n + '</small></div><div class="apWage"><small>Wage</small><b>' + money(c.wage) + '</b><small>' + (c.wear ? 'a night they play' : 'a night') + '</small></div></div>' +
        '<div class="apBody"><div class="apPic">' + portrait(c.look, c.wear || {}, 'big') + '<span class="apLvl">' + avg.toFixed(1) + '</span></div>' +
        '<div class="apStats">' + ks.map(k => '<div class="apSt ' + k + '"><i>' + SI[k] + '</i><span><small>' + R.names[k] + '</small><em>' + h.does[k] + '</em></span><b>' + c.st[k] + '</b><u><s style="width:' + c.st[k] * 10 + '%"></s></u></div>').join('') + '</div></div>' +
        '<div class="apPow"><small>Overall</small><u><s style="width:' + avg * 10 + '%"></s></u></div>' +
        '<p class="apSay">“' + saysOf(c) + '”</p>' + traits(c.st) + (c.needs || '') +
        '<div class="apDeal"><span><small>Signing fee</small><b>' + money(c.fee) + '</b></span><button class="btn" id="hireBtn"' + (can ? '' : ' disabled') + '>' + (can ? 'Hire ' + c.name : slot ? 'Not enough cash' : 'No job open') + '</button></div>';
      /* a new face starts at the top of the card (the card scrolls on a wide phone) */
      if (key !== c.name) { key = c.name; $('hireCard').scrollTop = 0; }
      $('hireDots').innerHTML = list.map((_, i) => '<i class="' + (i === at ? 'on' : '') + '"></i>').join('');
      $('hirePrev').disabled = at === 0; $('hireNext').disabled = at === n - 1;
      snap.fill($('hireCard'));
      $('hireBtn').addEventListener('click', () => {
        const r0 = role, nm = c.name;
        if (r0 === 'act') { command(lent.S, 'act', 'hire', c.i); close(true); setTimeout(() => { if (lent.S.act) banner(nm + (CONFIG.acts.who[c.id].many ? ' are' : ' is') + ' hired! ' + (lent.S.phase === 'after' ? 'Pick their nights.' : 'They play ' + lent.S.act.days.map(d => CONFIG.week.days[d]).join(' and ') + '.')); render(); }, 150); return; }
        command(lent.S, 'hire', role, at);
        /* the agent's list stays up: you can hire another, or close it */
        if (ag) { $('hireBtn').disabled = true; setTimeout(() => { if (role) draw(); }, 200); return; }
        close(); setTimeout(() => { if (lent.S.crew[r0] && lent.S.crew[r0].name === nm || lent.S.hires[r0]) banner(nm + ' is hired!'); render(); }, 150);
      });
    }
    /* `ag`: the hiring agent handed you this list before opening (the owner, 2026-12-10). Nothing else can be done
       until it is closed, by hiring or by declining, and closing it hands the list back (`dismiss`). */
    let ag = false, sent = null;
    function show(r, i, agent) { role = r; at = i || 0; wait = 0; ag = !!agent; H.classList.add('on'); H.classList.toggle('agent', ag); document.body.classList.add('hiring'); setTimeout(draw, 60); }
    function close(took) {
      if (ag && role === 'act') { if (!took) command(lent.S, 'act', 'pass'); sent = lent.S; }
      else if (ag && agentIn(lent.S)) { command(lent.S, 'dismiss'); sent = lent.S; }
      H.classList.remove('on'); document.body.classList.remove('hiring'); role = null; ag = false;
    }
    const go = (d) => { at += d; draw(); };
    $('hirePrev').addEventListener('click', () => go(-1)); $('hireNext').addEventListener('click', () => go(1));
    $('hireBack').addEventListener('click', () => { const was = ag; close(); if (!was) render(); });
    /* a swipe pages too */
    let sx = null;
    $('hireCard').addEventListener('pointerdown', (e) => { sx = e.clientX; });
    $('hireCard').addEventListener('pointerup', (e) => { if (sx == null) return; const d = e.clientX - sx; sx = null; const A = role === 'act' ? lent.S.actList : lent.S.applicants; if (Math.abs(d) > 50 && A) { const n = A.list.length; if (d < 0 && at < n - 1) go(1); else if (d > 0 && at > 0) go(-1); } });
    return { show, close, open: () => !!role, agent: () => { if (!role && sent !== lent.S && juneIn()) show(agentIn(lent.S) ? lent.S.applicants.role : 'act', 0, true); } };
  })();
  /* the level an ad brings, as five stars: the low end solid, up to the high end outlined */
  const stars = (lo, hi) => '<span class="stars">' + [1, 2, 3, 4, 5].map(k => '<i class="' + (k * 2 <= lo ? 'f' : k * 2 - 1 <= hi ? 'h' : '') + '">★</i>').join('') + '</span>';
  return { rows: staffRows, hire, LOOKS, tap: careers.tap, promoted: careers.promoted, went: careers.went };
}
