// ─── answering a card ───────────────────────────────────────────────────────

/* A GREEN RELEASE GOES IN. extra.green is the court saying the release landed
   in the gold core of a shot meter (or a dunk loaded to the edge of the help),
   which is a touch of exactly 1. That is a make, the way a green release is in
   the games people know: the one place the press decides the shot outright
   rather than nudging it. The draw is still made, so the stream does not move.
   Only the court sets it, only on a shot, and a touch of nought never does. */
let GREEN = null;
/* A LOST BALL SCORES NOTHING. extra.lost is a played possession (possession.js)
   saying the ball never got to a shot: a steal, a pass picked off, the clock.
   The draw is still made, so the stream does not move. Only the possession
   sets it, and the simulator sends nothing. */
let LOST = false;
/* HOW IT ENDED, in the possession's word (extra.how): a steal, a charge, the
   clock, a foul, or a man who shot before the double got to him. It picks the
   words (LOST_SAY, season.js) and moves no draw. */
let HOW = null;
/* WHAT THE PLAYED SHOT WAS WORTH. extra.pts is the possession's (possession.js
   PTS, off the zone it went up from), so a line that says the points says the
   ones the court played. Only the possession sets it; with nothing sent, the
   card's own number stands. It moves no draw. */
let PTS_PLAYED = null;
/* WHAT THE COURT SAW YOU DO on defense, on a play nobody lost (extra.saw,
   possession.js sawOf). It picks the words (SAW_SAY, season.js) and moves no
   draw. */
let SAW = null;
function touched(p, touch, L, k) {
  if (LOST) return 0;
  if (touch >= 1 && GREEN && (k == null ? GREEN.one : GREEN.ft && GREEN.ft[k])) return 1;
  return touch ? clamp(p + touch * (L && duelOn(L) ? TOUCH_DUEL : TOUCH), 0.05, 0.9) : p;
}
function choose(L, i, extra) {
  const card = L.pending[0];
  if (!card) return null;
  const opt = card.options[i];
  if (!opt) return null;
  const touch = extra && Number.isFinite(+extra.touch) ? clamp(+extra.touch, -1, 1) : 0;
  /* Two free throws are two presses. Without them, both shots take the one touch. */
  const touches = extra && Array.isArray(extra.touches) && extra.touches.length === 2 && extra.touches.every((t) => Number.isFinite(+t))
    ? extra.touches.map((t) => clamp(+t, -1, 1)) : null;
  const rng = rngAt(L, 'pick:' + card.key + ':' + i);
  TRADED = null;
  RESET = null;
  LOST = !!(extra && extra.lost === true);
  HOW = extra && typeof extra.how === 'string' ? extra.how : null;
  PTS_PLAYED = extra && (extra.pts === 2 || extra.pts === 3) ? extra.pts : null;
  SAW = extra && typeof extra.saw === 'string' ? extra.saw : null;
  GREEN = extra && (extra.green === true || Array.isArray(extra.greens)) ? { one: extra.green === true && touch >= 1, ft: Array.isArray(extra.greens) ? extra.greens.map((g, j) => g === true && touches && touches[j] >= 1) : null } : null;
  const before = snapshot(L);
  let ordinary = false;
  ROLLED = null;
  let text = '', tone = '', beats = [], made = null, won = null, shots = null, contest = null;
  L.pending.shift();
  const road = card.id === 'presser' ? choosePresser(L, card, opt, rng) : chooseAm(L, card, i, opt, rng, beats, touch);
  if (road) { text = road.text; tone = road.tone; if (road.made != null) made = road.made; if (road.won != null) won = road.won; } else {
    /* A system card answers through its entry in ANSWER, beside the function that builds it.
       Everything else is an event, answered by its own data. */
    const sys = ANSWER[card.id];
    if (sys) ({ text, tone, made, won, shots, contest } = sys(L, card, i, opt, rng, beats, touch, touches));
    else {
      const ev = evById(card.id);
      ordinary = true;
      if (!card.take) watchPick(L, card.id, i, beats);
      if (ev && card.take && ev.takes && ev.takes[card.take - 1]) {
        /* A take runs its own answers and carries its own reputation. */
        const o = ev.takes[card.take - 1].options[i];
        text = o.run(L, rng) || '';
        if (o.rep) moveRep(L, o.rep[0] * PACE.rep, o.rep[1] * PACE.rep);
        if (o.watch) watchMark(L, o.watch, beats);
      } else if (ev) {
        const o = ev.options[i];
        const names = relNames(L, card.id, i);
        text = o.run(L, rng) || '';
        applyRel(L, names);
        const rp = (EVENTS[card.id] || TEAM_EV[card.id]) && EVENT_REP[card.id] && EVENT_REP[card.id][i];
        if (rp) moveRep(L, rp[0] * PACE.rep, rp[1] * PACE.rep);
      }
    }
  }
  /* A Game 7 closes its series here, not in a step. */
  if (card.id === 'clutch') dealBeats(L, 'po');
  text = say(L, text);
  tradeBeat(L, beats, card.id === 'deadline' ? 'deadline' : card.id, before.m.trust);
  headlines(L, beats);
  sayAll(L, beats);
  const after = snapshot(L, before.m.morale);
  const moved = diffOf(before, after);
  /* AN ORDINARY EVENT SAYS HOW ITS GAMBLE WENT. It came off and he is no worse
     for it, or it did not and he is: anything between is left to what moved. */
  if (ordinary && !tone && ROLLED != null) {
    const net = moved.reduce((a, x) => a + (x.k === 'cash' ? x.d * 4 : RATINGS.indexOf(x.k) >= 0 ? x.d * 3 : x.k === 'min' ? x.d * 2 : METERS.indexOf(x.k) >= 0 ? x.d : 0), 0);
    tone = ROLLED ? (net >= 0 ? 'good' : '') : net < 0 ? 'bad' : '';
  }
  const res = { card, picked: i, label: opt.label, text, tone, diff: moved, also: alsoOf(before, after), beats };
  if (contest) res.contest = contest;
  if (made != null) res.made = made;
  if (won != null) res.won = won;
  if (shots) res.shots = shots;
  if (LOST) res.lost = true;
  /* A lost ball is this answer's alone. */
  LOST = false;
  HOW = null;
  PTS_PLAYED = null;
  SAW = null;
  L.last = { title: card.title, label: opt.label, text, tone, diff: res.diff };
  return res;
}

// ─── the step machine ───────────────────────────────────────────────────────

/* Where the career is, in words, for the button that moves it. */
function nextLabel(L) {
  if (L.retired) return null;
  if (L.pending.length) return null;
  switch (L.phase) {
    case 'draft': return 'Draft night';
    case 'drafted': case 'pre': return 'Tip off the season';
    case 'early': return 'Play to the All-Star break';
    case 'mid': return 'Play the stretch run';
    case 'late': return L.season && L.season.po && !L.season.po.out ? 'Start the playoffs' : 'Go to the summer';
    case 'po': return L.season.po.out ? 'Go to the summer' : 'Play the ' + (L.season.po.round === -1 ? 'play-in' : ROUNDS[L.season.po.round]);
    case 'off': return 'Next season';
    case 'hs_pre': return 'Play your ' + GRADE[L.am.grade] + ' season';
    case 'hs_mid': return 'Play the second half';
    case 'hs_reg': return L.season && L.season.qual ? 'Play the state playoffs' : 'Go to the summer';
    case 'hs_po': return 'Keep playing';
    case 'hs_off': return L.am.grade < 12 ? 'Next season' : L.am.route === 'intl' || L.am.route === 'gl' ? 'Turn pro' : 'Go to college';
    case 'col_pre': return 'Tip off the season';
    case 'col_early': return 'Play the conference season';
    case 'col_mid': return 'Conference tournament';
    case 'col_late': return L.season && L.season.tourney ? 'Play the first weekend' : 'Go to the summer';
    case 'col_po': return L.season.tourney.upto <= 2 ? 'Play the second weekend' : 'Go to the Final Four';
    case 'col_off': return L.am.declared ? 'Go to the draft combine' : 'Next season';
    case 'pro_year': return (L.am.altHalf ? 'Finish the ' : 'Play the ') + ({ intl: 'season overseas', gl: 'G League season', juco: 'junior college season',
      prep: 'prep school season', gap: 'gap year', rec: 'rec league year' }[L.am.route] || 'season');
    default: return 'Continue';
  }
}

function step(L) {
  if (L.retired) return { beats: [] };
  if (L.pending.length) return { beats: [], blocked: true };
  TRADED = null;
  RESET = null;
  const beats = [];
  L.steps++;
  switch (L.phase) {
    case 'combine':
      break;
    case 'draft':
      runDraft(L, beats);
      break;
    case 'drafted':
    case 'pre': {
      if (!L.team) {
        /* A year overseas: no NBA season. Straight to the summer. */
        overseasYear(L, beats);
        break;
      }
      if (!L.season) newSeason(L);
      /* A held summer is done before the first game. */
      summerDo(L, beats);
      const role = roleOf(L);
      L.season.role = role;
      beats.push({ kind: 'role', text: E.teamName(L.team) + ': ' + role.label + ', about ' + Math.round(role.min) + ' minutes a night.', tone: '' });
      playChunk(L, 'early', beats);
      queueMoment(L, 'early');
      beats.push(recordBeat(L, 'After 27'));
      roleReview(L, beats, 'early');
      rollInjury(L, 'mid', beats);
      L.phase = 'early';
      queueEvents(L, 'early', storyStretch(L, 'early') ? 1 : 0);
      dealBeats(L, 'early');
      break;
    }
    case 'early':
      playChunk(L, 'mid', beats);
      queueMoment(L, 'mid');
      beats.push(recordBeat(L, 'At the break'));
      rollInjury(L, 'late', beats);
      allStarCheck(L, beats);
      midseasonFirings(L, beats);
      roleReview(L, beats, 'break');
      tradeDeadline(L, beats);
      L.season.race = mvpRace(L); debate(L);
      L.phase = 'mid';
      queueEvents(L, 'mid', storyStretch(L, 'mid') ? 1 : 0);
      dealBeats(L, 'mid');
      break;
    case 'mid': {
      playChunk(L, 'late', beats);
      queueMoment(L, 'late');
      const s = L.season;
      const st = standings(L);
      startPlayoffs(L, st);
      const aw = awards(L, st);
      leagueAwards(L, aw);
      for (const a of aw) {
        s.awards.push(a);
        beats.push({ kind: 'award', text: AWARD_NAME[a] + '.', tone: 'gold', award: a });
        logIt(L, AWARD_NAME[a] + '.', 'gold');
        bump(L, { fame: a === 'mvp' ? 12 : 4 });
      }
      if (aw.indexOf('mvp') >= 0) L.pending.push(presserCard(L, 'mvp'));
      if (s.allstar) s.awards.push('star');
      const seedTxt = s.seed <= 6 ? ordinal(s.seed) + ' in the ' + confOf(L.team) + '.'
        : s.seed <= 10 ? ordinal(s.seed) + ' in the ' + confOf(L.team) + '. Play-in.' : ordinal(s.seed) + ' in the ' + confOf(L.team) + '. No playoffs.';
      beats.unshift({ kind: 'record', text: 'Final record ' + s.w + '-' + s.l + '. ' + seedTxt, tone: s.seed <= 6 ? 'good' : s.seed <= 10 ? '' : 'bad' });
      logIt(L, s.w + '-' + s.l + '. ' + seedTxt, s.seed <= 6 ? 'good' : '');
      pay(L, beats);
      L.phase = 'late';
      queueEvents(L, 'late', storyStretch(L, 'late') ? 1 : 0);
      dealBeats(L, 'late');
      break;
    }
    case 'late':
      L.phase = 'po';
      if (L.season.po.out) return step(L);
      playRound(L, beats);
      dealBeats(L, 'po');
      break;
    case 'po': {
      const po = L.season.po;
      if (po.out) { closeSeason(L, beats); L.phase = 'off'; offseason(L, beats); break; }
      playRound(L, beats);
      dealBeats(L, 'po');
      break;
    }
    case 'off':
      newYear(L, beats);
      break;
    case 'hs_pre': hsRegular(L, beats); break;
    case 'hs_mid': hsSecondHalf(L, beats); break;
    case 'hs_reg': hsPlayoffs(L, beats); break;
    case 'hs_po': runTourney(L, beats); if (L.season.tourney.done) closeAm(L, beats); break;
    case 'hs_off': amNewYear(L, beats); break;
    case 'col_pre': colStart(L, beats); break;
    case 'col_early': colConf(L, beats); break;
    case 'col_mid': colMarch(L, beats); break;
    case 'col_late':
      if (L.season.tourney) colTourney(L, beats, 2);
      else closeAm(L, beats);
      break;
    case 'col_po': colTourney(L, beats, L.season.tourney.upto + 2); break;
    case 'col_off': amNewYear(L, beats); break;
    case 'pro_year': proYear(L, beats); break;
  }
  tradeBeat(L, beats);
  headlines(L, beats);
  sayAll(L, beats);
  return { beats };
}
/* THE YEAR IN ONE TAP (the BitLife plan, phase 1, 2026-11-24). Age up plays
   the season on until a card needs an answer, the year turns or the career
   ends, and hands every beat back at once, so the page can show a year as one
   screen rather than a press a stretch. It is step, repeated: nothing in it
   draws, so a career aged up is the career stepped. */
function ageUp(L) {
  const beats = [], log = [], y0 = L.year;
  let steps = 0, closed = null;
  while (!L.retired && !L.pending.length && steps < 24) {
    /* What the page's ticker asks about a stretch: where the season stood
       before the step, and the beats that step made. */
    const was = { phase: L.phase, poDone: L.season && L.season.po ? L.season.po.results.length : 0 };
    /* The season a press closes is gone once the year turns; the page still plays its bracket. */
    if (L.season) closed = L.season;
    const r = step(L);
    steps++;
    log.push({ phase: was.phase, poDone: was.poDone, beats: r.beats || [] });
    for (const b of r.beats || []) beats.push(b);
    if (L.year !== y0) break;
  }
  return { beats, steps, log, blocked: L.pending.length > 0, retired: !!L.retired, turned: L.year !== y0, closed: L.year !== y0 ? closed : null };
}
/* How a season ended, in words. */
const PO_WORDS = { Missed: 'Missed the playoffs', 'Play-in': 'Out in the play-in', R1: 'Out in the first round', R2: 'Out in the second round',
  CF: 'Out in the conference finals', Finals: 'Lost the Finals', Champion: 'NBA champion' };
/* Where the year began, marked when it turns (newYear), so the summary can
   say what moved even after a reload. */
function markYear(L) {
  /* the year that just closed keeps its mark, because the summary is read
     after the turn */
  if (L.flags.yearMark) L.flags.yearWas = L.flags.yearMark;
  L.flags.yearMark = { y: L.year, m: Object.assign({}, L.m), cash: L.cash, ovr: show(ovrOf(L)) };
}
/* The year as the summary screen reads it: the season that just closed, how
   his overall moved, the money and the meters. Null before a season is
   played, and null for a year with no NBA season (overseas, the road). */
function yearSummary(L) {
  const H = L.history, h = H[H.length - 1];
  if (!h || h.y < L.year - 1) return null;
  const p = H[H.length - 2], mk = [L.flags.yearMark, L.flags.yearWas].find((x) => x && x.y === h.y) || null;
  const now = show(ovrOf(L));
  return {
    y: h.y, age: h.age, team: h.t, role: h.role, gp: h.gp,
    ovr: h.ovr, ovrChange: p ? h.ovr - p.ovr : 0,
    /* the overall as it is printed everywhere, today, and its change since
       the year began (the summer's work included) */
    ovrShown: now, ovrShownChange: mk ? now - mk.ovr : p ? show(h.ovr) - show(p.ovr) : 0,
    record: [h.w, h.l], seed: h.seed, playoffs: h.po, playoffsText: PO_WORDS[h.po] || h.po, awards: (h.aw || []).slice(),
    line: { min: h.min, pts: h.pts, reb: h.reb, ast: h.ast, stl: h.stl, blk: h.blk, fgp: h.fgp, tpp: h.tpp, ftp: h.ftp },
    salary: h.sal, cash: L.cash, earned: L.earned, worth: netWorth(L), upkeep: upkeepOf(L), meters: Object.assign({}, L.m),
    /* what filing the season moved, and why: null on a save from before */
    filed: L.flags.filed && L.flags.filed.y === h.y ? L.flags.filed.rows.map((r) => Object.assign({}, r)) : null,
    /* where the year began, when it was marked: null on a save from before */
    start: mk ? { meters: Object.assign({}, mk.m), cash: mk.cash } : null,
  };
}
function recordBeat(L, when) {
  const s = L.season, pg = perGame(s);
  return { kind: 'record', text: when + ': ' + s.w + '-' + s.l + '. You: ' + per(pg.pts, 'points') + ', ' + per(pg.reb, 'rebounds') + ', ' + per(pg.ast, 'assists') + '.', tone: s.w >= s.l ? 'good' : '' };
}
function pay(L, beats) {
  const c = L.contract;
  if (!c) return;
  const sal = c.salary;
  const fame = L.m.fame;
  const endorse = round1((fame > 45 ? Math.pow(fame - 45, 1.6) * 0.035 : 0) * AGENTS[L.agent].endorse
    * (BIG_MARKET[L.team] ? 1.3 : 1) + (L.endorseBonus || 0) + dealIncome(L));
  L.endorse = endorse;
  L.earned = round1(L.earned + sal + endorse);
  const habit = trait(L, 'spender') ? 0.05 : trait(L, 'saver') ? -0.03 : 0;
  L.cash = round2(L.cash + sal * (0.5 - AGENTS[L.agent].fee - habit) + endorse * 0.55 - Math.min(L.cash * (0.08 + habit), 3));
  if (L.season) L.season.salary = sal;
}
function closeSeason(L, beats) {
  const s = L.season;
  if (!s) return;
  const began = Object.assign({}, L.m);
  const pg = perGame(s);
  const po = s.po || { path: 'Missed' };
  const path = po.champ ? 'Champion' : po.path || 'Missed';
  /* Olympic gold is won in the summer AFTER a season is filed, so the card
     writes it onto the season just closed. Waiting for the next close to
     add it compared the summer's year with the next season's and never
     matched, so no career ever recorded a medal. */
  const before = totals(L);
  L.history.push(Object.assign({ y: s.year, age: L.age, t: s.team, ovr: ovrOf(L), w: s.w, l: s.l, seed: s.seed || null,
    po: path, aw: s.awards.slice(), sal: s.salary || 0, role: s.role ? s.role.label : '' }, pg, ({ mvpBy: s.mvp || '' })));
  L.seasonsDone++;
  /* The final standings, with your club's real record in them, for the draft. */
  if (fo(L)) { delete fo(L).rec[s.year]; seasonWins(L, s.year); }
  /* A reputation is what you have done lately. It drifts back toward the
     middle every season, so a career of quotes is a persona and one quote
     from eight years ago is not. */
  const rp = repOf(L);
  rp.fans = Math.round(50 + (rp.fans - 50) * 0.8);
  rp.resp = Math.round(50 + (rp.resp - 50) * 0.8);
  milestones(L, before, beats);
  dealsSeason(L, beats);
  sayPassed(L, before, beats);
  saySeasonComp(L, beats);
  sayShadeShift(L);
  rivalSeason(L, beats);
  traitSeason(L, beats);
  badgeSeason(L, beats);
  goalSeason(L, beats);
  leagueChamp(L, beats);
  const filed = Object.assign({}, L.m);
  /* Fame settles toward what the season said. */
  const target = clamp(15 + (pg.pts - 8) * 2.2 + (s.allstar ? 12 : 0) + (po.champ ? 8 : 0), 5, 99);
  L.m.fame = clamp(Math.round(L.m.fame * 0.7 + target * 0.3 + (s.awards.length ? 3 : 0)), 0, 100);
  if (po.champ) bump(L, { morale: 10 });
  else if (s.w < s.l) bump(L, { morale: -6 });
  const bar = rotationBar(clubNet(L, L.team || s.team));
  L.m.trust = clamp(Math.round(L.m.trust * 0.7 + (55 + (effOvr(L) - bar) * 1.2) * 0.3), 0, 100);
  filedSay(L, began, filed, pg, beats);
}
/* A METER NEVER FALLS WITHOUT A REASON. Filing a season moves fame, morale and
   the coach toward what the season was. Each move is kept with its reason
   (yearSummary().filed), and the biggest fall is said. */
function filedSay(L, began, mid, pg, beats) {
  const s = L.season, G = (L.goals || [])[(L.goals || []).length - 1], goal = G && G.y === s.year ? G : null;
  /* What the season's own marks moved first (a goal, a milestone), then what filing it does. */
  const first = {
    fame: () => goal && goal.met ? 'You hit your goal.' : 'You passed a career mark.',
    morale: (d) => d > 0 ? 'You hit your goal.' : 'You missed your goal.', trust: () => '',
  };
  const then = {
    fame: (d) => d < 0 ? 'It follows the season you had: ' + per(pg.pts, 'points') + ' a night.' : 'People saw the season you had: ' + per(pg.pts, 'points') + ' a night.',
    morale: (d) => d < 0 ? 'A losing season wears on you.' : 'You won it all.',
    trust: (d) => d < 0 ? 'It follows how you rate on this club.' : 'You rate well on this club, and the coach knows it.',
  };
  const rows = [];
  for (const k of ['fame', 'morale', 'trust']) {
    const a = mid[k] - began[k], b = L.m[k] - mid[k], d = a + b;
    if (!d) continue;
    /* Only the reasons that pull the way it went. */
    const why = (a && a > 0 === d > 0 ? [first[k](a)] : []).concat(b && b > 0 === d > 0 ? [then[k](b)] : []).join(' ');
    rows.push({ k, label: k === 'trust' ? 'Coach trust' : k[0].toUpperCase() + k.slice(1), was: began[k], now: L.m[k], d, why });
  }
  L.flags.filed = { y: s.year, rows };
  const fell = rows.filter((r) => r.d < 0).sort((a, b) => a.d - b.d)[0];
  if (fell) beats.push(whyBeat(fell.k, fell.label, fell.was, fell.now, fell.why));
}
function overseasYear(L, beats) {
  if (L.age >= 37) { retire(L, beats, 'Retired overseas at ' + L.age + '.'); return; }
  const rng = rngAt(L, 'overseas');
  const d = Math.round(1 + rng() * 2);
  L.flags.overseasYears = (L.flags.overseasYears || 0) + 1;
  /* A story career grows less overseas past twenty-five: Europe makes a man
     a pro, and a rec league player does not play his way to the league
     through it at twenty-nine. */
  const up = (L.age > 25) ? Math.max(0, d - 2) : d;
  for (const k of RATINGS) L.rt[k] = clamp(L.rt[k] + (L.age <= 28 ? up : -1), 25, 99);
  L.earned = round1(L.earned + 0.8);
  L.cash = round2(L.cash + 0.4);
  beats.push({ kind: 'overseas', text: 'A year in Europe. Twenty a night and a lot of pasta.', tone: '' });
  logIt(L, 'Played a season overseas.', '');
  L.season = null;
  L.contract = null;
  L.phase = 'off';
  if (L.flags.finale) { retire(L, beats, 'Played one last season in Europe. Retired at ' + L.age + '.'); return; }
  /* A stashed pick comes back to the club that holds his rights. */
  if (L.flags.rights) {
    const c = L.flags.rights;
    L.flags.rights = null;
    L.contract = { years: 2, total: 2, salary: round1(capFor(L.year) * MIN_PCT * 1.3), kind: 'min', start: L.year + 1 };
    joinTeam(L, c, false);
    const t = 'The ' + E.teamName(c) + ' bring you over. Two years.';
    beats.push({ kind: 'sign', text: t, tone: 'gold' });
    logIt(L, t, 'gold');
    return;
  }
  /* Back on the market. A story career that has never played in the league
     needs to be good enough to be noticed from across an ocean. */
  const list = (!L.history.length && ovrOf(L) < 70) ? [] : offers(L);
  if (!list.length || L.age >= 34) {
    L.pending.push({
      id: 'nooffer', kind: 'event', key: 'nooffer2', eyebrow: 'Free agency', title: 'The NBA still is not calling.',
      text: 'Overall ' + ovT(L, ovrOf(L)) + '. One more year away, or call it?',
      options: [{ label: 'Retire', hint: 'It was a career.' }, { label: 'Another year overseas', hint: 'Keep the dream alive.' }],
    });
  } else L.pending.push(faCard(L, list, 'back'));
}
function newYear(L, beats) {
  if (L.flags.banned) { retire(L, beats, 'Banned for life at ' + L.age + '.'); return; }
  L.age++;
  L.year++;
  /* The lifestyle is paid for and the money at work moves (wealth.js). */
  wealthSeason(L, beats);
  /* The habits take their share and the league remembers (wild.js). It can end here. */
  wildSeason(L, beats);
  if (L.retired) return;
  if (L.season) L.season = null;
  if (L.contract && L.contract.next && L.contract.years <= L.contract.total) {
    L.contract.salary = L.contract.next;
    delete L.contract.next;
  }
  if (L.contract && L.contract.years <= 0) L.contract = null;
  beats.push({ kind: 'year', text: 'The ' + (L.year - 1) + '-' + String(L.year).slice(2) + ' season. You are ' + L.age + '.', tone: '' });
  driftLeague(L, beats);
  markYear(L);
  L.phase = 'pre';
  openYear(L);
}
/* A summer with a club: the season is opened now, so whatever happens before
   it (the training card, a summer event, a camp injury) lands on it. */
/* WHICH STRETCHES OF THE SEASON GET A STORY CARD (PACE.stretch). The season
   deals up to two (queueEvents), and a first come draw gave them to the early
   stretches nearly every year, so a card that only fits April or the playoffs
   was never dealt. The stretches are drawn once a season; a rookie year has
   no preseason draw. */
function storyStretch(L, phase) {
  let f = L.flags.stretch;
  if (!f || f.y !== L.year) {
    const keys = Object.keys(PACE.stretch).filter((k) => k !== 'pre' || L.seasonsDone > 0);
    const r = rngAt(L, 'pace:stretch');
    const a = weighted(r, keys, (k) => PACE.stretch[k]);
    /* Most seasons deal a second, in another stretch (PACE.second). */
    const b = r() < PACE.second ? weighted(r, keys.filter((k) => k !== a), (k) => PACE.stretch[k]) : null;
    f = L.flags.stretch = { y: L.year, ph: b ? [a, b] : [a] };
  }
  return f.ph.indexOf(phase) >= 0;
}
function openYear(L) {
  if (!L.team) return;
  newSeason(L);
  /* A card, or a routine summer held until tip-off (summerOpen). */
  summerOpen(L);
  /* The goal is asked some years (askGoal). */
  if (askGoal(L)) goalCard(L);
  if (L.seasonsDone > 0) queueEvents(L, 'pre', storyStretch(L, 'pre') ? 1 : 0);
  rollInjury(L, 'early', []);
  dealBeats(L, 'pre');
}

// ─── things you can do between cards ────────────────────────────────────────

/* The BitLife half: what you do with a season that is not a card. Each is open
   once a season, costs what it says, and answers in one sentence. The coach and
   the trade are about basketball; the rest is what the money is for. */
const inSeason = (L) => !!(L.season && L.team && ['drafted', 'pre', 'early', 'mid'].indexOf(L.phase) >= 0);
const ACTS = {
  coach: {
    name: 'Talk to {coach}', blurb: 'Your role, your minutes, your position.', cost: () => 0,
    when: (L) => inSeason(L),
    run(L, r) {
      L.pending.push(coachTalkCard(L)); return myCoach(L) + ' waves you in and shuts the door.';
    },
  },
  trade: {
    name: 'Request a trade', blurb: 'Ask out. It happens this summer.', cost: () => 0,
    when: (L) => !!(L.team && L.contract && L.contract.years >= 2 && !L.flags.tradeAsk && L.phase !== 'off'),
    run(L) { L.flags.tradeAsk = true; bump(L, { trust: -14, fame: 2 }); return '{agent}, your agent, makes the call. {gm} says the club will look at it.'; },
  },
  trainer: {
    name: 'Hire a personal trainer', blurb: 'Work ethic and durability.', cost: (L) => round1(0.25 + capFor(L.year) * 0.002),
    when: () => true,
    run(L) { bump(L, { eth: 5, dur: 2, health: 3 }); return '{trainer} has you up at six every day. You hate it. It works.'; },
  },
  vacation: {
    name: 'Take a real vacation', blurb: 'Health and morale.', cost: (L) => round1(0.15 + capFor(L.year) * 0.001),
    when: (L) => L.phase === 'off' || L.phase === 'pre' || L.phase === 'drafted',
    run(L) { bump(L, { health: 8, morale: 8 }); return 'A week with no phone. You come back lighter.'; },
  },
  party: {
    name: 'Throw a party', blurb: 'Morale. Risky.', cost: () => 0.15,
    when: (L) => !!L.team,
    run(L, r) {
      if (r() < 0.7) { bump(L, { morale: 8, trust: 2 }); return 'The whole team comes. Good night, good vibes.'; }
      bump(L, { morale: 4, fame: 4, trust: -6 }); return 'It ends up online. {gm} has questions.';
    },
  },
  house: {
    name: 'Buy your mom a house', blurb: 'For {mom}. Once. You have been waiting to do this.', cost: (L) => round1(1.2 + capFor(L.year) * 0.004),
    when: (L) => !L.flags.momHouse,
    run(L) { L.flags.momHouse = true; bump(L, { morale: 15, fame: 3 }); return '{mom} cries. You cry. Worth every dollar.'; },
  },
  foundation: {
    name: 'Start a foundation', blurb: 'Fame and morale. Costs real money.', cost: (L) => round1(1.5 + capFor(L.year) * 0.006),
    when: (L) => !L.flags.foundation,
    run(L) { L.flags.foundation = true; bump(L, { fame: 8, morale: 8 }); return 'Courts, scholarships, summer camps. Your name means something now.'; },
  },
};
function actsOpen(L) {
  if (L.retired || L.pending.length || isAm(L)) return [];
  const used = (L.flags.acts && L.flags.acts.y === L.year) ? L.flags.acts : {};
  return Object.keys(ACTS).map((id) => {
    const a = ACTS[id], cost = a.cost(L);
    return { id, group: a.group || 'life', name: say(L, a.name), blurb: say(L, a.blurb), cost, used: !!used[id], ok: a.when(L) && !used[id] && L.cash >= cost };
  }).filter((a) => ACTS[a.id].when(L));
}
function act(L, id) {
  const a = ACTS[id];
  if (!a) return null;
  const open = actsOpen(L).find((x) => x.id === id);
  if (!open || !open.ok) return null;
  if (!L.flags.acts || L.flags.acts.y !== L.year) L.flags.acts = { y: L.year };
  L.flags.acts[id] = 1;
  const before = snapshot(L);
  RESET = null;
  if (open.cost) L.cash = round2(L.cash - open.cost);
  if (open.cost >= 0.5) tw(L).spent = (tw(L).spent || 0) + 1;
  const text = say(L, a.run(L, rngAt(L, 'act:' + id)));
  const nm = say(L, a.name);
  sayAll(L);
  const res = { title: nm, label: nm, text, tone: '', diff: diffOf(before, snapshot(L, before.m.morale)), also: alsoOf(before, snapshot(L)) };
  L.last = res;
  /* a move that takes him to a new club says the coach starts over, like any
     signing. On what is handed back only: what is saved is as it was. */
  const beats = [];
  resetBeat(L, beats, before.m.trust);
  return beats.length ? Object.assign({}, res, { beats }) : res;
}
