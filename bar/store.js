/* Run The Pub: where a bar is kept.
 *
 * SIGNED IN, THE SERVER OWNS THE BAR. When a night ends the page files it: its number, its command log and
 * its checksum. The server plays the night again with the same sim and keeps its own bar, so cash, stars and
 * unlocks are never the page's word. Nothing is sent on a timer, a frame or a poll, and a filed night is
 * never sent again.
 *
 * LOCAL FIRST. The bar and every unfiled night are in localStorage, so a guest can play, a dropped
 * connection loses nothing, and a refresh mid-night starts that same night again.
 *
 * A PLAYED NIGHT IS NEVER DROPPED (the hub, 2026-12-01, after another game lost one). A night the server
 * will not take stays on this device, the bar plays on, and it is sent again the next time the page opens.
 *
 * A GUEST'S BAR GOES WITH THEM ON SIGN IN. Into an account that never played, the unfiled nights are filed
 * one by one and the server plays each. A bar from before its nights were kept (an older save, or more nights
 * than a device keeps) is moved over once as a claim. An account that already has a bar keeps it.
 *
 * THREE PUBS (the owner, 2026-12-03). A store is one slot. Slot 1 keeps the old keys, so a pub saved before
 * slots came is slot 1; slots 2 and 3 add `.s2` and `.s3`. Only slot 1 ever looks at the oldest save (v1).
 *
 * BEFORE THE NIGHT (`pre`): what the player changed on the home screen (their look, the pub's name) is a list
 * of commands for the night not yet opened, kept here with that night's number so a refresh keeps it. The page
 * sends them at the start of the night, so they are in its log and the server plays them too.
 *
 * THE NIGHT IN PROGRESS (`mid`) is on this device, and beside the account's pub too (`sendMid`, `takeMid`), so a night
 * finished on one phone is there on another before it is opened tomorrow.
 *
 * THE DAILY GIFT (`gift`) is the server's to give: whether one is ready, and what this pub is owed, come with the pub (`sync`)
 * and with the answer to opening one (`openGift`). What is owed is kept here too, so a refresh with no signal still has it. The
 * page puts it in the night (`owed`), and it is owed until a filed night has banked it.
 *
 * Every storage call is wrapped: private windows and blocked storage throw, and the game must still play. */
import { newBar, upgradeBar, giftPiece } from './sim.js?v=78';

export const KEY = 'rtbar.v2', OLD_KEY = 'rtbar.v1', BACKUP_KEY = 'rtbar.prev';
export const QUEUE_MAX = 150;

export const slotKey = (slot) => (slot && slot !== 1 ? '.s' + slot : '');

export function createStore({ cfg, api = '/api/bar/', fetchFn, storage, auth, randomSeed, slot = 1 }) {
  const GK = 'rtbar.gift' + slotKey(slot), K = KEY + slotKey(slot), BK = BACKUP_KEY + slotKey(slot), OK = slot === 1 ? OLD_KEY : null, PK = 'rtbar.pre' + slotKey(slot), MK = 'rtbar.mid' + slotKey(slot);
  const doFetch = fetchFn || ((u, o) => fetch(u, o));
  const ls = storage !== undefined ? storage : (typeof localStorage !== 'undefined' ? localStorage : null);
  const seed = randomSeed || (() => ((Date.now() & 0x7fffffff) | 1));
  let mem = null, busy = null, midSent = '', midCame = false, gift = null, giftBusy = null;
  const fresh = () => ({ bar: newBar(cfg, seed()), queue: [], uid: null, start: null, kept: true });
  const get = (k) => { try { return ls ? ls.getItem(k) : null; } catch (e) { return null; } };
  /* a bar as stored on a device: the game's own shape, its upgrades and hires known */
  function clean(b) {
    if (!b || typeof b.night !== 'number' || typeof b.cash !== 'number' || b.night < 1) return null;
    b.built = b.built && typeof b.built === 'object' ? b.built : {};
    for (const id in b.built) if (!cfg.economy.upgrades[id]) delete b.built[id];
    b.rep = typeof b.rep === 'number' ? b.rep : cfg.stars.repStart;
    b.nights = Array.isArray(b.nights) ? b.nights : [];
    return upgradeBar(b, cfg);
  }
  function read() {
    if (mem) return mem;
    let d = null;
    try { d = JSON.parse(get(K)); } catch (e) { d = null; }
    if (d && Array.isArray(d.queue) && clean(d.bar)) { d.bar = clean(d.bar); return (mem = d); }
    /* an older save kept only the bar: it plays on, and its history is moved over as a claim */
    let old = null;
    try { old = OK ? clean(JSON.parse(get(OK))) : null; } catch (e) { old = null; }
    mem = old ? { bar: old, queue: [], uid: null, start: null, kept: old.night === 1 } : fresh();
    if (mem.start === null && mem.kept) mem.start = { seed: mem.bar.seed, night: mem.bar.night };
    write();
    return mem;
  }
  /* A BAR IS NEVER REPLACED WITHOUT A COPY (the owner, 2026-12-02: a refresh after signing in "started over").
     Before a bar gives way to another, the furthest one this device has seen is kept here. */
  function backup(b) {
    if (!b || b.night <= 1) return;
    let prev = null; try { prev = clean(JSON.parse(get(BK))); } catch (e) { prev = null; }
    if (prev && prev.night >= b.night) return;
    try { if (ls) ls.setItem(BK, JSON.stringify(b)); } catch (e) {}
  }
  /* the furthest bar this device holds: the one in play, an older save, a copy kept before a swap */
  function furthest(d) {
    const out = [];
    if (!d.debug) out.push(d.bar);
    for (const k of [OK, BK]) { if (!k) continue; try { const b = clean(JSON.parse(get(k))); if (b) out.push(b); } catch (e) {} }
    return out.sort((a, b) => b.night - a.night || b.cash - a.cash)[0] || null;
  }
  const brief = (b) => ({ night: b.night, cash: Math.round(b.cash), name: b.layout && b.layout.name, chapter: b.chap ? b.chap.n : 1 });
  /* the server's bar is behind this device's: ask, never swap */
  function askChoice(d, sb) {
    const mine = furthest(d);
    if (!mine || mine.night <= sb.night) return null;
    d.conflict = { mine: brief(mine), server: brief(sb), mineBar: mine, serverBar: sb };
    write();
    return 'choose';
  }
  /* is a night in progress kept for this bar */
  function midFor(b) { let m = null; try { m = JSON.parse(get(MK)); } catch (e) { m = null; } return !!(m && m.night === b.night && m.seed === b.seed && Array.isArray(m.log) && m.tick > 0); }
  /* THE NIGHT IN PROGRESS FROM THE ACCOUNT (the owner, 2026-12-13: a finished night follows you to another phone). The
     server hands it back with the pub. It is taken when it is for this pub's night and further on than what this
     device holds. The page plays it again like its own. */
  function takeMid(m, b) {
    if (!m || !b || m.night !== b.night || m.seed !== b.seed || !Array.isArray(m.log) || !(m.tick > 0)) return;
    let mine = null; try { mine = JSON.parse(get(MK)); } catch (e) { mine = null; }
    if (mine && mine.night === b.night && mine.seed === b.seed && mine.tick >= m.tick) return;
    try { if (ls) ls.setItem(MK, JSON.stringify({ night: m.night, seed: m.seed, v: m.v, tick: m.tick, log: m.log, sum: m.sum })); midCame = true; midSent = m.night + ':' + m.seed + ':' + m.tick; } catch (e) {}
  }
  /* what the server says of the gifts. One that knows of fewer than this device does is an old answer, come late. */
  function takeGift(g, b) {
    if (!g || !Array.isArray(g.pays) || !Array.isArray(g.items)) { gift = null; return; }
    const uid = read().uid, had = giftKept();
    if (had && had.uid === uid && had.n > g.n) return;
    gift = { uid, n: g.n, ready: !!g.ready, until: Date.now() + g.next * 1000 };
    try { if (ls) ls.setItem(GK, JSON.stringify({ uid, seed: b.seed, n: g.n, pays: g.pays, items: g.items })); } catch (e) {}
    giftMem = { uid, seed: b.seed, n: g.n, pays: g.pays, items: g.items };
  }
  let giftMem = null;
  function giftKept() { if (giftMem) return giftMem; let g = null; try { g = JSON.parse(get(GK)); } catch (e) { g = null; } return g && Array.isArray(g.pays) && Array.isArray(g.items) ? (giftMem = g) : null; }
  function write() { try { if (ls) ls.setItem(K, JSON.stringify(mem)); } catch (e) { /* a browser that will not save keeps the night in memory */ } }
  const who = () => { const s = auth && auth(); return s && s.token ? s : null; };
  async function call(path, body, keep) {
    const s = who();
    if (!s) return null;
    try {
      if (body) body = { ...body, slot }; else path += (path.includes('?') ? '&' : '?') + 'slot=' + slot;
      const r = await doFetch(api + path, { method: body ? 'POST' : 'GET', cache: 'no-store',
        headers: body ? { Authorization: 'Bearer ' + s.token, 'Content-Type': 'application/json' } : { Authorization: 'Bearer ' + s.token },
        body: body ? JSON.stringify(body) : undefined, ...(keep ? { keepalive: true } : {}) });
      let j = null;
      try { j = await r.json(); } catch (e) { j = null; }
      return { status: r.status, body: j };
    } catch (e) { return null; }
  }
  /* File the unfiled nights, oldest first. Stops at the first one that will not go, and keeps it. */
  async function drain(d) {
    while (d.queue.length) {
      const q = d.queue[0], r = await call('night', { no: q.no, v: q.v, checksum: q.checksum, log: q.log });
      if (!r) return 'offline';
      if (r.status === 200 && r.body && r.body.bar) {
        d.queue.shift();
        /* the server's bar is the bar; the page plays on from it once nothing is left to send */
        if (!d.queue.length) d.bar = clean(r.body.bar);
        write(); continue;
      }
      if (r.status === 409 && r.body && r.body.bar) {
        /* the account is somewhere else (another tab, another phone): its bar wins, and these nights are not its */
        backup(d.bar); d.queue = []; d.bar = clean(r.body.bar); write(); return 'server';
      }
      if (r.status === 401) return 'signedout';
      if (r.status >= 500) return 'offline';
      /* refused: kept on this device and sent again next time; the bar plays on */
      q.tries = (q.tries | 0) + 1; write();
      return 'held';
    }
    return 'saved';
  }
  function once(fn) { if (busy) return busy; busy = fn().finally(() => { busy = null; }); return busy; }

  return {
    slot,
    bar() { return read().bar; },
    /* is anything kept for this slot on this device (a guest's slot 1 always has a pub; 2 and 3 only once made) */
    has() { return !!get(K) || (!!OK && !!get(OK)); },
    /* the home screen's changes for the night not yet opened: [[name, ...args], ...] */
    pre() { let p = null; try { p = JSON.parse(get(PK)); } catch (e) { p = null; } const b = read().bar; return p && p.night === b.night && p.seed === b.seed && Array.isArray(p.cmds) ? p.cmds : []; },
    addPre(cmd) { const b = read().bar, cmds = this.pre().concat([cmd]); try { if (ls) ls.setItem(PK, JSON.stringify({ night: b.night, seed: b.seed, cmds })); } catch (e) {} },
    /* THE NIGHT IN PROGRESS, so a refresh or a closed tab picks up where it was: the commands so far and the tick, for the
       night this slot's bar is on. Kept on this device only. A change to the game's numbers keeps it: the page plays the
       commands again under today's numbers, as the server will. */
    mid() { let m = null; try { m = JSON.parse(get(MK)); } catch (e) { m = null; } const b = read().bar; return m && m.night === b.night && m.seed === b.seed && Array.isArray(m.log) && m.tick > 0 ? m : null; },
    keepMid(tick, log, sum) { const b = read().bar; try { if (ls) ls.setItem(MK, JSON.stringify({ night: b.night, seed: b.seed, v: cfg.version, tick, log, sum })); } catch (e) {} },
    dropMid() { try { if (ls) ls.removeItem(MK); } catch (e) {} },
    /* did the account just hand this device a night in progress (asked once: the page starts the night again on it) */
    midArrived() { const c = midCame; midCame = false; return c; },
    /* SEND THE NIGHT IN PROGRESS TO THE ACCOUNT, at rest: the night card came up, or the tab was hidden. Never on a
       timer, and never the same one twice. Only when the account's pub is this one, with nothing waiting to be filed.
       `leaving` asks the browser to finish the send after the page has gone, when it is small enough to be allowed. */
    sendMid(leaving) {
      const d = read(), s = who(), m = this.mid();
      if (!s || d.uid !== s.userId || d.debug || !d.kept || d.queue.length || !m) return Promise.resolve('skip');
      const k = m.night + ':' + m.seed + ':' + m.tick;
      if (k === midSent) return Promise.resolve('same');
      const body = { no: m.night, seed: m.seed, tick: m.tick, sum: m.sum, v: m.v, log: m.log };
      const was = midSent; midSent = k;
      return call('mid', body, !!leaving && JSON.stringify(body).length < 60000).then((r) => { if (!r || r.status !== 200) { if (midSent === k) midSent = was; return 'held'; } return r.body && r.body.kept ? 'sent' : 'behind'; });
    },
    /* delete this pub: from the account when signed in, and from this device */
    async drop() {
      const s = who();
      if (s) { const r = await call('drop', {}); if (!r || r.status !== 200) return false; }
      try { if (ls) for (const k of [K, BK, PK, MK, GK, OK]) if (k) ls.removeItem(k); } catch (e) {}
      mem = null; gift = giftMem = null; return true;
    },
    /* the gifts, for the home: null when none are offered (a guest, no signal yet, a database without them). `n` opened so far,
       `ready` when today's is not: said by the server, or by its own countdown once a day has turned with the page open. The
       server still has the last word when one is opened. */
    gift() { const s = who(); return gift && s && gift.uid === s.userId ? { n: gift.n, ready: gift.ready || Date.now() >= gift.until, items: (giftKept() || { items: [] }).items } : null; },
    /* what this pub is owed and has not had, as commands for the night: the gifts sent to it in order, then the pieces the
       account has that this pub does not. `banked` and `owned` are the night's own. */
    owed(banked, owned) {
      const d = read(), s = who(), g = giftKept();
      if (!g || !d.uid || g.uid !== d.uid || (s && s.userId !== d.uid) || d.conflict || d.debug) return [];
      const pays = g.seed === d.bar.seed ? g.pays.filter(p => p.n > banked) : [], coming = pays.map(p => p.item);
      return pays.map(p => ['gift', p.n, p.cash, p.happy, p.item])
        .concat(g.items.filter(i => giftPiece(cfg, i) && !owned.includes('me:' + i) && !coming.includes(i)).map(i => ['gift', 0, 0, 0, i]));
    },
    /* open today's. 'opened' it is in `owed` now, 'already' somebody opened it (another phone), 'moved' the pub is not the
       account's any more, 'offline' nothing was opened that we know of: asking again is safe. */
    openGift() {
      if (giftBusy) return giftBusy;
      giftBusy = (async () => {
        const d = read(), s = who();
        if (!s || d.uid !== s.userId || d.conflict || d.debug) return 'moved';
        const b = d.bar, r = await call('gift', { seed: b.seed });
        if (!r || r.status >= 500 || r.status === 401) return 'offline';
        if (r.status !== 200 || !r.body || !r.body.gift) return 'moved';
        takeGift(r.body.gift, b);
        return r.body.claimed ? 'opened' : 'already';
      })().finally(() => { giftBusy = null; });
      return giftBusy;
    },
    pending() { return read().queue.length; },
    held() { const q = read().queue; return q.length && q[0].tries ? q.length : 0; },
    /* the night in progress starts from this bar: kept so a refresh plays the same night */
    keep(bar) { const d = read(); d.bar = bar; write(); },
    /* On load and on a change of account: take the account's bar, or bring the guest's along. */
    sync() {
      return once(async () => {
        let d = read();
        const s = who();
        if (!s) return 'guest';
        if (d.uid && d.uid !== s.userId) { mem = d = fresh(); d.start = { seed: d.bar.seed, night: 1 }; write(); }   // another account's copy is never used
        const ask = d.start ? d.start.seed : d.bar.seed;
        const r = await call('state?seed=' + ask);
        if (!r) return 'offline';
        if (r.status !== 200 || !r.body || !r.body.bar) return r.status === 401 ? 'signedout' : 'offline';
        const server = r.body, sb = clean(server.bar), never = !server.filed && sb.night === 1 && !server.claimed;
        if (d.uid === s.userId) {
          takeGift(server.gift, sb);
          /* this account's own copy: send what is waiting, or take the server's, unless this device is further on */
          if (d.queue.length && d.queue[0].no === sb.night) return drain(d);
          const c0 = askChoice(d, sb); if (c0) return c0;
          if (d.bar.night !== sb.night || d.bar.cash !== sb.cash) backup(d.bar);
          d.queue = []; d.bar = sb; d.conflict = null; write(); takeMid(server.mid, sb); return 'saved';
        }
        /* a guest's bar, first sign in on this device */
        d.uid = s.userId; takeGift(server.gift, sb);
        if (never && d.kept && d.start && d.start.seed === sb.seed && d.start.night === 1 && (d.queue.length ? d.queue[0].no === 1 : d.bar.night === 1)) {
          write(); return d.queue.length ? drain(d) : 'saved';
        }
        /* The account has a pub nobody ever played (a signed-in visit made it, from another seed), and this device is in
           its own first night or has just played it. The account starts from this device's pub, so that night is not lost. */
        if (never && !d.debug && d.kept && d.start && d.start.night === 1 && d.start.seed !== sb.seed && (d.queue.length ? d.queue[0].no === 1 : d.bar.night === 1) && (d.queue.length || midFor(d.bar))) {
          const z = await call('reset', { seed: d.start.seed });
          if (z && z.status === 200 && z.body && z.body.bar && z.body.bar.seed === d.start.seed) { write(); return d.queue.length ? drain(d) : 'saved'; }
          if (!z || z.status >= 500) { d.uid = null; write(); return 'offline'; }
        }
        if (never && d.bar.night > 1 && !d.debug) {
          const c = await call('claim', { bar: d.bar });
          if (c && c.status === 200 && c.body && c.body.bar) { d.queue = []; d.bar = clean(c.body.bar); d.kept = true; write(); return 'claimed'; }
          if (!c || c.status >= 500) { d.uid = null; write(); return 'offline'; }
        }
        /* the account has a bar already (or would not take this one): ask when this device is further on */
        const c1 = askChoice(d, sb); if (c1) return c1;
        backup(d.bar);
        d.queue = []; d.bar = sb; d.kept = true; d.start = { seed: sb.seed, night: sb.night }; write(); takeMid(server.mid, sb);
        return 'server';
      });
    },
    /* an earlier bar this phone still holds that is further on than the one in play: the menu offers it back */
    older() { const d = read(), m = furthest(d); return m && m !== d.bar && m.night > d.bar.night ? brief(m) : null; },
    /* the player asked for it from the menu: the same question as at sign in */
    offerOlder() {
      const d = read(), m = furthest(d);
      if (!m || m.night <= d.bar.night) return false;
      d.conflict = { mine: brief(m), server: brief(d.bar), mineBar: m, serverBar: d.bar };
      write(); return true;
    },
    /* two bars, and the player said which to keep */
    conflict() { const c = read().conflict; return c ? { mine: c.mine, server: c.server } : null; },
    async choose(which) {
      const d = read(), c = d.conflict;
      if (!c) return null;
      if (which === 'server') { backup(c.mineBar); d.bar = clean(c.serverBar); d.queue = []; d.kept = true; d.start = { seed: d.bar.seed, night: d.bar.night }; d.conflict = null; write(); return d.bar; }
      /* keep this device's: signed in, the account's bar is replaced with it (the server checks it against the
         game's limits); a guest just plays it here */
      if (!who() || !d.uid) { backup(d.bar); d.bar = clean(c.mineBar); d.queue = []; d.kept = false; d.conflict = null; write(); return d.bar; }
      const r = await call('replace', { bar: c.mineBar });
      if (!r || r.status !== 200 || !r.body || !r.body.bar) return null;
      backup(c.serverBar);
      d.bar = clean(r.body.bar); d.queue = []; d.kept = true; d.start = { seed: d.bar.seed, night: d.bar.night }; d.conflict = null; write();
      return d.bar;
    },
    /* A night just ended. Keep it, and file it if somebody is signed in. */
    finish(nextBar, result, log, debug) {
      const d = read();
      try { if (ls) ls.removeItem(PK); } catch (e) {}
      d.bar = nextBar;
      if (debug) { d.kept = false; d.queue = []; write(); return Promise.resolve('debug'); }
      if (d.kept) {
        d.queue.push({ no: result.no, v: result.v != null ? result.v : cfg.version, checksum: result.checksum, log });
        /* past what a device keeps, the oldest history goes and the bar moves over as a claim instead */
        if (d.queue.length > QUEUE_MAX) { d.queue = []; d.kept = false; }
      }
      write();
      if (!who() || !d.uid) return Promise.resolve('device');
      return once(() => drain(d));
    },
    /* Start over: a guest's bar starts again here; a signed in one asks the server first */
    async reset() {
      const s = who();
      if (s && read().uid === s.userId) {
        const r = await call('reset', { seed: seed() });
        if (!r || r.status !== 200 || !r.body || !r.body.bar) return null;
        const b = clean(r.body.bar);
        mem = { bar: b, queue: [], uid: s.userId, start: { seed: b.seed, night: 1 }, kept: true }; write();
        return mem.bar;
      }
      mem = fresh(); mem.start = { seed: mem.bar.seed, night: 1 }; write();
      return mem.bar;
    },
    /* the checks load a made-up bar: it is never filed or claimed */
    debug(bar) { const d = read(); d.bar = bar; d.queue = []; d.kept = false; d.start = null; d.debug = true; write(); },
  };
}
