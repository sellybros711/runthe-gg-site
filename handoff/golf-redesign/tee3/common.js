/* Shared chrome for the concepts: written into the page so each concept file holds only its world. */
(function(){
  var PASS = '<svg width="18" height="18" viewBox="0 0 20 20"><path d="M3 5h14v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z" fill="#3a2a06"/><path d="M10 7l.9 1.9 2 .2-1.5 1.4.4 2-1.8-1-1.8 1 .4-2L7 9.1l2-.2z" fill="#f6e08a"/></svg>';
  var CHIP = '<button class="chip glass" aria-label="Daily hole done. 4-day streak, day 7 pays a Tour pack. 3 of 5 pins">' +
    '<span class="ok" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 14 14"><path d="M3 7.5l2.6 2.6L11 4.5" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
    '<span class="pips" aria-hidden="true"><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i><i></i><i></i>' +
    '<svg class="pack" viewBox="0 0 16 18"><rect x="1" y="2" width="14" height="15" rx="2" fill="#d7b263"/><rect x="1" y="2" width="14" height="4" rx="2" fill="#fff0b8"/><path d="M8 7l1.2 2.4 2.6.3-2 1.8.6 2.6L8 12.8 5.6 14l.6-2.6-2-1.8 2.6-.3z" fill="#7a5410"/></svg></span>' +
    '<b aria-hidden="true">4-day streak</b>' +
    '<span class="pins" aria-hidden="true"><svg width="12" height="14" viewBox="0 0 12 14"><path d="M2 13V1" stroke="#f5ead0" stroke-width="1.6"/><path d="M2.5 1.5l8 2.6-8 2.6z" fill="#ff5a5a"/></svg>3/5</span></button>';
  var GIFT = '<button class="gift glass" aria-label="Daily gift, ready"><svg viewBox="0 0 28 28"><rect x="4" y="11" width="20" height="14" rx="2" fill="#d83a3a"/><rect x="3" y="8" width="22" height="5" rx="1.5" fill="#ff5a5a"/><rect x="12.5" y="8" width="3" height="17" fill="#f6d36a"/><path d="M14 8c-2-5-8-5-7-1.5C7.6 8.4 11 8 14 8zM14 8c2-5 8-5 7-1.5C20.4 8.4 17 8 14 8z" fill="#f6d36a"/></svg><span class="dot"></span></button>';
  var top = '<header class="topbar">' +
    '<button class="iconbtn glass" aria-label="Menu"><svg width="20" height="20" viewBox="0 0 22 22" fill="none" stroke="#f6dc97" stroke-width="2.4" stroke-linecap="round"><path d="M4 6h14M4 11h14M4 16h14"/></svg></button>' +
    CHIP + '<div class="sp"></div>' + GIFT +
    '<button class="pill glass" aria-label="Coins 2,450"><svg class="coin" viewBox="0 0 28 28"><circle cx="14" cy="14" r="13" fill="#b8860b"/><circle cx="14" cy="13" r="12" fill="#f4cf4a"/><circle cx="14" cy="13" r="8.5" fill="none" stroke="#c99a1e" stroke-width="1.6"/><path d="M12 8.5v9M12 8.5l5 2.2-5 2.2" stroke="#8a5d07" stroke-width="1.8" fill="none" stroke-linejoin="round"/></svg><span>2,450</span></button>' +
    '<button class="pass" aria-label="Tour Pass, tier 20. Get it for $14.99"><span class="gold">' + PASS + 'Tour Pass <span class="tier">20</span></span><span class="price">$14.99</span></button>' +
    '</header><div class="phonechip">' + CHIP + '</div>';
  var bar = '<nav class="bbar" aria-label="Main">' +
    '<button class="on"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3l9 8h-3v9h-4v-6h-4v6H6v-9H3z"/></svg>Home</button>' +
    '<button><svg viewBox="0 0 24 24"><path d="M7 21V3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M8 3.5l11 4L8 11.5z" fill="currentColor"/></svg>Pro Tour</button>' +
    '<button><svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2" stroke="currentColor" stroke-width="2" fill="none"/></svg>Shop</button>' +
    '<button class="passbtn" aria-label="Tour Pass, tier 20, $14.99"><span class="disc"><span class="badge">20</span>' + PASS.replace('width="18" height="18"', '') + '</span><span class="cost">$14.99</span></button>' +
    '<button><svg viewBox="0 0 24 24" fill="currentColor"><path d="M10 22l1-9h2l1 9z"/><path d="M12 12L6 5l2-1zM12 12l7-5 1 2zM12 12l5 7-2 1zM12 12l-7 5-1-2z"/></svg>Putt Putt</button>' +
    '<button><svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 20h5v-8H3zM9.5 20h5V5h-5zM16 20h5v-11h-5z"/></svg>Leaders</button>' +
    '<button><svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="8" r="4.5"/><path d="M3.5 21a8.5 7 0 0 1 17 0z"/></svg>Me</button></nav>';
  document.body.insertAdjacentHTML('afterbegin', top);
  document.body.insertAdjacentHTML('beforeend', bar);
  // a grass sign: <span data-sign="l|r">Name</span> becomes the planted sign
  var TUFT = '<svg class="tuft" viewBox="0 0 15 6" shape-rendering="crispEdges" aria-hidden="true"><path fill="#3f7d27" d="M1 3h1v3H1zM4 1h1v5H4zM7 2h1v4H7zM10 0h1v6h-1zM13 2h1v4h-1z"/><path fill="#6fae3e" d="M2 2h1v4H2zM5 3h1v3H5zM8 1h1v5H8zM11 3h1v3h-1zM12 1h1v1h-1z"/><path fill="#2f6420" d="M0 5h15v1H0z"/></svg>';
  document.querySelectorAll('[data-sign]').forEach(function(el){
    var b = document.createElement('button'); b.className = 'gsign ' + el.dataset.sign + ' ' + (el.className || ''); b.setAttribute('aria-label', el.textContent);
    if (el.id) b.id = el.id;
    b.innerHTML = '<span class="shadow"></span><span class="post"></span><span class="arm"><span class="edge"><span class="face">' + el.textContent + '</span></span></span><span class="stem"></span>' + TUFT;
    el.replaceWith(b); });
  // name the pieces the layout check measures
  var n = 0; document.querySelectorAll('.topbar > :not(.sp), .phonechip .chip, .bbar, .gsign, .slots, .hook, .plinth').forEach(function(el){
    if (!el.dataset.check) el.dataset.check = (el.className.baseVal || el.className || el.tagName).toString().split(' ')[0] + (++n); });
})();
