/* Run The Pub: CREW CAREERS on the Staff page and the night card. What somebody's job is, how far along they are, what else they could be, and a line when they went up.
 * The rules are `careerOf` and the `promote` command in sim.js. This only says it, and every number in it is the game's own. `staff.js` asks for this file and lends it what it has. */
import { command, careerOf, payOf, jobOf } from './sim.js?v=147';

/* what the five first jobs do, and what learning one on the side is like: what somebody does on the floor is still the job they were hired for */
const DOES = { server: 'Takes orders and looks after the tables.', bartender: 'Pours the drinks and looks after the bar.', security: 'Keeps the peace and calls the cabs.', cook: 'Runs the kitchen and the food window.', barback: 'Clears up, and keeps clean glasses coming.' };
const LEARN = { server: 'Learns to wait tables.', bartender: 'Learns to tend the bar.', security: 'Learns to watch the door.', cook: 'Learns their way round the kitchen.', barback: 'Learns the glasses and the cellar.' };
/* somebody went up: one line for each level they can reach */
const UP = {
  server: ['Dropped a hint tonight. Never a plate.', 'Remembers every order. And every birthday.', 'Never spills. Never lets you forget it.', 'Tables tidy themselves when they walk by.'],
  bartender: ['Stopped measuring. Started knowing.', 'Caught a falling lime without looking.', 'Shakes in time with the jukebox.', 'People just ask for "the usual magic."'],
  security: ['Raised one eyebrow. The whole table sat down.', 'Knows every cab driver by name.', 'Says "mind the step" and people do.', 'Trouble crosses the road now.'],
  cook: ['The smoke alarm got the night off.', 'Flipped it. Caught it. Took a bow.', 'Somebody asked to marry the fries.', 'Plates come back licked clean.'],
  barback: ['Carried the lot in one go. Showed off a bit.', 'The washer is scared to stop.', 'Found the good tea towel. Won\'t share it.', 'Nobody\'s seen an empty in days.'],
};
const CSS = String.raw`
.crBox{margin:6px 0 0;padding:10px 12px 11px;border-radius:16px;background:rgba(255,230,190,.07);box-shadow:inset 0 0 0 1px rgba(255,220,170,.12);flex:none}
.crTop{display:flex;align-items:center;gap:8px}.crTop b{flex:1;min-width:0;font:900 18px/1.15 Fraunces,Georgia,serif}.crTop b small{font:700 13.500px Figtree,system-ui,sans-serif;color:var(--ink2)}.crTop span{display:flex;gap:3px;color:#ffcf6b}.crTop svg{width:19px;height:19px}.crTop svg.no{color:rgba(255,230,190,.28)}
.crBar{display:block;height:9px;margin:8px 0 6px;border-radius:6px;background:rgba(0,0,0,.38);overflow:hidden;box-shadow:inset 0 1px 2px rgba(0,0,0,.4)}.crBar s{display:block;height:100%;min-width:9px;border-radius:6px;background:linear-gradient(90deg,#f0a030,#ffd97a)}
.crBox p{margin:0;font:700 14px/1.35 Figtree,system-ui,sans-serif}.crBox p + p{margin-top:3px}.crBox p.q{color:var(--ink2);font-size:13.500px}
/* the maker's page names something of its own .stats, and once it is loaded it would take the hire card's bars with it: said in full here */
.cand .st u s{background:linear-gradient(90deg,var(--amber),var(--amber2));border-radius:3px}
/* the job row and the list under it have the page's width, and their second line */
.pActs .crRow,.crJobs .item{padding:9px 10px;gap:10px;min-height:56px}.pActs .crRow small,.crJobs .item small{display:block}.pActs .crRow b,.crJobs .item b{font-size:15.500px}
.item.crNew{box-shadow:inset 0 0 0 2px #ffcf6b,0 0 18px rgba(255,190,80,.28)}
.crJobs{display:flex;flex-direction:column;gap:6px;margin:2px 0 4px;padding:8px;border-radius:18px;background:rgba(0,0,0,.2)}.crJobs>p{margin:2px 4px;font:700 14px/1.35 Figtree,system-ui,sans-serif}.crJobs>p.more{color:#ffdca0;font-style:italic}
#resFeats .crUp{margin-top:6px}#resFeats .crUp .cPic{background:radial-gradient(ellipse at 50% 30%,#6a3f2a,#1f120c 80%)}#resFeats h4.crH{margin:14px 2px 0;font:900 13px system-ui,sans-serif;text-transform:uppercase;letter-spacing:.06em;color:var(--amber2)}.crUp b{margin-right:8px}.crUp .lv{display:inline-block;align-self:flex-start;font-style:normal;margin:1px 0 3px;padding:5px 10px;border-radius:999px;background:linear-gradient(180deg,#ffe49a,#f0a030);color:#2a1608;font:900 14px/1.1 Figtree,system-ui,sans-serif;white-space:nowrap}
.crUp em{display:block;margin-top:3px;font:850 14px/1.25 Figtree,system-ui,sans-serif;color:#ffdf9a}
@media (min-width:900px) and (min-height:521px){.crTop b small{font-size:15px}.pActs .crRow b,.crJobs .item b{font-size:16.500px}.crTop b{font-size:20px}.crBox p,.crBox p.q,.crJobs>p{font-size:15.500px}#resFeats h4.crH,.crUp .lv,.crUp em{font-size:15px}}
`;
const STAR = (on) => '<svg viewBox="0 0 24 24" class="' + (on ? '' : 'no') + '" aria-hidden="true"><path fill="currentColor" d="M12 2.600l2.800 5.900 6.400.8-4.700 4.400 1.200 6.400L12 17l-5.700 3.100 1.200-6.400L2.800 9.300l6.400-.8z"/></svg>';

export function createCareers(lent) {
  const { CONFIG, money, row, an, portrait, uniform, banner, render, later, snap, $ } = lent, K = CONFIG.careers, J = K.jobs, TOP = K.at.length;
  const css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css);
  const S = () => lent.S, nameOf = (role) => { const c = S().crew[role]; return c ? c.name : 'Your ' + CONFIG.hires[role].name.toLowerCase(); }, own = (role) => jobOf(CONFIG, role);
  const a = (j) => /^The /.test(J[j].name) ? J[j].name : an(J[j].name);
  let open = null, moved = null;
  const does = (role, j) => J[j].from ? J[j].does : j === own(role) ? DOES[j] : LEARN[j] + ' Still does ' + (own(role) === 'security' ? 'the door' : 'the ' + J[own(role)].name.toLowerCase() + '\'s work') + ' for you.';
  /* what they would be like in another job, from the rules themselves */
  const as = (role, j) => { const C = S().career[role]; return { ...S(), career: { ...S().career, [role]: { j, p: { ...C.p, [j]: C.p[j] || 0 } } } }; };
  const isTop = (c, j) => c.known.some(k => k.job === j && k.level >= TOP);
  /* a job that is open and that they have never had, and is not just another trade */
  const fresh = (c) => c.can.filter(j => J[j].from && !c.known.some(k => k.job === j));

  /* how far along they are */
  function box(role) {
    const c = careerOf(S(), CONFIG, role); if (!c) return ''; const from = K.at[c.level - 1], left = c.need == null ? 0 : Math.ceil((c.need - c.have) / K.shift), also = c.known.filter(k => k.job !== c.job);
    return '<div class="crBox" data-career="' + role + '"><div class="crTop"><b>Level ' + c.level + ' <small>of ' + TOP + '</small></b><span role="img" aria-label="Level ' + c.level + ' of ' + TOP + '">' + K.at.map((_, i) => STAR(i < c.level)).join('') + '</span></div>'
      + '<u class="crBar"><s style="width:' + (c.need == null ? 100 : Math.round((c.have - from) / (c.need - from) * 100)) + '%"></s></u>'
      + '<p>' + (c.need == null ? 'As good as it gets.' : 'Level ' + (c.level + 1) + ' in ' + left + (left === 1 ? ' more night' : ' more nights') + ' of work.' + (left > 1 ? ' Sooner if they train or help make a drink.' : '')) + (also.length ? '</p><p class="q">Also knows ' + also.map(k => J[k.job].name + ' (level ' + k.level + ')').join(', ') + '.' : '') + '</p></div>';
  }
  /* the row that opens the list of jobs, and the list. Training is the row beside it (crewpage.js) */
  function jobs(role) {
    const c = careerOf(S(), CONFIG, role); if (!c || !c.can.length) return ''; const nm = nameOf(role), up = fresh(c), on = open === role;
    const r = row(on ? 'Never mind' : up.length ? nm + ' can be ' + a(up[0]) + '!' : 'Change job', on ? 'Stays ' + a(c.job) + '.' : up.length ? 'It\'s a step up. Take a look.' : 'It\'s free. They keep every level they\'ve earned.', on ? 'Close' : 'Look', 'data-jobs="' + role + '"', false);
    const top = r.replace('class="item', 'class="item crRow' + (up.length && !on ? ' crNew' : '')); if (!on) return top;
    const had = (j) => { const k = c.known.find(k => k.job === j); return k ? k.level : 0; };
    const one = (j) => { const w = payOf(as(role, j), CONFIG, role); return row(J[j].name, (J[j].from ? J[j].does : j === own(role) ? DOES[j] : LEARN[j]) + ' ' + (had(j) ? 'Picks up at level ' + had(j) + '.' : 'Starts at level 1.') + ' Pay is ' + money(w) + ' a night.', 'Free', 'data-job="' + role + ':' + j + '"', false); };
    /* a step up from something they know, that is not open yet. A hidden one is never named: only that there is something */
    const shut = Object.keys(J).filter(j => J[j].from && !J[j].hidden && !c.can.includes(j) && j !== c.job && J[j].from.some(f => c.known.some(k => k.job === f))), more = Object.keys(J).some(j => J[j].hidden && j !== c.job && !c.can.includes(j) && J[j].from.some(f => isTop(c, f)));
    const rank = (j) => (up.includes(j) ? 0 : J[j].from ? 1 : had(j) ? 2 : 3);
    return top + '<div class="crJobs"><p>It\'s free. ' + nm + ' keeps every level, and can switch back any time. Whatever they learn, ' + (own(role) === 'security' ? 'the door' : 'the ' + J[own(role)].name.toLowerCase() + '\'s work') + ' still gets done.</p>' + c.can.slice().sort((x, y) => rank(x) - rank(y)).map(j => up.includes(j) ? one(j).replace('class="item', 'class="item crNew') : one(j)).join('')
      + shut.map(j => row(J[j].name, 'Opens at level ' + TOP + ' ' + J[j].from.map(f => J[f].name).join(' and ') + '.', 'Locked', 'data-none="1"', true)).join('') + (more ? '<p class="more">There\'s more to this one. Try another trade and see.</p>' : '') + '</div>';
  }
  /* a tap on the page: true when it was one of these */
  function tap(q) {
    if (q.jobs) { open = open === q.jobs ? null : q.jobs; render(); return true; }
    if (!q.job) return false; const [role, job] = q.job.split(':'), c = careerOf(S(), CONFIG, role); if (!c || !c.can.includes(job)) return true;
    moved = { role, job }; open = null; command(S(), 'promote', role, job); later(); return true;
  }
  /* it went through: said once, in words that fit */
  function promoted(f) {
    if (/ trained$/.test(f.text)) { banner(nameOf(f.id) + ' is trained up!', 2200); return true; }
    if (!moved || f.id !== moved.role || f.text !== J[moved.job].name) return false; banner(nameOf(f.id) + (J[moved.job].from || moved.job === own(f.id) ? ' is ' + a(moved.job) + ' now!' : ' is learning to be ' + a(moved.job) + '!'), 2400); moved = null; return true;
  }
  /* THE NIGHT CARD: whoever went up, and what that opened */
  const list = (l) => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' or ' + l[l.length - 1];
  function went(r) {
    const l = r.careers; if (!l || !l.length) return '';
    return '<h4 class="crH">Moving up</h4>' + l.map(c => { const nm = nameOf(c.role), w = S().crew[c.role], said = UP[own(c.role)];
      return '<div class="metRow crUp' + (c.opens.length ? ' up' : '') + '"><span class="cPic">' + portrait(w ? w.look : lent.roleLook(c.role), uniform(c.role)) + '</span><span><b>' + nm + '</b><i class="lv">' + J[c.job].name + ' · level ' + c.level + '</i><small>' + said[Math.max(0, Math.min(said.length, c.level - 1) - 1)] + '</small>' + (c.opens.length ? '<em>' + nm + ' can be ' + list(c.opens.map(a)) + ' now! Change their job on the Staff page.</em>' : '') + '</span></div>'; }).join('');
  }
  return { box, jobs, tap, promoted, went, does, isUp: (role) => { const c = careerOf(S(), CONFIG, role); return !!c && fresh(c).length > 0; }, shut: () => { open = null; } };
}
