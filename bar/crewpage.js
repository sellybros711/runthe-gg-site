/* Run The Pub: WHO WORKS HERE. The Staff tab opens on one clear list of everybody, you first (the owner: "a staff button so that you can pull up all of your staff and
 * view it very clearly and easily with no confusing language"). A row, or a tap on somebody in the room while the shop is open, opens their own page: who they are,
 * their job and level, their skills, their pay, then what you can do. TRAINING is on that page: pick one thing, pay, watch, and their skills go up.
 *
 * `staff.js` asks for this file and lends it what it has. Every number is the game's own. `training` below is the only place that knows the rules of it. */
import * as SIM from './sim.js?v=141';
const { command, statsOf, careerOf, payOf, jobOf } = SIM;

/* THE RULES OF TRAINING (api.md): what fits them, why not, and the last one sent. A pub on older rules has the one class there used to be, and `list` is null */
const training = {
  on: (S) => S.rules > 8 && !!SIM.trainList,
  list: (S, C, role) => SIM.trainList(S, C, role),
  not: (S, C, role, act) => SIM.trainNot(S, C, role, act),
  last: (S) => S.tr || null,
};
/* what a skill is for, in that job */
const FOR = {
  server: { speed: 'How fast they walk', skill: 'How fast they pour', charm: 'Brings bigger tips' },
  bartender: { speed: 'How fast they walk', skill: 'How fast they pour', charm: 'Brings bigger tips' },
  security: { speed: 'How fast they get to trouble', charm: 'Keeps the room calm' },
  cook: { speed: 'How fast they cook', skill: 'Brings bigger tips on food' },
  barback: { speed: 'How fast they walk', skill: 'Spots the next mess sooner' },
  act: { talent: 'Guests stay for one more', charm: 'Brings bigger tips' },
};
/* how they stand while they train (snap.js `doing`), two pictures that take turns */
const DOING = { laps: ['carry', 'walk'], tasting: ['pour', 'stand'], lesson: ['stand', 'wave'], flair: ['pour', 'wave'], door: ['stand', 'walk'], stocktake: ['carry', 'stand'], book: ['stand', 'pour'], cooking: ['pour', 'carry'], mic: ['wave', 'stand'], velvet: ['walk', 'wave'] };
const WATCH_S = 2.2, POP_S = 0.75;   // seconds they are at it, and between one number and the next

const CSS = String.raw`
#decoList .pRow{align-items:center;min-height:84px;padding:8px 12px 8px 8px;gap:12px;flex:none}
#decoList .pFace{flex:none;width:62px;height:68px;border-radius:14px;overflow:hidden;background:radial-gradient(ellipse at 50% 30%,#6a3f2a,#1f120c 80%);display:block}.pFace img,.pBig img{width:100%;height:100%;object-fit:cover;object-position:50% 20%}
#decoList .pRow b{display:block;font:900 19px/1.15 Fraunces,Georgia,serif}#decoList .pRow .pJob{display:block;margin:2px 0;font:850 14px/1.2 Figtree,system-ui,sans-serif;font-style:normal;color:var(--amber2)}#decoList .pRow small{font-size:14px;line-height:1.25}
.pGo{flex:none;width:12px;height:20px;color:rgba(255,230,190,.55)}#decoList .pNew{flex:none;padding:6px 10px;border-radius:999px;background:linear-gradient(180deg,#ffe49a,#f0a030);color:#2a1608;font:900 13px/1.1 Figtree,system-ui,sans-serif;font-style:normal;white-space:nowrap}
.pTop{display:flex;gap:14px;align-items:center;flex:none;padding:10px;border-radius:20px;background:linear-gradient(135deg,rgba(255,207,122,.16),rgba(255,230,190,.04));box-shadow:inset 0 0 0 1px rgba(255,220,170,.14)}
.pBig{flex:none;width:92px;height:104px;border-radius:18px;overflow:hidden;background:radial-gradient(ellipse at 50% 30%,#7a4a30,#1f120c 82%)}
.pTop>span{flex:1;min-width:0}.pTop .pay{display:block;margin-top:4px;font:850 14.500px/1.25 Figtree,system-ui,sans-serif;font-style:normal;color:#9af0b8}.pTop b{display:block;font:900 25px/1.1 Fraunces,Georgia,serif;overflow-wrap:anywhere}.pTop em{display:block;margin:3px 0 4px;font:850 15.500px/1.2 Figtree,system-ui,sans-serif;font-style:normal;color:var(--amber2)}.pTop small{display:block;font:700 14px/1.32 Figtree,system-ui,sans-serif;color:var(--ink2)}
.pSkills,.pPay{flex:none;padding:10px 14px;border-radius:16px;background:rgba(255,230,190,.07);box-shadow:inset 0 0 0 1px rgba(255,220,170,.12)}
.pSkill{display:grid;grid-template-columns:1fr auto;gap:2px 10px;align-items:baseline;padding:5px 0}.pSkill b{font:850 16px/1.2 Figtree,system-ui,sans-serif}.pSkill b small{margin-left:8px;font:700 13.500px/1.2 Figtree,system-ui,sans-serif;color:var(--ink2)}
.pSkill strong{font:900 18px/1.1 Figtree,system-ui,sans-serif}.pSkill strong small{font:700 13px Figtree,system-ui,sans-serif;color:var(--ink2)}
.pSkill u{grid-column:1/-1;display:block;height:9px;border-radius:6px;background:rgba(0,0,0,.38);overflow:hidden;text-decoration:none}.pSkill u s{display:block;height:100%;border-radius:6px;background:linear-gradient(90deg,var(--amber),var(--amber2))}
.pPay{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font:850 16px/1.25 Figtree,system-ui,sans-serif}.pPay span{color:#9af0b8;text-align:right}
#decoList .pActs{display:flex;flex-direction:column;gap:6px}#decoList .pActs .item{min-height:60px;padding:9px 12px}#decoList .pActs .item small{display:block;font-size:14px}#decoList .pActs .item b{font-size:17px}
/* the list of things to train */
#decoList .trRow{align-items:center;min-height:72px;flex:none;padding:10px 12px}#decoList .trRow b{font-size:17px}#decoList .trRow small{font-size:14px}.trUp{display:flex;flex-wrap:wrap;gap:4px 6px;margin-top:5px}.trUp i{font:850 13.500px/1.1 Figtree,system-ui,sans-serif;font-style:normal;padding:4px 9px;border-radius:999px;background:rgba(95,211,138,.16);color:#a6f0bd}#decoList .trRow.locked:not(.done) small{opacity:.8}#decoList .trRow.locked .trUp i{opacity:.7}#decoList .trRow .why{display:block;margin-top:4px;font:850 14px/1.25 Figtree,system-ui,sans-serif;color:#ffcf8a}
/* watching it */
.trShow{position:relative;flex:none;height:min(230px,38vh);border-radius:20px;overflow:hidden;background:radial-gradient(ellipse at 72% 92%,rgba(255,196,110,.5),rgba(90,46,24,.35) 45%,rgba(20,10,6,.6) 80%),linear-gradient(180deg,#43261a,#22130c)}
.trShow img{position:absolute;left:72%;bottom:-6%;height:116%;width:auto;aspect-ratio:1;margin-left:0;translate:-50% 0;object-fit:contain;transform-origin:50% 100%}
.trShow .a{animation:trBob .52s ease-in-out infinite alternate,trA 1.040s steps(1) infinite}.trShow .b{animation:trBob .52s ease-in-out infinite alternate,trB 1.040s steps(1) infinite}.trShow .c{visibility:hidden}
@keyframes trBob{from{transform:translateY(0) scale(1,1)}to{transform:translateY(-9px) scale(.985,1.015)}}@keyframes trA{0%{visibility:visible}50%{visibility:hidden}}@keyframes trB{0%{visibility:hidden}50%{visibility:visible}}
.trShow.won .a,.trShow.won .b{animation:none;visibility:hidden}.trShow.won .c{visibility:visible;animation:trWin .5s cubic-bezier(.2,.9,.3,1.4)}@keyframes trWin{from{transform:scale(.94,.9)}}
.trShow p{position:absolute;left:18px;top:20px;width:48%;margin:0;font:900 22px/1.15 Fraunces,Georgia,serif;text-shadow:0 2px 6px rgba(0,0,0,.6)}.trShow p small{display:block;margin-top:5px;font:800 15px/1.3 Figtree,system-ui,sans-serif;color:var(--ink2)}
.trBig{position:absolute;left:16px;bottom:24px;padding:8px 18px;border-radius:999px;background:linear-gradient(180deg,#ffe49a,#f5ae3a);color:#2a1608;font:900 22px/1.1 Fraunces,Georgia,serif;white-space:nowrap;box-shadow:0 0 26px rgba(255,190,70,.75);opacity:0}.trBig.on{opacity:1;animation:trPop .45s cubic-bezier(.2,.9,.3,1.5)}
.pSkill .plus{display:inline-block;margin-right:8px;padding:3px 9px;border-radius:999px;background:#5fd38a;color:#0f2a18;font:900 15px/1.1 Figtree,system-ui,sans-serif;font-style:normal;opacity:0}.pSkill .plus.on{opacity:1;animation:trPop .42s cubic-bezier(.2,.9,.3,1.5)}.pSkill u s.move{transition:width .6s cubic-bezier(.2,.8,.3,1)}
.trNews{flex:none;margin:0;padding:0 4px;min-height:42px;font:800 15px/1.4 Figtree,system-ui,sans-serif;opacity:0;transition:opacity .3s}.trNews.on{opacity:1}@keyframes trPop{from{transform:scale(0)}}
#decoList .trDone{justify-content:center;min-height:54px;flex:none;background:linear-gradient(180deg,var(--amber2),var(--amber));color:#2a1608}#decoList .trDone span{flex:none}#decoList .trDone b{font-size:18px}
@media (orientation:landscape) and (max-height:520px){.pBig{width:84px;height:94px}.trShow{height:134px}.trShow p small{display:none}.trBig{bottom:16px}.trNews{min-height:22px}}
@media (min-width:900px) and (min-height:521px){#decoList .pRow{min-height:96px}#decoList .pFace{width:72px;height:78px}#decoList .pRow b{font-size:22px}#decoList .pRow .pJob{font-size:16px}#decoList .pRow small,.pTop small,#decoList .pActs .item small,#decoList .trRow small,.pSkill b small,.pSkill strong small{font-size:15px}.pBig{width:128px;height:142px}.pTop b{font-size:30px}.pTop em{font-size:17px}.pTop .pay{font-size:16px}#decoList .pNew,.trUp i,#decoList .trRow .why{font-size:15px}.trNews{font-size:16px}}
@media (prefers-reduced-motion:reduce){.trShow .a{animation:none}.trShow .b{animation:none;visibility:hidden}.trShow.won .c,.trBig.on,.pSkill .plus.on{animation:none}.pSkill u s.move{transition:none}}
`;
const GO = '<svg class="pGo" viewBox="0 0 12 20" aria-hidden="true"><path d="M2 2l8 8-8 8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export function createCrewPage(lent) {
  const { CONFIG, money, cash, row, portrait, uniform, roleLook, careers, render, later, snap, sound, sparkle, me, LOOKS, $, goLook, NIGHTS } = lent, N = CONFIG.recruit.names;
  const css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css);
  let who = null, view = '';   // whose page is open, and which part of it: '' or 'train' or 'watch'
  const S = () => lent.S, list = () => $('decoList'), topOf = () => { const l = list(); if (l) l.scrollTop = 0; };
  const own = (role) => jobOf(CONFIG, role), stepped = (role) => role === 'act' ? CONFIG.acts.job.stats : CONFIG.hires[role].stats;
  const here = (role) => role === 'me' || (role === 'act' ? !!S().act : !!S().hires[role]);
  const nameOf = (role) => role === 'me' ? 'You' : role === 'act' ? CONFIG.acts.who[S().act.id].name : S().crew[role] ? S().crew[role].name : 'Your ' + CONFIG.hires[role].name.toLowerCase();
  const pic = (role, over) => { if (role === 'me') return portrait(...me()); if (role === 'act') return portrait(...LOOKS[S().act.id]); const c = S().crew[role]; return portrait(c && c.look != null ? c.look : roleLook(role), { ...uniform(role), ...over }); };
  const actKind = () => CONFIG.acts.kinds[CONFIG.acts.who[S().act.id].kind].name;
  const skillsOf = (role) => role === 'act' ? S().act.st : statsOf(S(), CONFIG, role);
  /* their job and how far they are in it: [the line in amber, what they do] */
  function told(role) {
    if (role === 'me') return ['The boss', 'Takes orders, pours drinks and runs the place.'];
    if (role === 'act') return [CONFIG.acts.job.name + ' · ' + actKind(), 'Plays the nights you pick.'];
    const c = careerOf(S(), CONFIG, role); return c ? [c.name + ' · Level ' + c.level, careers.does(role, c.job)] : [CONFIG.hires[role].name, careers.does(role, own(role))];
  }
  const everyone = () => ['me', ...lent.jobs().filter(here), ...(S().act ? ['act'] : [])];
  /* ---------------------------------------------------------------- the list */
  function rows() {
    return everyone().map(role => { const [job, does] = told(role), up = role !== 'me' && role !== 'act' && careers.isUp(role);
      return '<button class="item pRow" data-who="' + role + '"><i class="pFace">' + pic(role) + '</i><span><b>' + nameOf(role) + '</b><em class="pJob">' + job + '</em><small>' + does + '</small></span>' + (up ? '<em class="pNew">New job!</em>' : '') + GO + '</button>'; });
  }
  /* ---------------------------------------------------------------- one person */
  const back = (t, to) => '<button class="item backrow" data-crew="' + to + '"><span><b>‹ ' + t + '</b></span></button>';
  const skill = (role, k, v, plus) => '<div class="pSkill" data-skill="' + k + '"><b>' + N[k] + ' <small>' + FOR[role === 'act' ? 'act' : own(role)][k] + '</small></b><strong>' + (plus ? '<i class="plus">+' + plus + '</i>' : '') + '<span>' + Math.round(v) + '</span><small> of 10</small></strong><u><s style="width:' + Math.min(100, Math.round(v) * 10) + '%"></s></u></div>';
  const top = (role) => { const [job, does] = told(role); return '<div class="pTop"><i class="pBig">' + pic(role) + '</i><span><b>' + nameOf(role) + '</b><em>' + job + '</em><small>' + does + '</small>' + (role === 'me' ? '' : '<i class="pay">Pay: ' + payFor(role) + '</i>') + '</span></div>'; };
  const payFor = (role) => role === 'act' ? money(S().act.wage) + ' for each night they play' : money(payOf(S(), CONFIG, role)) + (role === 'security' && S().rules ? ' for each night on the door' : ' a night');
  const again = () => S().phase === 'open' ? 'tomorrow' : 'in the morning';
  function trainRow(role) {
    const s = S(), nm = nameOf(role); if (!training.on(s)) return lent.oldClass(role);
    const no = training.not(s, CONFIG, role), t = training.last(s), up = no === 'done' && t && t.role === role ? Object.keys(t.up).map(k => N[k] + ' +' + t.up[k]).join(', ') + '. ' : '';
    return row(no === 'done' ? nm + ' has trained' : 'Train', no === 'done' ? up + 'They can go again ' + again() + '.' : 'Pick something to practice. Their skills go up for good.', no === 'done' ? 'Trained' : no ? 'Not yet' : 'Pick', 'data-crew="train"', !!no);
  }
  function person() {
    const s = S(), role = who, out = [back('All staff', 'all'), top(role)];
    if (role === 'me') {
      const n = s.pours || 0, most = CONFIG.originals.pours;
      if (s.rules > 8) out.push('<div class="pPay"><b>Perfect pours saved up</b><span>' + n + ' of ' + most + '</span></div>', '<p class="note">' + (n ? 'They make the next drink you work on better.' : 'Pour a perfect one while you\'re open and it\'s saved. It makes the next drink you work on better.') + '</p>');
      out.push('<div class="pActs">' + row('Change your clothes', 'Pick what you wear behind the bar.', 'Look', 'data-crew="look"', false) + '</div>'); return out;
    }
    if (role !== 'act') out.push(careers.box(role));
    out.push('<h4>Skills</h4><div class="pSkills">' + stepped(role).map(k => skill(role, k, skillsOf(role)[k])).join('') + '</div>');
    out.push(...NIGHTS(role));
    out.push('<div class="pActs">' + (role === 'act' ? '' : trainRow(role) + careers.jobs(role)) + lent.goRow(role) + '</div>'); return out;
  }
  /* ---------------------------------------------------------------- what they could train. Everything on it is the rules' own list */
  const gain = (g) => '+' + g[0] + (g[1] > g[0] ? (g[1] - g[0] > 1 ? ' to +' : ' or +') + g[1] : '');
  const WHY = { shut: () => 'Only while the pub is shut.', done: () => 'They\'ve trained. Again ' + again() + '.', job: () => 'Not for this job.', top: () => 'Nothing left to learn here.', cash: (a) => 'You\'re ' + money(Math.max(1, Math.ceil(a.price - cash()))) + ' short.', none: () => '' };
  function trainPage() {
    const s = S(), nm = nameOf(who), L = training.list(s, CONFIG, who), c = careerOf(s, CONFIG, who), most = L.some(a => a.open && a.gain[2] > a.gain[1]);
    return [back('Back to ' + nm, 'one'), '<p class="note">Pick one thing for ' + nm + ' to practice. One a day.' + (most ? ' Now and then it clicks, and they get even better.' : '') + (c && c.need != null ? ' It all counts toward level ' + (c.level + 1) + '.' : '') + '</p>',
      ...L.map(a => { const why = !a.open ? a.need || 'Not open yet.' : a.not ? (WHY[a.not] || WHY.none)(a) : '';
        return row(a.name, a.blurb + '<span class="trUp">' + a.skills.map(k => '<i>' + N[k] + ' ' + gain(a.gain) + '</i>').join('') + '</span>' + (why ? '<span class="why">' + why + '</span>' : ''), a.open ? money(a.price) : 'Locked', 'data-do="' + a.id + '"', !!(a.not || !a.open)).replace('class="item', 'class="item trRow'); })];
  }
  /* ---------------------------------------------------------------- WATCHING IT: a moment of them at it, then the numbers pop, one by one */
  let show = null, ticks = [];   // { tr, at }: what is being watched, and when it began
  const doing = (role, d) => { const c = S().crew[role]; return portrait(c && c.look != null ? c.look : roleLook(role), { ...uniform(role), doing: d }, '', true); };
  const total = (t) => WATCH_S + 0.4 + Object.keys(t.up).length * POP_S;
  function watchPage() {
    const t = show.tr, role = t.role, a = training.list(S(), CONFIG, role).find(a => a.id === t.act), D = DOING[t.act] || DOING.laps;
    return ['<div class="trShow">' + doing(role, D[0]).replace('class="', 'class="a ') + doing(role, D[1]).replace('class="', 'class="b ') + doing(role, 'wave').replace('class="', 'class="c ') + '<p>' + (a ? a.name : nameOf(role)) + (a ? '<small>' + a.blurb + '</small>' : '') + '</p><span class="trBig" role="status">' + (t.big ? 'It clicked!' : 'Nice work!') + '</span></div>',
      '<div class="pSkills">' + Object.keys(t.up).map(k => skill(role, k, t.from[k], t.up[k])).join('') + '</div>', '<p class="trNews" role="status">' + news(t) + '</p>', '<button class="item trDone" data-crew="one"><span><b>Back to ' + nameOf(role) + '</b></span></button>'];
  }
  function news(t) { const nm = nameOf(t.role), c = careerOf(S(), CONFIG, t.role); return t.level ? nm + ' is level ' + t.level + ' now!' + (t.opens && t.opens.length ? ' There\'s a new job for them too.' : '') : c && c.need != null ? 'Closer to level ' + (c.level + 1) + ' too.' : ''; }
  /* the numbers, on the page as it is now: asked for again each time, so a page drawn anew is caught up at once */
  function play() {
    for (const t of ticks) clearTimeout(t); ticks = []; const t = show && show.tr, box = list(); if (!t || !box.querySelector('.trShow')) return; const gone = (performance.now() - show.at) / 1000, at = (s, f) => { if (s <= gone) f(false); else ticks.push(setTimeout(f, (s - gone) * 1000, true)); };
    at(WATCH_S, (now) => { const e = box.querySelector('.trShow'); if (!e) return; e.classList.add('won'); e.querySelector('.trBig').classList.add('on'); if (!now) return; if (t.big) sound.cheer(); else sound.ding(); if (t.big) { const r = e.getBoundingClientRect(); sparkle(document.body, r.left + r.width / 2, r.top + 60, 18, 110); } });
    Object.keys(t.up).forEach((k, i) => at(WATCH_S + 0.4 + i * POP_S, (now) => { const e = box.querySelector('.trShow ~ .pSkills [data-skill="' + k + '"]'); if (!e) return; const v = Math.round(t.to[k]), s = e.querySelector('u s'); if (now) { s.classList.add('move'); sound.coin(); } s.style.width = Math.min(100, v * 10) + '%'; e.querySelector('strong span').textContent = v; e.querySelector('.plus').classList.add('on'); }));
    at(total(t), (now) => { const e = box.querySelector('.trNews'); if (e) e.classList.add('on'); if (now && t.level) sound.cheer(); });
  }
  /* it went through: seen on their page if the shop is still open there */
  function trained(f) {
    if (!lent.shown()) return false; const tr = training.last(S()); if (!tr || tr.role !== f.role) return false;
    who = tr.role; view = 'watch'; show = { tr, at: performance.now() }; topOf(); render(); return true;
  }
  /* ---------------------------------------------------------------- */
  return {
    /* the whole page while somebody's own is open, or null: then it is the list */
    page() {
      if (who && !here(who)) who = null; if (!who) return null; if (view === 'watch' && (!show || show.tr.role !== who)) view = ''; if (view === 'train' && !training.on(S())) view = '';
      return view === 'train' ? trainPage() : view === 'watch' ? watchPage() : person();
    },
    rows, trained, FOR, after: () => { if (view === 'watch') play(); },
    home() { who = null; view = ''; show = null; for (const t of ticks) clearTimeout(t); careers.shut(); }, see(role) { careers.shut(); who = here(role) ? role : null; view = ''; },
    title: () => !who ? '' : view === 'train' ? 'Train ' + nameOf(who) : nameOf(who),
    tap(q) {
      if (q.who) { lent.calmed(); careers.shut(); who = q.who; view = ''; topOf(); render(); return true; }
      if (q.do) { command(S(), 'train', who, q.do); return true; }   // the rules answer with `trained`, and that is what is watched
      if (!q.crew) return false; lent.calmed();
      if (q.crew === 'look') { goLook(); return true; }
      if (q.crew === 'all') { careers.shut(); who = null; } view = q.crew === 'train' ? 'train' : ''; topOf(); render(); return true;
    },
  };
}
