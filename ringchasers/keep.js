/* RING CHASERS: WHAT IS KEPT ON THIS PHONE. The one place that touches localStorage.
   rtr_run    the club, as plain JSON of S. S.here says where you are (FLOW.resume reads it), S.day holds the practice and the games of the stretch you are in
   rtr_run_c  the save before it, from the step before. It is used when the first one is broken, or gone. It was rtr_run_b before save 8: a page still open on the old game clears a save it cannot read, and it knows that name
   rtr_new    a club whose first draft is not done. The old club stays in rtr_run until the new one opens
   rtr_cloud, rtr_decades   what the account holds, and the decades finished on this phone (account.js, decades.js). KEEP.heard hears of every save, and take() puts a club from the account here
   Nothing here ever throws. When the phone will not hold a save it is said once (KEEP.tell, set by ui.js) and the game goes on */
(function () {
const MAIN = 'rtr_run', BACK = 'rtr_run_c', NEW = 'rtr_new', WAS = 'rtr_run_b';
let last = null, mark = '', told = {};   // last: what this page knows rtr_run to hold. Something else in there was put by another tab, and it is newer
const raw = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, drop = k => { try { localStorage.removeItem(k); } catch (e) { /* nothing is kept here */ } }, parse = t => { try { return JSON.parse(t); } catch (e) { return null; } };
{ const t = raw(WAS); if (t != null) { drop(WAS); if (raw(BACK) == null) try { localStorage.setItem(BACK, t); } catch (e) { /* no room for it */ } } }
/* put it there. Full? The backup goes first, and then once more */
const put = (k, t) => { try { localStorage.setItem(k, t); return true; } catch (e) { if (k === BACK || raw(BACK) == null) return false; } drop(BACK); try { localStorage.setItem(k, t); return true; } catch (e) { return false; } };
const good = r => !!r && typeof r === 'object' && !!r.club && Array.isArray(r.roster) && r.roster.length > 4, tell = k => { if (!told[k]) { told[k] = 1; KEEP.tell(k); } };
/* save a run. Before it steps on to the next place, the save that is there becomes the backup */
function run(S) {
  let t; try { t = JSON.stringify(S); } catch (e) { tell('full'); return false; }
  if (S.phase === 'expand') { const ok = put(NEW, t); if (!ok) tell('full'); else KEEP.heard('half', S); return ok; }
  const cur = raw(MAIN); if (cur === t) return true; if (last != null && cur != null && cur !== last) { tell('tab'); return false; }
  const at = [S.seed, S.n, S.stretch, S.phase, (S.here || {}).k].join('.'); if (cur != null && at !== mark) { const o = parse(cur); if (good(o)) { if (o.seed === S.seed) put(BACK, cur); else drop(BACK); } } mark = at;
  if (!put(MAIN, t)) { tell('full'); return false; } last = t; drop(NEW); KEEP.heard('run', S); return true;
}
/* what is here, for the account to look at. It does not count as reading it: last stays what this page knows */
const peek = () => { for (const k of [MAIN, BACK]) { const t = raw(k), r = t == null ? null : parse(t); if (good(r)) return { t, r }; } return null; };
/* a club from the account, in place of the one that is here. The same club: what was here becomes the backup */
function take(r) { if (!good(r)) return false; const o = parse(raw(MAIN)), t = JSON.stringify(r); if (good(o) && o.seed === r.seed) put(BACK, raw(MAIN)); else drop(BACK); if (!put(MAIN, t)) { tell('full'); return false; } last = t; mark = ''; return true; }
/* the run that is there, or the one before it. broken: there was one and it could not be read. from: which of the two it is */
function read(only) { last = raw(MAIN); let broken = false; for (const k of only ? [only] : [MAIN, BACK]) { const t = raw(k); if (t == null) continue; const r = parse(t); if (good(r)) return { r, broken, from: k }; broken = true; } return { r: null, broken }; }
const half = () => { const r = parse(raw(NEW)); return r && r.club && r.phase === 'expand' && Array.isArray(r.roster) && r.xp ? r : null; };
const KEEP = window.KEEP = { BACK, run, read, half, take, peek, heard: () => {}, tell: () => {}, get: k => parse(raw(k)), set(k, v, asked) { if (k === MAIN) { if (v) return run(v); last = null; mark = ''; [MAIN, BACK, NEW].forEach(drop); if (asked) KEEP.heard('gone'); return true; } if (v == null) { drop(k); return true; } return put(k, JSON.stringify(v)); }, drop: k => drop(k) };
})();
