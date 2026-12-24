/* 4th and What: Head to Head, the screens (the owner, 2026-12-10: "build it as
 * shown", the shootout mockup).
 *
 *   1. The call: the round board, the seven calls (or Surprise me), Show it or
 *      Disguise it, then Send it. The link carries the shootout so far.
 *   2. Their phone: the Studio in game mode with the challenge panel. The look
 *      (FAW_ENGINE.look with the forced call and shell) and never the call;
 *      Pick a card instead; Test it first (every call, never the hidden one
 *      alone, on seeds that are never the round's); Snap it from the 10.
 *   3. The snap in the stadium (FAW_APP.watch3d, the pixel stadium without
 *      WebGL), then the card: the board, the call revealed, why, what's next.
 *   4. The winner: the board, Rematch, Watch both films, Share the card.
 *
 * The rules and every result are h2h.js's: this file only asks it what
 * happened and what's next. Kept on the device (faw_h2h): your name and every
 * shootout by its id, so two friends' links never clash and a reload
 * resumes. No server, no account.
 *
 * Plain script: window.FAW_H2HV.
 */
(function () {
  'use strict';
  var A = window.FAW_APP, H = window.FAW_H2H, E = window.FAW_ENGINE, T = window.FAW_TURF, SH = window.FAW_SHARE, RNG = window.FAW_RNG;
  var $ = function (id) { return document.getElementById(id); }, el = A.el;
  var KEY = 'faw_h2h', KEEP = 8, DEFAULT_NAME = 'Coach';
  var db = { name: '', list: {}, at: null, stash: null };
  var stage = 'hub', pick = null, surprise = null, shell = 'show', drawing = false, V = null, after = null;
  var SC = H.scenario();

  /* ---------- kept on the device ---------- */
  function load() {
    try { var o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && typeof o === 'object') { db.name = H.cleanName(o.name); db.list = o.list || {}; db.at = o.at || null; db.stash = o.stash || null; } } catch (e) {}
  }
  function save() {
    var ids = Object.keys(db.list).sort(function (a, b) { return (db.list[b].t || 0) - (db.list[a].t || 0); });
    ids.slice(KEEP).forEach(function (id) { delete db.list[id]; });
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {}
  }
  load();
  function cur() { return db.at && db.list[db.at] ? db.list[db.at] : null; }
  function touch(m) { m.t = Date.now(); db.list[H.id(m.seed)] = m; db.at = H.id(m.seed); save(); }

  /* ---------- words ---------- */
  function me() { var m = cur(); return m ? m.me : 'A'; }
  function them() { var m = cur(); return m ? m.names[H.other(m.me)] || 'Your friend' : 'Your friend'; }
  function themShort() { var m = cur(), n = m && m.names[H.other(m.me)]; return n || 'Friend'; }
  function themMid() { var m = cur(), n = m && m.names[H.other(m.me)]; return n || 'your friend'; }
  function themTo() { var m = cur(), n = m && m.names[H.other(m.me)]; return n || 'a friend'; }
  function poss(n) { return n + "'s"; }
  function track(n, p) { if (window.FAW_EVENTS) window.FAW_EVENTS.track(n, p); }
  var SHELL_WORD = { zero: 'Nobody deep', one: 'One deep', two: 'Two deep' };
  var SHELL_TIP = { zero: "Nobody deep. They're coming. Get it out fast.", one: 'One safety in the middle. Get a man on him.', two: 'Two safeties deep. Attack the middle.' };
  function roundsText(n) { return n <= 0 ? '' : n === 1 ? 'round 1' : n === 2 ? 'rounds 1 and 2' : 'rounds 1 to ' + n; }
  /* a card's play goes by its card's name ("Smash"), as Call it showed it (QA, 2026-12-21: the
     names built from routes read "Ace Curl Corner Curl Corner"); a drawn play by its routes */
  var cardNames = null;
  function cardName(p) {
    if (!cardNames) {
      cardNames = {};
      var TR = window.FAW_TRIVIA && (window.FAW_TRIVIA.core || window.FAW_TRIVIA);
      try { (TR && TR.pool ? TR.pool() : []).forEach(function (it) { cardNames[JSON.stringify(H.canon(it.play))] = it.concept; }); } catch (e) {}
    }
    try { return cardNames[JSON.stringify(H.canon(p))] || null; } catch (e) { return null; }
  }
  function playName(p) { var c = cardName(p); if (c) return c; try { return A.nameFor(p); } catch (e) { return 'your play'; } }

  /* ---------- the shootout now ---------- */
  function state() { var m = cur(); return m ? H.replay(m) : null; }
  /* the next snap's side and round, for the board's Now */
  function nextSnap(st) {
    if (!st || !st.next) return null;
    return st.next.kind === 'play' ? { who: st.next.who, round: st.next.round } : { who: H.other(st.next.who), round: st.next.round };
  }
  function cells(st) {
    var rows = [], ns = nextSnap(st), m = cur();
    st.rounds.forEach(function (R) { rows.push(R); });
    if (ns && !st.rounds[ns.round - 1]) rows.push({ round: ns.round, out: { A: null, B: null } });
    return rows.map(function (R) {
      var c = function (side) { return R.out[side] || (ns && ns.round === R.round && ns.who === side ? 'now' : 'wait'); };
      return { round: R.round, mine: c(m.me), theirs: c(H.other(m.me)) };
    });
  }
  var CELL = { td: 'TD', stop: 'Stop', now: 'Now', wait: '·' };
  function board(st, mini) {
    var b = el('div', { class: 'h2board' + (mini ? ' mini' : ''), role: 'table', 'aria-label': 'The rounds' });
    b.appendChild(el('span')); b.appendChild(el('span', { class: 'h', text: 'You' })); b.appendChild(el('span', { class: 'h', text: themShort() }));
    cells(st).forEach(function (r) {
      b.appendChild(el('span', { class: 'r', text: 'R' + r.round }));
      b.appendChild(el('span', { class: 'c ' + r.mine, text: CELL[r.mine] }));
      b.appendChild(el('span', { class: 'c ' + r.theirs, text: CELL[r.theirs] }));
    });
    return b;
  }
  function bug(st, sub) {
    var m = cur(), s = st ? st.score : { A: 0, B: 0 };
    return el('div', { class: 'h2bug' }, [
      el('div', { class: 'sit' }, [el('b', { text: 'Ball on the ' + H.SPOT + ' · one snap' }), el('small', { text: sub })]),
      el('div', { class: 'clk' }, [el('b', { text: m ? s[m.me] + '-' + s[H.other(m.me)] : '0-0' }), el('small', { text: 'TDs' })])
    ]);
  }
  function roundNow(st) { return st.next ? st.next.round : st.rounds.length; }

  /* ---------- the view ---------- */
  var sec = el('section', { class: 'view h2h', id: 'vH2h', hidden: '' }, [el('div', { class: 'h2wrap', id: 'h2Body' })]);
  document.querySelector('main.views').appendChild(sec);
  function body() { return $('h2Body'); }
  function render() {
    var b = body(); b.textContent = '';
    if (stage === 'name') return renderName(b);
    if (!cur() || stage === 'hub') return renderHub(b);
    if (stage === 'pick') return renderPick(b);
    if (stage === 'card') return renderCard(b);
    return renderWait(b);
  }
  function show(s) { stage = s; if (A.current() !== 'h2h') A.show('h2h'); else render(); window.scrollTo(0, 0); }

  /* the hub: your name, start one, the ones going */
  function renderHub(b) {
    b.appendChild(el('div', { class: 'h2hub' }, [
      el('p', { class: 'h2kick', text: 'Head to Head' }),
      el('h1', { text: 'The shootout' }),
      el('p', { class: 'h2sub', text: 'Ball on the ' + H.SPOT + '. One snap each way. You call a defense. Your friend draws a play to beat it. Then you switch.' }),
      el('p', { class: 'h2sub', text: 'Score while they get stopped and you win.' }),
      el('button', { type: 'button', class: 'h2go', id: 'h2Start', on: { click: begin } }, [el('span', { text: 'Start a shootout' })]),
      el('p', { class: 'h2me' }, [el('span', { text: 'Your name: ' }), el('b', { text: db.name || DEFAULT_NAME }), el('button', { type: 'button', class: 'link', text: 'Change', on: { click: function () { askName(function () { show('hub'); }); } } })])
    ]));
    var ids = Object.keys(db.list).sort(function (a, b2) { return (db.list[b2].t || 0) - (db.list[a].t || 0); });
    if (ids.length) {
      var list = el('div', { class: 'h2list' }, [el('p', { class: 'h2lab', text: 'Your shootouts' })]);
      ids.forEach(function (id) {
        var m = db.list[id], st = H.replay(m), other = m.names[H.other(m.me)] || 'Your friend';
        var line = st.over ? (st.winner === m.me ? 'You won' : other + ' won') : st.next.who === m.me ? 'Your move' : poss(other) + ' move';
        list.appendChild(el('button', { type: 'button', class: 'h2row' + (st.over ? '' : st.next.who === m.me ? ' mine' : ''), on: { click: function () { db.at = id; save(); route(); } } }, [
          el('b', { text: 'vs ' + other }), el('span', { text: 'Round ' + roundNow(st) + ' · ' + line })
        ]));
      });
      b.appendChild(list);
    }
    b.appendChild(el('button', { type: 'button', class: 'link h2back', text: 'Back home', on: { click: function () { A.show('home'); } } }));
  }

  /* your name, asked once, kept on the device */
  var nameNext = null;
  function askName(then) { nameNext = then; show('name'); }
  function renderName(b) {
    var input = el('input', { id: 'h2Name', maxlength: String(H.NAME_MAX), value: db.name || DEFAULT_NAME, autocomplete: 'nickname', 'aria-label': 'Your name' });
    var go = function () { db.name = H.cleanName(input.value) || DEFAULT_NAME; save(); var f = nameNext; nameNext = null; if (f) f(); else show('hub'); };
    input.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') go(); });
    b.appendChild(el('div', { class: 'h2hub' }, [
      el('p', { class: 'h2kick', text: 'Head to Head' }),
      el('h1', { text: "What's your name?" }),
      el('p', { class: 'h2sub', text: 'Your friend sees it on the board. It stays on this phone.' }),
      input,
      el('button', { type: 'button', class: 'h2go', id: 'h2NameGo', on: { click: go } }, [el('span', { text: "That's me" })])
    ]));
    setTimeout(function () { try { input.focus(); input.select(); } catch (e) {} }, 30);
  }

  function begin() {
    if (!db.name) return askName(begin);
    var m = H.start(RNG.freshSeed(), db.name); m.me = 'A'; m.seen = 0; m.sent = 0;
    touch(m); pick = null; surprise = null; shell = 'show';
    show('pick');
  }

  /* ---------- 1. the call ---------- */
  function baseLook(call, sh) {
    var m = cur(), st = H.replay(m);
    return E.look(SC, A.emptyPlay('gun3x1'), H.roundSeed(m.seed, roundNow(st)), call ? { call: call, shell: sh } : {});
  }
  function chosen() { return pick === 'surprise' ? surprise : pick; }
  function renderPick(b) {
    var m = cur(), st = H.replay(m), rn = roundNow(st), first = H.firstD(rn) === m.me;
    b.appendChild(bug(st, 'Shootout · round ' + rn));
    var fw = el('div', { class: 'h2field' }, [el('canvas', { id: 'h2Field', 'aria-label': 'Your defense, lined up' })]);
    if (st.rounds.length || rn > 1) fw.appendChild(board(st, true));
    b.appendChild(fw);
    var p = el('div', { class: 'h2panel' });
    p.appendChild(el('p', { class: 'h2step', text: 'Round ' + rn + ' · ' + (first ? "you're on defense first" : 'your turn on defense') }));
    p.appendChild(el('p', { class: 'h2sub', text: 'Pick the call. ' + them() + ' draws a play from the ' + H.SPOT + '. One snap. Touchdown or stop.' }));
    p.appendChild(el('p', { class: 'h2lab', text: 'The call' }));
    var calls = el('div', { class: 'h2calls', role: 'group', 'aria-label': 'The call' });
    H.CALLS.forEach(function (k) {
      var c = H.callParts(k);
      calls.appendChild(el('button', { type: 'button', class: 'h2call', 'data-call': k, 'aria-pressed': String(pick === k), on: { click: function () { pick = k; render(); } } },
        [el('b', { text: c.name }), el('small', { text: c.kind + ' · ' + c.rush + ' rush' })]));
    });
    calls.appendChild(el('button', { type: 'button', class: 'h2call any', 'data-call': 'surprise', 'aria-pressed': String(pick === 'surprise'), on: { click: function () {
      if (pick !== 'surprise') { pick = 'surprise'; surprise = H.CALLS[RNG.freshSeed() % H.CALLS.length]; } render(); } } },
      [el('b', { text: '?' }), el('small', { text: 'Surprise me' })]));
    p.appendChild(calls);
    p.appendChild(el('p', { class: 'h2lab', text: 'The look ' + themMid() + ' sees' }));
    var k = chosen(), real = k ? baseLook(k, 'show').shell : null, fake = k ? baseLook(k, 'disguise').shell : null;
    var looks = el('div', { class: 'h2looks', role: 'group', 'aria-label': 'The look' });
    looks.appendChild(el('button', { type: 'button', class: 'h2look', 'data-shell': 'show', 'aria-pressed': String(shell === 'show'), on: { click: function () { shell = 'show'; render(); } } },
      [el('b', { text: 'Show it' }), el('small', { text: (real && pick !== 'surprise' ? SHELL_WORD[real] + '. ' : '') + 'What ' + themMid() + ' sees is what ' + themMid() + ' gets.' })]));
    looks.appendChild(el('button', { type: 'button', class: 'h2look', 'data-shell': 'disguise', 'aria-pressed': String(shell === 'disguise'), on: { click: function () { shell = 'disguise'; render(); } } },
      [el('b', { text: 'Disguise it' }), el('small', { text: (fake && pick !== 'surprise' ? 'Show ' + SHELL_WORD[fake].toLowerCase() + '. ' : 'Show another shell. ') + 'Rotate at the snap. Costs a step.' })]));
    p.appendChild(looks);
    var carried = roundsText(st.rounds.filter(function (R) { return R.out.A && R.out.B; }).length);
    p.appendChild(el('button', { type: 'button', class: 'h2go h2two', id: 'h2Send', disabled: k ? null : '', on: { click: sendCall } }, [
      el('span', { text: k ? 'Send it to ' + themTo() : 'Pick a call' }),
      el('small', { text: 'The link carries ' + (carried ? carried + ', ' : '') + 'the seed and your hidden call.' })
    ]));
    p.appendChild(el('p', { class: 'toast', id: 'h2Toast', hidden: '' }));
    b.appendChild(p);
    drawField(k);
  }
  function drawField(k) {
    var c = $('h2Field'); if (!c) return;
    V = T.view(c, {});
    V.set({ BX: SC.ballX, Y0: 100 - SC.ballOn, marker: 100, behind: 5, ahead: 17, across: T.across() });
    V.layout();
    var lk = baseLook(k, shell), base = A.emptyPlay('gun3x1');
    V.field().play(base, { offense: false, defense: true, plans: lk.defense, coverage: false, distance: SC.distance, depths: false });
  }
  function sendCall() {
    var k = chosen(); if (!k) return;
    var m = cur();
    m.names[m.me] = db.name || DEFAULT_NAME;
    try { H.act(m, m.me, { call: k, shell: shell }); } catch (e) { return; }
    m.seen = m.acts.length; touch(m);
    pick = null; surprise = null; shell = 'show';
    send('call');
  }

  /* ---------- the link ---------- */
  function link() { var m = cur(); return location.origin + location.pathname + '?h2h=' + H.encode(m); }
  function shareText() {
    var m = cur(), st = H.replay(m), my = db.name || DEFAULT_NAME;
    if (st.over) return (st.winner === m.me ? my + ' won' : them() + ' won') + ' the shootout. 4th and What, Head to Head.\n' + link();
    if (st.next.kind === 'play') return my + ' called a defense. Ball on the ' + H.SPOT + '. Score on it.\n' + link();
    return 'Round ' + st.next.round + '. Your call. Ball on the ' + H.SPOT + '.\n' + link();
  }
  function send(step) {
    var m = cur(), st = H.replay(m);
    m.sent = m.acts.length; touch(m);
    track('hth_send', { round: Math.max(1, Math.min(200, st.over ? st.rounds.length : st.next.round)), role: m.me.toLowerCase(), step: step });
    var t = shareText();
    show(st.over ? 'card' : 'wait');
    return SH.send(t).then(function (how) {
      toast(how === 'copied' ? 'Link copied. Paste it to ' + themTo() + '.' : how === 'shared' ? 'Sent.' : how === 'cancelled' ? '' : 'Copy the link below and send it.');
      if (how === 'failed') { var lk = $('h2Link'); if (lk) lk.hidden = false; }
    });
  }
  function toast(t) { A.toast('h2Toast', t); }

  /* waiting on them */
  function renderWait(b) {
    var m = cur(), st = H.replay(m);
    b.appendChild(bug(st, 'Shootout · round ' + roundNow(st)));
    var p = el('div', { class: 'h2panel box' });
    p.appendChild(el('p', { class: 'h2step', text: 'Round ' + roundNow(st) + ' · ' + poss(them()) + ' move' }));
    p.appendChild(board(st));
    p.appendChild(el('p', { class: 'h2sub', text: st.next.kind === 'play' ? 'Your call is in. ' + them() + ' draws a play against it.' : them() + ' calls a defense next.' }));
    p.appendChild(el('p', { class: 'h2sub dim', text: 'Their link comes back to you. Open it and the shootout picks up here.' }));
    p.appendChild(el('button', { type: 'button', class: 'h2go', id: 'h2Again', on: { click: function () { send('again'); } } }, [el('span', { text: 'Send it to ' + themTo() })]));
    p.appendChild(el('input', { class: 'h2link', id: 'h2Link', readonly: '', value: link(), hidden: '', 'aria-label': 'The link' }));
    p.appendChild(el('p', { class: 'toast', id: 'h2Toast', hidden: '' }));
    p.appendChild(el('button', { type: 'button', class: 'link', text: 'All shootouts', on: { click: function () { show('hub'); } } }));
    b.appendChild(p);
  }

  /* ---------- where a shootout goes next ---------- */
  function route() {
    var m = cur(); if (!m) return show('hub');
    var st = H.replay(m);
    if (st.over) return show('card');
    if (st.next.who !== m.me) return show('wait');
    if (st.next.kind === 'call') return show('pick');
    return startDraw();
  }

  /* ---------- 2. their phone: the Studio, the challenge ---------- */
  function lastPlay(m) {
    for (var k = m.acts.length - 1; k >= 0; k--) if (H.kindOf(k) === 'play' && H.actor(k) === m.me) return m.acts[k].play;
    return A.emptyPlay('gun3x1');
  }
  /* resumed: a reload while drawing keeps the play on the board */
  function startDraw(resumed) {
    var m = cur();
    if (!db.stash) { db.stash = { sc: A.copy(A.SC), draft: A.copy(A.draft) }; save(); }
    Object.keys(SC).forEach(function (k) { A.SC[k] = SC[k]; });
    var p = A.copy(lastPlay(m));
    if (!drawing && !resumed) A.setDraft({ play: p, name: '', nameEdited: false, tag: A.tagOf(p), fav: false, notes: '', situations: [], ref: null });
    drawing = true;
    document.body.classList.add('h2draw');
    ensureDrawUi();
    A.show('studio', { mode: 'game' });
    history.replaceState(null, '', '#h2h');
    renderDraw();
  }
  function endDraw() {
    if (!drawing && !db.stash) return;
    drawing = false;
    document.body.classList.remove('h2draw');
    if (db.stash) { Object.keys(db.stash.sc).forEach(function (k) { A.SC[k] = db.stash.sc[k]; }); A.setDraft(db.stash.draft); db.stash = null; save(); }
    if (window.FAW_FLOW && window.FAW_FLOW.refresh) window.FAW_FLOW.refresh();
  }
  function ensureDrawUi() {
    if ($('h2Draw')) return;
    var center = document.querySelector('#vStudio .center');
    center.insertBefore(el('div', { class: 'h2drawbug', id: 'h2DrawBug' }), center.firstChild);
    var fw = center.querySelector('.fieldwrap');
    var panel = el('div', { class: 'h2draw', id: 'h2Draw' }, [
      el('p', { class: 'h2step', id: 'h2dStep' }),
      el('p', { class: 'h2hid' }, [el('span', { id: 'h2dWho' }), el('span', { class: 'hidden', text: 'Hidden' }), el('span', { id: 'h2dNeed' })]),
      el('p', { class: 'h2read' }, [el('b', { id: 'h2dRead' }), el('span', { id: 'h2dTip' })]),
      el('div', { class: 'h2pname' }, [el('span', {}, [el('b', { id: 'h2dName' }), el('small', { text: ' named for you' })]), el('span', { class: 'dim', text: 'Drag from a man to draw' })]),
      el('div', { class: 'h2row2' }, [
        el('button', { type: 'button', class: 'h2ghost', id: 'h2Cards', text: 'Pick a card instead', on: { click: cards } }),
        el('button', { type: 'button', class: 'h2ghost', id: 'h2Test', text: 'Test it first', on: { click: testIt } })
      ]),
      el('div', { class: 'h2hand', id: 'h2Hand', hidden: '' }),
      el('div', { class: 'h2test', id: 'h2TestOut', hidden: '' }),
      el('p', { class: 'toast', id: 'h2dToast', hidden: '' }),
      el('button', { type: 'button', class: 'h2go', id: 'h2Snap', on: { click: snapIt } }, [el('span', { text: 'Snap it from the ' + H.SPOT })])
    ]);
    fw.parentNode.insertBefore(panel, fw.nextSibling);
  }
  /* the look of the hidden call over the play being drawn: what the studio draws */
  function look(p) {
    var m = cur(), st = m && H.replay(m), vs = st && st.next && st.next.against;
    if (!vs) return E.look(SC, H.canon(p), 0);
    var lk = E.look(SC, H.canon(p), H.roundSeed(m.seed, st.next.round), { call: vs.call, shell: vs.shell });
    var r = $('h2dRead'); if (r) { r.textContent = SHELL_WORD[lk.shell] + ' · ' + lk.box + ' in the box'; $('h2dTip').textContent = SHELL_TIP[lk.shell]; }
    var nm = $('h2dName'); if (nm) nm.textContent = A.draft.name || playName(p);
    return lk;
  }
  function renderDraw() {
    var m = cur(), st = H.replay(m), rn = st.next.round, R = st.rounds[rn - 1], other = H.other(m.me);
    var bugBox = $('h2DrawBug'); bugBox.textContent = ''; bugBox.appendChild(bug(st, 'Shootout · round ' + rn));
    if (st.rounds.length > 1 || (R && R.out[other])) bugBox.appendChild(board(st, true));
    var second = R && R.out[other];
    $('h2dStep').textContent = 'Round ' + rn + ' · your turn on offense';
    $('h2dWho').textContent = poss(them()) + ' call';
    $('h2dNeed').textContent = !second ? 'Score to put it on ' + themMid() + '.' : second === 'td' ? 'Score to keep it going.' : 'Score now and you win.';
    $('h2Hand').hidden = true; $('h2TestOut').hidden = true; $('h2Cards').textContent = 'Pick a card instead';
    /* an empty board is a dead end on a first visit (QA, 2026-12-21): with no play drawn yet, the
       cards are dealt open, and drawing stays one drag away */
    var ready = false; try { ready = H.ready(H.canon(A.draft.play)); } catch (e) {}
    if (!ready) cards();
    look(A.draft.play);
  }
  function cards() {
    var m = cur(), st = H.replay(m), box = $('h2Hand');
    var btn = $('h2Cards');
    if (!box.hidden) { box.hidden = true; if (btn) btn.textContent = 'Pick a card instead'; return; }
    if (btn) btn.textContent = 'Hide the cards';
    box.textContent = '';
    var hand = window.FAW_CALLS.deal(SC, H.roundSeed(m.seed, st.next.round));
    hand.forEach(function (h) {
      box.appendChild(el('button', { type: 'button', class: 'h2deal ' + h.type, on: { click: function () {
        A.setDraft({ play: A.copy(h.play), name: h.concept, nameEdited: true, tag: A.tagOf(h.play), fav: false, notes: '', situations: [], ref: null });
        box.hidden = true; $('h2TestOut').hidden = true; if ($('h2Cards')) $('h2Cards').textContent = 'Pick a card instead';
        if (window.FAW_STUDIO.refresh) window.FAW_STUDIO.refresh();
      } } }, [el('span', { class: 'ctype', text: h.label }), T.thumb(h.play, 132, 84, { distance: SC.distance, reads: false }), el('b', { text: h.concept }), el('small', { text: h.setName })]));
    });
    box.hidden = false;
  }
  /* Test it first: every call, a few snaps each, on seeds that are never the
     round's (h2h.js testSeeds). It shows how the play does, never which call is coming. */
  var TEST_N = 10;
  function testIt() {
    var m = cur(), st = H.replay(m), p = H.canon(A.draft.play), out = $('h2TestOut');
    if (!H.ready(p)) { A.toast('h2dToast', 'Give it a read, or make it a run.'); return; }
    out.hidden = false; out.textContent = 'Testing…';
    setTimeout(function () {
      var seeds = H.testSeeds(m.seed, st.next.round, TEST_N), rows = [], all = 0;
      H.CALLS.forEach(function (k) {
        var w = 0; seeds.forEach(function (s) { if (E.run(SC, p, s, { call: k }).win) w++; });
        all += w; rows.push({ k: k, w: w });
      });
      out.textContent = '';
      out.appendChild(el('p', { class: 'h2lab', text: 'Every call · ' + TEST_N + ' snaps each' }));
      rows.forEach(function (r) {
        out.appendChild(el('div', { class: 'h2bar' }, [el('span', { text: H.callText(r.k) }), el('i', {}, [el('em', { style: 'width:' + Math.round(r.w * 100 / TEST_N) + '%' })]), el('b', { text: r.w + ' TD' })]));
      });
      out.appendChild(el('p', { class: 'h2sub dim', text: all + ' touchdowns in ' + TEST_N * H.CALLS.length + ' snaps. Practice only. The snap that counts is one.' }));
    }, 30);
  }

  /* ---------- 3. the snap ---------- */
  function snapIt() {
    var m = cur(), p = H.canon(A.draft.play);
    if (!H.ready(p)) { A.toast('h2dToast', 'Give it a read (Read, then tap a receiver), or make it a run.'); return; }
    try { H.act(m, m.me, { play: p }); } catch (e) { return; }
    m.seen = m.acts.length; touch(m);
    if (window.FAW_FEEL) window.FAW_FEEL.unlock();
    endDraw();
    var st = H.replay(m), k = m.acts.length - 1, R = st.rounds[H.roundOf(k) - 1];
    stage = 'card'; A.show('h2h');
    watch(R.res[m.me], p, { side: m.me, round: R.round });
  }
  /* the snap in the stadium, then the card over it */
  function watch(res, play, what) {
    after = what;
    hideCard();
    A.watch3d(res, function () { overCard(); }, { play: play, kind: 'drawn' });
  }
  function hideCard() { var c = $('h2Card'); if (c) c.hidden = true; $('stamp').style.top = ''; }
  function overCard() {
    var st0 = $('stage'), c = $('h2Card');
    if (!c) { c = el('div', { class: 'rescard h2card', id: 'h2Card' }); st0.appendChild(c); }
    c.textContent = ''; c.hidden = false;
    var st = state(), m = cur();
    var w = after && st.rounds[after.round - 1] ? after : null;
    var stamp = $('stamp');
    if (st.over && (!w || w.round === st.rounds.length)) {
      stamp.className = 'stamp ' + (st.winner === m.me ? 'td' : 'lose');
      $('stampBig').textContent = st.winner === m.me ? 'You win!' : them() + ' wins';
    } else if (w) {
      var r = st.rounds[w.round - 1].res[w.side], mine = w.side === m.me;
      stamp.className = 'stamp ' + (r.win === mine ? 'td' : 'lose');
      $('stampBig').textContent = r.win ? (mine ? 'Touchdown!' : 'Touchdown') : 'Stopped!';
    }
    $('stampSub').textContent = st.over ? (st.winner === m.me ? 'Won it in round ' : 'Stopped in round ') + st.rounds.length : w ? caption(st.rounds[w.round - 1].res[w.side]) : '';
    /* a short stage keeps the stamp above the card */
    stamp.style.top = st0.clientHeight < 700 ? '12%' : '';
    stamp.hidden = false;
    fillCard(c, st, w, true);
  }
  function caption(r) { var ev = r.events && r.events.length ? r.events[r.events.length - 1].text : ''; return ev || r.title; }
  $('bClose3d').addEventListener('click', function () { hideCard(); if (A.current() === 'h2h') render(); });

  /* ---------- the card: a snap's, or the winner's ---------- */
  function renderCard(b) {
    var st = state(), m = cur();
    b.appendChild(bug(st, st.over ? 'Shootout · final' : 'Shootout · round ' + roundNow(st)));
    if (st.over) b.appendChild(el('p', { class: 'h2big ' + (st.winner === m.me ? 'win' : 'lose'), text: st.winner === m.me ? 'You win!' : them() + ' wins' }));
    var c = el('div', { class: 'h2panel box' });
    var w = after && st.rounds[after.round - 1] && !st.over ? after : null;
    fillCard(c, st, w, false);
    b.appendChild(c);
  }
  function callOf(R, side) { return R.calls[side] ? H.callText(R.calls[side].call) : ''; }
  /* overlay: the card over the stadium (its toasts show in the view under it) */
  function fillCard(c, st, w, overlay) {
    var m = cur(), my = m.me, ot = H.other(my);
    if (st.over) {
      var R = st.rounds[st.rounds.length - 1];
      c.appendChild(el('p', { class: 'h2step', text: 'The shootout' }));
      c.appendChild(board(st));
      var mineTd = R.out[my] === 'td', theirsTd = R.out[ot] === 'td';
      var pm = playName(R.plays[my]), pt = playName(R.plays[ot]), cm = H.callParts(R.calls[my].call).name, ct = H.callParts(R.calls[ot].call).name;
      c.appendChild(el('p', { class: 'h2why', text: 'Round ' + R.round + ': ' + (mineTd ? 'your ' + pm + ' beat ' + poss(themMid()) + ' ' + ct + '.' : poss(them()) + ' ' + ct + ' stopped your ' + pm + '.') + ' ' +
        (theirsTd ? poss(them()) + ' ' + pt + ' beat your ' + cm + '.' : 'Your ' + cm + ' stopped ' + poss(themMid()) + ' ' + pt + '.') }));
      c.appendChild(el('p', { class: 'h2rule', text: "Same seed for both snaps in a round. Score while they're stopped and it's over." }));
      c.appendChild(el('button', { type: 'button', class: 'h2go', id: 'h2Rematch', on: { click: rematch } }, [el('span', { text: 'Rematch' })]));
      var films = el('div', { class: 'h2row2', id: 'h2Films' }, [
        el('button', { type: 'button', class: 'h2ghost', id: 'h2Watch', text: 'Watch both films', on: { click: function () { pickFilm(films, R); } } }),
        el('button', { type: 'button', class: 'h2ghost', id: 'h2ShareCard', text: 'Share the card', on: { click: shareCard } })
      ]);
      c.appendChild(films);
      if (H.sender(m) === my) c.appendChild(el('button', { type: 'button', class: 'link h2final', id: 'h2SendFinal', text: 'Send ' + themTo() + ' the final', on: { click: function () { hideCard(); closeWatch(); send('final'); } } }));
      if (!overlay) c.appendChild(el('p', { class: 'toast', id: 'h2Toast', hidden: '' }));
      return;
    }
    if (!w) { c.appendChild(board(st)); c.appendChild(nextButton(st)); return; }
    var Rw = st.rounds[w.round - 1], res = Rw.res[w.side], mine = w.side === my;
    c.appendChild(el('div', { class: 'h2cardgrid' }, [el('p', { class: 'h2step', text: 'Rounds' }), board(st)]));
    var held = !res.win;
    c.appendChild(el('div', { class: 'h2reveal' }, [
      el('span', { text: mine ? poss(them()) + ' call' : held ? 'Your call held' : 'Your call broke' }),
      el('b', { text: callOf(Rw, mine ? ot : my) + (Rw.calls[mine ? ot : my].shell === 'disguise' ? ' · disguised' : '') })
    ]));
    c.appendChild(el('p', { class: 'h2why', text: (mine ? '' : them() + ' ran ' + playName(Rw.plays[w.side]) + '. ') + res.reason }));
    var flip = flipLine(st, w);
    if (flip) c.appendChild(el('p', { class: 'h2flip' }, flip));
    c.appendChild(nextButton(st));
    if (!overlay) c.appendChild(el('p', { class: 'toast', id: 'h2Toast', hidden: '' }));
  }
  /* what this snap means for the round, in a line */
  function flipLine(st, w) {
    var m = cur(), R = st.rounds[w.round - 1], my = m.me, ot = H.other(my);
    if (!st.next) return null;
    if (st.next.kind === 'play' && st.next.who === my && st.next.round === w.round) {
      return R.out[ot] === 'td' ? [el('span', { text: 'Score now to ' }), el('em', { text: 'keep it going.' })] : [el('span', { text: 'Score now and ' }), el('em', { text: 'you win.' })];
    }
    if (st.next.round > w.round) return [el('span', { text: 'Round ' + w.round + ' is even. ' }), el('em', { text: 'Round ' + st.next.round + '.' })];
    if (R.out[my] && !R.out[ot]) return R.out[my] === 'td' ? [el('span', { text: "It's on " + themMid() + '. ' }), el('em', { text: 'Stop them.' })] : [el('span', { text: 'Stop ' + themMid() + ' and ' }), el('em', { text: 'you live.' })];
    return null;
  }
  function nextButton(st) {
    var m = cur();
    if (st.next.who === m.me && st.next.kind === 'play') return el('button', { type: 'button', class: 'h2go h2two', id: 'h2Next', on: { click: function () { closeWatch(); startDraw(); } } },
      [el('span', { text: 'Draw your play' }), el('small', { text: poss(them()) + ' defense came in the same link. Hidden.' })]);
    if (st.next.who === m.me && st.next.kind === 'call') return el('button', { type: 'button', class: 'h2go h2two', id: 'h2Next', on: { click: function () { closeWatch(); show('pick'); } } },
      [el('span', { text: 'Call your defense' }), el('small', { text: 'Round ' + st.next.round + '. ' + them() + ' snaps against it.' })]);
    return el('button', { type: 'button', class: 'h2go h2two', id: 'h2Next', on: { click: function () { closeWatch(); send('play'); } } },
      [el('span', { text: 'Send it to ' + themTo() }), el('small', { text: 'Your snap rides in the link. ' + them() + ' calls next.' })]);
  }
  function closeWatch() { hideCard(); $('watch').hidden = true; $('stamp').hidden = true; }
  function pickFilm(box, R) {
    var m = cur(), ot = H.other(m.me);
    box.textContent = '';
    [[m.me, 'Your ' + playName(R.plays[m.me])], [ot, poss(them()) + ' ' + playName(R.plays[ot])]].forEach(function (x) {
      box.appendChild(el('button', { type: 'button', class: 'h2ghost', 'data-film': x[0] === m.me ? 'mine' : 'theirs', text: x[1], on: { click: function () { film(R.res[x[0]], R.plays[x[0]]); } } }));
    });
  }
  function film(res, play) {
    hideCard(); $('stamp').hidden = true;
    after = null;
    if (!A.film(res, { play: play })) A.watch3d(res, function () { closeWatch(); render(); }, { play: play, kind: 'drawn' });
  }
  function rematch() {
    var m = cur(), them0 = m.names[H.other(m.me)] || '';
    closeWatch();
    var n = H.start(RNG.freshSeed(), db.name || DEFAULT_NAME); n.me = 'A'; n.names.B = them0; n.seen = 0; n.sent = 0;
    touch(n); pick = null; surprise = null; shell = 'show';
    show('pick');
  }
  /* the card a player keeps: the board as a picture */
  function cardImage() {
    var st = state(), m = cur(), W = 1080, Hh = 1350, c = document.createElement('canvas'); c.width = W; c.height = Hh;
    var x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, Hh); g.addColorStop(0, '#0f1c2b'); g.addColorStop(1, '#0a1420');
    x.fillStyle = g; x.fillRect(0, 0, W, Hh); x.textBaseline = 'top';
    x.font = 'italic 900 72px "Barlow Condensed", Inter, sans-serif';
    x.fillStyle = '#f5b72a'; x.fillText('4TH', 60, 50); var w1 = x.measureText('4TH').width;
    x.fillStyle = '#19c6a7'; x.fillText('&', 66 + w1, 50); var w2 = x.measureText('&').width;
    x.fillStyle = '#fff'; x.fillText('WHAT', 72 + w1 + w2, 50);
    x.fillStyle = '#8fa2b8'; x.font = '800 34px Inter, sans-serif'; x.textAlign = 'right'; x.fillText('Head to Head · Ball on the ' + H.SPOT, W - 60, 72); x.textAlign = 'left';
    var my = db.name || DEFAULT_NAME, win = st.winner === m.me;
    x.fillStyle = win ? '#36d399' : '#ff5a4a'; x.font = 'italic 900 150px "Barlow Condensed", Inter, sans-serif';
    x.fillText((st.winner === m.me ? my : them()) + ' wins', 60, 170);
    x.fillStyle = '#c9d2dc'; x.font = '700 40px Inter, sans-serif'; x.fillText('Stopped in round ' + st.rounds.length, 60, 340);
    var y = 430, col = [380, 720];
    x.font = '800 30px Inter, sans-serif'; x.fillStyle = '#8fa1b5'; x.textAlign = 'center';
    x.fillText(my.toUpperCase(), col[0], y); x.fillText(them().toUpperCase(), col[1], y); y += 60;
    cells(st).slice(-8).forEach(function (r) {
      x.textAlign = 'left'; x.fillStyle = '#8fa1b5'; x.font = 'italic 900 48px "Barlow Condensed", Inter, sans-serif'; x.fillText('R' + r.round, 90, y + 8);
      [r.mine, r.theirs].forEach(function (k, i) {
        x.fillStyle = k === 'td' ? 'rgba(54,211,153,.18)' : 'rgba(255,90,74,.16)'; x.fillRect(col[i] - 150, y, 300, 76);
        x.fillStyle = k === 'td' ? '#5ff0b5' : '#ff8a80'; x.textAlign = 'center'; x.font = 'italic 900 52px "Barlow Condensed", Inter, sans-serif'; x.fillText(CELL[k].toUpperCase(), col[i], y + 10);
      });
      y += 96;
    });
    x.textAlign = 'left'; x.fillStyle = '#8fa2b8'; x.font = '700 30px Inter, sans-serif'; x.fillText('runthe.gg/4th-and-what', 60, Hh - 90);
    return c;
  }
  function shareCard() {
    var st = state(), m = cur(), c = cardImage();
    track('share', { kind: 'h2h' });
    var lines = cells(st).map(function (r) { return 'R' + r.round + ' ' + CELL[r.mine] + ' ' + CELL[r.theirs]; }).join('\n');
    var t = '4th and What · Head to Head\n' + (st.winner === m.me ? (db.name || DEFAULT_NAME) : them()) + ' wins in round ' + st.rounds.length + '.\n' + lines + '\n' + SH.URL;
    c.toBlob(function (blob) {
      if (!blob) { SH.send(t).then(function (how) { toast(how === 'copied' ? 'Copied. Paste it anywhere.' : ''); }); return; }
      SH.sendVideo({ blob: blob, ext: 'png', type: 'image/png' }, t, 'head-to-head').then(function (how) { toast(how === 'shared' ? 'Shared.' : how === 'saved' ? 'Card saved. The line is copied too.' : ''); });
    });
  }

  /* ---------- opening a link ---------- */
  function openLink(code) {
    var m = H.decode(code), role = 'bad';
    history.replaceState(null, '', location.pathname + '#h2h');
    if (!m) { track('hth_open', { round: 1, role: 'b', link: 'bad' }); stage = 'hub'; render(); setTimeout(function () { toastHub("That link didn't work. Ask for a new one."); }, 0); return; }
    var id = H.id(m.seed), had = db.list[id], from = H.sender(m);
    if (had && had.me === from) role = 'own';
    else if (had && !H.agrees(had, m)) role = 'bad';
    else if (had && m.acts.length <= had.acts.length) role = 'old';
    else {
      role = had ? 'reply' : 'new';
      var me0 = had ? had.me : H.other(from);
      var keep = had || { seen: 0, sent: 0 };
      keep.seed = m.seed; keep.me = me0; keep.acts = m.acts; keep.claims = m.claims;
      keep.names = { A: m.names.A, B: m.names.B };
      if (had && had.names[me0]) keep.names[me0] = had.names[me0];
      db.list[id] = keep;
    }
    db.at = role === 'bad' && !had ? db.at : id;
    var st = role === 'bad' && !had ? null : H.replay(db.list[id]);
    track('hth_open', { round: st ? Math.max(1, Math.min(200, st.next ? st.next.round : st.rounds.length)) : 1, role: (db.list[id] ? db.list[id].me : 'b').toLowerCase(), link: role });
    if (role === 'bad') { stage = 'hub'; render(); setTimeout(function () { toastHub("That link doesn't match this shootout."); }, 0); return; }
    touch(db.list[id]);
    if (!db.name) return askName(resume);
    resume();
  }
  function toastHub(t) { var b = body(); var p = el('p', { class: 'toast', text: t }); b.insertBefore(p, b.firstChild); }
  /* the other side's new snap first, then where it goes */
  function resume() {
    var m = cur(); if (!m) return show('hub');
    var st = H.replay(m), k = -1;
    for (var i = m.acts.length - 1; i >= (m.seen || 0); i--) if (H.kindOf(i) === 'play' && H.actor(i) !== m.me) { k = i; break; }
    m.seen = m.acts.length; touch(m);
    if (k >= 0) {
      var rn = H.roundOf(k), R = st.rounds[rn - 1], side = H.actor(k);
      stage = 'card'; after = { side: side, round: rn };
      if (A.current() !== 'h2h') A.show('h2h'); else render();
      watch(R.res[side], R.plays[side], after);
      return;
    }
    route();
  }

  /* ---------- the view's hooks ---------- */
  A.on('h2h', function () {
    if (window.FAW_DAILY && window.FAW_DAILY.leave) window.FAW_DAILY.leave();
    if (window.FAW_GO && window.FAW_GO.leave) window.FAW_GO.leave();
    var q = location.search.match(/[?&]h2h=([A-Za-z0-9_-]+)/);
    if (q) { openLink(q[1]); return; }
    if (drawing) endDraw();
    /* a reload while drawing (the page opens on #h2h): back to the board */
    if (db.stash) { var m = cur(), st = m && H.replay(m); if (st && st.next && st.next.who === m.me && st.next.kind === 'play') { startDraw(true); return; } endDraw(); }
    render();
  });
  ['home', 'daily', 'trivia', 'play', 'call', 'coach', 'replay', 'learn', 'books', 'test', 'print'].forEach(function (v) { A.on(v, endDraw); });
  A.on('studio', function () { if (drawing && A.mode() !== 'game') endDraw(); else if (drawing) renderDraw(); });
  /* a reload while drawing put the draft back first */
  if (db.stash && !/[?&]h2h=/.test(location.search) && location.hash !== '#h2h') { Object.keys(db.stash.sc).forEach(function (k) { A.SC[k] = db.stash.sc[k]; }); A.setDraft(db.stash.draft); db.stash = null; save(); }
  var hb = $('hH2h'); if (hb) hb.addEventListener('click', function () { stage = 'hub'; A.show('h2h'); });
  window.addEventListener('resize', function () { if (A.current() === 'h2h' && stage === 'pick') drawField(chosen()); });

  window.FAW_H2HV = {
    drawing: function () { return drawing; }, look: look, link: function () { return cur() ? link() : null; }, state: state,
    current: function () { return cur(); }, stage: function () { return stage; }, open: openLink, name: function () { return db.name; }
  };
})();
