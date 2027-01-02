/*
 * auth.js - accounts for Run The Floor.
 *
 * THERE IS NO NEW ACCOUNT SYSTEM HERE. The site already has one and this uses
 * it: `profiles` from supabase/10_accounts.sql, and the email-and-password and
 * Google sign-in the other games already have configured on the project. A
 * RunThe.GG account IS the account here, which is why this needs no dashboard
 * work: the providers, the redirect URLs and the email templates are already
 * set up.
 *
 * The session lives in supabase-js under its DEFAULT storage key, which is the
 * same key the rest of the site reads, so signing in here signs you in on the
 * football and college games and the other way round. No storageKey override in
 * any of the three, deliberately.
 *
 * OPTIONAL, exactly like board.js. If the CDN is blocked or the library fails
 * to load, every function here answers "not signed in" and the game runs as it
 * did before: runs record anonymously and the board shows them without a name.
 * An account is a way to put your name on a run, never a gate in front of
 * playing one.
 *
 * THE DISPLAY NAME IS NEVER SENT FROM HERE. rtf_submit_run() reads it out of
 * profiles for auth.uid(). Nothing in this file can put a name on a row.
 *
 * PRO IS ONE READ. Run The Floor Pro (supabase/123_hoops_pro.sql) is a row in
 * premium_unlocks, and premiumProducts() is character for character what the
 * baseball and college games ask. null means "no opinion" on any failure, and
 * the page then keeps whatever it last knew rather than taking Pro away over a
 * dropped connection. There is no stub answering "you own nothing": that is a
 * door one line from being opened.
 */
(function () {
  'use strict';

  const SB_URL = 'https://jcrrxqfpdelrmvjuihnm.supabase.co';
  /* Public by design: it is already in the page source of every other game on
     this site, and RLS lets it read the board and call three functions. It
     cannot insert, update or delete a row directly. */
  const SB_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpjcnJ4cWZwZGVscm12anVpaG5tIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA3OTY5NjIsImV4cCI6MjA5NjM3Mjk2Mn0.wyjoZpa2yRW-l38-KMGqBvEgTlW9v1KheNye7csWAlM';

  let sb = null;
  let session = null;
  let profile = null;          // { username }
  const listeners = [];
  /* Whether the library is still expected to turn up. THREE STATES, NOT TWO:
     not here yet is a different thing from not coming, and the difference is
     what the UI needs to decide between a spinner and an apology. */
  let waiting = true;
  let waitTimer = null;

  /* Overridable so a test can point the whole module at a local stand-in. The
     same name board.js reads, so a harness cannot point one at a stub and
     leave the other talking to the live project. */
  const url = () => window.RTF_BOARD_URL || SB_URL;

  /* THE LIBRARY IS DEFERRED, AND boot() MUST NOT BE ONE SHOT.
     supabase-js is loaded with `defer`, so it executes after the document is
     parsed. boot() is called from the game's own boot, which is async and
     normally spends long enough fetching players.json for the library to have
     landed. NORMALLY. On a repeat visit the data comes out of the browser
     cache in a few milliseconds while the script is still in flight over a
     slow connection, and a one-shot boot() then finds no window.supabase,
     returns false, and nothing ever tries again: accounts permanently offline
     for that page load, on exactly the connections where they are most likely
     to be wanted. Found and fixed on the college game; inherited here rather
     than rediscovered.

     A cheap poll, because there is no load event to hang this on that is not
     also the thing being waited for, and a deadline, because a genuinely
     blocked CDN has to end as a clear "not available" rather than a spinner
     that never stops.

     THE CLOCK STARTS HERE, AT PARSE, NOT IN boot(). The game calls boot()
     only once the league has loaded, so a league that failed (or took twenty
     seconds on a train) left the sheet and the cabinet on "Checking for your
     account" for good: the deadline had never been set. Only the clock moves
     here. The client itself still starts in boot() and no earlier, because
     the page registers its onChange just after boot(), and a sign in that
     landed before that would never reach cloudPull.

     THE TAG SAYS WHEN IT FAILED. A refused CDN fires `error` on the script
     element, so a blocked library is "signed out" at once rather than after
     the deadline. And a library that lands AFTER the deadline (a slow phone)
     still starts on its `load`, so a short deadline costs a slow connection a
     few seconds as a guest, never the account. */
  const RETRY_MS = 150, GIVE_UP_MS = 8000;
  let asked = false, gaveUp = false;
  function giveUp() {
    if (sb || gaveUp) return;
    gaveUp = true;
    if (waitTimer) { clearInterval(waitTimer); waitTimer = null; }
    waiting = false;                   // it is not coming
    fire();
  }
  setTimeout(giveUp, GIVE_UP_MS);
  const tag = document.querySelector('script[src*="supabase-js"]');
  if (tag) {
    tag.addEventListener('error', giveUp);
    tag.addEventListener('load', () => { if (asked && !sb) start(); });
  }
  function boot() {
    asked = true;
    if (sb) return true;
    if (start()) return true;
    if (waitTimer || gaveUp) return false;   // already waiting, or the tag's load will start it
    waitTimer = setInterval(() => {
      if (start()) { clearInterval(waitTimer); waitTimer = null; }
    }, RETRY_MS);
    return false;
  }

  function start() {
    if (!(window.supabase && window.supabase.createClient)) return false;
    try {
      sb = window.supabase.createClient(url(), SB_ANON, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      });
    } catch (e) { sb = null; waiting = false; fire(); return false; }
    waiting = false;
    sb.auth.onAuthStateChange((evt, s) => {
      session = s || null;
      if (session) loadProfile().then(fire); else { profile = null; fire(); }
    });
    sb.auth.getSession().then((r) => {
      session = (r && r.data && r.data.session) || null;
      if (session) return loadProfile().then(fire);
      fire();
    }).catch(fire);
    return true;
  }

  const fire = () => listeners.forEach((f) => { try { f(state()); } catch (e) {} });
  const state = () => ({
    ready: !!sb,
    /* True while the library might still arrive. `ready` false and `waiting`
       true is "checking"; both false is "accounts are not available". */
    waiting: waiting && !sb,
    signedIn: !!session,
    email: session && session.user && session.user.email,
    userId: session && session.user && session.user.id,
    name: profile && profile.username,
  });

  /* The profile row is created by the handle_new_user trigger at sign-up, so
     this only reads. A row with no username yet is the normal state right
     after a Google sign-in, which is why the UI has a "choose a name" step. */
  async function loadProfile() {
    if (!session) { profile = null; return; }
    try {
      const { data } = await sb.from('profiles').select('username')
        .eq('id', session.user.id).maybeSingle();
      profile = data || null;
    } catch (e) { profile = null; }
  }

  /* ---------------- sign in ----------------
     Errors are returned rather than thrown, and returned as the server's own
     words: "Invalid login credentials" is worth showing, "an error occurred"
     is not. */
  const wrap = async (p) => {
    if (!sb) return { error: 'Accounts are not available right now.' };
    try {
      const { error } = await p;
      return { error: error ? (error.message || String(error)) : null };
    } catch (e) { return { error: (e && e.message) || 'that did not work' }; }
  };

  const signIn = (email, password) =>
    wrap(sb.auth.signInWithPassword({ email: String(email).trim(), password }));

  /* The username travels in the sign-up metadata, which is what
     handle_new_user reads to make the profile row. It is checked for
     availability FIRST, so the failure comes before the account exists rather
     than after it. */
  async function signUp(email, password, username) {
    if (!sb) return { error: 'Accounts are not available right now.' };
    const free = await available(username);
    if (free === false) return { error: 'That name is taken.' };
    if (free === null) return { error: 'Could not check that name. Try again.' };
    return wrap(sb.auth.signUp({
      email: String(email).trim(), password,
      options: { data: { username }, emailRedirectTo: location.origin + location.pathname },
    }));
  }

  const signInGoogle = () => wrap(sb.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: location.origin + location.pathname },
  }));

  /* THE PROJECT REF, WHICH IS ALSO THE STORAGE KEY. supabase-js keeps the
     session at `sb-<ref>-auth-token` in localStorage, per ORIGIN, which is
     what lets the games on this site share one sign-in. Derived from the URL
     rather than written out, so a project move cannot leave this pointing at
     the old one. */
  const projectRef = () => {
    try { return new URL(url()).hostname.split('.')[0] || null; } catch (e) { return null; }
  };
  /* SIGNING OUT HAS TO SURVIVE A DEAD NETWORK, and on its own it does not.
     supabase-js only clears the stored session AFTER its POST to /logout comes
     back, and it makes that call even at scope:'local'. A network failure is
     not one of the statuses it forgives, so it throws before the session is
     removed, leaving a token in localStorage while every screen says signed
     out and signing the player straight back in on the next load. On a shared
     device that is somebody else's account still being open.
     So the stored session is removed here as well. When the call DID work this
     is a no-op on a key that is already gone. */
  function forgetStoredSession() {
    try {
      const ref = projectRef(); if (!ref) return;
      localStorage.removeItem('sb-' + ref + '-auth-token');
      localStorage.removeItem('sb-' + ref + '-auth-token-code-verifier');
    } catch (e) {}
  }
  async function signOut() {
    if (!sb) return;
    try { await sb.auth.signOut({ scope: 'local' }); }
    catch (e) { try { await sb.auth.signOut(); } catch (e2) {} }
    forgetStoredSession();
    session = null; profile = null; fire();
  }

  /* ---------------- the name ---------------- */
  async function available(username) {
    if (!sb) return null;
    try {
      const { data, error } = await sb.rpc('username_available', { p_username: username });
      return error ? null : !!data;
    } catch (e) { return null; }
  }

  /* set_username() validates the format and the uniqueness server-side, so the
     client's own check is a courtesy and not the rule. rtf_rename_runs() then
     fixes the name on every run already recorded, which is the price of the
     board storing a copy rather than joining profiles on every read. */
  async function setName(username) {
    if (!sb) return { error: 'Accounts are not available right now.' };
    const r = await wrap(sb.rpc('set_username', { p_username: username }));
    if (r.error) return r;
    await loadProfile();
    /* Swallowed on purpose: a rename that reached profiles and not the board
       leaves old rows under the old name, which is wrong and is not worth
       refusing the rename over. The next rename fixes them. */
    try { await sb.rpc('rtf_rename_runs'); } catch (e) {}
    /* The other two boards keep their own copy of the name too. A database
       without 116 or 130 answers these with an error, which is swallowed for
       the reason above. rtf_rename_plays has existed since 116 and nothing
       called it, so a renamed account went on reading the old name on the
       Conquest, Fix History and Six Passes boards. */
    try { await sb.rpc('rtf_rename_plays'); } catch (e) {}
    try { await sb.rpc('rtf_rename_careers'); } catch (e) {}
    fire();
    return { error: null };
  }

  /* The run you finished as a guest, taken over now that you are signed in.
     Answers false if it was already owned, which is what stops an id being
     enough to claim somebody else's run. The rule is in rtf_claim_run() and
     not here. */
  async function claim(runId) {
    if (!sb || !session || !runId) return false;
    try {
      const { data, error } = await sb.rpc('rtf_claim_run', { p_id: runId });
      return !error && data === true;
    } catch (e) { return false; }
  }

  /* The caller's live product keys, cached per account. `force` goes past the
     cache, which the page does coming back from Stripe, because the webhook
     races the redirect. */
  let premium = null, premiumFor = null;
  async function premiumProducts(force) {
    if (!sb || !session) return [];
    const uid = session.user && session.user.id;
    if (!force && premium && premiumFor === uid) return premium;
    try {
      const r = await sb.rpc('premium_products');
      if (r && !r.error && Array.isArray(r.data)) {
        premium = r.data; premiumFor = uid;
        return premium;
      }
    } catch (e) {}
    return null;
  }

  /* THE PROFILE, ON THE SERVER. supabase/129_hoops_profiles.sql: one row an
     account holding what the player chose (the jersey, the arena, the camera,
     the last club and decade, whether the guide has been seen).
     getProfile answers the row, `{}` for an account that has none yet, and null
     for NO OPINION (signed out, offline, or a database without 129), which the
     page must never read as "you chose nothing". setProfile sends only the
     fields it is given: the SQL reads a missing argument as leave it alone. */
  async function getProfile() {
    if (!sb || !session) return null;
    const uid = session.user && session.user.id;
    try {
      const r = await sb.from('rtf_profiles').select('*').eq('user_id', uid).maybeSingle();
      if (!r || r.error) return null;
      return r.data || {};
    } catch (e) { return null; }
  }
  async function setProfile(f) {
    if (!sb || !session || !f) return null;
    const args = {};
    /* wearStreet and wearCourt (139) are sent in a call of their own by
       hoops/wardrobe.js: against a database without 139 that call is refused
       for naming arguments it does not know, and nothing else rides on it. */
    const map = { club: 'p_club', num: 'p_num', arena: 'p_arena', camera: 'p_camera',
      lastClub: 'p_last_club', lastEra: 'p_last_era', guide: 'p_guide',
      wearStreet: 'p_wear_street', wearCourt: 'p_wear_court', player: 'p_player' };
    for (const k of Object.keys(map)) if (f[k] !== undefined && f[k] !== null) args[map[k]] = f[k];
    if (!Object.keys(args).length) return null;
    try {
      const r = await sb.rpc('rtf_set_profile', args);
      return (r && !r.error) ? (r.data || {}) : null;
    } catch (e) { return null; }
  }

  /* PAID COINS (supabase/141_hoops_wallet.sql), shipped dark: hoops/wardrobe.js
     only asks while economy.js BUCKETS_ENABLED is true. walletState answers the
     balance and what was bought, or null for no opinion; walletSpend spends
     under a key and answers { ok, balance } or { ok: false, why }. */
  async function walletState() {
    if (!sb || !session) return null;
    try { const r = await sb.rpc('rtf_wallet_state'); return (r && !r.error && r.data) ? r.data : null; } catch (e) { return null; }
  }
  async function walletSpend(key, coins) {
    if (!sb || !session) return { ok: false, why: 'signin' };
    try {
      const r = await sb.rpc('rtf_wallet_spend', { p_key: key, p_coins: coins });
      if (r && !r.error && r.data) return r.data;
      return { ok: false, why: /not enough/.test((r && r.error && r.error.message) || '') ? 'coins' : 'error' };
    } catch (e) { return { ok: false, why: 'error' }; }
  }

  /* board.js signs its requests with the anon key. Once somebody is signed in
     the RPC has to see their JWT instead, or auth.uid() is null and the run
     records as a guest, so this hands the live access token over. */
  const token = () => (session && session.access_token) || null;

  /* ENDING THE ACCOUNT. The whole job is one RPC, see
     supabase/65_delete_account.sql, because the client cannot reach auth.users
     and should not be given a delete policy on a dozen game tables to do the
     same thing. Three outcomes are worth telling apart so the caller can say
     something true about each: it worked, the server refused and why, or the
     call itself failed. A refusal is NOT an error: the common one is a live
     Stripe subscription, which nothing here can cancel.

     ONE ACCOUNT, EVERY GAME, so this is character for character what the other
     two call, and it ends the account there too. The copy on the button says
     so before it does anything. */
  async function deleteAccount() {
    if (!sb) return { error: 'Accounts are not available right now.' };
    try {
      const { data, error } = await sb.rpc('rtg_delete_my_account');
      if (error) return { error: error.message || String(error) };
      if (!data || data.ok !== true) {
        return { reason: (data && data.reason) || 'failed', status: data && data.status };
      }
      try { await signOut(); } catch (e) {}
      return { ok: true };
    } catch (e) { return { error: (e && e.message) || 'that did not work' }; }
  }

  window.RTF_AUTH = {
    API_VERSION: 1,
    boot, state, onChange: (f) => { listeners.push(f); return () => {}; },
    signIn, signUp, signInGoogle, signOut,
    available, setName, claim, token, deleteAccount, premiumProducts, walletState, walletSpend,
    getProfile, setProfile,
  };
})();
