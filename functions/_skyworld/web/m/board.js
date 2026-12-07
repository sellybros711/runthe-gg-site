/* The Board: the owner's one page for the whole company (admins only). One list, top to bottom (the owner's
 * pick, layout A, 2026-12-04), in the newspaper look (the owner's pick the same day): what needs you first, then live games, unreleased games with what is left to
 * launch, then website, business, and marketing and ads. One line a game or job; tap a line for its detail,
 * its PRs and its chat. Nothing is sent from here: you answer in the agent's own chat.
 *
 * The data is /skyworld/api/board (board.js on the server), read from each agent's status file in the vault.
 * Until an agent writes one, its line shows the newest entry of its log, with its date.
 * It opens first for an admin; "Map" goes to the world, and the Board button comes back to it. A tester who
 * is not an admin never sees the button, and the API answers them 404. */
(function(){
var CSS = '\
.sw-ideas{ z-index:10 !important; }\
.sw-board-btn{ pointer-events:auto; width:auto; margin:0; height:34px; padding:0 12px; border-radius:999px; border:0; background:var(--ink); color:#fff; font:inherit; font-size:13px; font-weight:800; cursor:pointer; white-space:nowrap; flex:none; }\
body.sw-in .sw-board-btn{ display:none; }\
.sw-board{ --ink:#1a1a1a; --mute:#5c5c5c; --line:#1a1a1a; --rule:#9b9b9b; position:fixed; inset:0; z-index:9; display:none; background:#fbf8f1; color:var(--ink); font-family:Inter,system-ui,-apple-system,sans-serif; overflow-y:auto; -webkit-overflow-scrolling:touch; touch-action:pan-y; overscroll-behavior:contain; }\
.sw-board.on{ display:block; }\
.sw-board .in{ max-width:1320px; margin:0 auto; padding:max(16px,env(safe-area-inset-top)) 16px 44px; }\
.sw-board .top{ display:flex; align-items:center; gap:8px; border-bottom:3px double var(--line); padding-bottom:8px; margin-bottom:6px; }\
.sw-board .mast{ flex:1; }\
.sw-board h1{ margin:0; font:800 34px/1 Fraunces,Georgia,serif; letter-spacing:-.01em; }\
.sw-board .kick{ font-size:11px; font-weight:600; text-transform:uppercase; letter-spacing:.14em; color:var(--mute); margin-top:6px; }\
.sw-board .tb{ width:auto; margin:0; height:32px; padding:0 11px; border-radius:0; border:1px solid var(--line); background:transparent; color:var(--ink); font:inherit; font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:.06em; cursor:pointer; }\
.sw-board .asof{ font-size:12.5px; color:var(--mute); margin-bottom:6px; }\
.sw-board .h{ font:800 19px/1.2 Fraunces,Georgia,serif; color:var(--ink); border-bottom:1px solid var(--line); padding-bottom:4px; margin:24px 0 2px; display:flex; align-items:center; gap:8px; }\
.sw-board .h .n{ font:700 11px Inter,system-ui,sans-serif; background:#b3261e; color:#fff; padding:1px 6px; }\
.sw-board .h .n.z{ background:#15803d; }\
.sw-board .need{ display:flex; gap:10px; align-items:flex-start; padding:11px 0; border-top:1px dotted var(--rule); }\
.sw-board .need:first-child, .sw-board .it:first-child{ border-top:0; }\
.sw-board .dot{ width:8px; height:8px; border-radius:0; transform:rotate(45deg); margin-top:6px; flex:none; }\
.sw-board .need .t{ flex:1; font-size:15px; line-height:1.4; white-space:pre-wrap; overflow-wrap:anywhere; }\
.sw-board .w{ font-size:12px; color:var(--mute); margin-top:2px; white-space:normal; }\
.sw-board .act{ width:auto; height:auto; line-height:1.3; margin:0; border:1px solid currentColor; border-radius:0; background:transparent; padding:6px 10px; font:inherit; font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:.05em; cursor:pointer; white-space:nowrap; text-decoration:none; display:inline-block; flex:none; }\
.sw-board .go{ color:#1d4ed8; } .sw-board .mg{ color:#15803d; } .sw-board .mg[disabled]{ opacity:.6; }\
.sw-board .it{ border-top:1px dotted var(--rule); }\
.sw-board .row{ all:unset; box-sizing:border-box; width:100%; display:flex; gap:10px; align-items:center; padding:11px 0; cursor:pointer; }\
.sw-board .row .nm{ font:600 15.5px/1.3 Fraunces,Georgia,serif; min-width:160px; }\
.sw-board .row .st{ flex:1; color:var(--mute); font-size:13.5px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }\
.sw-board .row .chev{ color:var(--mute); font-weight:700; transition:transform .15s; }\
.sw-board .it.open .chev{ transform:rotate(90deg); }\
.sw-board .stale .st{ opacity:.6; }\
.sw-board .pill{ font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:.06em; border-radius:0; padding:2px 6px; color:#fff; white-space:nowrap; flex:none; }\
.sw-board .bar{ height:6px; background:#e7e1d3; overflow:hidden; width:80px; flex:none; }\
.sw-board .bar i{ display:block; height:100%; background:var(--ink); }\
.sw-board .prog{ display:flex; gap:10px; align-items:center; flex:none; }\
.sw-board .cnt{ font-size:12px; color:var(--mute); white-space:nowrap; min-width:40px; }\
.sw-board .det{ display:none; padding:0 0 14px 18px; font-size:14px; line-height:1.5; }\
.sw-board .it.open .det{ display:block; }\
.sw-board .ag2{ border-left:2px solid var(--line); padding:2px 0 2px 12px; margin:6px 0 12px; }\
.sw-board .ag2 h4{ margin:0 0 4px; font:700 15px Fraunces,Georgia,serif; }\
.sw-board .k{ font-weight:700; }\
.sw-board .lst{ margin:4px 0 0; padding:0; list-style:none; }\
.sw-board .lst li{ padding:2px 0; }\
.sw-board .pr{ display:flex; gap:8px; align-items:center; padding:3px 0; }\
.sw-board .pr a{ color:#1d4ed8; font-weight:700; }\
.sw-board .links{ display:flex; gap:14px; flex-wrap:wrap; margin-top:8px; }\
.sw-board .lnk{ all:unset; cursor:pointer; color:#1d4ed8; font-weight:700; font-size:13px; text-decoration:underline; text-underline-offset:3px; }\
.sw-board .empty{ color:var(--mute); padding:12px 0; font-size:14px; font-style:italic; }\
@media (min-width:760px){ .sw-board .g3{ display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); column-gap:28px; } }\
@media (min-width:1000px){ .sw-board .g2{ display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); column-gap:32px; } }\
@media (min-width:760px){ .sw-board .g2 .row, .sw-board .g3 .row{ flex-wrap:wrap; row-gap:3px; align-items:center; } .sw-board .g2 .row .nm, .sw-board .g3 .row .nm{ min-width:auto; flex:1 0 auto; } .sw-board .g2 .row .prog, .sw-board .g3 .row .prog{ order:6; flex-basis:100%; padding-left:18px; } .sw-board .g2 .row .st, .sw-board .g3 .row .st{ flex-basis:100%; order:9; padding-left:18px; white-space:normal; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; } .sw-board .g2 .row .chev, .sw-board .g3 .row .chev{ order:5; } }\
@media (max-width:700px){ .sw-board h1{ font-size:30px; } .sw-board .row{ flex-wrap:wrap; row-gap:4px; } .sw-board .row .nm{ min-width:auto; flex:1 0 auto; } .sw-board .row .prog{ order:6; flex-basis:100%; padding-left:18px; } .sw-board .row .bar{ width:120px; } .sw-board .row .st{ flex-basis:100%; white-space:normal; order:9; padding-left:18px; display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; } .sw-board .row .chev{ order:5; } .sw-board .det{ padding-left:4px; } }';
var RED = '#d93a2b', BLUE = '#2563eb', GREEN = '#16a34a', GREY = '#b3b3b3';
var STATUS = { testers:['Testers', '#d99a16'], unlisted:['Unlisted', '#2a9fd6'], dev:['In development', '#7a5cff'], live:['Live', '#2fa84a'] };
var root = null, btn = null, data = null, open = {}, loading = false;
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]; }); }
function et(iso){ try { return new Date(iso).toLocaleString('en-US', { timeZone:'America/New_York', weekday:'short', hour:'numeric', minute:'2-digit' }) + ' ET'; } catch (e) { return '-'; } }
function day(d){ try { return new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month:'short', day:'numeric' }); } catch (e) { return d; } }
function age(a){ if (!a.asOf) return 'no status yet'; if (a.age >= 1) return a.age + 'd ago'; var h = Math.floor((Date.now() - Date.parse(a.asOf)) / 36e5); return h < 1 ? 'just now' : h + 'h ago'; }

// a line's colour: red when something waits on you or is stuck, blue when a PR is ready, grey when old, else green
function light(agents){ var any = function(f){ return agents.some(f); };
  if (any(function(a){ return a.needs.length || a.prs.some(function(r){ return r.checks === 'fail' || r.conflict; }); })) return RED;
  if (any(function(a){ return a.prs.some(function(r){ return r.ready; }); })) return BLUE;
  if (quiet(agents)) return GREY;
  return GREEN; }
function summary(agents){ var a = agents.filter(function(x){ return !x.stale && x.now; })[0] || agents.filter(function(x){ return x.now; })[0];
  if (!agents.length) return 'No agent on it yet.';
  var prs = [].concat.apply([], agents.map(function(x){ return x.prs; })), pr = prs.filter(function(r){ return r.ready; })[0] || prs.filter(function(r){ return r.checks === 'fail' || r.conflict; })[0];
  var prLine = pr ? '#' + pr.n + (pr.ready ? ' is ready to merge.' : pr.conflict ? ' has a conflict.' : ' has failing checks.') : '';
  if (!a) { var l = agents.filter(function(x){ return x.last; }).sort(function(x, y){ return x.last.date < y.last.date ? 1 : -1; })[0];
    if (l && agents.every(function(x){ return !x.asOf; })) return (prLine ? prLine + ' ' : '') + 'Last run ' + day(l.last.date) + ': ' + l.last.text;
    return (prLine ? prLine + ' ' : '') + (agents.every(function(x){ return !x.asOf; }) ? 'No status yet.' : 'No update in ' + Math.min.apply(null, agents.map(function(x){ return x.age; })) + ' days.'); }
  var w = agents.filter(function(x){ return x.needs.length; })[0];
  return (w ? 'Waiting on you. ' : '') + (prLine ? prLine + ' ' : '') + (a.stale ? 'No update in ' + a.age + ' days. ' : '') + a.now; }

// ---- the detail under a line: each agent's now, next, needs, blockers, launch steps, PRs and chat
function prHtml(r){ var c = r.ready ? ['ready to merge', GREEN] : r.checks === 'fail' ? ['checks failing', RED] : r.conflict ? ['merge conflict', RED] : r.checks === 'running' ? ['checks running', '#9a6a00'] : r.checks === 'pass' ? ['checks pass', GREEN] : ['no checks', GREY];
  return '<div class="pr"><a href="' + esc(r.url) + '" target="_blank" rel="noopener">#' + r.n + '</a><span style="flex:1">' + esc(r.title) + '</span><span class="w" style="color:' + c[1] + ';font-weight:800">' + c[0] + '</span></div>'; }
function agentHtml(a, many){
  var h = '<div class="ag2">' + (many ? '<h4>' + esc(a.name) + '</h4>' : '');
  if (!a.asOf) h += (a.last ? '<div><span class="k">Last run, ' + esc(day(a.last.date)) + ':</span> ' + esc(a.last.text) + '</div><div class="w">From its log. Its own status line starts with its next run.</div>'
    : '<div class="w">No status yet. It writes one at the end of its next run.</div>');
  else {
    h += '<div><span class="k">Now:</span> ' + esc(a.now || '-') + '</div>';
    if (a.next) h += '<div><span class="k">Next:</span> ' + esc(a.next) + '</div>';
    if (a.needs.length) h += '<div style="color:' + RED + '"><span class="k">Needs you:</span></div><ul class="lst">' + a.needs.map(function(t){ return '<li>· ' + esc(t) + '</li>'; }).join('') + '</ul>';
    if (a.blocked) h += '<div><span class="k">Blocked by:</span> ' + esc(a.blocked) + '</div>';
    if (a.launch && a.launch.length) h += '<div style="margin-top:4px"><span class="k">To launch:</span></div><ul class="lst">' + a.launch.map(function(s){ return '<li>' + (s.done ? '<span style="color:' + GREEN + '">✓</span> ' : '○ ') + esc(s.text) + '</li>'; }).join('') + '</ul>';
    h += '<div class="w">' + esc(a.name) + ' · updated ' + esc(age(a)) + '</div>';
  }
  if (a.prs.length) h += '<div style="margin-top:6px">' + a.prs.map(prHtml).join('') + '</div>';
  h += '<div class="links">' + (a.chat ? '<a class="lnk" href="' + esc(a.chat) + '" target="_blank" rel="noopener">Open its chat ›</a>' : '') +
    '<button class="lnk" data-map="' + esc(a.id) + '">See it on the map ›</button></div>';
  return h + '</div>'; }

function item(key, lightCol, nameHtml, middle, st, detail, stale){
  return '<div class="it' + (open[key] ? ' open' : '') + (stale ? ' stale' : '') + '" data-key="' + esc(key) + '"><button class="row"><span class="dot" style="background:' + lightCol + '"></span>' +
    '<span class="nm">' + nameHtml + '</span>' + (middle || '') + '<span class="st">' + esc(st) + '</span><span class="chev">›</span></button><div class="det">' + detail + '</div></div>'; }
function gameItem(g){ var L = g.launch, m = '';
  if (g.status !== 'live') { var s = STATUS[g.status] || STATUS.dev; m = '<span class="pill" style="background:' + s[1] + '">' + s[0] + '</span>' +
    (L && L.total ? '<span class="prog"><span class="bar"><i style="width:' + Math.round(100 * L.done / L.total) + '%"></i></span><span class="cnt">' + L.done + ' of ' + L.total + ' steps</span></span>' : ''); }
  var det = g.agents.length ? g.agents.map(function(a){ return agentHtml(a, g.agents.length > 1); }).join('') : '<div class="w" style="margin:8px 0">No agent works on this game yet.</div>';
  if (g.where) det += '<div class="links"><a class="lnk" href="' + esc(g.where) + '" target="_blank" rel="noopener">Open the game ›</a></div>';
  return item('g:' + g.id, light(g.agents), esc(g.name), m, summary(g.agents), det, g.agents.length && quiet(g.agents)); }
function quiet(agents){ return !agents.length || agents.every(function(a){ return a.stale && !(a.last && !a.asOf && a.lastAge < 7); }); }
function deskItem(a){ var extra = a.id === 'advisor' && window.SKY_IDEAS ? '<div class="links"><button class="lnk" data-ideas="1">This week\'s ideas ›</button></div>' : '';
  return item('a:' + a.id, light([a]), esc(a.name.replace(/ Agent$/, '')), '', summary([a]), agentHtml(a, false) + extra, quiet([a])); }

function needHtml(n, i){ var col = n.kind === 'merge' ? BLUE : RED, who = (n.where ? '<b>' + esc(n.where) + '</b> · ' : '<b>' + esc(n.agentName.replace(/ Agent$/, '')) + '</b> · ');
  var acts = (n.kind === 'merge' ? '<button class="act mg" data-merge="' + i + '">Merge</button>' : '') + (n.chat ? '<a class="act go" href="' + esc(n.chat) + '" target="_blank" rel="noopener">Open chat</a>' : '');
  return '<div class="need"><span class="dot" style="background:' + col + '"></span><div class="t">' + who + esc(n.text) +
    '<div class="w">' + esc(n.agentName) + (n.asOf ? ' · ' + esc(new Date(n.asOf).toLocaleDateString('en-US', { month:'short', day:'numeric' })) : '') + (n.stale ? ' · may be out of date' : '') + '</div></div>' + acts + '</div>'; }

function section(title, html, n){ return '<div class="h">' + title + (n != null ? ' <span class="n' + (n ? '' : ' z') + '">' + n + '</span>' : '') + '</div><div class="box">' + html + '</div>'; }
function render(){ var b = root.querySelector('.body'), sub = root.querySelector('.asof');
  if (!data){ b.innerHTML = '<div class="empty">Loading the Board.</div>'; return; }
  if (data.error){ b.innerHTML = '<div class="empty">The Board did not load. Try again in a minute.</div>'; return; }
  sub.textContent = 'As of ' + et(data.fetchedAt) + '. Each agent updates its line at the end of every run.';
  var none = '<div class="empty">Nothing here.</div>';
  b.innerHTML =
    section('Needs you', data.needs.length ? data.needs.map(needHtml).join('') : '<div class="empty">Nothing waits on you right now.</div>', data.needs.length) +
    '<div class="g2"><div>' + section('Live games', data.live.map(gameItem).join('') || none) + '</div><div>' +
    section('Unreleased games · what\'s left to launch', data.unreleased.map(gameItem).join('') || none) + '</div></div>' +
    '<div class="g3"><div>' + section('Website', data.website.map(deskItem).join('') || none) + '</div><div>' +
    section('Business', data.business.map(deskItem).join('') || none) + '</div><div>' +
    section('Marketing and ads', data.marketing.map(deskItem).join('') || none) + '</div></div>';
  [].forEach.call(b.querySelectorAll('.it > .row'), function(r){ r.onclick = function(){ var it = r.parentNode, k = it.dataset.key; open[k] = !open[k]; it.classList.toggle('open', open[k]); }; });
  [].forEach.call(b.querySelectorAll('[data-map]'), function(l){ l.onclick = function(){ close(); if (window.SKY_AGENTS) SKY_AGENTS.go(l.dataset.map); }; });
  [].forEach.call(b.querySelectorAll('[data-ideas]'), function(l){ l.onclick = function(){ SKY_IDEAS.open(); }; });
  [].forEach.call(b.querySelectorAll('[data-merge]'), function(m){ m.onclick = function(){ merge(data.needs[+m.dataset.merge], m); }; }); }

// ---- Merge, the same rules as the inbox's: confirm, then the server checks everything again
var WHY = { admins_only:'Only an admin can merge.', merge_off:'Merging is not connected yet: the merge token is missing.', changed:'Something was pushed since. Look again, then merge.',
  checks_running:'Its checks are still running.', checks_failing:'Its checks are failing.', not_clean:'GitHub says it does not merge cleanly right now.', not_open:'It is no longer open.', draft:'It is still a draft.', not_an_agents_pr:'That PR is not an agent\'s.' };
function merge(n, b){ var r = n.pr; if (!confirm('Merge #' + r.n + ' "' + r.title + '" into main? It goes live on runthe.gg.')) return;
  b.disabled = true; b.textContent = 'Merging';
  fetch('/skyworld/api/merge', { method:'POST', credentials:'same-origin', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ pr:r.n, sha:r.sha }) })
    .then(function(x){ return x.json(); }).then(function(j){
      if (j.ok){ b.textContent = 'Merged'; setTimeout(load, 1500); if (window.SKY_AGENTS) SKY_AGENTS.reload(); return; }
      b.disabled = false; b.textContent = 'Merge'; alert(WHY[j.why || j.error] || 'That did not merge. Try again.'); })
    .catch(function(){ b.disabled = false; b.textContent = 'Merge'; }); }

function load(){ if (loading) return; loading = true;
  return fetch('/skyworld/api/board', { credentials:'same-origin' }).then(function(r){ if (!r.ok) throw 0; return r.json(); })
    .then(function(d){ data = d; loading = false; if (root.classList.contains('on')) render(); setBadge(); })
    .catch(function(){ loading = false; data = data || { error:true }; if (root.classList.contains('on')) render(); }); }
function setBadge(){ var n = data && data.needs ? data.needs.length : 0; btn.innerHTML = 'Board' + (n ? ' <b style="background:#e5483a;border-radius:999px;padding:1px 7px;margin-left:4px;font-size:11px">' + n + '</b>' : ''); }
function show(){ root.classList.add('on'); root.scrollTop = 0; render(); load(); }
function close(){ root.classList.remove('on'); }

function mount(){ var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  // the newspaper type (the owner's pick, 2026-12-04): Fraunces headlines, Inter text. No referrer goes with it,
  // and if it does not load, Georgia and the system font stand in.
  var f = document.createElement('link'); f.rel = 'stylesheet'; f.referrerPolicy = 'no-referrer';
  f.href = 'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700;9..144,800&family=Inter:wght@400;600;700&display=swap'; document.head.appendChild(f);
  root = document.createElement('div'); root.className = 'sw-board'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Board');
  root.innerHTML = '<div class="in"><div class="top"><div class="mast"><h1>Board</h1><div class="kick">Run The Games · daily</div></div><button class="tb rf" aria-label="Refresh">Refresh</button><button class="tb mp">Map ›</button></div><div class="asof"></div><div class="body"></div></div>';
  document.body.appendChild(root);
  root.querySelector('.mp').onclick = close; root.querySelector('.rf').onclick = function(){ data = null; render(); load(); };
  // while the Board is up, the map behind it hears no keys (arrows would pan it); Escape goes to the map
  addEventListener('keydown', function(e){ if (!root.classList.contains('on')) return; if (document.querySelector('.sw-ideas.on')) return;
    e.stopImmediatePropagation(); if (e.key === 'Escape') close(); }, true);
  btn = document.createElement('button'); btn.className = 'sw-board-btn'; btn.textContent = 'Board'; btn.onclick = show;
  fetch('/skyworld/api/whoami', { credentials:'same-origin' }).then(function(r){ return r.ok ? r.json() : {}; }).then(function(j){
    if (j.role !== 'admin') return;   // the Board is the owner's: no button for a tester
    var top = document.querySelector('.sw-top'), brand = top && top.querySelector('.sw-brand'); if (top) top.insertBefore(btn, brand ? brand.nextSibling : top.firstChild);
    show();   // it opens first for an admin: the Board is the front page, the map is one tap away
    setInterval(function(){ if (!document.hidden && root.classList.contains('on')) load(); }, 180000); }).catch(function(){}); }
if (window.SKY) mount(); else window.addEventListener('sky-ready', mount, { once:true });
window.SKY_BOARD = { open:show, close:close };
})();
