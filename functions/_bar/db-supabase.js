/* Run The Bar's database calls, over Supabase's REST API with the service role. The four functions are
 * supabase/193_bar.sql, granted to the service role only: no browser role can read or write a bar. */
export function supabaseDb(env, fetchFn = fetch) {
  const base = env.SUPABASE_URL.replace(/\/+$/, '') + '/rest/v1/rpc/';
  const h = { apikey: env.SUPABASE_SERVICE_ROLE, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE, 'Content-Type': 'application/json' };
  async function rpc(name, args) {
    const r = await fetchFn(base + name, { method: 'POST', headers: h, body: JSON.stringify(args) });
    if (!r.ok) throw new Error('db ' + r.status);
    return r.json();
  }
  return {
    open: (uid, seed, bar) => rpc('bar_open', { p_user: uid, p_seed: seed, p_bar: bar }),
    file: (uid, f) => rpc('bar_night_file', { p_user: uid, p_night: f.no, p_config_version: f.v, p_bar: f.bar, p_take: f.take, p_cheers: f.cheers, p_stars: f.stars, p_checksum: f.checksum, p_match: f.match }),
    claim: (uid, bar) => rpc('bar_claim', { p_user: uid, p_bar: bar }),
    reset: (uid, bar) => rpc('bar_reset', { p_user: uid, p_bar: bar }),
  };
}

/* The same interface over a map, for the tests. It keeps the rules 193 keeps: one bar an account, a night
   files once and in order, and a claim only lands in a bar that was never played. */
export function memoryDb() {
  const bars = new Map(), nights = [];
  const view = (b) => JSON.parse(JSON.stringify({ bar: b.bar, nights_filed: b.filed, claimed: b.claimed }));
  return {
    bars, nights, writes: 0,
    async open(uid, seed, bar) {
      if (!uid) return null;
      if (!bars.has(uid)) { bars.set(uid, { bar: JSON.parse(JSON.stringify(bar)), filed: 0, claimed: false }); this.writes++; }
      return view(bars.get(uid));
    },
    async file(uid, f) {
      const b = bars.get(uid);
      if (!b) return null;
      if (f.no !== b.bar.night || f.bar.night !== f.no + 1) return { filed: false };
      nights.push({ uid, ...f, bar: undefined }); this.writes++;
      b.bar = JSON.parse(JSON.stringify(f.bar)); b.filed++;
      return { filed: true, night: b.bar.night };
    },
    async claim(uid, bar) {
      const b = bars.get(uid);
      if (!b || b.filed > 0 || b.bar.night > 1 || b.claimed) return { claimed: false };
      b.bar = JSON.parse(JSON.stringify(bar)); b.claimed = true; this.writes++;
      return { claimed: true };
    },
    async reset(uid, bar) {
      const b = bars.get(uid);
      if (!b) return null;
      b.bar = JSON.parse(JSON.stringify(bar)); b.filed = 0; b.claimed = false; this.writes++;
      for (let i = nights.length - 1; i >= 0; i--) if (nights[i].uid === uid) nights.splice(i, 1);
      return { reset: true };
    },
  };
}
