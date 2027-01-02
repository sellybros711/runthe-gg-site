/* Run The Pub's database calls, over Supabase's REST API with the service role. The functions are
 * supabase/194_bar_slots.sql (on 193's tables) and 201_bar_mid.sql (the night in progress) and 202_bar_gift.sql (the daily gift), granted to the service role only: no browser role can read or
 * write a bar. Every call names its slot, 1 to 3. */
import { pack, unpack } from './shelf.js';
const out = (r) => (r && r.bar ? { ...r, bar: unpack(r.bar) } : r);   // a pub's recipe book is stored small (shelf.js)

export function supabaseDb(env, fetchFn = fetch) {
  const base = env.SUPABASE_URL.replace(/\/+$/, '') + '/rest/v1/rpc/';
  const h = { apikey: env.SUPABASE_SERVICE_ROLE, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE, 'Content-Type': 'application/json' };
  async function rpc(name, args) {
    const r = await fetchFn(base + name, { method: 'POST', headers: h, body: JSON.stringify(args) });
    if (!r.ok) throw Object.assign(new Error('db ' + r.status), { status: r.status });   // 404: the function is not there, its SQL has not been run
    return r.json();
  }
  return {
    open: (uid, seed, bar, slot = 1) => rpc('bar_slot_open', { p_user: uid, p_slot: slot, p_seed: seed, p_bar: pack(bar) }).then(out),
    file: (uid, f, slot = 1) => rpc('bar_slot_night_file', { p_user: uid, p_slot: slot, p_night: f.no, p_config_version: f.v, p_bar: pack(f.bar), p_take: f.take, p_cheers: f.cheers, p_stars: f.stars, p_checksum: f.checksum, p_match: f.match }),
    claim: (uid, bar, slot = 1) => rpc('bar_slot_claim', { p_user: uid, p_slot: slot, p_bar: pack(bar) }),
    reset: (uid, bar, slot = 1) => rpc('bar_slot_reset', { p_user: uid, p_slot: slot, p_bar: pack(bar) }),
    slots: (uid) => rpc('bar_slots', { p_user: uid }),
    drop: (uid, slot) => rpc('bar_slot_drop', { p_user: uid, p_slot: slot }),
    mid: (uid, slot = 1) => rpc('bar_slot_mid_get', { p_user: uid, p_slot: slot }),
    midPut: (uid, m, slot = 1) => rpc('bar_slot_mid_put', { p_user: uid, p_slot: slot, p_night: m.night, p_seed: m.seed, p_tick: m.tick, p_config_version: m.v, p_sum: m.sum, p_log: m.log }),
    gift: (uid, slot = 1) => rpc('bar_gift_get', { p_user: uid, p_slot: slot }),
    giftClaim: (uid, slot, seed, g) => rpc('bar_gift_claim', { p_user: uid, p_slot: slot, p_seed: seed, p_n: g.n, p_cash: g.cash, p_happy: !!g.happy, p_item: g.item }),
  };
}

/* The same interface over a map, for the tests. It keeps the rules 193 and 194 keep: up to three pubs an account,
   a night files once and in order, and a claim only lands in a pub that was never played. Slot 1 is keyed by the
   account alone, so a test can read db.bars.get(uid); slots 2 and 3 are uid#2 and uid#3. */
export function memoryDb() {
  const bars = new Map(), nights = [], mids = new Map(), gifts = [];
  let nextId = 1;
  const key = (uid, slot) => (slot && slot !== 1 ? uid + '#' + slot : uid);
  const view = (b) => JSON.parse(JSON.stringify({ bar: unpack(b.bar), nights_filed: b.filed, claimed: b.claimed }));
  return {
    bars, nights, mids, gifts, writes: 0,
    day: 1,   // the date, as a test moves it on
    async open(uid, seed, bar, slot = 1) {
      if (!uid || !(slot >= 1 && slot <= 3)) return null;
      const k = key(uid, slot);
      if (!bars.has(k)) { bars.set(k, { bar: JSON.parse(JSON.stringify(bar)), filed: 0, claimed: false, slot, id: nextId++ }); this.writes++; }
      return view(bars.get(k));
    },
    async file(uid, f, slot = 1) {
      const k = key(uid, slot), b = bars.get(k);
      if (!b) return null;
      if (f.no !== b.bar.night || f.bar.night !== f.no + 1) return { filed: false };
      nights.push({ uid, slot, ...f, bar: undefined }); this.writes++;
      b.bar = JSON.parse(JSON.stringify(pack(f.bar))); b.filed++;
      return { filed: true, night: b.bar.night };
    },
    async claim(uid, bar, slot = 1) {
      const b = bars.get(key(uid, slot));
      if (!b || b.filed > 0 || b.bar.night > 1 || b.claimed) return { claimed: false };
      b.bar = JSON.parse(JSON.stringify(pack(bar))); b.claimed = true; this.writes++;
      return { claimed: true };
    },
    async reset(uid, bar, slot = 1) {
      const b = bars.get(key(uid, slot));
      if (!b) return null;
      b.bar = JSON.parse(JSON.stringify(bar)); b.filed = 0; b.claimed = false; this.writes++;
      for (let i = nights.length - 1; i >= 0; i--) if (nights[i].uid === uid && (nights[i].slot || 1) === slot) nights.splice(i, 1);
      return { reset: true };
    },
    async slots(uid) {
      const out = [];
      for (const slot of [1, 2, 3]) {
        const b = bars.get(key(uid, slot)); if (!b) continue;
        const L = b.bar.layout || {};
        out.push({ slot, night: b.bar.night, filed: b.filed, name: L.name || null, cash: b.bar.cash, rep: b.bar.rep, chapter: b.bar.chap ? b.bar.chap.n : 1, me: L.me || null, seen: null });
      }
      return out;
    },
    async drop(uid, slot) {
      const k = key(uid, slot), had = bars.delete(k); mids.delete(k);
      for (let i = nights.length - 1; i >= 0; i--) if (nights[i].uid === uid && (nights[i].slot || 1) === slot) nights.splice(i, 1);
      return { dropped: had };
    },
    /* 201: the night in progress. Kept only for the night the pub is on, and only when further on than what is kept. */
    async mid(uid, slot = 1) {
      const k = key(uid, slot), b = bars.get(k), m = mids.get(k);
      return b && m && m.night === b.bar.night && m.seed === b.bar.seed ? JSON.parse(JSON.stringify(m)) : null;
    },
    async midPut(uid, m, slot = 1) {
      const k = key(uid, slot), b = bars.get(k);
      if (!b) return null;
      if (m.night !== b.bar.night || m.seed !== b.bar.seed) return { kept: false };
      const old = mids.get(k);
      if (old && old.night === m.night && old.seed === m.seed && m.tick <= old.tick) return { kept: false };
      mids.set(k, JSON.parse(JSON.stringify(m))); this.writes++;
      return { kept: true };
    },
    /* 202: the daily gift. One a day, in order, paid to one pub until that pub banks it. */
    async gift(uid, slot = 1) {
      if (!uid) return null;
      const g = gifts.filter(x => x.uid === uid), b = bars.get(key(uid, slot)), last = g[g.length - 1];
      return { n: g.length, ready: !last || last.day < this.day, next_s: 3600, items: g.filter(x => x.item).map(x => x.item),
        pays: b ? g.filter(x => x.bar === b.id && x.seed === b.bar.seed && x.n > ((b.bar.gift || {}).n || 0)).map(x => ({ n: x.n, cash: x.cash, happy: x.happy, item: x.item })) : [] };
    },
    async giftClaim(uid, slot, seed, q) {
      const b = bars.get(key(uid, slot)); if (!uid || !b || b.bar.seed !== seed) return null;
      const g = gifts.filter(x => x.uid === uid), ok = q.n === g.length + 1 && !g.some(x => x.day === this.day || (q.item && x.item === q.item));
      if (ok) { gifts.push({ uid, n: q.n, day: this.day, bar: b.id, seed, cash: q.cash, happy: !!q.happy, item: q.item || null }); this.writes++; }
      return { claimed: ok, gift: await this.gift(uid, slot) };
    },
  };
}
