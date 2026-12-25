/* Run The Course: where a course is kept.
 *
 * SIGNED IN, THE SERVER OWNS THE COURSE. The page files one shift when it
 * ends (its number, its command log, its checksum). The server re-runs the
 * shift with the same sim and keeps its own numbers, so cash, stars and
 * unlocks are never the page's word. Nothing is sent on a timer, a frame or a
 * poll, and a shift the server has answered for is never sent again.
 *
 * AN ANSWER CAN BE LOST (2026-12-24): the day is filed and the phone never hears. It is still in the queue here, so it is sent again, and
 * the server says that it has that very day (`filed`: the same number and checksum, functions/_course/api.js). It leaves the queue and the
 * next one goes, with no question. Another day under the same number is a real difference: the player is asked.
 *
 * LOCAL FIRST. The course and any unfiled shifts are in localStorage, so a
 * guest can play, a dropped connection loses nothing, and a refresh mid-shift
 * picks the day up where it was: the day in progress (its command log and tick)
 * is kept on the device as it is played (DAY_KEY) and run up to that tick again.
 *
 * A GUEST'S COURSE IS CLAIMED ON SIGN IN. Unfiled shifts are kept in order,
 * up to QUEUE_MAX. When the account has no course yet, they are filed one by
 * one and the server replays each. An account that already has a course
 * keeps it: the server's copy wins.
 *
 * AN ACCOUNT'S COURSE IS MADE ONCE, FROM THE FIRST SEED IT IS ASKED WITH, AND NOTHING CHANGES THAT SEED (supabase/187
 * course_open), save one: ADOPT. While the account has no day filed, it can be asked to start again from the device's seed
 * (supabase/203 course_adopt). A device's days can only be filed onto a course of the same seed: played again on another
 * seed they are other days. `acct` is the seed of the account's course as last heard, and nothing is filed unless it is
 * this course's. A device whose course has another seed is asked which to keep. Keeping the device's on an unplayed account
 * has the account adopt it, then files its days, when every day it has had is still in the queue (whole()). `adopt` is that
 * wish: it is kept until it is done, so a lost connection only puts it off. A course on a played account, one with more
 * days than the queue holds, or one restored from a backup can only stay on the device (`keep`), and the page says so.
 *
 * A day played with a debug tool is never saved, here or anywhere. */
import { newCourse, migrateCourse } from './sim.js?v=66';

export const KEY = 'rtc_course_v1';
export const QUEUE_MAX = 30;

export const HOLD_TRIES = 2;
export const BACKUP_KEY = 'rtc_course_backups_v1';   // courses this device replaced, newest first (BACKUPS of them)
export const BACKUPS = 3;
export const DAY_KEY = 'rtc_day_v1';   // the day in progress: its seed, number, command log and tick (on this device only)
export function createStore({ cfg, map, api = '/api/course/', fetchFn, storage, auth, randomSeed }) {
  const doFetch = fetchFn || ((u, o) => fetch(u, o));
  const ls = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
  const seed = randomSeed || (() => (crypto.getRandomValues(new Uint32Array(1))[0] | 0));
  let mem = null, busy = null;
  const fresh = () => ({ course: newCourse(cfg, map, seed()), queue: [], uid: null, lost: false });
  function read() {
    if (mem) return mem;
    let d = null;
    try { d = JSON.parse(ls.getItem(KEY)); } catch (e) { d = null; }
    if (!d || !Array.isArray(d.queue) || !migrateCourse(d.course, cfg, map)) { mem = d = fresh(); write(); return d; }   // kept at once, so a reload on day one finds the same course
    return (mem = d);
  }
  /* MORE PROGRESS IS NEVER OVERWRITTEN BY LESS WITHOUT ASKING, AND A REPLACED COURSE IS BACKED UP FIRST (2026-12-02, after
     a refresh replaced a device's many nights with an account's empty new one in another game). */
  function backup(c, why) {
    if (!c || !(c.shiftsFiled > 0)) return;
    let list = [];
    try { list = JSON.parse(ls.getItem(BACKUP_KEY)) || []; } catch (e) { list = []; }
    if (!Array.isArray(list)) list = [];
    list = [{ course: c, why, at: Date.now() }].concat(list.filter(b => !(b && b.course && b.course.seed === c.seed && b.course.shiftsFiled === c.shiftsFiled))).slice(0, BACKUPS);
    try { ls.setItem(BACKUP_KEY, JSON.stringify(list)); } catch (e) { /* no room: the oldest backup goes first */ try { ls.setItem(BACKUP_KEY, JSON.stringify(list.slice(0, 1))); } catch (e2) { /* nothing more to do */ } }
  }
  /* take a course from the server, backing up the device's first when it is another course, further along, or has days the account never took */
  function take(d, c, why) {
    if (d.course && (c.seed !== d.course.seed || c.shiftsFiled < d.course.shiftsFiled || d.queue.length)) backup(d.course, why);
    d.course = c; d.queue = [];
  }
  let asking = null, split = false;   // the account's course, while the player decides which to keep (sync returns 'ask'); split: the two part at a day both have
  function write() { try { ls.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* a browser that will not save keeps the session in memory */ } }
  /* the account's course, as last heard, is this one: the days here may be filed onto it */
  const linked = (d, s) => d.uid === s.userId && d.acct === d.course.seed;
  /* every day this course has had is still here to be played again, from day 1 */
  const whole = d => !d.lost && d.queue.length > 0 && d.queue[0].no === 1 && d.queue.length === d.course.shiftsFiled;
  const who = () => { const s = auth && auth(); return s && s.token ? s : null; };
  async function call(path, body) {
    const s = who();
    if (!s) return null;
    try {
      const r = await doFetch(api + path, { method: body ? 'POST' : 'GET', cache: 'no-store',
        headers: body ? { Authorization: 'Bearer ' + s.token, 'Content-Type': 'application/json' } : { Authorization: 'Bearer ' + s.token },
        body: body ? JSON.stringify(body) : undefined });
      let j = null;
      try { j = await r.json(); } catch (e) { j = null; }
      return { status: r.status, body: j };
    } catch (e) { return null; }
  }
  /* File the queue, oldest first. Stops at the first shift that will not go. `now` is the number of the day that has only just ended. */
  async function drain(d, now) {
    while (d.queue.length) {
      const q = d.queue[0], r = await call('shift?seed=' + d.course.seed, q);   // the seed is only read if the account has no course yet
      if (!r) return 'offline';
      if (r.status === 200 && r.body && r.body.course) { d.queue.shift(); if (!d.queue.length) d.course = r.body.course; write(); continue; }
      if (r.status === 409 && r.body && r.body.course) {
        const c = r.body.course, same = c.seed === d.course.seed; d.acct = c.seed;
        if (same && r.body.filed === true) {                                 // the account has this very day: its answer was lost, or another tab sent it
          d.queue.shift();
          if (d.queue.length) { write(); continue; }
          const newer = c.shiftsFiled > d.course.shiftsFiled || q.no === now;
          take(d, c, 'newer'); write(); return newer ? 'server' : 'saved'; }
        split = same && r.body.filed === false;                              // the account has another day under this number
        if (split || ahead(d, c)) { write(); asking = c; return 'ask'; }     // or is behind this device, or on another course: never replaced without asking
        take(d, c, 'newer'); write(); return 'server'; }
      if (r.status === 401) return 'signedout';
      if (r.status >= 500) return 'offline';             // the server or its database is down: keep the day, try again later
      /* A shift the server will not run. A played day is never dropped on the first refusal (2026-12-01: the owner lost
         one): it stays on this device and is sent again the next time the page opens. Refused HOLD_TRIES times, it is
         dropped and the server's course is taken, so one bad day can never block the account for good. */
      q.tries = (q.tries | 0) + 1;
      if (q.tries < HOLD_TRIES) { write(); return 'held'; }
      d.queue = []; write();
      const s = await call('state?seed=' + d.course.seed);
      if (s && s.status === 200 && s.body && s.body.course) { take(d, s.body.course, 'refused'); write(); }
      return 'refused';
    }
    return 'saved';
  }
  /* this device is further along than the account, or holds another course with days on it: the player decides */
  const ahead = (d, c) => d.course.shiftsFiled > c.shiftsFiled || (d.course.shiftsFiled > 0 && c.seed !== d.course.seed);
  async function meet() {
    let d = read();
    const s = who();
    if (!s) return 'guest';
    if (d.uid && d.uid !== s.userId) { backup(d.course, 'account'); mem = d = fresh(); write(); }      // another account's copy is never used here (it is backed up)
    if (d.keep && d.keep === s.userId) return 'kept';                    // they chose this device's course: it is not replaced
    const r = await call('state?seed=' + d.course.seed);
    if (!r) return 'offline';
    if (r.status !== 200 || !r.body || !r.body.course) return r.status === 401 ? 'signedout' : 'offline';
    let server = r.body.course;
    d.uid = s.userId; d.acct = server.seed;
    if (d.queue.length && !d.lost && server.seed === d.course.seed && d.queue[0].no <= server.shiftsFiled + 1) { d.adopt = null; write(); return drain(d); }
    /* they chose this device's course for an account with no day filed. Nothing here changes until the server says it is
       done, and an account that has been played on since is asked about again. */
    if (d.adopt && d.adopt === s.userId && !server.shiftsFiled && whole(d)) {
      write();
      const a = await call('adopt', { seed: d.course.seed });
      if (!a) return 'offline';
      if (a.status === 200 && a.body && a.body.course && a.body.course.seed === d.course.seed) { d.adopt = null; d.acct = d.course.seed; write(); return drain(d); }
      if (a.status !== 409 || !a.body || !a.body.course) return a.status === 401 ? 'signedout' : 'later';
      server = a.body.course; d.acct = server.seed;
    }
    d.adopt = null;
    split = false;
    if (ahead(d, server)) { write(); asking = server; return 'ask'; }
    take(d, server, 'account'); d.lost = false; write();
    return 'saved';
  }
  function once(fn) { if (busy) return busy; busy = fn().finally(() => { busy = null; }); return busy; }

  return {
    course() { return read().course; },
    pending() { return read().queue.length; },
    /* On load and on a change of account: take the account's course, or claim the guest's. */
    sync() { return once(meet); },
    /* A shift just ended. Keep it, and file it if somebody is signed in. */
    finish(end, log, debug) {
      if (debug) return Promise.resolve('debug');
      const d = read();
      d.course = end.course;
      d.queue.push({ no: end.result.no, v: end.result.v, checksum: end.result.checksum, log });
      if (d.queue.length > QUEUE_MAX) { d.queue = []; d.lost = true; }
      write();
      if (!who()) return Promise.resolve('device');
      if (d.keep && d.keep === who().userId) return Promise.resolve('kept');   // kept on this device by their choice
      return once(linked(d, who()) && !d.lost ? () => drain(d, end.result.no) : meet);         // the account's course is not known to be this one: ask it first
    },
    /* WHICH COURSE: what the device and the account each have, while the player decides; then their choice */
    asked() { return asking ? { device: read().course.shiftsFiled, account: asking.shiftsFiled, same: asking.seed === read().course.seed && !split } : null; },
    /* keeping the device's course would save it to the account: the account has no day filed, and every day is here to send */
    canSave() { return !!asking && !asking.shiftsFiled && whole(read()); },
    /* 'saved' (the account's is loaded), 'kept' (on this device only) or 'sending': call sync() to send it */
    choose(useAccount) {
      const d = read(), s = who();
      if (!asking || !s) return 'none';
      if (!useAccount && this.canSave()) { d.adopt = s.userId; d.keep = null; asking = null; write(); return 'sending'; }
      if (useAccount) { take(d, asking, 'account'); d.acct = asking.seed; d.keep = null; d.adopt = null; d.lost = false; }
      else d.keep = s.userId;
      asking = null; write();
      return useAccount ? 'saved' : 'kept';
    },
    /* the backups: newest first; restoring one backs up the course it replaces, and keeps it on this device */
    backups() { let l = []; try { l = JSON.parse(ls.getItem(BACKUP_KEY)) || []; } catch (e) { l = []; } return Array.isArray(l) ? l.filter(b => b && b.course) : []; },
    restore(i) {
      const b = this.backups()[i], d = read(), s = who();
      if (!b || !migrateCourse(b.course, cfg, map)) return null;
      backup(d.course, 'restore'); d.course = b.course; d.queue = []; d.lost = false; d.adopt = null; d.keep = s ? s.userId : null; write();
      try { ls.removeItem(DAY_KEY); } catch (e) { /* nothing kept */ }
      return d.course;
    },
    /* where this course really is, for the menu to say: 'guest', 'kept' (on this device by their choice), 'ask' (they have not said which),
       'pending' (some days not filed yet, or the account has still to take this course), 'account' (the account has all of it), or 'device' (the account has not answered) */
    where() { const d = read(), s = who(); if (!s) return 'guest'; if (d.keep && d.keep === s.userId) return 'kept'; if (asking) return 'ask'; if (d.adopt === s.userId) return 'pending'; if (!linked(d, s)) return 'device'; return d.queue.length || d.lost ? 'pending' : 'account'; },
    keptHere() { const d = read(), s = who(); return !!(s && d.keep && d.keep === s.userId); },
    /* THE DAY IN PROGRESS, on this device only (nothing is sent): kept as the player plays, read back on a reload */
    keepDay(d) { try { ls.setItem(DAY_KEY, JSON.stringify(d)); } catch (e) { /* no room: the day restarts on a reload, as before */ } },
    dayOf() { let d = null; try { d = JSON.parse(ls.getItem(DAY_KEY)); } catch (e) { d = null; } return d && typeof d === 'object' ? d : null; },
    dropDay() { try { ls.removeItem(DAY_KEY); } catch (e) { /* nothing kept */ } },
    reset() { mem = fresh(); write(); try { ls.removeItem(DAY_KEY); } catch (e) { /* nothing kept */ } return mem.course; }
  };
}
