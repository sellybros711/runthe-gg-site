/* THE APP SHELL for Run The Tour on iOS. Loaded last on the copied golf page (build-web.mjs), only
 * in the app. It changes nothing on the website.
 *
 *  - Opens on the Putt Putt hub: Putt Putt is the app's main game. The Pro Tour and the First Tee
 *    are in the bottom bar.
 *  - Every purchase goes through appBuy(kind, id): Apple in-app purchase through RevenueCat, credited
 *    to the same account by the server. No Stripe checkout ever runs in the app. Prices are Apple's.
 *  - Restore purchases sits next to Delete account.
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

  /* ------------------------------------------------------------------ account deletion */
  // The golf page has sign up, so the app must let a player delete the account. The site's own
  // rtg_delete_my_account() (supabase/65_delete_account.sql) does the work.
  function addDelete() {
    var out = document.querySelector('#rec-signout, #au-out');
    if (!out || out.parentNode.querySelector('.app-del')) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = (out.className || 'btn ghost') + ' app-del'; b.textContent = 'Delete account';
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
    out.parentNode.insertBefore(b, out.nextSibling);
    var r = document.createElement('button');
    r.type = 'button'; r.className = (out.className || 'btn ghost') + ' app-del app-restore'; r.textContent = 'Restore purchases';
    r.onclick = function () { restore(r); };
    out.parentNode.insertBefore(r, out.nextSibling);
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
    wrapHost(); wrapCheckouts();
    new MutationObserver(function () { addDelete(); }).observe(document.body, { childList: true, subtree: true });
    if (native) {
      quiet(function () { return StatusBar.setStyle({ style: 'DARK' }); });
      quiet(function () { return App.addListener('resume', function () { refreshAccount(); iapFollowUser(); }); });
      quiet(function () { return SplashScreen.hide(); });
      iapStart().then(function () {
        try { if (sb && sb.auth && sb.auth.onAuthStateChange) sb.auth.onAuthStateChange(function () { setTimeout(iapFollowUser, 0); }); } catch (e) {}
      });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
