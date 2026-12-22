/* THE 3D STADIUM LOADS AFTER HOME (launch speed, 2026-12-21). live3d.js pulls in three.js,
   about 175 KB compressed, and Home never draws in 3D. On a throttled phone that was most of the
   wait before Home. So it loads once the page has loaded, and anything that draws in 3D asks
   first: FAW_3D.ready(cb) runs cb at once when the stadium is here (or could not come), else when
   it arrives. FAW_3D.pending() says it is still on its way. After LIMIT ms it gives up waiting and
   the caller draws the pixel stadium, as a browser without WebGL does. */
(function (root) {
  var LIMIT = 8000, p = null, done = false;
  function need() {
    if (!p) p = new Promise(function (ok) {
      var t = setTimeout(fin, LIMIT);
      function fin() { clearTimeout(t); done = true; ok(root.FAW_LIVE3D || null); }
      import('./live3d.js?v=14').then(fin, fin);
    });
    return p;
  }
  function pending() { return !root.FAW_LIVE3D && !done; }
  function ready(cb) { if (!pending()) { cb(); return; } need().then(function () { cb(); }); }
  root.FAW_3D = { need: need, pending: pending, ready: ready };
  if (root.document.readyState === 'complete') setTimeout(need, 0);
  else root.addEventListener('load', function () { setTimeout(need, 0); });
})(window);
