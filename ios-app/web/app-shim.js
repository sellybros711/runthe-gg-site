/* THE APP SHELL for Putt Putt Tour on iOS. Loaded last on the copied golf page (build-web.mjs), only
 * in the app. It changes nothing on the website.
 *
 *  - Boots straight into Putt Putt, and Home inside Putt Putt comes back to Putt Putt.
 *  - Every purchase is a button that opens runthe.gg in Safari (openWebStore). No checkout runs here.
 *  - Purchase buttons show only on the US App Store storefront. Anything else, or a failed read, hides them.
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
  var Haptics = plugin('Haptics'), AppLauncher = plugin('AppLauncher'), Storefront = plugin('Storefront'),
      StatusBar = plugin('StatusBar'), SplashScreen = plugin('SplashScreen'), App = plugin('App');

  /* ------------------------------------------------------------------ the storefront gate */
  var storeOK = false;                                   // false until the storefront says US
  document.documentElement.classList.add('app-nostore');
  function setStore(ok) { storeOK = !!ok; document.documentElement.classList.toggle('app-nostore', !storeOK); }
  function readStorefront() {
    if (!native || !Storefront) return Promise.resolve(setStore(false));
    return Storefront.get().then(function (r) { setStore(r && r.countryCode === CFG.STORE_COUNTRY); },
      function () { setStore(false); });
  }

  /* ------------------------------------------------------------------ one way to a purchase */
  // Opens the matching runthe.gg page in Safari (UIApplication.open, not an in-app browser).
  function openWebStore(path) {
    if (!storeOK) return false;
    var url = String(CFG.WEB_BASE || 'https://runthe.gg') + (path || (CFG.STORE_PATHS || {}).other || '/');
    try { if (AppLauncher) { AppLauncher.openUrl({ url: url }); return true; } } catch (e) {}
    return false;
  }
  window.openWebStore = openWebStore;
  var SP = CFG.STORE_PATHS || {};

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
      h.goHome = function () { setTimeout(bootPutt, 0); };
      if (storeOK) {
        h.buyLives = function () { openWebStore(SP.lives); return Promise.resolve({ web: true }); };
        h.pass = function () { openWebStore(SP.pass); };
      } else {
        delete h.buyLives;                               // putt.js draws no lives buttons without it
        delete h.pass;                                   // nor a Tour Pass button
      }
      return h;
    };
    wrapped._app = true;
    window.puttHost = wrapped;
  }
  // The shop's own checkouts (coins, tokens, the pass, bundles): the website, or nothing.
  function wrapCheckouts() {
    var to = function (path) { return function () { if (storeOK) openWebStore(path); }; };
    if (typeof window.beginCheckout === 'function') window.beginCheckout = function (id) { if (storeOK) openWebStore(/pass/.test(String(id)) ? SP.pass : SP.coins); };
    if (typeof window.beginPassPurchase === 'function') window.beginPassPurchase = to(SP.pass);
    if (typeof window.beginBucketPurchase === 'function') window.beginBucketPurchase = to(SP.coins);
    if (typeof window.beginTokenPurchase === 'function') window.beginTokenPurchase = to(SP.other);
    if (typeof window.puttBuyLives === 'function') window.puttBuyLives = function () { openWebStore(SP.lives); return Promise.resolve({ web: true }); };
  }

  function bootPutt() {
    try { if (!document.querySelector('.pt-ov') && typeof openPutt === 'function') openPutt(); } catch (e) {}
  }
  // The app is Putt Putt only. Whenever the golf page falls back to its own home (Close, Home, the
  // end of sign in), Putt Putt opens again. The closet and the account sheet are left alone.
  // The golf page's own sheets the app keeps: sign in, the account, the rules pages. Its shop and
  // Tour Pass sheets go to the website (US) or nowhere. Its promos and every other sheet are closed.
  var KEEP = { account: 1, login: 1, record: 1, privacy: 1, terms: 1, about: 1, playercard: 1, coinlog: 1, leaderboard: 1, feedback: 1, purchased: 1 };
  var STORE = { shop: SP.coins, tourpass: SP.pass, passlevel: SP.pass, packwheel: SP.other };
  function keepInPutt() {
    try {
      if (typeof S === 'undefined') return;
      if (S.overlay && !KEEP[S.overlay]) {
        var to = STORE[S.overlay]; S.overlay = null; try { render(); } catch (e) {}
        if (to) openWebStore(to);
      }
      if (document.querySelector('.pt-ov')) return;
      if (S.overlay || S.screen !== 'title') return;
      bootPutt();
    } catch (e) {}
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
          return Promise.resolve(sbSignOut()).then(function () { try { S.overlay = null; render(); } catch (e) {} window.alert('Your account is deleted.'); setTimeout(bootPutt, 0); });
        }
        b.disabled = false; b.textContent = 'Delete account';
        window.alert(d && d.reason === 'active_subscription'
          ? 'This account has an active subscription. Cancel it first, then delete the account.'
          : 'We could not delete the account right now. Try again in a bit.');
      }, function () { b.disabled = false; b.textContent = 'Delete account'; window.alert('We could not delete the account right now. Try again in a bit.'); });
    };
    out.parentNode.insertBefore(b, out.nextSibling);
  }

  /* ------------------------------------------------------------------ offline */
  var note = document.createElement('div');
  note.id = 'app-offline'; note.hidden = true; note.setAttribute('role', 'status');
  note.textContent = "You're offline. You can keep playing. Your progress saves when you're back.";
  function online() { note.hidden = navigator.onLine !== false; }

  /* ------------------------------------------------------------------ back in the app */
  // Bought something on the website? Coming back refreshes the wallet, the pass and the lives.
  function refreshAccount() {
    try { if (typeof sbSignedIn === 'function' && sbSignedIn() && typeof sbApply === 'function' && sb) sb.auth.getSession().then(function (r) { return sbApply(r && r.data && r.data.session); }).catch(function () {}); } catch (e) {}
    try { if (window.RTT_PUTT && RTT_PUTT.livesRefresh) RTT_PUTT.livesRefresh(); } catch (e) {}
  }

  function start() {
    document.body.appendChild(note); online();
    window.addEventListener('online', online); window.addEventListener('offline', online);
    wrapHost(); wrapCheckouts();
    new MutationObserver(function () { addDelete(); keepInPutt(); }).observe(document.body, { childList: true, subtree: true });
    if (native) {
      quiet(function () { return StatusBar.setStyle({ style: 'DARK' }); });
      quiet(function () { return App.addListener('resume', function () { readStorefront().then(refreshAccount); }); });
    } else {
      window.RTG_APP._setStoreForTest = setStore;          // the browser smoke test only; never on a device
    }
    readStorefront().then(function () { wrapHost(); bootPutt(); setInterval(keepInPutt, 700);
      if (native) quiet(function () { return SplashScreen.hide(); }); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
