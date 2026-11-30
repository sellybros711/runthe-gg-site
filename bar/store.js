/* Run The Bar: where a bar is kept.
 *
 * Phase 1 keeps the bar on the device only (the owner's call, 2026-11-30):
 * one localStorage key, written when a night begins and when it ends. A
 * refresh mid-night starts that night again from its start. Server saves,
 * replayed and trusted the way the sim allows, are a later phase.
 *
 * Every read and write is wrapped: private windows and blocked storage
 * throw, and the game must still play. */
const KEY = 'rtbar.v1';
export function createStore(cfg) {
  return {
    load() {
      try {
        const raw = localStorage.getItem(KEY); if (!raw) return null;
        const b = JSON.parse(raw);
        if (!b || typeof b.night !== 'number' || typeof b.cash !== 'number' || b.night < 1) return null;
        b.built = b.built && typeof b.built === 'object' ? b.built : {};
        for (const id in b.built) if (!cfg.economy.upgrades[id]) delete b.built[id];
        b.rep = typeof b.rep === 'number' ? b.rep : cfg.stars.repStart;
        b.nights = Array.isArray(b.nights) ? b.nights : [];
        return b;
      } catch (e) { return null; }
    },
    save(bar) { try { localStorage.setItem(KEY, JSON.stringify(bar)); } catch (e) {} },
    clear() { try { localStorage.removeItem(KEY); } catch (e) {} },
  };
}
