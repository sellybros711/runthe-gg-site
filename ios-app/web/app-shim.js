/* THE APP SHELL for Run The Tour on iOS. Loaded last on the copied golf page (build-web.mjs), only
 * in the app. It changes nothing on the website.
 *
 *  - Opens on the First Tee, like the website: the Tour side and Putt Putt both play.
 *  - Every purchase goes through appBuy(kind, id). Apple in-app purchase replaces it (the next step);
 *    until then it only says purchases are on the way. No Stripe checkout ever runs in the app.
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
  // Apple in-app purchase lands here next. Until it does, nothing is charged and nothing opens.
  function say(msg) { try { if (typeof toast === 'function') return toast(msg); } catch (e) {} try { window.alert(msg); } catch (e) {} }
  function appBuy(kind, id) {
    say('Purchases are coming to the app soon.');
    return Promise.resolve({ app: true, kind: kind, id: id });
  }
  window.appBuy = appBuy;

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

  function start() {
    document.body.appendChild(note); online();
    window.addEventListener('online', online); window.addEventListener('offline', online);
    wrapHost(); wrapCheckouts();
    new MutationObserver(function () { addDelete(); }).observe(document.body, { childList: true, subtree: true });
    if (native) {
      quiet(function () { return StatusBar.setStyle({ style: 'DARK' }); });
      quiet(function () { return App.addListener('resume', refreshAccount); });
      quiet(function () { return SplashScreen.hide(); });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
