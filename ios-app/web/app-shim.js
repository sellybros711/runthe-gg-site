/* THE APP SHELL for Run The Tour on iOS. Loaded last on the copied golf page (build-web.mjs), only
 * in the app. It changes nothing on the website.
 *
 *  - Opens on the Putt Putt hub: Putt Putt is the app's main game. The Pro Tour and the First Tee
 *    are in the bottom bar.
 *  - Every purchase goes through appBuy(kind, id): Apple in-app purchase through RevenueCat, credited
 *    to the same account by the server. No Stripe checkout ever runs in the app. Prices are Apple's.
 *  - Restore purchases sits next to Delete account.
 *  - Sign in with Google and Apple run natively and sign in the site's own Supabase account.
 *  - Haptics on the stroke, the ball in the cup and a hole cleared.
 *  - A friendly note when offline. In-app account deletion. Lives and wallet refresh on return to the app.
 */
(function () {
  'use strict';
  var CFG = window.RTG_APP || {};
  var Cap = window.Capacitor;
  var native = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
  function plugin(name) { try { return Cap && Cap.registerPlugin ? Cap.registerPlugin(name) : null; } catch (e) { return null; } }
  function quiet(fn) { try { var r = fn(); if (r && r.catch) r.catch(function () {}); } catch (e) {} }
  var Haptics = plugin('Haptics'),
      StatusBar = plugin('StatusBar'), SplashScreen = plugin('SplashScreen'), App = plugin('App');

  /* ------------------------------------------------------------------ one way to a purchase */
  // kind: 'coins' | 'tokens' | 'pass' | 'lives'; id: the site's package id (small, tok3, tourpass, nine).
  // Apple in-app purchase through RevenueCat. The app never grants anything itself: the Apple purchase
  // endpoint credits the account once RevenueCat tells it, and the app then re-reads the wallet.
  var Purchases = plugin('Purchases');
  var PRODUCTS = CFG.PRODUCTS || {};
  var IAP = { ready: false, user: null, products: {} };   // products: site id -> RevenueCat StoreProduct
  function say(msg) { try { if (typeof toast === 'function') return toast(msg); } catch (e) {} try { window.alert(msg); } catch (e) {} }
  function siteIdOf(productId) { for (var k in PRODUCTS) if (PRODUCTS[k] === productId) return k; return null; }

  function iapStart() {
    if (!native || !Purchases || !CFG.REVENUECAT_IOS_KEY) return Promise.resolve(false);
    return currentUser().then(function (uid) {
      IAP.user = uid;
      var conf = { apiKey: CFG.REVENUECAT_IOS_KEY };
      if (uid) conf.appUserID = uid;
      return Purchases.configure(conf);
    }).then(function () {
      IAP.ready = true;
      var ids = Object.keys(PRODUCTS).map(function (k) { return PRODUCTS[k]; });
      return Purchases.getProducts({ productIdentifiers: ids });
    }).then(function (r) {
      ((r && r.products) || []).forEach(function (p) { var k = siteIdOf(p.identifier); if (k) IAP.products[k] = p; });
      try { if (typeof render === 'function') render(); } catch (e) {}
      return true;
    }).catch(function () { return IAP.ready; });
  }
  // The signed-in Supabase user's id is the RevenueCat app user id, so every buy names its account.
  function currentUser() {
    try {
      if (typeof sb === 'undefined' || !sb || !sb.auth) return Promise.resolve(null);
      return sb.auth.getSession().then(function (r) { var s = r && r.data && r.data.session; return (s && s.user && s.user.id) || null; }, function () { return null; });
    } catch (e) { return Promise.resolve(null); }
  }
  function iapFollowUser() {
    return currentUser().then(function (uid) {
      if (!IAP.ready || uid === IAP.user) return;
      IAP.user = uid;
      return uid ? Purchases.logIn({ appUserID: uid }) : Purchases.logOut();
    }).catch(function () {});
  }

  // The price a buy button shows: Apple's, in the player's own currency, once the store has answered.
  // Until then (or with no store) the site's dollar price, which is the same in the US.
  function appPrice(item) {
    var id = item && (item.id || item.pack);
    var p = id && IAP.products[id];
    if (p && p.priceString) return p.priceString;
    var usd = item && item.usd != null ? item.usd : item && item.cents != null ? item.cents / 100 : null;
    return usd == null ? '' : '$' + Number(usd).toFixed(2);
  }
  window.appPrice = appPrice;

  function cancelled(e) { return !!(e && (e.userCancelled === true || String(e.code) === '1' || (e.data && (e.data.userCancelled === true || String(e.data.code) === '1')))); }
  function pending(e) { return !!(e && (String(e.code) === '20' || (e.data && String(e.data.code) === '20'))); }

  // After a buy the server credits the account within seconds. Ask a few times, then stop.
  function settle() { [1500, 4000, 9000, 20000].forEach(function (t) { setTimeout(refreshAccount, t); }); }

  // A finished buy lands the way a Stripe return does: the page's own return handlers poll the wallet or
  // the lives, celebrate what landed, and grant the client-side extras (the bucket bonus packs, the pass
  // packs, the first-buy wheel spin) from the purchase rows the server wrote. The app only stages the
  // return they look for (?purchase=success, ?putt=lives_paid) and calls them.
  function landed(kind, id) {
    try {
      var u = new URL(location.href);
      if (kind === 'lives') {
        u.searchParams.set('putt', 'lives_paid'); u.searchParams.set('pack', id);
        history.replaceState(null, '', u.pathname + u.search + u.hash);
        window._puttLivesHandled = false;
        if (typeof puttLivesReturn === 'function') return puttLivesReturn();
      } else {
        u.searchParams.set('purchase', 'success');
        history.replaceState(null, '', u.pathname + u.search + u.hash);
        window._purchaseHandled = false;
        if (typeof purchaseCheck === 'function') return purchaseCheck();
      }
    } catch (e) {}
    settle();
  }
  function livesNow() { try { return +RTT_PUTT.summary(puttHost()).lives || 0; } catch (e) { return 0; } }

  var busy = false;
  function appBuy(kind, id) {
    var done = Promise.resolve({ app: true, kind: kind, id: id });
    if (busy) return done;
    if (typeof sbSignedIn === 'function' && !sbSignedIn()) {
      say('Sign in to buy');
      try { S.overlay = 'account'; S.acctMode = 'signup'; S.acctErr = ''; render(); } catch (e) {}
      return done;
    }
    if (!IAP.ready) { say('Purchases are coming to the app soon.'); return done; }
    if (kind === 'pass') { try { if (typeof dailyPassActive === 'function' && dailyPassActive()) { say('You already have this season\'s Tour Pass.'); return done; } } catch (e) {} }
    var product = IAP.products[id];
    if (!product) { say('That one isn\'t in the App Store yet. Try again later.'); return done; }
    busy = true;
    try { if (typeof track === 'function') track('app_iap_start', { id: id }); } catch (e) {}
    // the lives held now, so the return knows when the buy has landed (puttBuyLives does the same on the site)
    if (kind === 'lives') { try { sessionStorage.setItem('putt_lives_before', String(livesNow())); } catch (e) {} }
    return iapFollowUser().then(function () {
      return Purchases.purchaseStoreProduct({ product: product });
    }).then(function () {
      busy = false;
      haptic('done');
      landed(kind, id);
      return { app: true, kind: kind, id: id, bought: true };
    }, function (e) {
      busy = false;
      if (cancelled(e)) return { app: true, cancelled: true };
      if (pending(e)) { say('Your purchase is waiting for approval.'); settle(); return { app: true, pending: true }; }
      say('That purchase didn\'t go through. You weren\'t charged.');
      return { app: true, error: true };
    });
  }
  window.appBuy = appBuy;

  // Restore Purchases, in the account sheet. Consumables never come back (Apple's rule), but the Tour
  // Pass does: it is already on the account, so this re-syncs the store and re-reads the wallet.
  function restore(b) {
    if (!IAP.ready) { say('Nothing to restore yet.'); return; }
    b.disabled = true;
    iapFollowUser().then(function () { return Purchases.restorePurchases(); }).then(function () {
      b.disabled = false; say('Purchases restored.'); settle();
    }, function () { b.disabled = false; say('We couldn\'t reach the App Store. Try again in a bit.'); });
  }

  /* ------------------------------------------------------------------ haptics */
  function hapticsAllowed() { try { return typeof hapticsOn !== 'function' || hapticsOn(); } catch (e) { return true; } }
  function haptic(kind) {
    if (!Haptics || !hapticsAllowed()) return;
    try {
      if (kind === 'putt') Haptics.impact({ style: 'LIGHT' });
      else if (kind === 'cup') Haptics.impact({ style: 'HEAVY' });
      else if (kind === 'done') Haptics.notification({ type: 'SUCCESS' });
      else if (kind === 'wall') Haptics.impact({ style: 'LIGHT' });
      else if (kind === 'water') Haptics.notification({ type: 'WARNING' });
    } catch (e) {}
  }
  function patternKind(p) {
    if (p === 6) return 'wall';
    if (Array.isArray(p) && p[0] === 12) return 'cup';
    if (Array.isArray(p) && p[0] === 30) return 'water';
    return 'putt';
  }

  /* ------------------------------------------------------------------ the Putt Putt host */
  // puttHost() is the golf page's global. Wrapping it changes what Putt Putt is handed, in the app only.
  function wrapHost() {
    if (typeof window.puttHost !== 'function' || window.puttHost._app) return;
    var orig = window.puttHost;
    var wrapped = function () {
      var h = orig.apply(this, arguments);
      h.haptic = haptic;
      h.buzz = function (p) { haptic(patternKind(p)); };
      var track = h.track;
      h.track = function (ev, props) { if (ev === 'putt_tour_done' || ev === 'putt_daily_done') haptic('done'); try { track && track(ev, props); } catch (e) {} };
      if (h.buyLives) h.buyLives = function (which) { return appBuy('lives', which); };
      return h;
    };
    wrapped._app = true;
    window.puttHost = wrapped;
  }
  // The shop's own checkouts (coins, tokens, the pass): never Stripe in the app, always appBuy.
  function wrapCheckouts() {
    if (window.beginCheckout && window.beginCheckout._app) return;
    var kindOf = function (id) { id = String(id); return id === 'tourpass' ? 'pass' : /^tok/.test(id) ? 'tokens' : 'coins'; };
    window.beginCheckout = function (id) { appBuy(kindOf(id), id); };
    window.beginCheckout._app = true;
    window.beginBucketPurchase = function (id) { appBuy('coins', id); };
    window.beginPassPurchase = function () { appBuy('pass', 'tourpass'); };
    window.beginTokenPurchase = function (id) { appBuy('tokens', id); };
    if (typeof window.puttBuyLives === 'function') window.puttBuyLives = function (which) { return appBuy('lives', which); };
  }

  /* ------------------------------------------------------------------ sign in with Google and Apple */
  // The page's Google sign in is a web redirect that cannot come back into the app. So in the app both
  // run natively (@capgo/capacitor-social-login) and hand the ID token to Supabase, which signs in the
  // very same account the site uses (signInWithIdToken). The page's own sbApply then does everything a
  // sign in does: the username picker for a new account, the cloud pull, the Putt Putt sync.
  // The nonce: Google and Apple get its SHA-256, Supabase gets it raw and checks the one against the other.
  var SocialLogin = plugin('SocialLogin');
  var socialReady = false;
  function randomNonce() { var a = new Uint8Array(32); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function sha256hex(s) {
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    });
  }
  function socialStart() {
    if (!native || !SocialLogin || (!CFG.GOOGLE_IOS_CLIENT_ID && !CFG.APPLE_SIGNIN)) return;
    var opts = {};
    if (CFG.GOOGLE_IOS_CLIENT_ID) opts.google = { iOSClientId: CFG.GOOGLE_IOS_CLIENT_ID, mode: 'online' };
    if (CFG.APPLE_SIGNIN) opts.apple = {};
    quiet(function () {
      return SocialLogin.initialize(opts).then(function () {
        socialReady = true;
        if (CFG.GOOGLE_IOS_CLIENT_ID) document.documentElement.classList.add('app-google');
      });
    });
  }
  function userCancelled(e) { var m = String((e && (e.message || e.code)) || ''); return /cancel/i.test(m) || m === '1001' || m === '-5'; }
  // One native sign in. Resolves quietly when the player backs out of the sheet.
  function nativeSignIn(provider) {
    if (!socialReady) return Promise.reject(new Error('Sign in is not ready yet. Try again in a moment.'));
    if (typeof sb === 'undefined' || !sb) return Promise.reject(new Error('Sign-in didn\'t load. Check your signal and try again.'));
    var raw = randomNonce();
    return sha256hex(raw).then(function (hashed) {
      var options = provider === 'google' ? { scopes: ['email', 'profile'], nonce: hashed } : { scopes: ['email', 'name'], nonce: hashed };
      return SocialLogin.login({ provider: provider, options: options });
    }).then(function (res) {
      var token = res && res.result && res.result.idToken;
      if (!token) throw new Error((provider === 'google' ? 'Google' : 'Apple') + ' sign-in didn\'t finish. Try again.');
      try { localStorage.setItem('rtt_oauth_pending', '1'); } catch (e) {}
      return sb.auth.signInWithIdToken({ provider: provider, token: token, nonce: raw });
    }).then(function (r) {
      if (!r) return;
      if (r.error) { try { localStorage.removeItem('rtt_oauth_pending'); } catch (e) {} throw new Error(r.error.message || 'Sign-in failed.'); }
      if (typeof sbApply === 'function') return sbApply(r.data && r.data.session);
    }, function (e) {
      if (userCancelled(e)) return;   // backed out: nothing to say
      throw e;
    });
  }
  // The page's Google button calls sbSignInGoogle() inside its own busy and error handling.
  function wrapGoogle() {
    if (!CFG.GOOGLE_IOS_CLIENT_ID || (window.sbSignInGoogle && window.sbSignInGoogle._app)) return;
    window.sbSignInGoogle = function () { return nativeSignIn('google'); };
    window.sbSignInGoogle._app = true;
  }
  // Sign in with Apple goes above Google in the sign in sheet, with the same busy and error handling.
  var APPLE_MARK = '<svg viewBox="0 0 17 20" aria-hidden="true"><path d="M14.1 10.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9 0 0-2.7-1-2.7-4.1zM11.5 3c.7-.9 1.2-2 1-3.2-1 0-2.3.7-3 1.6-.7.8-1.3 2-1.1 3.1 1.2.1 2.3-.6 3.1-1.5z"/></svg>';
  function addApple() {
    if (!CFG.APPLE_SIGNIN || !socialReady) return;
    var g = document.querySelector('#au-google');
    if (!g || g.parentNode.querySelector('.app-apple')) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'btn app-apple';
    b.innerHTML = APPLE_MARK + '<span>Continue with Apple</span>';
    b.onclick = function () {
      try {
        if (S.acctBusy) return;
        if (S.acctMode === 'signup' && typeof ageGateOk === 'function') {
          var ag = ageGateOk(document); if (!ag.ok) { S.acctErr = ag.msg; render(); return; }
        }
        if (typeof setRemember === 'function') setRemember(true);
        S.acctErr = ''; S.acctBusy = true; render();
      } catch (e) {}
      nativeSignIn('apple').then(function () {
        S.acctBusy = false;
        if (typeof sbSignedIn === 'function' && sbSignedIn() && sbUsername) S.overlay = 'record';
        render();
      }, function (e) { S.acctBusy = false; S.acctErr = (e && e.message) || 'Apple sign-in failed.'; render(); });
    };
    g.parentNode.insertBefore(b, g);
  }

  /* ------------------------------------------------------------------ account deletion */
  // The golf page has sign up, so the app must let a player delete the account. The site's own
  // rtg_delete_my_account() (supabase/65_delete_account.sql) does the work.
  function addDelete() {
    var out = document.querySelector('#rec-signout, #au-out');
    if (!out || document.querySelector('.app-acct')) return;
    // Their own full-width row. Inside the sign out row (a flex row on the profile) they were squeezed,
    // and Delete account ran off the edge, where Apple's reviewers must be able to find it.
    // climb out of every side by side row around the sign out button, then go below the last one
    var isRow = function (el) { try { var c = getComputedStyle(el); return /flex|grid/.test(c.display) && !/column/.test(c.flexDirection); } catch (e) { return false; } };
    var at = out;
    while (at.parentNode && at.parentNode !== document.body && isRow(at.parentNode)) at = at.parentNode;
    var wrap = document.createElement('div'); wrap.className = 'app-acct';
    var b = document.createElement('button');
    b.type = 'button'; b.textContent = 'Delete account';
    b.onclick = function () {
      if (!window.confirm('Delete your account? This removes your sign-in, name and progress in every RunThe.GG game. It cannot be undone.')) return;
      b.disabled = true; b.textContent = 'Deleting…';
      Promise.resolve(sb.rpc('rtg_delete_my_account')).then(function (r) {
        var d = r && r.data;
        if (r && !r.error && d && d.ok) {
          return Promise.resolve(sbSignOut()).then(function () { try { S.overlay = null; render(); } catch (e) {} window.alert('Your account is deleted.'); });
        }
        b.disabled = false; b.textContent = 'Delete account';
        window.alert(d && d.reason === 'active_subscription'
          ? 'This account has an active subscription. Cancel it first, then delete the account.'
          : 'We could not delete the account right now. Try again in a bit.');
      }, function () { b.disabled = false; b.textContent = 'Delete account'; window.alert('We could not delete the account right now. Try again in a bit.'); });
    };
    var r = document.createElement('button');
    r.type = 'button'; r.className = 'btn ghost app-del app-restore'; r.textContent = 'Restore purchases';
    r.onclick = function () { restore(r); };
    b.className = 'btn ghost app-del';
    wrap.appendChild(r); wrap.appendChild(b);
    at.parentNode.insertBefore(wrap, at.nextSibling);
  }

  /* ------------------------------------------------------------------ links to the rest of the site */
  // The bundle holds only golf/. A site link outside it (privacy, terms, contact, password reset,
  // another game) goes to runthe.gg instead, which Capacitor opens in Safari.
  var SITE = 'https://runthe.gg';
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href^="/"]') : null;
    if (!a) return;
    var href = a.getAttribute('href');
    if (href === '/' || href.indexOf('/golf/') === 0) return;
    a.setAttribute('href', SITE + href);
    a.removeAttribute('target');
  }, true);

  /* ------------------------------------------------------------------ offline */
  var note = document.createElement('div');
  note.id = 'app-offline'; note.hidden = true; note.setAttribute('role', 'status');
  note.textContent = "You're offline. You can keep playing. Your progress saves when you're back.";
  function online() { note.hidden = navigator.onLine !== false; }

  /* ------------------------------------------------------------------ back in the app */
  // Bought something on the website, or back after a while? The wallet, the pass and the lives refresh.
  function refreshAccount() {
    try { if (typeof sbSignedIn === 'function' && sbSignedIn() && typeof sbApply === 'function' && sb) sb.auth.getSession().then(function (r) { return sbApply(r && r.data && r.data.session); }).catch(function () {}); } catch (e) {}
    try { if (window.RTT_PUTT && RTT_PUTT.livesRefresh) RTT_PUTT.livesRefresh(); } catch (e) {}
  }

  /* ------------------------------------------------------------------ Putt Putt first */
  // The owner's call (2026-12-21): Putt Putt Tour is the app's main game, the Pro Tour a feature
  // inside it. So the app opens on the Putt Putt hub; the Pro Tour tab and Home (the First Tee)
  // are one tap away. Only at launch, and only over the plain home: never over a sheet, a sign
  // in, a purchase return or a Putt Putt hole the page has reopened.
  function puttFirst() {
    try {
      if (typeof S === 'undefined' || typeof ftGo !== 'function') return;
      if (S.screen !== 'title' || S.overlay || document.querySelector('.pt-ov')) return;
      if (/[?&](purchase|putt)=/.test(location.search)) return;
      ftGo('putthub');
    } catch (e) {}
  }

  function start() {
    document.body.appendChild(note); online();
    puttFirst();
    window.addEventListener('online', online); window.addEventListener('offline', online);
    wrapHost(); wrapCheckouts(); wrapGoogle();
    new MutationObserver(function () { addDelete(); addApple(); wrapGoogle(); }).observe(document.body, { childList: true, subtree: true });
    if (native) {
      quiet(function () { return StatusBar.setStyle({ style: 'DARK' }); });
      quiet(function () { return App.addListener('resume', function () { refreshAccount(); iapFollowUser(); }); });
      quiet(function () { return SplashScreen.hide(); });
      socialStart();
      iapStart().then(function () {
        try { if (sb && sb.auth && sb.auth.onAuthStateChange) sb.auth.onAuthStateChange(function () { setTimeout(iapFollowUser, 0); }); } catch (e) {}
      });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
