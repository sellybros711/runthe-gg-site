/* Run The Floor: the Career screens.
 *
 * The rules live in career.js and this file only draws them. It talks to the
 * page through window.RTF_PAGE, the same way modes-ui.js does, and its
 * stylesheet is injected from here for that file's reason: the markup and the
 * rules that dress it belong to one release.
 *
 * ONE SCREEN, THREE VIEWS. #s-car is the whole mode: the builder before a
 * career, the life while one is running, and the Hall of Fame card once it is
 * over. The front page's hero (#career in index.html) is painted from here
 * too, because only this file knows what a career is.
 *
 * THE CAREER IS ON THE ACCOUNT. It is one key, `rtf.life.v1`, and that key is
 * a slot on the shelf (hoops/cloud.js MODE_KEYS), written through
 * RTF_MODES_UI.write so a career started on a phone carries on on a laptop.
 * The browser copy is written first and synchronously, the way every other
 * save in this game is.
 */
(function(){
'use strict';

var E = window.RTF_ENGINE, C = window.RTF_CAREER;
var P = window.RTF_PAGE;
/* The Arena Arcade kit (career-kit.js) draws every surface here. It is a
   sibling script like this one, so a page that has this file has that one. */
var K = window.RTF_KIT;
if (!E || !C || !P || !K) return;

var KEY = 'rtf.life.v1';
var $ = function(id){ return document.getElementById(id); };
var esc = P.esc;
var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches;

// ─── storage ────────────────────────────────────────────────────────────────

/* { cur: the career in progress or null, hof: the finished ones, newest first }. */
function load(){
  try {
    var v = JSON.parse(localStorage.getItem(KEY) || 'null');
    /* Every career that comes off disk is migrated before anything reads it,
       and `last` (the finished career's Hall card) is kept: it used to be
       dropped here, which lost the board row a reload should still show. */
    if (v && typeof v === 'object') return backfill({ cur: v.cur ? C.migrate(v.cur) : null, hof: Array.isArray(v.hof) ? v.hof : [], last: v.last || null,
      vault: v.vault && typeof v.vault === 'object' ? v.vault : null, arc: Array.isArray(v.arc) ? v.arc : null,
      /* the retired man himself, kept behind his Hall card so the rest of his
         life can be lived (laterStart) and his life card read again */
      rest: v.rest ? C.migrate(v.rest) : null });
  } catch (e) {}
  return backfill({ cur: null, hof: [] });
}
/* THE VAULT (Phase E) rides in the same slot. `arc` is every finished career
   as a short entry, newest first, kept long after its full Hall card falls
   off the twenty on `hof`; `vault` is every ending, road, origin and
   challenge this account has found, with when. A slot written before either
   existed builds them from the Hall cards it has, once. */
var ARC_MAX = 200;
function backfill(st){
  if (!st.arc) st.arc = (st.hof || []).map(compact);
  if (!st.vault) { st.vault = {}; (st.hof || []).slice().reverse().forEach(function(c){ vaultAdd(st, c); }); }
  return st;
}
var S = null;
function store(){ if (!S) S = load(); return S; }
function save(){
  /* A season pays the moment it is filed, keyed on the career and the year,
     so this is asked on every save and pays each season once. */
  if (S && S.cur && window.RTF_EARN) { try { window.RTF_EARN.career(S.cur); } catch (e) {} }
  keep();
}
/* The write itself, here and on the account. `wait` hands back the account's
   answer to it, or null for a guest (modes-ui.js modePush). Delete career and
   New career call this directly: they need the answer, and with nobody left in
   `cur` there is no season to pay. */
function keep(wait){
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
  /* the player card republishes who he is when the career moves (debounced) */
  if (window.RTF_CARD && window.RTF_CARD.changed) { try { window.RTF_CARD.changed(); } catch (e) {} }
  var M = window.RTF_MODES_UI;
  return M && M.write ? M.write(KEY, wait) : null;
}
/* After a pull from the shelf, what is in memory was read from the old copy. */
function reload(){
  if (onScreen()) return;
  S = null;
  renderHero();
}
function onScreen(){ var el = $('s-car'); return !!(el && el.classList.contains('active')); }


/* What the Vault keeps of a career, and the father a son is built from. */
function cardId(c){ return String(c.id || (c.name + ':' + (c.at || c.from))); }
function compact(c){
  var T = c.totals || {}, e = c.ending || null;
  return { id: cardId(c), parent: c.parent || null, gen: c.gen || 1, name: c.name, num: c.num, pos: c.pos, from: c.from, to: c.to, age: c.age,
    verdict: c.verdict, score: c.score, hof: !!(e && HOF_IN[e.tier]),
    tier: e ? e.tierName : '', pts: T.pts || 0, seasons: T.seasons || 0, rings: T.rings || 0, star: T.star || 0, mvp: T.mvp || 0,
    teams: (c.teams || []).slice(0, 8), jersey: c.jersey || null, c1: c.c1, c2: c.c2, look: c.look || null, at: c.at || 0,
    diff: c.diff || null, ch: c.ch || null, sons: sonsIn(c), rib: c.ribbon ? c.ribbon.id : null };
}
/* Every Vault key a card earns: t tier, o outcome, s secret, r road, g origin,
   c a challenge met, b the ribbon the life ended with (C.ribbonOf). A card from before the ids were kept is read back
   through the names, which are the catalog's own. */
function inv(obj, pickName){ var o = {}; for (var k in obj) o[pickName ? pickName(obj[k]) : obj[k]] = k; return o; }
var HOF_IN = { hof_first: 1, hof_eventual: 1, hof_debate: 1, hof_committee: 1 };
var INV = null;
function invs(){
  if (!INV) INV = { t: inv(C.HOF_TIERS || {}), o: inv(C.OUTCOMES || {}), s: inv(C.SECRETS || {}),
    r: inv(C.ROUTES || {}, function(x){ return x[0]; }), g: inv(C.ORIGINS || {}, function(x){ return x.name; }) };
  return INV;
}
function vaultKeys(c){
  var out = [], ids = c.ids, e = c.ending, I = invs();
  if (ids) {
    if (ids.tier) out.push('t:' + ids.tier);
    (ids.outs || []).forEach(function(k){ out.push('o:' + k); });
    if (ids.secret) out.push('s:' + ids.secret);
    (ids.routes || []).forEach(function(k){ out.push('r:' + k); });
    if (ids.origin) out.push('g:' + ids.origin);
  } else if (e) {
    if (e.tier || I.t[e.tierName]) out.push('t:' + (e.tier || I.t[e.tierName]));
    (e.names || []).forEach(function(n){ if (I.o[n]) out.push('o:' + I.o[n]); });
    if (e.secretName && I.s[e.secretName]) out.push('s:' + I.s[e.secretName]);
    (e.routes || []).forEach(function(n){ if (I.r[n]) out.push('r:' + I.r[n]); });
    if (c.origin && I.g[c.origin]) out.push('g:' + I.g[c.origin]);
  }
  if (c.ch && c.ch.met) out.push('c:' + c.ch.id);
  if (c.ribbon && c.ribbon.id) out.push('b:' + c.ribbon.id);
  return out;
}
function vaultAdd(st, c){
  var fresh = [];
  vaultKeys(c).forEach(function(k){ if (!st.vault[k]) { st.vault[k] = c.at || 1; fresh.push(k); } });
  return fresh;
}

// ─── the stylesheet ─────────────────────────────────────────────────────────

var CSS = [
/* The screen is a kit root on the arena floor. It breaks out of the 660px
   wrap on a desktop, where the player card holds the left column and the
   decision the right. */
'#s-car{padding:2px 0 0;}',
'#s-car.k-root{color:var(--k-ink);}',
'@media (min-width:920px){.wrap:has(#s-car.active){max-width:1040px;}}',
'@media (min-width:1240px){.wrap:has(#s-car.active){max-width:1160px;}}',
'.cr-grid{display:block;}',
/* THE DESKTOP LAYOUT (920px and up). Three screens are two columns there and
   one column on a phone, from the same markup in the same order, so a phone
   is drawn exactly as before:
     the life view   the player card and meters on the left, held while the
                     right scrolls; the shades reveal, the stage, the card on
                     top and the tabs on the right.
     the builder     the player and his ratings on the left, held; the steps
                     and the start button on the right.
     the Hall card   the card itself, Share and New career on the left, held;
                     its back, the epilogue and the story on the right.
   check-career 7d asserts the columns sit side by side, nothing scrolls
   sideways and nothing is cut. */
'.cr-hgrid,.cr-bgrid{display:block;}',
'@media (min-width:920px){.cr-grid{display:grid;grid-template-columns:minmax(0,400px) minmax(0,1fr);grid-template-rows:auto 1fr;column-gap:20px;align-items:start;}',
'  .cr-grid > .cr-side{grid-column:1;grid-row:1 / span 2;position:sticky;top:64px;}',
'  .cr-grid > .cr-shades{grid-column:2;grid-row:1;}',
'  .cr-grid > .cr-main{grid-column:2;grid-row:2;min-width:0;}',
'  .cr-hgrid{display:grid;grid-template-columns:minmax(0,440px) minmax(0,1fr);gap:20px;align-items:start;}',
'  .cr-hgrid > .cr-hfront{position:sticky;top:64px;}',
'  .cr-hgrid > .cr-hback{min-width:0;}',
'  .cr-hgrid .cr-final{margin-top:var(--k-px);}',
'  .cr-hback > .k-panel:first-child,.cr-hback > section:first-child{margin-top:var(--k-px);}',
'  .cr-bgrid{display:grid;grid-template-columns:minmax(0,360px) minmax(0,1fr);gap:22px;align-items:start;}',
'  .cr-bgrid > .cr-preview{position:sticky;top:64px;}',
'  .cr-bgrid > .cr-bmain{min-width:0;}}',
'@media (min-width:1240px){.cr-grid{grid-template-columns:minmax(0,420px) minmax(0,1fr);column-gap:24px;}.cr-hgrid{grid-template-columns:minmax(0,460px) minmax(0,1fr);gap:24px;}}',
/* THE TOP BAR. The title, where you are in one line under it, and four square
   pixel buttons each wearing its word. */
'.cr-top{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:6px 10px;margin:2px 0 12px;}',
'.cr-topl{display:contents;}',
'.cr-top .cr-hud{grid-column:1/-1;grid-row:2;margin-top:0;}',
'.cr-top .k-h1{font-size:28px;line-height:1;margin:0;}',
'.cr-hud{display:flex;flex-wrap:wrap;gap:2px 8px;align-items:baseline;margin-top:5px;font:700 11.5px/1.25 var(--k-f-text);color:var(--k-ink-2);}',
'.cr-hud b{font:400 10px/1.3 var(--k-f-pixel);color:var(--k-accent);letter-spacing:.04em;text-transform:uppercase;}',
'.cr-topbtns{display:flex;gap:4px;flex-wrap:nowrap;justify-content:flex-end;flex:none;}',
'.cr-topbtns .k-btn{min-height:40px;padding:8px 10px;font-size:12px;}',
'.cr-sec{margin:0 0 14px;}',
'.cr-sec > .k-eyebrow{margin:0 0 8px;}',
/* the identity card */
'.cr-id{margin:0 var(--k-px) 14px;}',
'.cr-id .k-stage{height:240px;}',
'@media (max-width:519px){.cr-id .k-stage{height:216px;}.cr-id .k-id .k-hero{font-size:28px;}}',
'.cr-id .k-id{left:52%;}',
'.cr-id .k-id .k-hero{font-size:30px;line-height:.95;overflow-wrap:anywhere;}',
'.cr-id .k-id .k-tag{white-space:normal;line-height:1.5;text-align:left;}',
'.cr-id .cr-lines{display:grid;gap:3px;padding:10px var(--k-s-4) 0;background:var(--k-panel);}',
'.cr-id .cr-nick{margin:0 0 6px;font:400 10px/1.4 var(--k-f-pixel);color:var(--k-gold);letter-spacing:.04em;}',
'.cr-id .k-strip{gap:8px;border-top:0;}',
'.cr-id .cr-lines + .k-strip{padding-top:10px;}',
'.cr-id .k-stage + .cr-lines{border-top:3px solid var(--k-frame);}',
'.cr-id .k-strip .k-tag{white-space:normal;line-height:1.5;}',
'.cr-id .k-actor .rtf-baller{display:block;filter:drop-shadow(0 6px 0 rgba(5,7,13,.55));}',
'.cr-id .k-set img{display:block;}',
'.cr-id .k-ovr .k-num{font-size:30px;}',
'@media (max-width:380px){.cr-id .k-id .k-hero{font-size:26px;}}',
/* meters */
'.cr-meters{margin:0 var(--k-px) 14px;padding:6px 4px;}',
/* the site rounds every button; the kit draws pixel corners */
'#s-car button,#s-car input,#cr-sheet button{border-radius:0;}',
'.cr-meters.k-meters{grid-template-columns:repeat(4,minmax(0,1fr));}',
'.cr-meters .k-tip{width:200px;}',
'.cr-m-health{--k-pip:var(--k-good);}.cr-m-morale{--k-pip:var(--k-accent);}.cr-m-fame{--k-pip:var(--k-gold);}.cr-m-trust{--k-pip:var(--k-trust);}',
/* the three facts */
'.cr-facts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0 var(--k-px) 14px;}',
'.cr-fact{padding:10px;background:var(--k-panel);box-shadow:0 -2px 0 0 var(--k-frame),0 2px 0 0 var(--k-frame),-2px 0 0 0 var(--k-frame),2px 0 0 0 var(--k-frame);margin:2px;min-width:0;}',
'.cr-fact .k{display:block;font:800 10px var(--k-f-text);letter-spacing:.12em;text-transform:uppercase;color:var(--k-ink-3);}',
'.cr-fact b{display:block;font-family:var(--k-f-pixel);font-size:12px;line-height:1.2;margin:7px 0 5px;color:var(--k-ink);white-space:normal;}',
'.cr-fact small{display:block;font-size:11.5px;line-height:1.35;color:var(--k-ink-2);}',
/* the stage: what just happened, then what is next */
'.cr-stage{margin:0 0 14px;}',
'.cr-stage > *{margin-bottom:12px;}',
'.cr-beats{list-style:none;margin:0 var(--k-px) 12px;padding:4px 0;}',
'.cr-beats li{position:relative;padding:8px 10px 8px 28px;font-size:14.5px;line-height:1.45;color:var(--k-ink);border-top:1px dashed rgba(143,160,214,.18);}',
'.cr-beats li:first-child{border-top:0;}',
'.cr-beats li:before{content:"";position:absolute;left:8px;top:14px;width:8px;height:8px;background:var(--k-ink-3);}',
'.cr-beats li.good:before{background:var(--k-good);}',
'.cr-beats li.bad:before{background:var(--k-bad);}',
'.cr-beats li.gold{color:var(--k-gold);font-weight:700;}',
'.cr-beats li.gold:before{background:var(--k-gold);box-shadow:0 0 0 2px #2a2412;}',
'.cr-beats.k-in li{animation:k-in var(--k-m-move) var(--k-e-move) both;}',
'.cr-result .k-what{font-size:15px;line-height:1.5;}',
'.cr-result .cr-you{font:800 11px var(--k-f-text);letter-spacing:.12em;text-transform:uppercase;color:var(--k-ink-3);}',
'.cr-result.good{--cr-tone:var(--k-good);}.cr-result.bad{--cr-tone:var(--k-bad);}.cr-result.gold{--cr-tone:var(--k-gold);}',
'.cr-result{box-shadow:0 calc(var(--k-px)*-1) 0 0 var(--cr-tone,var(--k-frame)),0 var(--k-px) 0 0 var(--cr-tone,var(--k-frame)),calc(var(--k-px)*-1) 0 0 0 var(--cr-tone,var(--k-frame)),var(--k-px) 0 0 0 var(--cr-tone,var(--k-frame));}',
'.cr-result li span{min-width:0;}',
/* the rows a press moved, two to a line so a long receipt does not push the next card off the screen */
'.cr-result ul{grid-template-columns:repeat(2,minmax(0,1fr));column-gap:16px;}',
'.cr-result li{font-size:12.5px;}',
/* ═══ THE OUTCOME ═══ the sheet an answer is told on (openOut). Its colour is
   the result: green, red, gold, or a quiet blue. A big one is taller, louder
   and moves more than a small one. */
'.cr-outov{z-index:95;}',
'#s-car.cr-telling #cr-card{visibility:hidden;}#s-car.cr-telling #cr-card,#s-car.cr-telling #cr-card *{animation:none!important;}',
'.cr-out{--o:#3a4676;--oi:#fff;position:relative;z-index:4;padding:0;cursor:pointer;box-shadow:0 -6px 0 0 var(--o);display:flex;flex-direction:column;}',
'.cr-out.good{--o:#3ecf8e;--oi:#06170e;}.cr-out.bad{--o:#c43c3c;--oi:#fff;}.cr-out.gold{--o:#ffc94a;--oi:#1f1300;}.cr-out.mixed{--o:#7fb2ff;--oi:#06122a;}',
'@media (min-width:640px){.cr-out{box-shadow:0 -3px 0 0 var(--o),0 3px 0 0 var(--o),-3px 0 0 0 var(--o),3px 0 0 0 var(--o),0 9px 0 0 var(--k-shade);}}',
'.cr-o-top{position:relative;overflow:hidden;flex:none;display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:12px 16px;background:var(--o);color:var(--oi);}',
'.cr-o-top > *{position:relative;}.cr-o-top > .k-ico{background:#05070d;padding:6px;box-sizing:content-box;}',
'.cr-o-top h3{margin:0;font:400 30px/1 var(--k-f-display);letter-spacing:.02em;text-transform:uppercase;color:inherit;}',
'.cr-out.big .cr-o-top{padding:22px 16px;}.cr-out.big .cr-o-top h3{font-size:50px;}',
'.cr-o-rays{display:none;}.cr-out.big .cr-o-rays{display:block;position:absolute;left:50%;top:50%;width:900px;height:900px;margin:-450px 0 0 -450px;opacity:.16;background:repeating-conic-gradient(#fff 0 9deg,transparent 9deg 18deg);}',
'.cr-out.big.bad .cr-o-rays{display:none;}',
'.cr-o-play{display:inline-flex;align-items:center;gap:8px;padding:6px 10px;background:#05070d;color:#fff;font:800 14px/1.2 var(--k-f-text);}',
'.cr-o-play.up{box-shadow:inset 3px 0 0 var(--k-good);}.cr-o-play.down{box-shadow:inset 3px 0 0 var(--k-bad);}',
'.cr-o-in{display:grid;gap:10px;padding:14px 16px 4px;}',
'.cr-o-you{margin:0;font:800 14px/1.35 var(--k-f-text);color:var(--k-ink);}.cr-o-you span{display:block;margin-bottom:2px;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--k-ink-3);}',
'.cr-o-t{margin:0;font:500 17px/1.45 var(--k-f-text);color:var(--k-ink);}',
'.cr-o-ls,.cr-o-rs{list-style:none;margin:0;padding:0;display:grid;gap:6px;}',
'.cr-o-ls li{display:flex;align-items:center;gap:10px;padding:8px 10px;background:rgba(143,160,214,.1);font:700 14px/1.35 var(--k-f-text);color:var(--k-ink);box-shadow:inset 3px 0 0 var(--k-ink-3);}',
'.cr-o-ls li.gold{box-shadow:inset 3px 0 0 var(--k-gold);}.cr-o-ls li.good{box-shadow:inset 3px 0 0 var(--k-good);}.cr-o-ls li.bad{box-shadow:inset 3px 0 0 var(--k-bad);}',
'.cr-o-r{display:grid;grid-template-columns:auto minmax(0,1fr) auto minmax(52px,auto);align-items:center;gap:6px 10px;padding:8px 10px;background:#0a0d18;}',
'.cr-o-r .l{font:700 14px/1.25 var(--k-f-text);color:var(--k-ink-2);overflow:hidden;text-overflow:ellipsis;}',
'.cr-o-r .v{display:inline-flex;align-items:baseline;gap:7px;font:400 22px/1 var(--k-f-display);color:#fff;white-space:nowrap;}',
'.cr-o-r .v i{font-style:normal;font-size:17px;color:var(--k-ink-3);}.cr-o-r .v em{font:800 13px/1 var(--k-f-text);font-style:normal;color:var(--k-ink-3);}',
'.cr-o-r .d{justify-self:end;padding:5px 6px;font:400 11px/1 var(--k-f-pixel);white-space:nowrap;}',
'.cr-o-r.up .d{color:#06170e;background:#3ecf8e;}.cr-o-r.down .d{color:#fff;background:#c43c3c;}',
'.cr-o-r .g{grid-column:1/-1;position:relative;height:6px;background:#1b2340;}',
'.cr-o-r .g i{position:absolute;left:0;top:0;bottom:0;background:#8fa0d6;}.cr-o-r.up .g .m{background:#3ecf8e;}.cr-o-r.down .g .m{background:#c43c3c;}',
/* what else it moved: no meter on the page, slower to move, so quieter than a row */
'.cr-o-al{display:grid;gap:5px;}.cr-o-al p{margin:0;font:800 11px/1.2 var(--k-f-text);letter-spacing:.12em;text-transform:uppercase;color:var(--k-ink-3);}',
'.cr-also{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:5px 14px;}',
'.cr-also li{display:inline-flex;align-items:center;gap:6px;font:600 13px/1.3 var(--k-f-text);color:var(--k-ink-3);white-space:nowrap;}',
'.cr-also i,.cr-also em{font-style:normal;color:var(--k-ink-2);}.cr-also b{font:800 13px/1.3 var(--k-f-text);}.cr-also b.up{color:var(--k-good);}.cr-also b.down{color:var(--k-bad);}',
'#s-car .cr-result .cr-also{display:flex;gap:4px 14px;margin-top:6px;padding-top:6px;border-top:1px dashed rgba(143,160,214,.18);}#s-car .cr-result .cr-also li{display:inline-flex;padding:0;border:0;font-size:12px;background:none;box-shadow:none;}#s-car .cr-result .cr-also b{font:800 12px/1.3 var(--k-f-text);}',
/* the night a game was: the round and the game */
'.cr-o-when{flex:1 0 100%;margin-top:-4px;font:800 13px/1.25 var(--k-f-text);}.cr-res-n{font:700 12px/1.3 var(--k-f-text);color:var(--k-ink-2);}',
'.cr-o-more{margin:0;font:600 12px/1.3 var(--k-f-text);color:var(--k-ink-3);}',
'.cr-o-ft{position:sticky;bottom:0;z-index:4;padding:12px 16px calc(14px + env(safe-area-inset-bottom));background:var(--k-panel);}',
'.cr-o-ft .k-btn{flex-direction:column;gap:4px;}.cr-o-ft small{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:700 12px/1.2 var(--k-f-text);letter-spacing:.02em;text-transform:none;text-shadow:none;}',
/* for as long as a fresh card is armed: the second tap of a double tap */
'.cr-o-arm{position:absolute;inset:0;z-index:3;}.cr-o-arm[hidden]{display:none;}',
'.cr-out.play .cr-o-top h3{animation:cr-o-in 300ms var(--k-e-move) both;}.cr-out.play.big .cr-o-top h3{animation:cr-o-slam 420ms var(--k-e-move) 60ms both;}',
'.cr-out.play.big .cr-o-rays{animation:cr-o-turn 24s linear infinite;}.cr-out.play.big.bad .cr-o-top{animation:cr-o-shake 380ms linear 200ms both;}',
'.cr-out.play .cr-o-play,.cr-out.play .cr-o-r .d{animation:k-md-in 260ms var(--k-e-move) both;animation-delay:calc(220ms + var(--i,0)*70ms);}',
'.cr-out.play .cr-o-r .g .m{animation:cr-o-grow 380ms var(--k-e-move) both;animation-delay:calc(160ms + var(--i,0)*70ms);transform-origin:0 50%;}.cr-out.play .cr-o-r.down .g .m{animation-name:cr-o-drop;}',
'@keyframes cr-o-in{from{opacity:0;translate:-10px 0;}}@keyframes cr-o-slam{0%{opacity:0;scale:1.9;}60%{opacity:1;scale:.95;}100%{scale:1;}}',
'@keyframes cr-o-turn{to{rotate:360deg;}}@keyframes cr-o-shake{0%,100%{translate:0 0;}20%{translate:-7px 0;}40%{translate:6px 0;}60%{translate:-4px 0;}80%{translate:2px 0;}}',
'@keyframes cr-o-grow{from{scale:0 1;}}@keyframes cr-o-drop{0%{background:#8fa0d6;}40%{background:#ff6a5e;}100%{background:#c43c3c;}}',
/* the same word and rows on the receipt that stays */
'.cr-result.mixed{--cr-tone:#7fb2ff;}',
'.cr-res-h{display:flex;align-items:center;gap:6px 10px;flex-wrap:wrap;}',
'.cr-res-w{display:inline-flex;align-items:center;gap:7px;padding:5px 8px;font:400 17px/1 var(--k-f-display);letter-spacing:.02em;text-transform:uppercase;color:#fff;background:#3a4676;}',
'.cr-result.good .cr-res-w{color:#06170e;background:#3ecf8e;}.cr-result.bad .cr-res-w{background:#c43c3c;}.cr-result.gold .cr-res-w{color:#1f1300;background:#ffc94a;}.cr-result.mixed .cr-res-w{color:#06122a;background:#7fb2ff;}',
'.cr-result .cr-rows{grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 16px;}',
'.cr-result .cr-rows li{grid-template-columns:auto minmax(0,1fr) auto auto;}.cr-result .cr-rows li span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
'.cr-result .cr-rows i{font-style:normal;color:var(--k-ink-2);white-space:nowrap;}',
'@media (max-width:719px){.cr-result .cr-rows{grid-template-columns:minmax(0,1fr);gap:0;}.cr-result .cr-rows li{padding:4px 0;}}',
/* the contest table: one row an entrant, names give way before scores do */
'.cr-ct{display:grid;gap:2px;font-size:12.5px;}',
'.cr-ct-r{display:grid;grid-template-columns:minmax(0,1fr) 3.4em 3.4em;gap:8px;align-items:center;padding:5px 8px;background:rgba(143,160,214,.07);color:var(--k-ink-2);}',
'.cr-ct-r span:first-child{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
'.cr-ct-r span+span{text-align:right;font-variant-numeric:tabular-nums;}',
'.cr-ct-r b{display:inline-block;min-width:1.4em;font-family:var(--k-f-pixel);font-size:10px;color:var(--k-ink-3);}',
'.cr-ct-r i{font-style:normal;color:var(--k-ink-3);}',
'.cr-ct-h{background:none;padding-top:0;padding-bottom:2px;font:800 10px var(--k-f-text);letter-spacing:.12em;text-transform:uppercase;color:var(--k-ink-3);}',
'.cr-ct-r.you{color:var(--k-ink);font-weight:700;box-shadow:inset 3px 0 0 var(--k-accent);}',
'.cr-ct-r.win b,.cr-ct-r.win span+span+span{color:var(--k-gold);}',
/* THE CALL. A decision is the one thing on this screen the game waits on, so
   it does not wear the feed's panel. It is a lit card of its own: an orange
   frame and glow, a band naming where you are (the locker room, your bank
   app) and when, a title in the display face, and each answer a raised tile
   with a numbered key, a line saying what the choice is really about, and an
   arrow. A clutch card is the same card in gold. */
'.cr-card{--cr-edge:var(--k-accent);--cr-edge-ink:var(--k-accent-ink);position:relative;padding:0;overflow:hidden;',
'  background:radial-gradient(120% 70% at 50% 0%,rgba(255,122,26,.16),rgba(255,122,26,0) 60%),linear-gradient(180deg,#1c1424,#120f1d 55%,#0d0c17);',
'  box-shadow:0 0 0 2px var(--cr-edge),0 0 0 4px #05070d,0 0 28px rgba(255,122,26,.28),0 14px 30px rgba(3,5,10,.6);}',
'.cr-card.clutch{--cr-edge:var(--k-gold);--cr-edge-ink:#1a1303;background:radial-gradient(120% 70% at 50% 0%,rgba(255,206,64,.2),rgba(255,206,64,0) 60%),linear-gradient(180deg,#221c10,#141019 60%,#0d0c17);',
'  box-shadow:0 0 0 2px var(--cr-edge),0 0 0 4px #05070d,0 0 30px rgba(255,206,64,.3),0 14px 30px rgba(3,5,10,.6);}',
'.cr-grip{display:none;}',
'.cr-band{display:flex;align-items:center;gap:8px;padding:8px 14px;background:var(--cr-edge);color:var(--cr-edge-ink);',
'  font:400 10px/1.2 var(--k-f-pixel);letter-spacing:.06em;text-transform:uppercase;}',
'.cr-band .k-icon,.cr-band svg{flex:none;}',
'.cr-band .cr-scene{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
'.cr-band .cr-when{margin-left:auto;flex:none;font:800 10px var(--k-f-text);letter-spacing:.14em;opacity:.75;}',
'.cr-cbody{padding:14px 16px 16px;}',
'.cr-card .k-h1{font-size:30px;line-height:1.02;margin:0 0 8px;color:#fff;text-shadow:0 2px 0 #05070d;}',
'#cr-card-h:focus{outline:none;}',
'.cr-card .cr-cbody > p{margin:0 0 12px;color:#d9dcef;font-size:15px;line-height:1.5;}',
/* The narrator: one line in the game's own voice, above the title. */
'.cr-card .cr-cbody > p.cr-lead{margin:0 0 6px;color:#ffb36b;font-size:13px;line-height:1.4;font-style:italic;}',
'.cr-card .k-opts{gap:8px;counter-reset:none;}',
'.cr-choice{position:relative;min-height:58px;padding:11px 40px 11px 12px;align-items:center;background:linear-gradient(180deg,#232c4c,#1a2140);',
'  box-shadow:inset 0 0 0 2px #34416f,inset 0 -4px 0 rgba(0,0,0,.28);transition:box-shadow var(--k-m-snap),background var(--k-m-snap),transform var(--k-m-snap);}',
'.cr-choice .k-key{width:28px;height:28px;font-size:11px;margin:0;background:var(--cr-edge,var(--k-accent));color:var(--cr-edge-ink,var(--k-accent-ink));box-shadow:0 3px 0 #05070d;}',
'.cr-choice .cr-ol{font:700 16px/1.25 var(--k-f-text);color:#fff;}',
'.cr-choice small{font:600 12.5px/1.35 var(--k-f-text);color:#a9b2d6;margin-top:2px;}',
'.cr-choice::after{content:"";position:absolute;right:14px;top:50%;width:9px;height:9px;margin-top:-5px;border:solid var(--cr-edge,var(--k-accent));border-width:3px 3px 0 0;transform:rotate(45deg);opacity:.85;}',
'.cr-hasros{display:flex;gap:4px;align-items:stretch;}',
'.cr-hasros .cr-choice{flex:1 1 auto;min-width:0;padding-right:12px;}',
'.cr-hasros .cr-choice::after{display:none;}',
'.cr-ros{flex:0 0 62px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:6px 4px;border:0;background:linear-gradient(180deg,#232c4c,#1a2140);color:var(--k-ink-2);font:700 10px/1 var(--k-f-text);letter-spacing:.06em;text-transform:uppercase;cursor:pointer;}',
'.cr-ros:hover,.cr-ros:focus-visible{color:#fff;box-shadow:inset 0 0 0 2px var(--cr-edge,var(--k-accent));outline:none;}',
'.cr-rot-ros li{grid-template-columns:2.2em minmax(0,1fr) 2.4em 3.6em;}',
'.cr-ros-h{padding-left:12px;}',
'.cr-ros-deal{margin:-6px 0 10px;color:var(--k-ink-2);}',
'#cr-sheet .cr-rot-ros{max-height:52vh;overflow:auto;}',
'.cr-choice:hover,.cr-choice.is-hover,.cr-choice:focus-visible{background:linear-gradient(180deg,#2b3660,#202a4f);box-shadow:inset 0 0 0 2px var(--cr-edge,var(--k-accent)),inset 0 -4px 0 rgba(0,0,0,.28);outline:none;}',
'.cr-choice:active,.cr-choice.is-pressed{transform:translateY(2px);box-shadow:inset 0 0 0 2px var(--cr-edge,var(--k-accent));}',
/* The answers of a card that has just arrived fade up from .55 while they are
   armed (see arm()). Opacity only, so nothing moves under the thumb. */
'#s-car .cr-arming{opacity:.55;cursor:default;}',
'#s-car .cr-choice,#s-car #cr-next{transition:opacity .22s ease-out;}',
'@media (prefers-reduced-motion:reduce){#s-car .cr-choice,#s-car #cr-next{transition:none;}}',
'.cr-card .k-opts li{animation:cr-opt-in 260ms var(--k-e-move) both;}',
'.cr-card .k-opts li:nth-child(2){animation-delay:50ms;}.cr-card .k-opts li:nth-child(3){animation-delay:100ms;}.cr-card .k-opts li:nth-child(4){animation-delay:150ms;}.cr-card .k-opts li:nth-child(n+5){animation-delay:200ms;}',
'@keyframes cr-opt-in{from{opacity:0;transform:translateY(8px);}to{opacity:1;transform:none;}}',
/* THE DECISION TRAY. On a phone the card on top is docked to the bottom of the
   screen, always in the same place, with the feed behind it as context. It is
   the same element as the inline card, so every reader of #cr-card and
   .cr-choice is untouched. Capped at 45% of the screen, or it is a modal again,
   and it scrolls inside itself past that. The page is padded by the tray's own
   measured height (--cr-tray) so nothing in the column hides behind it. */
'@media (max-width:719px){',
'  #s-car .cr-card{position:fixed;left:0;right:0;bottom:0;z-index:20;margin:0;max-height:45vh;max-height:45dvh;overflow-y:auto;overscroll-behavior:contain;',
'    padding:0 0 env(safe-area-inset-bottom,0px);animation:none;',
'    box-shadow:0 -2px 0 0 var(--cr-edge),0 -4px 0 0 #05070d,0 -16px 34px rgba(255,122,26,.22),0 -24px 40px rgba(3,5,10,.7);}',
'  #s-car .cr-card.clutch{box-shadow:0 -2px 0 0 var(--cr-edge),0 -4px 0 0 #05070d,0 -16px 34px rgba(255,206,64,.25),0 -24px 40px rgba(3,5,10,.7);}',
'  #s-car .cr-grip{display:block;position:absolute;top:5px;left:50%;width:34px;height:4px;margin-left:-17px;background:var(--cr-edge-ink);opacity:.45;}',
'  #s-car .cr-band{padding:13px 14px 7px;}',
'  #s-car .cr-cbody{padding:11px 14px 12px;}',
'  #s-car .cr-card .k-h1{font-size:24px;margin-bottom:6px;}',
'  #s-car .cr-card .cr-cbody > p{margin:0 0 10px;font-size:14px;line-height:1.45;}',
'  #s-car .cr-card .cr-cbody > p.cr-lead{margin:0 0 4px;font-size:12.5px;line-height:1.35;}',
'  #s-car .cr-card .cr-cbody > p.cr-clamp{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;}',
'  #s-car .cr-card .k-opts{gap:7px;}',
'  #s-car .cr-card .cr-choice{min-height:52px;padding-top:9px;padding-bottom:9px;}',
'  #s-car .cr-card .cr-choice .cr-ol{font-size:15px;}',
/* the feed behind the tray dims as it reaches it, so the card reads as on top */
'  #s-car.cr-has-tray::before{content:"";position:fixed;left:0;right:0;bottom:var(--cr-tray,0px);height:84px;z-index:19;pointer-events:none;background:linear-gradient(180deg,rgba(5,7,13,0),rgba(5,7,13,.78));}',
'  #s-car .cr-tray-rise{animation:cr-tray-rise 200ms var(--k-e-move) both;}',
'  #s-car .cr-tray-swap > *{animation:cr-tray-swap 220ms ease-out both;}',
'  #s-car.cr-has-tray .cr-main{padding-bottom:calc(var(--cr-tray,0px) + 12px);}',
'  #s-car.screen.active{animation-name:cr-scrin;}',
'}',
'.cr-more{margin:-4px 0 10px;padding:4px 0;background:none;border:0;color:var(--k-accent);font:800 11px var(--k-f-text);letter-spacing:.12em;text-transform:uppercase;cursor:pointer;}',
'.cr-more[hidden]{display:none;}',
'@keyframes cr-tray-rise{from{transform:translateY(100%);}to{transform:none;}}',
'@keyframes cr-tray-swap{from{opacity:0;translate:0 10px;}to{opacity:1;translate:0 0;}}',
/* A NEW CARD SAYS SO (2026-11-30): its band lights up once as it lands, in the
   tray on a phone and in the column on a desktop, so a card that replaces
   another never reads as the same card */
'#s-car .cr-tray-swap > .cr-band,#s-car .cr-tray-rise > .cr-band,#s-car .cr-card.k-in > .cr-band{animation:cr-tray-swap 220ms ease-out both,cr-band-lit 600ms ease-out both;}',
'@keyframes cr-band-lit{0%{filter:brightness(1.9) saturate(1.3);}100%{filter:none;}}',
'@media (prefers-reduced-motion:reduce){#s-car .cr-tray-swap > .cr-band,#s-car .cr-tray-rise > .cr-band,#s-car .cr-card.k-in > .cr-band{animation:none;}}',
/* A position:fixed tray inside a transformed screen is positioned against the
   screen, not the window, so the career screen enters on opacity alone. */
'@keyframes cr-scrin{from{opacity:0;}to{opacity:1;}}',
'@media (prefers-reduced-motion:reduce){#s-car .cr-tray-rise,#s-car .cr-tray-swap > *,.cr-card .k-opts li{animation:none;}}',
'.cr-acts{display:flex;gap:4px;flex-wrap:wrap;margin:0;}',
'.cr-acts .k-btn{flex:1 1 0;min-width:120px;font-size:12.5px;padding:10px;}',
/* the action the thumb reaches: pinned to the bottom of the column */
'.cr-dock{position:sticky;bottom:0;z-index:5;padding:10px 0 calc(10px + env(safe-area-inset-bottom,0px));margin:0 -2px;',
'  background:linear-gradient(180deg,rgba(10,13,24,0),var(--k-floor) 34%);}',
'.cr-dock[hidden]{display:none;}',
'.cr-dock .k-btn{margin-bottom:6px;}',
/* draft night */
'.cr-draft{position:relative;overflow:hidden;padding:0;text-align:center;}',
'.cr-draft .cr-dset{position:absolute;inset:0;display:flex;justify-content:center;opacity:.55;}',
'.cr-draft .cr-dset img{height:100%;width:auto;}',
'.cr-draft .cr-din{position:relative;padding:22px 14px;background:linear-gradient(180deg,rgba(5,7,13,.35),rgba(5,7,13,.8));}',
'.cr-draft .tick{font-family:var(--k-f-pixel);font-size:10px;line-height:1.7;color:var(--k-ink-2);min-height:32px;text-transform:uppercase;}',
'.cr-draft .pk{font-family:var(--k-f-pixel);font-size:44px;line-height:1;margin:12px 0;color:var(--k-team-ink);text-shadow:4px 4px 0 var(--k-shade);}',
'.cr-draft .tm{font-family:var(--k-f-display);font-size:30px;text-transform:uppercase;line-height:1;}',
/* ratings, season, tabs */
'.cr-rt{display:grid;gap:7px;}',
'.cr-rt .k-row{grid-template-columns:100px minmax(0,1fr) 28px 34px;}',
'@media (min-width:560px) and (max-width:919px){.cr-rt.cr-two{grid-template-columns:1fr 1fr;column-gap:22px;}}',
'.cr-rt .k-row.is-key span:first-child:after{content:"";display:inline-block;width:5px;height:5px;margin-left:6px;vertical-align:2px;background:var(--k-good);}',
'.cr-tabs{margin:0 0 12px;}',
'.cr-tabs .k-tab{min-width:0;font-size:11px;letter-spacing:.08em;}',
/* ONE ROW OF TABS, each an icon over its word. Seven tabs were three rows of
   text on a phone; one row scrolls sideways and reads like a game menu. */
'.cr-tabsec{position:relative;}',
'.cr-tabsec.k-more-r::after{content:"";position:absolute;top:14px;right:14px;width:28px;height:52px;pointer-events:none;background:linear-gradient(90deg,rgba(17,22,40,0),var(--k-panel));}',
/* the rotation: one row a player, names give way before numbers do */
'.cr-rot{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:2px;}',
'.cr-rot li{display:grid;grid-template-columns:2em minmax(0,1fr) 2.4em 3.4em 2.8em 2.8em;gap:8px;align-items:center;padding:6px 8px;background:rgba(143,160,214,.07);font-size:13px;color:var(--k-ink-2);}',
'.cr-rot .who{min-width:0;display:grid;}',
'.cr-rot .who b,.cr-rot .who small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
'.cr-rot .who b{color:var(--k-ink);font-weight:600;}',
'.cr-rot .who small{color:var(--k-ink-3);font-size:11px;}',
'.cr-rot .v{text-align:right;font-variant-numeric:tabular-nums;}',
'.cr-rot .v.ovr{font-family:var(--k-f-pixel);font-size:11px;color:var(--k-ink);}',
'.cr-rot .n{font-family:var(--k-f-pixel);font-size:10px;color:var(--k-ink-3);}',
'.cr-rot li.you{box-shadow:inset 3px 0 0 var(--k-accent);background:rgba(255,140,40,.10);}',
'.cr-rot li.you .who b{font-weight:800;}',
'.cr-rot li.dnp{opacity:.6;}',
'.cr-rot li.cr-rot-h,.cr-rot li.cr-rot-sep{background:none;padding-top:8px;padding-bottom:2px;font:800 10px var(--k-f-text);letter-spacing:.12em;text-transform:uppercase;color:var(--k-ink-3);}',
'.cr-rot li.cr-rot-sep{display:block;}.cr-rot li.cr-rot-sep .v{display:none;}',
'.cr-rot-line{margin:10px 0 0;}',
/* six tabs are two rows of three on a phone */
'@media (max-width:519px){.cr-tabs.k-tabs:not(.k-itabs){display:grid;grid-template-columns:repeat(3,minmax(0,1fr));}}',
/* the people around you: a name, who they are, a meter that runs both ways */
'.cr-ppl{list-style:none;margin:0;padding:0;}',
'.cr-ppl li{display:grid;grid-template-columns:minmax(0,1fr) 96px;gap:4px 12px;padding:9px 0;border-top:1px solid rgba(143,160,214,.12);}',
'.cr-ppl li:first-child{border-top:0;}',
'.cr-ppl b{display:block;font-size:14px;color:var(--k-ink);}',
'.cr-ppl small{display:block;font-size:12px;color:var(--k-ink-3);}',
'.cr-ppl .note{grid-column:1/-1;font-size:12.5px;color:var(--k-ink-2);}',
'.cr-rel{position:relative;align-self:center;height:10px;background:var(--k-panel-2);box-shadow:0 0 0 2px var(--k-frame);}',
'.cr-rel i{position:absolute;top:0;bottom:0;}',
'.cr-rel i.up{left:50%;background:var(--k-good);}',
'.cr-rel i.dn{right:50%;background:var(--k-bad);}',
'.cr-rel:after{content:"";position:absolute;left:50%;top:-3px;bottom:-3px;width:2px;background:var(--k-ink-3);}',
/* legacy */
'.cr-leg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:0 0 12px;}',
'.cr-leg div{padding:10px 6px;text-align:center;background:var(--k-panel-2);}',
'.cr-leg b{display:block;font-family:var(--k-f-pixel);font-size:10px;line-height:1.5;color:var(--k-ink);overflow-wrap:anywhere;}',
'.cr-leg span{display:block;margin-top:5px;font:800 10px var(--k-f-text);letter-spacing:.1em;text-transform:uppercase;color:var(--k-ink-3);}',
'.cr-list{list-style:none;margin:0;padding:0;}',
'.cr-list li{font-size:13.5px;line-height:1.45;padding:6px 0;border-top:1px solid rgba(143,160,214,.12);color:var(--k-ink-2);}',
'.cr-list li:first-child{border-top:0;}',
'.cr-list li.met{color:var(--k-good);}',
'.cr-list li .yr{display:inline-block;min-width:44px;color:var(--k-ink-3);font-family:var(--k-f-pixel);font-size:10px;}',
/* the news */
'.cr-feed{list-style:none;margin:0;padding:0;max-height:460px;overflow:auto;}',
'.cr-feed li{padding:8px 0;border-top:1px solid rgba(143,160,214,.12);font-size:13.5px;line-height:1.45;color:var(--k-ink);}',
'.cr-feed li:first-child{border-top:0;}',
'.cr-feed .src{display:block;font:800 10px var(--k-f-text);letter-spacing:.12em;text-transform:uppercase;color:var(--k-ink-3);margin-bottom:2px;}',
'.cr-feed li.debate{color:var(--k-ink-2);font-style:italic;}',
'.cr-st2{display:grid;grid-template-columns:1fr 1fr;gap:12px;}',
'.cr-st-h{font:800 10px var(--k-f-text);letter-spacing:.12em;text-transform:uppercase;color:var(--k-ink-3);}',
'.cr-st{list-style:none;margin:4px 0 0;padding:0;font-size:12.5px;}',
'.cr-st li{display:flex;justify-content:space-between;gap:6px;padding:2px 0;color:var(--k-ink-2);border-top:1px solid rgba(143,160,214,.08);}',
'.cr-st li:nth-child(6),.cr-st li:nth-child(10){border-top-color:rgba(143,160,214,.35);}',
'.cr-st li span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
'.cr-st .v{font-variant-numeric:tabular-nums;}',
'.cr-st li.you,.cr-tx li.you{color:var(--k-ink);font-weight:700;}',
'.cr-tx{max-height:340px;}',
'.cr-picks{line-height:1.6;}',
'.cr-picks .owe{color:var(--k-ink-3);}',
'.cr-race{width:100%;margin:0 0 12px;}',
'.cr-race tr.you td{color:var(--k-gold);font-weight:800;}',
'.cr-known{display:flex;flex-wrap:wrap;gap:6px;padding:0 var(--k-s-4) 12px;background:var(--k-panel);}',
'.cr-known .k-tag{white-space:normal;line-height:1.5;}',
'.cr-log{list-style:none;margin:0;padding:0;max-height:440px;overflow:auto;}',
'.cr-log li{font-size:13.5px;line-height:1.45;padding:7px 0;border-top:1px solid rgba(143,160,214,.12);color:var(--k-ink-2);display:flex;gap:10px;}',
'.cr-log li .yr{flex:0 0 44px;color:var(--k-ink-3);font-family:var(--k-f-pixel);font-size:10px;line-height:2.3;}',
'.cr-log li.gold{color:var(--k-gold);}',
'.cr-log li.good{color:var(--k-ink);}',
'.cr-tbl tr.champ td{color:var(--k-gold);}',
/* a table becomes a list of cards on a phone, so nothing scrolls sideways */
'@media (max-width:519px){',
'  .cr-tblw{overflow:visible;}',
'  .cr-tbl thead{display:none;}',
'  .cr-tbl,.cr-tbl tbody{display:block;}',
'  .cr-tbl tr{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px 8px;padding:10px 2px;border-bottom:1px solid rgba(143,160,214,.14);}',
'  .cr-tbl td{display:block;padding:0;border:0;text-align:left;white-space:normal;}',
'  .cr-tbl td:before{content:attr(data-l);display:block;font:800 10px var(--k-f-text);letter-spacing:.1em;text-transform:uppercase;color:var(--k-ink-3);}',
'  .cr-tbl td.cr-wide{grid-column:span 2;}',
'  .cr-tbl.cr-vs tr{grid-template-columns:repeat(3,minmax(0,1fr));}',
'}',
'.cr-vs td.win{color:var(--k-good);font-weight:800;}',
'.cr-aw{display:flex;flex-direction:column;gap:8px;}',
'.cr-awgrid{display:flex;flex-wrap:wrap;gap:8px;}',
/* No frame round an icon: at 7 by 7 cells a 2px border was a second outline
   round the icon's own, and the two together were most of what the eye saw.
   The tile is a soft tint of the icon's own colour, and the level is a short
   bar under it rather than a ring round it. */
'.cr-awi{position:relative;width:54px;height:54px;display:grid;place-items:center;background:var(--k-panel-2);background:color-mix(in srgb,var(--ic,#b8c3e6) 15%,var(--k-panel-2));border:0;cursor:pointer;padding:0;}',
'.cr-awi:after{content:"";position:absolute;left:14px;right:14px;bottom:3px;height:3px;background:var(--lv,transparent);}',
'.cr-awi-pro{--lv:#c9a23a;}.cr-awi-col{--lv:#4f73b8;}.cr-awi-hs{--lv:#2e8a62;}',
'.cr-awi.on{outline:2px solid var(--k-ink);outline-offset:1px;}',
'.cr-awi i{position:absolute;right:-6px;top:-6px;min-width:18px;height:18px;padding:0 4px;background:#ff7a1a;color:#0b0e1a;font:700 11px/18px var(--k-f-pixel);font-style:normal;text-align:center;border:2px solid #0b0e1a;}',
'.cr-awcap{font-size:13px;color:var(--k-ink-2);min-height:18px;}',
'.cr-aw .k-tag{white-space:normal;line-height:1.5;}',
'.cr-tot{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:0 0 14px;}',
'.cr-tot div{padding:10px 4px;text-align:center;background:var(--k-panel-2);}',
'.cr-tot b{display:block;font-family:var(--k-f-pixel);font-size:12px;line-height:1.3;color:var(--k-ink);}',
'.cr-tot span{display:block;margin-top:5px;font:800 10px var(--k-f-text);letter-spacing:.1em;text-transform:uppercase;color:var(--k-ink-3);}',
'.cr-sub{font:800 11px var(--k-f-text);letter-spacing:.14em;text-transform:uppercase;color:var(--k-ink-3);margin:18px 0 8px;}',
'.cr-rivalpic{display:flex;align-items:center;gap:10px;}',
'.cr-rivalpic .rtf-baller{flex:0 0 auto;}',
'.cr-rivalwho{font-size:13.5px;color:var(--k-ink-2);margin:0 0 6px;}',
'.cr-lifeline{font-size:13.5px;color:var(--k-ink-2);margin:14px 0 0;}',
'.cr-lifeline b{color:var(--k-ink);}',
/* the Hall of Fame card */
'.cr-final{position:relative;overflow:hidden;padding:0;margin:var(--k-px) var(--k-px) 16px;text-align:center;}',
'.cr-final .cr-hset{position:absolute;inset:0;display:flex;justify-content:center;opacity:.5;}',
'.cr-final .cr-hset img{height:100%;width:auto;}',
'.cr-final .cr-hin{position:relative;padding:22px 16px;background:linear-gradient(180deg,rgba(5,7,13,.2),rgba(5,7,13,.86) 55%,var(--k-panel));}',
'.cr-final .eye{font-family:var(--k-f-pixel);font-size:10px;color:var(--k-gold);text-transform:uppercase;}',
'.cr-final .v{font-family:var(--k-f-display);font-size:44px;line-height:.95;margin:10px 0 8px;text-transform:uppercase;color:#fff;text-shadow:4px 4px 0 var(--k-shade);}',
'.cr-final .nm{font-family:var(--k-f-pixel);font-size:10px;line-height:1.7;color:var(--k-ink-2);}',
'.cr-final p{margin:10px auto 0;max-width:34em;color:var(--k-ink-2);}',
'.cr-final p.cr-col{color:var(--k-ink);font-weight:700;}',
'.cr-final .rtf-baller{display:block;margin:4px auto 6px;filter:drop-shadow(0 6px 0 rgba(5,7,13,.55));}',
'.cr-final .cr-tot{margin:16px 0 0;}',
'.cr-final .cr-aw{align-items:center;margin-top:14px;}.cr-final .cr-awgrid{justify-content:center;}',
'.cr-aw.cr-awrow{flex-direction:row;flex-wrap:wrap;}',
'.cr-epi p{margin:0 0 12px;font-size:14.5px;line-height:1.5;}',
'.cr-epi p:last-child{margin:0;}',
'.cr-epi .cr-secret{color:var(--k-gold);font-weight:800;}',
'.cr-epi .cr-secret .k{color:var(--k-gold);}',
'.cr-road{margin:0 0 12px;font-size:14px;line-height:1.5;color:var(--k-ink-2);}',
'.cr-roadbox{margin:0 0 12px;}.cr-roadbox .cr-list{margin:0;}',
'.cr-reveal li{animation:cr-roadin .4s steps(4,end) both;}',
'@keyframes cr-roadin{from{opacity:0;transform:translateY(6px);}to{opacity:1;transform:none;}}',
'@media (prefers-reduced-motion:reduce){.cr-reveal li{animation:none;}}',
'details.cr-roadbox > summary,details.cr-rtfold > summary{cursor:pointer;list-style:none;margin:0;min-height:28px;display:flex;align-items:center;}',
'details.cr-roadbox > summary::-webkit-details-marker,details.cr-rtfold > summary::-webkit-details-marker{display:none;}',
'details.cr-roadbox > summary:after,details.cr-rtfold > summary:after{content:"+";margin-left:auto;font:normal 12px var(--k-f-pixel);color:var(--k-ink-3);}',
'details.cr-roadbox[open] > summary:after,details.cr-rtfold[open] > summary:after{content:"-";}',
'details.cr-roadbox[open] > summary,details.cr-rtfold[open] > summary{margin-bottom:8px;}',
'.cr-rtsum{margin-left:auto;margin-right:10px;font:700 12px var(--k-f-text);letter-spacing:0;text-transform:none;color:var(--k-ink-2);}',
/* Phase E: the legacy banner, the story, the Vault */
'.cr-son{margin:0 0 12px;}.cr-son p{margin:6px 0 0;font-size:14px;line-height:1.45;}',
'.cr-gen{display:flex;align-items:center;gap:8px;margin:-4px 0 10px;font:800 11px var(--k-f-text);letter-spacing:.12em;text-transform:uppercase;color:var(--k-gold);}',
'.cr-story h3.cr-sub:first-of-type{margin-top:4px;}',
'.cr-story p{margin:4px 0 10px;font-size:14.5px;line-height:1.55;color:var(--k-ink);}',
'.cr-sonbtn{margin:0 0 14px;}',
'.cr-chres{margin:0 var(--k-px) 12px;}.cr-chres p{margin:6px 0 0;font-size:14px;}',
'.cr-easy{margin:0 var(--k-px) 12px;}',
'.cr-found{margin:0 var(--k-px) 12px;}.cr-found .cr-aw{margin-top:8px;}',
'.cr-vsum{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin:0 var(--k-px) 14px;}',
'.cr-vsum .k-num{font-size:26px;color:var(--k-gold);}',
'.cr-vbar{flex:1 1 140px;height:10px;background:var(--k-panel-3);box-shadow:0 0 0 2px var(--k-frame);}',
'.cr-vbar i{display:block;height:100%;background:var(--k-gold);transform-origin:left;}',
/* A long section of the Hall card is a fold, so the verdict and the buttons
   are the first screen and the season table is one tap away. */
/* the Vault's shelves: a name, a count and a bar, folded when empty and long */
'.cr-shelf{margin:0 0 6px;}',
'.cr-shelf > summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:10px;padding:10px 2px;border-top:2px solid var(--k-frame);}',
'.cr-shelf:first-child > summary{border-top:0;}',
'.cr-shelf > summary::-webkit-details-marker{display:none;}',
'.cr-shelf > summary::after{content:"+";font:400 11px var(--k-f-pixel);color:var(--k-accent);}',
'.cr-shelf[open] > summary::after{content:"-";}',
'.cr-shn{font:800 11px var(--k-f-text);letter-spacing:.12em;text-transform:uppercase;color:var(--k-ink-2);}',
'.cr-shc{font:400 10px var(--k-f-pixel);color:var(--k-gold);white-space:nowrap;}',
'.cr-shbar{flex:1 1 60px;height:6px;}',
'.cr-back .k-ico{}',
'@media (max-width:359px){.cr-top .k-h1{font-size:24px;}}',
'.cr-vgrid{list-style:none;margin:6px 0 14px;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;}',
'.cr-vgrid li{display:flex;align-items:center;gap:8px;min-height:40px;padding:6px 8px;font:700 12.5px/1.25 var(--k-f-text);background:var(--k-panel-2);box-shadow:0 0 0 2px var(--k-frame);}',
'.cr-vgrid li.got{color:var(--k-ink);box-shadow:0 0 0 2px var(--k-gold);}',
'.cr-vgrid li.no{color:var(--k-ink-3);}',
'.cr-arc{list-style:none;margin:0;padding:0;}',
'.cr-arc li{border-top:1px solid rgba(143,160,214,.12);}.cr-arc li:first-child{border-top:0;}',
'.cr-aentry{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;padding:6px 4px;background:none;border:0;color:var(--k-ink);text-align:left;cursor:pointer;font:inherit;}',
'button.cr-aentry:hover,button.cr-aentry:focus-visible{background:var(--k-panel-2);}',
'.cr-aentry.big{padding:10px 0;}',
'.cr-apic{flex:0 0 44px;display:flex;justify-content:center;}.cr-aentry.big .cr-apic{flex-basis:88px;}',
'.cr-apic img{height:64px;width:auto;}.cr-aentry.big .cr-apic img{height:128px;}',
'.cr-awho{min-width:0;display:grid;gap:2px;}.cr-awho b{font-size:15px;}.cr-awho small{font-size:12px;color:var(--k-ink-2);}',
'.cr-tree,.cr-tree ul{list-style:none;margin:0;padding:0;}',
'.cr-tree ul{margin-left:22px;padding-left:12px;border-left:3px solid var(--k-frame);}',
'.cr-tree{margin:0 0 14px;}',
'.cr-lockbox{display:grid;justify-items:start;gap:10px;padding:6px 0;}.cr-lockbox p{margin:0;font-size:14px;line-height:1.5;}',
'.cr-opt .cr-pro{margin-left:6px;vertical-align:2px;font-size:10px;}',
'.cr-opt.cr-locked b{color:var(--k-ink-2);}',
'.cr-epi .k{display:block;font:800 10px var(--k-f-text);letter-spacing:.14em;text-transform:uppercase;color:var(--k-ink-3);margin-bottom:3px;}',
'.cr-place{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 var(--k-px) 14px;font-size:14px;color:var(--k-ink-2);}',
'.cr-place b{color:var(--k-ink);}',
'.cr-place[hidden]{display:none;}',
'.cr-place .k-btn{flex:0 0 auto;min-height:40px;font-size:12px;padding:8px 12px;}',
'.cr-btnrow{display:flex;gap:4px;flex-wrap:wrap;margin:0 0 16px;}',
'.cr-btnrow .k-btn{flex:1 1 160px;}',
/* sheets */
'#cr-sheet .k-sheet h3,#rtf-locker .k-sheet h3{margin:0 0 4px;}',
'#cr-sheet .cash,#rtf-locker .cash{font-size:14px;color:var(--k-ink-2);margin:0 0 14px;}',
'.cr-actrow{display:flex;gap:10px;align-items:center;padding:12px 0;border-top:1px solid rgba(143,160,214,.14);}',
'.cr-actrow > div{flex:1 1 auto;min-width:0;}',
'.cr-actrow b{display:block;font-size:15px;}',
'.cr-actrow small{display:block;color:var(--k-ink-2);font-size:12.5px;line-height:1.4;}',
'.cr-actrow .k-btn{flex:0 0 auto;min-height:42px;font-size:12px;padding:8px 12px;}',
/* the builder */
'.cr-build .lab{display:block;margin:18px 0 8px;}',
'.cr-build .cr-intro{margin:0;color:var(--k-ink-2);font-size:14px;}',
/* THE NAME GETS ITS OWN LINE on a phone (2026-12-21): beside the number and New it
   was 122px at 360, and "Andre Kessler" did not fit in it. */
'.cr-name{display:flex;gap:6px;flex-wrap:wrap;}',
'@media (max-width:719px){.cr-name #cr-name{flex:1 1 100%;min-height:46px;}.cr-name .k-btn{flex:1 1 auto;}}',
'.cr-name input{flex:1 1 auto;min-width:0;font:700 16px var(--k-f-text);color:var(--k-ink);background:var(--k-panel-2);border:0;padding:12px;margin:2px;',
'  box-shadow:0 -2px 0 0 var(--k-frame),0 2px 0 0 var(--k-frame),-2px 0 0 0 var(--k-frame),2px 0 0 0 var(--k-frame);}',
'.cr-name input:focus{outline:2px solid var(--k-gold);outline-offset:3px;}',
'.cr-name .cr-num{flex:0 0 64px;text-align:center;font-family:var(--k-f-pixel);font-size:14px;}',
'.cr-name .k-btn{margin:2px;min-height:46px;}',
'.cr-arc{margin:0 0 14px;padding:12px;background:var(--k-panel-2);}',
'.cr-archead{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin:0 0 8px;}',
'.cr-archead b{white-space:nowrap;font-family:var(--k-f-pixel);font-size:10px;letter-spacing:.06em;color:var(--k-ink);text-transform:uppercase;}',
'.cr-archead span{font:600 11.5px var(--k-f-text);color:var(--k-ink-3);text-align:right;}',
'.cr-arcbars{display:flex;align-items:flex-end;gap:2px;height:96px;padding-top:18px;border-bottom:1px solid var(--k-ink-3);}',
'.cr-arcb{position:relative;flex:1 1 0;min-width:0;height:100%;display:flex;align-items:flex-end;padding:0;border:0;background:transparent;cursor:pointer;}',
'.cr-arcb span{display:block;width:100%;background:#e8660f;border-radius:4px 4px 0 0;}',
'.cr-arcb.am span{background:#5b8fe6;}',
'.cr-arcb:hover span,.cr-arcb:focus-visible span,.cr-arcb.on span{box-shadow:0 0 0 2px var(--k-ink);}',
'.cr-arcb:focus-visible{outline:none;}',
'.cr-arcb em{position:absolute;left:50%;transform:translateX(-50%);top:-17px;font:normal 10px var(--k-f-pixel);color:var(--k-ink);white-space:nowrap;pointer-events:none;}',
'.cr-arcb .cr-arcring{position:absolute;left:50%;width:9px;height:9px;margin-left:-5px;top:-4px;border:2px solid var(--k-ink);border-radius:50%;pointer-events:none;}',
'.cr-arcb.pk .cr-arcring{top:-28px;}',
'.cr-arcx{display:flex;justify-content:space-between;margin-top:4px;font:600 11px var(--k-f-text);color:var(--k-ink-3);}',
'.cr-arcleg{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:6px;font:600 11.5px var(--k-f-text);color:var(--k-ink-2);}',
'.cr-arcleg:empty{display:none;}',
'.cr-arcleg i{display:inline-block;width:10px;height:10px;margin-right:5px;vertical-align:-1px;background:#e8660f;border-radius:2px;}',
'.cr-arcleg i.am{background:#5b8fe6;}',
'.cr-arcleg i.ring{background:transparent;border:2px solid var(--k-ink);border-radius:50%;}',
'.cr-arccap{margin:8px 0 0;font:600 13px/1.4 var(--k-f-text);color:var(--k-ink);min-height:1.4em;}',
'.cr-namehint{margin:6px 2px 0;min-height:1.35em;font:600 12.5px/1.4 var(--k-f-text);color:var(--k-ink-3);}',
'.cr-namehint.bad{color:var(--k-warn);}',
'.cr-namefix{display:inline-block;margin:4px 0 0;padding:4px 8px;border:0;font:800 12px var(--k-f-text);color:var(--k-accent-ink);background:var(--k-accent);cursor:pointer;}',
'.cr-namefix:focus-visible{outline:2px solid var(--k-gold);outline-offset:2px;}',
'.cr-chips{display:flex;gap:4px;flex-wrap:wrap;}',
/* room between the two, or the height ran into the next label: "6\'7\" WEIGHT" */
'.cr-size{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 22px;}',
/* one above the other on a phone: side by side, each slider was 30 to 45px of
   track between its two buttons, too short to drag */
'@media (max-width:719px){.cr-size{grid-template-columns:minmax(0,1fr);}}',
'.cr-step{display:grid;grid-template-columns:auto minmax(0,1fr) auto;grid-template-rows:auto auto;align-items:center;gap:4px 6px;}',
'.cr-step .k-label{grid-column:1/-1;display:flex;justify-content:space-between;align-items:baseline;gap:6px;}',
'.cr-step .k-label output{font:700 14px var(--k-f-text);text-transform:none;letter-spacing:0;color:var(--k-ink);font-variant-numeric:tabular-nums;}',
'.cr-range{width:100%;min-width:0;height:28px;margin:0;accent-color:var(--k-accent);cursor:pointer;}',
'.cr-step .k-btn{min-width:40px;min-height:44px;padding:0;font-size:20px;}',
'.cr-step output{text-align:center;white-space:nowrap;font:700 16px var(--k-f-text);font-variant-numeric:tabular-nums;color:var(--k-ink);}',
'.cr-chips .k-chip{flex:1 1 0;min-width:52px;}',
'.cr-opts{display:grid;grid-template-columns:1fr 1fr;gap:8px;}',
'@media (max-width:379px){.cr-opts{grid-template-columns:1fr;}}',
'.cr-opt{display:block;width:100%;text-align:left;cursor:pointer;border:0;padding:12px;margin:2px;color:var(--k-ink);background:var(--k-panel-2);font:inherit;',
'  box-shadow:0 -2px 0 0 var(--k-frame),0 2px 0 0 var(--k-frame),-2px 0 0 0 var(--k-frame),2px 0 0 0 var(--k-frame);transition:background var(--k-m-quick);}',
'.cr-opt:hover{background:var(--k-panel-3);}',
'.cr-opt b{display:block;font-size:14.5px;font-weight:800;margin-bottom:3px;}',
'.cr-opt small{display:block;font-size:12.5px;color:var(--k-ink-2);line-height:1.4;}',
'.cr-opt.on{background:#2a2412;box-shadow:0 -2px 0 0 var(--k-gold),0 2px 0 0 var(--k-gold),-2px 0 0 0 var(--k-gold),2px 0 0 0 var(--k-gold);}',
'.cr-opt.on b:before{content:"";display:inline-block;width:6px;height:6px;margin-right:7px;background:var(--k-gold);vertical-align:2px;}',
'.cr-preview{display:grid;grid-template-columns:auto minmax(0,1fr);gap:14px;align-items:center;margin:18px 0 6px;}',
'.cr-preview .cr-pfig{position:relative;width:132px;height:176px;overflow:hidden;background:var(--k-floor);}',
'.cr-preview .cr-pfig .k-px{position:absolute;left:50%;top:0;transform:translateX(-50%);height:100%;width:auto;}',
'.cr-preview .cr-pfig .rtf-baller{position:absolute;left:50%;bottom:4px;transform:translateX(-50%);}',
'.cr-preview .cr-povr{margin:0 0 10px;}',
'.cr-preview .cr-povr .k-num{font-size:28px;margin-right:8px;}',
'@media (max-width:419px){.cr-preview{grid-template-columns:1fr;}.cr-preview .cr-pfig{width:100%;}}',
'.cr-town{margin:12px 0 0;font-size:14px;color:var(--k-ink);font-weight:700;}',
'.cr-grade{font-size:13px;color:var(--k-ink-2);margin:8px 0 16px;}',
'.cr-grade b{color:var(--k-gold);}',
/* the builder in steps: the player on top, four tabs, a pinned start */
'.cr-build .cr-preview{grid-template-columns:96px minmax(0,1fr);gap:12px;align-items:start;margin:0 0 12px;}',
'.cr-build .cr-preview .cr-pfig{width:96px;height:140px;}',
'.cr-build .cr-pside{min-width:0;}',
'.cr-build .cr-povr{display:flex;align-items:baseline;gap:6px;margin:0 0 6px;}',
'.cr-build .cr-povr .k-num{font-size:26px;margin:0;}',
'.cr-ceil{margin-left:auto;font:800 11px var(--k-f-text);letter-spacing:.08em;text-transform:uppercase;color:var(--k-ink-2);}',
'.cr-ceil b{color:var(--k-gold);}',
'.cr-build .cr-rt{gap:3px;}',
'.cr-build .cr-rt .k-row{grid-template-columns:84px minmax(0,1fr) 22px 0;font-size:11.5px;min-height:0;}',
'.cr-build .cr-rt .k-row .k-delta{display:none;}',
'.cr-steps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;margin:0 0 4px;}',
'.cr-stab{display:flex;align-items:center;justify-content:center;gap:6px;min-height:44px;padding:0 4px;border:0;cursor:pointer;font:800 12.5px var(--k-f-text);color:var(--k-ink-2);background:var(--k-panel-2);}',
'.cr-stab i{font:normal 10px var(--k-f-pixel);color:var(--k-ink-3);}',
'.cr-stab.on{color:#160b02;background:var(--k-gold);}',
'.cr-stab.on i{color:#160b02;}',
'.cr-stab:focus-visible{outline:2px solid var(--k-gold);outline-offset:2px;}',
'.cr-pane[hidden]{display:none;}',
'.cr-pane > .lab:first-child,.cr-pane > .cr-intro:first-child{margin-top:14px;}',
'.cr-pane > .cr-look{margin-top:14px;}',
'.cr-opts.cr-pick{grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;}',
'.cr-opts.cr-pick .cr-opt{padding:10px;min-height:44px;}',
'.cr-opts.cr-pick .cr-opt b{font-size:13px;margin:0;}',
'.cr-opts.cr-pick .cr-opt small{display:none;}',
'.cr-look.cr-look-nofig{display:block;}',
'.cr-look.cr-look-nofig > div:first-child{position:static;padding:0;background:none;}',
'.cr-look-nofig .cr-sw{gap:2px;}',
'.cr-look-nofig .cr-sw button.dot{width:30px;height:30px;margin:2px;}',
'.cr-build .cr-preview .cr-pfig.cr-zoom .rtf-baller{bottom:auto;top:-4px;}',
/* the builder on a desktop: the player is a tall portrait on his own set at
   4px a cell (figScale and setArt draw him one step up), his overall and
   ratings under him, and the steps beside him with room to breathe */
'@media (min-width:920px){',
'  .cr-build .cr-bgrid > .cr-preview{grid-template-columns:1fr;gap:12px;margin:0;}',
'  .cr-build .cr-bgrid .cr-preview .cr-pfig{width:100%;height:320px;}',
'  .cr-build .cr-bgrid .cr-preview .cr-pfig.cr-zoom .rtf-baller{top:-8px;}',
'  .cr-build .cr-bgrid .cr-povr{margin:2px 0 8px;}',
'  .cr-build .cr-bgrid .cr-povr .k-num{font-size:34px;}',
'  .cr-build .cr-bgrid .cr-rt{gap:5px;}',
'  .cr-build .cr-bgrid .cr-rt .k-row{grid-template-columns:96px minmax(0,1fr) 26px 0;font-size:12.5px;}',
'  .cr-build .cr-bmain > .cr-steps:first-child,.cr-build .cr-bmain > .cr-son:first-child{margin-top:0;}',
'  .cr-build .cr-bmain .cr-cta{margin-left:0;}',
'}',
'.cr-look-nofig [aria-label="Facial hair color"] button.dot{width:26px;height:26px;}',
'.cr-look-nofig [aria-label="Facial hair color"] button:first-child{padding:6px 8px;}',
'.cr-look-nofig .cr-sw button{padding:6px 9px;}',
/* solid, with a short shadow above: through a see-through bar the line
   above the buttons read as cut in half */
'.cr-cta{position:sticky;bottom:0;z-index:5;display:flex;gap:6px;margin:16px -16px -16px;padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:#0d1120;box-shadow:0 -16px 14px -4px rgba(13,17,32,.92);}',
'.cr-cta #cr-go{flex:1 1 auto;margin:0;font-size:15px;padding:0 10px;}',
'.cr-cta #cr-bnext{flex:0 0 auto;margin:0;min-height:52px;display:inline-flex;align-items:center;gap:8px;}',
/* the start button on one line on a phone: "Go to the draft combine" took two
   lines at 390 and 360 beside the next step */
'@media (max-width:479px){.cr-cta #cr-go{font-size:13px;letter-spacing:0;padding:0 6px;white-space:normal;}.cr-cta #cr-bnext{padding:0 12px;font-size:13px;gap:6px;}}',
'@media (max-width:379px){.cr-cta #cr-go{padding:0 4px;}.cr-cta #cr-bnext{padding:0 8px;gap:4px;}}',
'@media (min-width:720px){.cr-opts.cr-pick{grid-template-columns:repeat(3,minmax(0,1fr));}}',
/* the look chooser (the options are the sprite\'s and are not changed here) */
'.cr-look{display:grid;grid-template-columns:auto minmax(0,1fr);gap:14px;align-items:start;}',
'.cr-look > div:first-child{position:sticky;top:64px;padding:8px;background:var(--k-panel-2);}',
'.cr-lrow{margin:0 0 10px;}',
'.cr-lrow .k{display:block;margin:0 0 6px;}',
'.cr-sw{display:flex;flex-wrap:wrap;gap:4px;}',
'.cr-sw button{min-height:36px;min-width:0;padding:6px 10px;margin:2px;font:700 12.5px var(--k-f-text);cursor:pointer;color:var(--k-ink-2);background:var(--k-panel-2);border:0;',
'  box-shadow:0 -2px 0 0 var(--k-frame),0 2px 0 0 var(--k-frame),-2px 0 0 0 var(--k-frame),2px 0 0 0 var(--k-frame);}',
'.cr-sw button.on{color:var(--k-ink);background:#2a2412;box-shadow:0 -2px 0 0 var(--k-gold),0 2px 0 0 var(--k-gold),-2px 0 0 0 var(--k-gold),2px 0 0 0 var(--k-gold);}',
'.cr-sw button.dot{width:32px;height:32px;min-height:0;padding:0;}',
'.cr-sw button.dot.on{box-shadow:0 -3px 0 0 var(--k-gold),0 3px 0 0 var(--k-gold),-3px 0 0 0 var(--k-gold),3px 0 0 0 var(--k-gold);}',
'.cr-gear summary{cursor:pointer;font:800 12px var(--k-f-text);letter-spacing:.1em;text-transform:uppercase;color:var(--k-ink-2);margin:4px 0 10px;min-height:32px;}',
'@media (max-width:379px){.cr-look{grid-template-columns:1fr;}.cr-look > div:first-child{position:static;text-align:center;}}',
/* the player, drawn (hoops/baller.js), always at a whole-number scale */
'.rtf-baller{image-rendering:pixelated;image-rendering:crisp-edges;}',
'.ch-cur .rtf-baller{flex:0 0 auto;height:80px;width:auto;margin:-8px 0 -10px -2px;}',
'@media (prefers-reduced-motion:reduce){.cr-beats.k-in li{animation:none;}}',
/* big beats: a banner in the beat's tone with its icon, and a short punch in;
   the routine lines around it read quieter (see beatLi) */
'#s-car .cr-beats li.cr-big{--cr-bt:var(--k-ink);--cr-bt-a:rgba(143,160,214,.12);margin:3px 0;padding-top:9px;padding-bottom:9px;font-size:15.5px;line-height:1.35;font-weight:800;color:#fff;',
'  background:linear-gradient(90deg,var(--cr-bt-a),rgba(0,0,0,0) 92%);box-shadow:inset 3px 0 0 var(--cr-bt);}',
'#s-car .cr-beats li.cr-big.gold{--cr-bt:var(--k-gold);--cr-bt-a:rgba(255,209,102,.16);color:var(--k-gold);}',
'#s-car .cr-beats li.cr-big.bad{--cr-bt:var(--k-bad);--cr-bt-a:rgba(255,107,107,.16);color:#ffc9c4;}',
'#s-car .cr-beats li.cr-big.good{--cr-bt:var(--k-good);--cr-bt-a:rgba(62,207,142,.14);color:#c4f5dd;}',
'#s-car .cr-beats li.cr-big:before{display:none;}',
'#s-car .cr-beats li.cr-big > .k-ico{position:absolute;left:8px;top:50%;width:18px;height:18px;margin-top:-9px;z-index:1;}',
'#s-car .cr-beats li:not(.cr-big):not(.gold):not(.good):not(.bad):not(.cr-fold){color:var(--k-ink-2);font-size:13.5px;}',
/* the season was filed and a meter fell: its own icon in place of the dot, and the size at the end (drawn, so the line stays the engine's) */
'#s-car .cr-beats li.cr-filed{font-weight:600;box-shadow:inset 3px 0 0 var(--k-good);}#s-car .cr-beats li.cr-filed.down{box-shadow:inset 3px 0 0 var(--k-bad);}',
'#s-car .cr-beats li.cr-filed:before{display:none;}#s-car .cr-beats li.cr-filed > .k-ico{position:absolute;left:10px;top:50%;translate:0 -50%;z-index:1;}',
'#s-car .cr-beats li.cr-filed > span:after{content:attr(data-d);margin-left:8px;font-weight:800;color:var(--k-good);}#s-car .cr-beats li.cr-filed.down > span:after{color:var(--k-bad);}',
'#s-car .cr-beats.k-in li.cr-big{animation:cr-big-in 300ms var(--k-e-move) both;}',
'@keyframes cr-big-in{0%{opacity:0;transform:translateX(-12px);background-color:var(--cr-bt-a);}55%{opacity:1;transform:translateX(2px);}100%{transform:none;background-color:rgba(0,0,0,0);}}',
'@media (prefers-reduced-motion:reduce){#s-car .cr-beats.k-in li.cr-big{animation:none;}}',
'#s-car .cr-beats .cr-fold li.cr-big{margin:0;background:none;box-shadow:none;}#s-car .cr-beats .cr-fold li.cr-big > .k-ico{display:none;}',
/* what moved: a signed delta on a meter, the bank and the overall (markHtml),
   in its direction's colour, popping in once; the figure under it counts */
'.k-md{display:inline-block;padding:2px 4px 3px;font:400 10px/1 var(--k-f-pixel);letter-spacing:0;white-space:nowrap;pointer-events:none;animation:k-md-in 260ms var(--k-e-move) both;}',
'.k-md.up{color:#06170e;background:#3ecf8e;box-shadow:0 2px 0 #1d5c42;}.k-md.down{color:#fff;background:#c43c3c;box-shadow:0 2px 0 #6e1d1d;}',
'@keyframes k-md-in{0%{opacity:0;translate:0 6px;scale:.6;}60%{opacity:1;scale:1.15;}100%{translate:0 0;scale:1;}}',
'#s-car .cr-meters .k-md{position:absolute;top:-7px;right:-3px;z-index:2;}',
'#s-car .cr-bank .k-md{position:absolute;top:-7px;right:-3px;z-index:2;}',
'.k-abar .k-aovr{position:relative;}.k-abar .k-aovr .k-md{position:absolute;top:-7px;right:-8px;}',
/* the receipt: its edge rings out once in its tone, and the moved rows pop in after it */
'#s-car .cr-result.k-in{animation:k-in 260ms var(--k-e-move) both,cr-res-ring 700ms ease-out both;}',
'@keyframes cr-res-ring{0%{outline:3px solid var(--cr-tone,var(--k-gold));outline-offset:0;}100%{outline:3px solid rgba(0,0,0,0);outline-offset:10px;}}',
'#s-car .cr-result.k-in .cr-rows > summary .up,#s-car .cr-result.k-in .cr-rows > summary .down,#s-car .cr-result.k-in li > b{display:inline-block;animation:k-md-in 240ms var(--k-e-move) 100ms both;}',
'.cr-rows > summary .up,.cr-rows > summary .down{font-weight:800;}',
'@media (prefers-reduced-motion:reduce){.k-md,#s-car .cr-result.k-in,#s-car .cr-result.k-in .cr-rows > summary .up,#s-car .cr-result.k-in .cr-rows > summary .down,#s-car .cr-result.k-in li > b{animation:none;}}',
'/* ═══ THE VISUAL LEAP ═══════════════════════════════════════════════════════',
'   Every Career screen stands in the same arena: a fixed backdrop lit in the',
'   club of colours, menu panels with a lit top edge and a hard pixel drop, a',
'   header strip on every section, LED scoreboards for the numbers that change,',
'   cartridge tabs, a timeline for the story, a trophy case for the awards, a',
'   ceremony for the Hall card, a plaque wall for the Vault and a podium for',
'   the builder. Pixel only: hard edges, stepped shadows, no blur on a frame. */',
'#s-car.active::after{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;',
'  background:radial-gradient(90% 55% at 50% -8%,color-mix(in srgb,var(--k-team-ring) 38%,transparent),transparent 72%),',
'  radial-gradient(70% 45% at 100% 105%,rgba(255,122,26,.10),transparent 70%),',
'  repeating-linear-gradient(0deg,rgba(255,255,255,.018) 0 2px,transparent 2px 4px),',
'  linear-gradient(180deg,#0d1226 0%,#090c19 55%,#06080f 100%);}',
'#s-car{position:relative;}',
'/* the top bar: a title plate with the club colour under it */',
'#s-car .cr-top{position:relative;padding:4px 0 12px;margin-bottom:14px;}',
'#s-car .cr-top::after{content:"";position:absolute;left:0;right:0;bottom:0;height:4px;background:linear-gradient(90deg,var(--k-team-ring) 0 34%,var(--k-accent) 34% 46%,transparent 46%),repeating-linear-gradient(90deg,rgba(143,160,214,.28) 0 4px,transparent 4px 8px);}',
'#s-car .cr-top .k-h1{font-size:34px;letter-spacing:.02em;color:#fff;text-shadow:3px 3px 0 color-mix(in srgb,var(--k-team-1) 70%,#05070d),0 0 18px color-mix(in srgb,var(--k-team-ring) 40%,transparent);}',
'#s-car .cr-hud{gap:6px;}',
'#s-car .cr-hud b{padding:4px 7px;background:#05070d;color:#ffb347;text-shadow:0 0 6px rgba(255,150,40,.6);box-shadow:inset 0 0 0 2px #2a1a08;}',
'#s-car .cr-hud span{padding:3px 7px;background:rgba(143,160,214,.10);color:var(--k-ink);box-shadow:inset 0 0 0 2px rgba(143,160,214,.16);}',
'#s-car .k-ib{background:linear-gradient(180deg,#2a3560,#1a2142 60%,#141a33);box-shadow:inset 0 0 0 2px #3a4777,inset 0 2px 0 rgba(255,255,255,.12),0 3px 0 #05070d;}',
'#s-car .k-ib:hover,#s-car .k-ib:focus-visible{box-shadow:inset 0 0 0 2px var(--k-accent),inset 0 2px 0 rgba(255,255,255,.12),0 3px 0 #05070d;}',
'/* menu panels: a lit top edge, a darker foot and a hard pixel drop */',
'#s-car .k-panel:where(:not(.cr-card)),#cr-sheet .k-sheet,#rtf-locker .k-sheet{background:linear-gradient(180deg,#171e3a 0%,#11162b 46%,#0e1225 100%);}',
'#s-car .k-panel:where(:not(.cr-card)){box-shadow:0 calc(var(--k-px)*-1) 0 0 var(--k-frame),0 var(--k-px) 0 0 var(--k-frame),calc(var(--k-px)*-1) 0 0 0 var(--k-frame),var(--k-px) 0 0 0 var(--k-frame),inset 0 2px 0 rgba(255,255,255,.07),0 calc(var(--k-px) + 5px) 0 0 rgba(3,5,10,.75);margin-bottom:18px;}',
'#s-car .k-panel:where(:not(.cr-card)).k-team{box-shadow:0 calc(var(--k-px)*-1) 0 0 var(--k-team-ring),0 var(--k-px) 0 0 var(--k-team-ring),calc(var(--k-px)*-1) 0 0 0 var(--k-team-ring),var(--k-px) 0 0 0 var(--k-team-ring),inset 0 2px 0 rgba(255,255,255,.07),0 calc(var(--k-px) + 5px) 0 0 rgba(3,5,10,.75);}',
'#s-car .k-panel:where(:not(.cr-card)).k-gold{box-shadow:0 calc(var(--k-px)*-1) 0 0 var(--k-gold),0 var(--k-px) 0 0 var(--k-gold),calc(var(--k-px)*-1) 0 0 0 var(--k-gold),var(--k-px) 0 0 0 var(--k-gold),inset 0 2px 0 rgba(255,236,170,.12),0 calc(var(--k-px) + 5px) 0 0 rgba(3,5,10,.75),0 0 26px rgba(255,209,102,.16);}',
'/* a section of heading is a strip across the top of its panel */',
'#s-car .cr-sec > .k-eyebrow,#s-car details.cr-sec > summary.k-eyebrow{margin:calc(var(--k-s-4)*-1) calc(var(--k-s-4)*-1) 12px;padding:10px 14px 10px 16px;min-height:40px;',
'  background:linear-gradient(90deg,color-mix(in srgb,var(--k-team-ring) 28%,#0a0e1c),#0a0e1c 70%);box-shadow:inset 4px 0 0 var(--k-team-ring),inset 0 -2px 0 rgba(143,160,214,.14);color:#fff;font-size:10px;letter-spacing:.08em;}',
'#s-car details.cr-sec:not([open]) > summary.k-eyebrow{margin-bottom:calc(var(--k-s-4)*-1);}',
'#s-car .k-panel.k-tight.cr-sec > .k-eyebrow{margin:calc(var(--k-s-3)*-1) calc(var(--k-s-3)*-1) 10px;}',
'#s-car .cr-rtsum{color:#ffb347;font-weight:800;}',
'/* THE HERO: a player select card. The club of number stands huge behind him,',
'   the club\'s stripes run behind his name, and the overall is a shield. */',
'#s-car .cr-id{background:#0b0f1f;}',
'#s-car .cr-id .k-stage{height:262px;}',
'@media (max-width:519px){#s-car .cr-id .k-stage{height:236px;}}',
'#s-car .cr-bignum{position:absolute;left:30%;bottom:-34px;transform:translateX(-50%);font:400 230px/1 var(--k-f-display);letter-spacing:-.02em;color:color-mix(in srgb,var(--k-team-1) 30%,transparent);-webkit-text-stroke:2px color-mix(in srgb,var(--k-team-ring) 45%,transparent);opacity:.9;pointer-events:none;user-select:none;}',
'@media (max-width:519px){#s-car .cr-bignum{font-size:200px;bottom:-30px;}}',
'#s-car .cr-stripes{position:absolute;right:-40px;top:0;bottom:0;width:62%;pointer-events:none;opacity:.5;',
'  background:repeating-linear-gradient(112deg,transparent 0 22px,color-mix(in srgb,var(--k-team-1) 70%,transparent) 22px 40px,transparent 40px 46px,color-mix(in srgb,var(--k-team-2) 45%,transparent) 46px 52px);',
'  -webkit-mask:linear-gradient(90deg,transparent,#000 40%);mask:linear-gradient(90deg,transparent,#000 40%);}',
'#s-car .cr-id .k-scrim-r{background:linear-gradient(270deg,rgba(5,7,13,.86) 0,rgba(5,7,13,.5) 38%,rgba(5,7,13,0) 64%);}',
'#s-car .cr-id .k-id .k-hero{font-size:36px;color:#fff;text-shadow:3px 3px 0 color-mix(in srgb,var(--k-team-1) 80%,#05070d),5px 5px 0 #05070d;}',
'@media (max-width:519px){#s-car .cr-id .k-id .k-hero{font-size:31px;}}',
'#s-car .cr-shield{right:14px;bottom:16px;width:86px;padding:11px 0 10px;text-align:center;background:linear-gradient(180deg,color-mix(in srgb,var(--k-team-1) 80%,#000),#070a14);',
'  box-shadow:0 -3px 0 0 var(--k-gold),0 3px 0 0 var(--k-gold),-3px 0 0 0 var(--k-gold),3px 0 0 0 var(--k-gold),0 8px 0 0 #05070d,0 0 22px rgba(255,209,102,.25);}',
'#s-car .cr-shield::before{content:"";position:absolute;left:0;right:0;top:0;height:3px;background:rgba(255,255,255,.28);}',
'#s-car .cr-id .cr-shield .k-num{font-size:30px;color:#fff;text-shadow:3px 3px 0 #05070d;}',
'#s-car .cr-id .cr-shield .k-pix{display:block;margin-top:5px;color:var(--k-gold);}',
'#s-car .cr-id .cr-lines{background:linear-gradient(180deg,#0e1328,#11162b);padding-top:12px;}',
'#s-car .k-spec > div{background:#090c18;box-shadow:inset 3px 0 0 var(--k-team-ring),inset 0 0 0 1px rgba(143,160,214,.12);padding:7px 9px;}',
'#s-car .k-spec dt{font:400 10px/1.4 var(--k-f-pixel);letter-spacing:.06em;color:color-mix(in srgb,var(--k-team-ink) 80%,#fff);}',
'#s-car .k-spec dd{font-size:14px;margin-top:4px;}',
'#s-car .cr-id .k-strip{background:#0e1226;}',
'/* THE HUD: four bars in a 2 by 2, an icon, the word, the number, and ten',
'   bevelled cells, the way a fighting game shows a life bar. */',
'#s-car .cr-meters.k-meters{grid-template-columns:1fr 1fr;gap:8px;padding:10px;background:linear-gradient(180deg,#0c1124,#090d1c);}',
'#s-car .cr-meters .k-meter{display:grid;grid-template-columns:auto minmax(0,1fr) auto;grid-template-areas:"ic mk mv" "pp pp pp";align-items:center;gap:6px 8px;padding:8px 10px 9px;cursor:pointer;',
'  background:rgba(255,255,255,.025);box-shadow:inset 0 0 0 2px rgba(143,160,214,.14),inset 0 -3px 0 rgba(0,0,0,.3);}',
'#s-car .cr-meters .k-meter > .k-ico{grid-area:ic;}',
'#s-car .cr-meters .k-mk{grid-area:mk;font-size:10px;color:var(--k-ink-2);text-align:left;}',
'#s-car .cr-meters .k-mv{grid-area:mv;font-size:12px;color:#fff;}',
'#s-car .cr-meters .k-pips{grid-area:pp;display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:2px;padding:2px;background:#05070d;}',
'#s-car .cr-meters .k-pips i{width:auto;height:11px;background:#1a2038;box-shadow:inset 0 -2px 0 rgba(0,0,0,.35);}',
'#s-car .cr-meters .k-pips i.on{background:var(--k-pip);box-shadow:inset 0 2px 0 rgba(255,255,255,.35),inset 0 -2px 0 rgba(0,0,0,.3);}',
'/* THE SCOREBOARD: the record, the line and the bank in lit digits */',
'#s-car .cr-fact{position:relative;padding:10px 10px 11px;background:radial-gradient(rgba(255,255,255,.05) 1px,transparent 1.4px) 0 0/4px 4px,#05070d;',
'  box-shadow:0 -2px 0 0 #2a3150,0 2px 0 0 #2a3150,-2px 0 0 0 #2a3150,2px 0 0 0 #2a3150,inset 0 0 0 2px #000,0 6px 0 rgba(3,5,10,.7);}',
'#s-car .cr-fact .k{font:400 10px/1.4 var(--k-f-pixel);letter-spacing:.06em;color:var(--k-ink-3);}',
'#s-car .cr-fact b{font-size:15px;color:#ffb347;text-shadow:0 0 8px rgba(255,140,40,.7),0 0 1px #ffd9a6;margin:9px 0 6px;}',
'#s-car .cr-fact small{color:var(--k-ink-2);}',
'/* the story so far: a timeline */',
'#s-car .cr-beats{position:relative;padding:8px 6px 8px 4px;}',
'#s-car .cr-beats li{border-top:0;padding:7px 10px 7px 34px;}',
'#s-car .cr-beats li::after{content:"";position:absolute;left:15px;top:0;bottom:0;width:2px;background:rgba(143,160,214,.22);}',
'#s-car .cr-beats li:first-child::after{top:16px;}#s-car .cr-beats li:last-child::after{bottom:auto;height:16px;}',
'#s-car .cr-beats li:only-child::after{display:none;}',
'#s-car .cr-beats li:before{left:11px;top:12px;width:10px;height:10px;z-index:1;box-shadow:0 0 0 3px #11162b;}',
'/* the action at the thumb: a lit arcade button */',
'#s-car .cr-dock{background:linear-gradient(180deg,rgba(7,9,18,0),#070912 40%);}',
'#s-car .k-btn:not(.k-sec):not(.k-quiet):not(:disabled){background:linear-gradient(180deg,#ffa04d 0%,#ff7a1a 45%,#f26a0c 100%);text-shadow:0 1px 0 rgba(255,255,255,.35);}',
'#s-car .cr-next{overflow:hidden;font-size:18px;letter-spacing:.1em;}',
'#s-car .cr-next::after{content:"";position:absolute;top:0;bottom:0;left:-40%;width:24%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.35),transparent);animation:cr-shine 3.6s ease-in-out infinite;}',
'@keyframes cr-shine{0%,62%{left:-40%;}100%{left:130%;}}',
'@media (prefers-reduced-motion:reduce){#s-car .cr-next::after{display:none;}}',
'#s-car .k-btn.k-sec{background:linear-gradient(180deg,#26305a,#1a2142);}',
'/* cartridge tabs */',
'#s-car .cr-tabsec{padding-top:0;}',
'#s-car .cr-tabsec .k-itabs{margin:0 calc(var(--k-s-4)*-1) 14px;padding:8px 8px 0;gap:4px;background:#080b16;border-bottom:3px solid var(--k-team-ring);}',
'#s-car .k-itabs .k-itab{flex:1 0 auto;min-width:66px;color:var(--k-ink-3);background:linear-gradient(180deg,#1b2242,#131934);box-shadow:inset 0 0 0 2px #262f57,inset 0 2px 0 rgba(255,255,255,.06);}',
'#s-car .k-itabs .k-itab:hover{color:#fff;}',
'#s-car .k-itabs .k-itab[aria-selected="true"]{color:#fff;background:linear-gradient(180deg,#34437a,#222c55);box-shadow:inset 0 3px 0 var(--k-team-ring),inset 0 0 0 2px #3c4b85;}',
'#s-car .k-itabs .k-itab[aria-selected="true"]::after{display:none;}',
'#s-car .cr-tabsec.k-more-r::after{top:8px;background:linear-gradient(90deg,rgba(8,11,22,0),#080b16);}',
'/* the Story tab: a timeline of years */',
'#s-car .cr-log li{border-top:0;padding:8px 6px;margin:0 0 3px;background:rgba(255,255,255,.025);box-shadow:inset 3px 0 0 rgba(143,160,214,.2);}',
'#s-car .cr-log li.gold{box-shadow:inset 3px 0 0 var(--k-gold);background:rgba(255,209,102,.06);}',
'#s-car .cr-log li.good{box-shadow:inset 3px 0 0 var(--k-good);}',
'#s-car .cr-log li.bad{box-shadow:inset 3px 0 0 var(--k-bad);}',
'#s-car .cr-log li .yr{flex:0 0 46px;padding:3px 0;text-align:center;line-height:1.4;background:#05070d;color:#ffb347;align-self:flex-start;}',
'/* seasons: the arc on a grid, and every season a card */',
'#s-car .cr-arc{background:#080b16;box-shadow:inset 0 0 0 2px rgba(143,160,214,.14);}',
'#s-car .cr-arcbars{background:repeating-linear-gradient(0deg,rgba(143,160,214,.10) 0 1px,transparent 1px 25%);border-bottom:2px solid var(--k-ink-3);}',
'#s-car .cr-arcb span{border-radius:0;background:linear-gradient(180deg,#ff9a3d,#e8660f 70%,#b04a06);box-shadow:inset 2px 0 0 rgba(255,255,255,.18);}',
'#s-car .cr-arcb.am span{background:linear-gradient(180deg,#8db3f2,#5b8fe6 70%,#3a64b0);}',
'#s-car .cr-arcb.pk span{box-shadow:inset 2px 0 0 rgba(255,255,255,.18),0 0 0 2px var(--k-gold);}',
'#s-car .cr-arcb em{color:var(--k-gold);}',
'@media (max-width:519px){',
'  #s-car .cr-tbl tr{margin:0 0 6px;padding:10px 10px;border-bottom:0;background:rgba(255,255,255,.03);box-shadow:inset 3px 0 0 var(--k-team-ring),inset 0 0 0 1px rgba(143,160,214,.1);}',
'  #s-car .cr-tbl tr.champ{box-shadow:inset 3px 0 0 var(--k-gold),inset 0 0 0 1px rgba(255,209,102,.35);background:rgba(255,209,102,.05);}',
'  #s-car .cr-tbl td:before{font:400 10px/1.6 var(--k-f-pixel);letter-spacing:.04em;}',
'  #s-car .cr-tbl td{color:var(--k-ink);font-weight:600;}',
'}',
'/* LED tiles: the totals, the legacy row, the rotation head */',
'#s-car .cr-tot div,#s-car .cr-leg div{background:radial-gradient(rgba(255,255,255,.05) 1px,transparent 1.4px) 0 0/4px 4px,#05070d;box-shadow:inset 0 0 0 2px #232a47;}',
'#s-car .cr-tot b,#s-car .cr-leg b{color:#ffb347;text-shadow:0 0 8px rgba(255,140,40,.6);}',
'/* the team: an overall wears its tier */',
'#s-car .cr-rot li.cr-rot-r{background:rgba(255,255,255,.03);box-shadow:inset 0 0 0 1px rgba(143,160,214,.08);}',
'#s-car .cr-rot li.you{background:rgba(255,140,40,.12);box-shadow:inset 3px 0 0 var(--k-accent),inset 0 0 0 1px rgba(255,140,40,.3);}',
'#s-car .cr-rot .v.ovr{justify-self:end;min-width:30px;padding:4px 0;text-align:center;font-size:10px;color:#05070d;background:#8fa0d6;box-shadow:inset 0 -2px 0 rgba(0,0,0,.25);}',
'#s-car .cr-rot .v.ovr.tier-a{background:#ffd166;}#s-car .cr-rot .v.ovr.tier-b{background:#3ecf8e;}#s-car .cr-rot .v.ovr.tier-c{background:#7fb2ff;}',
'#s-car .cr-rot li.cr-rot-sep{margin-top:6px;color:var(--k-gold);}',
'/* the trophy case: icons on lit shelves behind glass */',
'#s-car .cr-aw:not(.cr-awrow):not(.cr-known){padding:10px 10px 6px;background:linear-gradient(180deg,rgba(120,170,255,.05),rgba(0,0,0,0) 40%),#070a14;box-shadow:inset 0 0 0 2px #2a2214,inset 0 0 0 4px #4a3520;}',
'#s-car .cr-aw:not(.cr-awrow):not(.cr-known) .cr-awgrid{padding-bottom:2px;background:repeating-linear-gradient(180deg,transparent 0 55px,#8a5c34 55px 58px,#5a3a1e 58px 62px);}',
'#s-car .cr-awi{box-shadow:inset 0 2px 0 rgba(255,255,255,.08);}',
'#s-car .cr-awcap{color:var(--k-gold);font-weight:700;}',
'/* the people: a face for every name */',
'#s-car .cr-ppl li{grid-template-columns:36px minmax(0,1fr) 92px;align-items:center;padding:10px 0;}',
'#s-car .cr-ppl .note{grid-column:2/-1;}',
'#s-car .cr-ava{width:36px;height:36px;display:grid;place-items:center;font:400 10px var(--k-f-pixel);color:#fff;background:linear-gradient(180deg,#3a4677,#26305a);box-shadow:inset 0 0 0 2px #4a5c99,inset 0 -3px 0 rgba(0,0,0,.3);}',
'#s-car .cr-ava.good{background:linear-gradient(180deg,#2f8a63,#1d5c42);box-shadow:inset 0 0 0 2px #3ecf8e,inset 0 -3px 0 rgba(0,0,0,.3);}',
'#s-car .cr-ava.bad{background:linear-gradient(180deg,#8a3434,#5c1f1f);box-shadow:inset 0 0 0 2px #ff6b6b,inset 0 -3px 0 rgba(0,0,0,.3);}',
'/* the news: every item a clipping */',
'#s-car .cr-feed li{border-top:0;margin:0 0 6px;padding:9px 11px;background:rgba(255,255,255,.03);box-shadow:inset 0 0 0 1px rgba(143,160,214,.1);}',
'#s-car .cr-feed .src{display:table;margin:0 0 5px;padding:3px 6px;font:400 10px/1.4 var(--k-f-pixel);color:#05070d;background:var(--k-trust);}',
'#s-car .cr-feed li.you{box-shadow:inset 3px 0 0 var(--k-accent),inset 0 0 0 1px rgba(255,140,40,.25);}',
'#s-car .cr-list li{border-top:0;margin:0 0 3px;padding:7px 8px;background:rgba(255,255,255,.025);}',
'#s-car .cr-list li .yr{padding:2px 4px;background:#05070d;color:#ffb347;text-align:center;margin-right:8px;}',
'#s-car .cr-sub{display:flex;align-items:center;gap:8px;color:#fff;font:400 10px/1.5 var(--k-f-pixel);letter-spacing:.06em;}',
'#s-car .cr-sub::after{content:"";flex:1;height:2px;background:repeating-linear-gradient(90deg,rgba(143,160,214,.3) 0 4px,transparent 4px 8px);}',
'/* THE HALL CARD: a ceremony. Gold rays turn behind him, the verdict is cast',
'   in gold and his name is on a ribbon. */',
/* THE HALL CARD IS A PREMIUM CARD. A cast metal frame (gold for the Hall,
   the club's colour in metal for everyone else) with a dark keyline and a
   pixel notch at each corner, a card inside it on its own set drawn at the
   card's shape (fitHall: the Hall's own room for a Hall of Famer, his arena
   for the rest, the floor under his feet), and a foil sheen that crosses it
   now and then. Weight is colour and light: nothing on it moves a line of
   what it says. */
'#s-car .k-panel.cr-final{--cr-f1:#fff1b8;--cr-f2:#e3ad35;--cr-f3:#6e4705;padding:6px;overflow:visible;',
'  background:linear-gradient(150deg,var(--cr-f1) 0%,var(--cr-f2) 14%,var(--cr-f3) 34%,var(--cr-f2) 52%,var(--cr-f1) 63%,var(--cr-f2) 76%,var(--cr-f3) 100%);',
'  box-shadow:0 -3px 0 0 #05070d,0 3px 0 0 #05070d,-3px 0 0 0 #05070d,3px 0 0 0 #05070d,inset 0 0 0 1px rgba(255,255,255,.35),0 12px 0 0 rgba(3,5,10,.7),0 0 44px color-mix(in srgb,var(--cr-f2) 28%,transparent);}',
'#s-car .cr-final.k-team{--cr-f1:color-mix(in srgb,var(--k-team-ring) 30%,#f4f6ff);--cr-f2:color-mix(in srgb,var(--k-team-ring) 80%,#8a93ad);--cr-f3:color-mix(in srgb,var(--k-team-1) 50%,#05070d);}',
'#s-car .cr-hcard{position:relative;overflow:hidden;background:#07091a;box-shadow:0 0 0 2px #05070d;}',
'#s-car .cr-hcard::after{content:"";position:absolute;inset:0;z-index:3;pointer-events:none;',
'  box-shadow:inset 0 0 0 2px #05070d,inset 0 0 0 4px color-mix(in srgb,var(--cr-f1) 55%,transparent),inset 0 0 60px rgba(0,0,0,.55);',
'  background:linear-gradient(var(--cr-f1),var(--cr-f1)) 6px 6px/8px 8px no-repeat,linear-gradient(var(--cr-f1),var(--cr-f1)) calc(100% - 6px) 6px/8px 8px no-repeat,',
'    linear-gradient(var(--cr-f1),var(--cr-f1)) 6px calc(100% - 6px)/8px 8px no-repeat,linear-gradient(var(--cr-f1),var(--cr-f1)) calc(100% - 6px) calc(100% - 6px)/8px 8px no-repeat;}',
'#s-car .cr-final .cr-hset{opacity:.78;}',
'#s-car .cr-final .cr-hset{justify-content:flex-start;align-items:flex-start;}',
'#s-car .cr-final .cr-hset img{flex:none;width:var(--cr-setw,auto);height:var(--cr-seth,100%);}',
'#s-car .cr-foil{position:absolute;inset:0;z-index:2;pointer-events:none;mix-blend-mode:screen;',
'  background:linear-gradient(112deg,transparent 0 38%,rgba(255,240,200,.0) 40%,rgba(255,240,200,.16) 46%,rgba(170,225,255,.12) 50%,rgba(255,170,230,.08) 53%,transparent 60% 100%) no-repeat;',
'  background-size:300% 100%;background-position:120% 0;animation:cr-foil 9s ease-in-out 1.2s infinite;}',
'@keyframes cr-foil{0%{background-position:120% 0;}30%,100%{background-position:-20% 0;}}',
'@media (prefers-reduced-motion:reduce){#s-car .cr-foil{animation:none;background-position:62% 0;}}',
'#s-car .cr-rays{position:absolute;left:50%;top:-180px;width:720px;height:720px;margin-left:-360px;pointer-events:none;opacity:.32;',
'  background:repeating-conic-gradient(from 0deg,rgba(255,209,102,.55) 0 6deg,transparent 6deg 18deg);',
'  -webkit-mask:radial-gradient(circle,#000 0,#000 18%,transparent 58%);mask:radial-gradient(circle,#000 0,#000 18%,transparent 58%);animation:cr-spin 60s linear infinite;}',
'#s-car .k-panel.k-team .cr-rays{background:repeating-conic-gradient(from 0deg,color-mix(in srgb,var(--k-team-ring) 70%,transparent) 0 6deg,transparent 6deg 18deg);opacity:.26;}',
'@keyframes cr-spin{to{transform:rotate(360deg);}}',
'@media (prefers-reduced-motion:reduce){#s-car .cr-rays{animation:none;}}',
'#s-car .cr-final .cr-hin{background:linear-gradient(180deg,rgba(5,7,13,.06) 0,rgba(5,7,13,.2) var(--cr-feet,40%),rgba(5,7,13,.7) calc(var(--cr-feet,40%) + 60px),rgba(5,7,13,.88) calc(var(--cr-feet,40%) + 200px),#0b0f22);}',
'#s-car .cr-final .eye{display:inline-block;padding:6px 10px;background:#05070d;box-shadow:inset 0 0 0 2px var(--k-gold);color:var(--k-gold);}',
'#s-car .cr-final .v{font-size:54px;color:#fff3c4;text-shadow:3px 3px 0 #8a5a00,6px 6px 0 #05070d,0 0 26px rgba(255,209,102,.45);}',
'#s-car .k-panel.k-team .cr-final .v,#s-car .cr-final.k-team .v{color:#fff;text-shadow:3px 3px 0 color-mix(in srgb,var(--k-team-1) 80%,#05070d),6px 6px 0 #05070d,0 0 22px color-mix(in srgb,var(--k-team-ring) 50%,transparent);}',
'#s-car .cr-final .nm span{display:inline-block;padding:7px 18px;color:var(--k-team-on);background:var(--k-team-1);box-shadow:inset 0 0 0 2px rgba(0,0,0,.25);',
'  clip-path:polygon(0 0,100% 0,96% 50%,100% 100%,0 100%,4% 50%);}',
'#s-car .cr-final .rtf-baller{filter:drop-shadow(0 8px 0 rgba(5,7,13,.6)) drop-shadow(0 0 16px rgba(255,209,102,.25));}',
'#s-car .cr-final p.cr-col{display:inline-block;margin:8px 4px 0;padding:5px 10px;font-size:13.5px;background:rgba(255,255,255,.05);box-shadow:inset 0 0 0 1px rgba(143,160,214,.2);}',
'#s-car .cr-epi p{position:relative;margin:0 0 8px;padding:10px 12px 10px 14px;background:#090c18;box-shadow:inset 3px 0 0 var(--k-gold),inset 0 0 0 1px rgba(255,209,102,.15);}',
'#s-car .cr-epi .k{font:400 10px/1.6 var(--k-f-pixel);color:var(--k-gold);letter-spacing:.06em;margin-bottom:5px;}',
'#s-car #cr-share{font-size:17px;min-height:56px;}',
'/* THE VAULT: a plaque wall. What you found is cast in gold; what you have',
'   not is a dark empty slot with a lock in it. */',
'#s-car .cr-vsum{padding:14px 16px;background:radial-gradient(120% 140% at 0% 0%,rgba(255,209,102,.14),transparent 60%),#0b0f22;}',
'#s-car .cr-vsum .k-num{font-size:34px;text-shadow:3px 3px 0 #6a4600,0 0 14px rgba(255,209,102,.4);}',
'#s-car .cr-vbar{height:14px;background:#05070d;box-shadow:0 0 0 2px #3a3018;}',
'#s-car .cr-vbar i{background:repeating-linear-gradient(90deg,#ffd166 0 6px,#e8b440 6px 8px);box-shadow:inset 0 2px 0 rgba(255,255,255,.35);}',
'#s-car .cr-shbar{height:8px;}',
'#s-car .cr-shelf > summary{padding:12px 4px 12px 10px;border-top:0;margin-top:6px;background:linear-gradient(90deg,rgba(255,209,102,.07),transparent 70%);box-shadow:inset 3px 0 0 var(--k-gold);}',
'#s-car .cr-vgrid{padding:10px 8px 12px;background:#070912;box-shadow:inset 0 -6px 0 #4a2f18,inset 0 -8px 0 #6b4526;}',
'#s-car .cr-sec > .cr-tabs:not(.k-itabs){margin:0 calc(var(--k-s-4)*-1) 14px;margin-top:calc(var(--k-s-4)*-1);padding:8px 8px 0;gap:4px;background:#080b16;border-bottom:3px solid var(--k-gold);}',
'#s-car .cr-sec > .cr-tabs:not(.k-itabs) .k-tab{color:var(--k-ink-3);background:linear-gradient(180deg,#1b2242,#131934);box-shadow:inset 0 0 0 2px #262f57;}',
'#s-car .cr-sec > .cr-tabs:not(.k-itabs) .k-tab[aria-selected="true"]{color:#fff;background:linear-gradient(180deg,#4a3c14,#2a210a);box-shadow:inset 0 3px 0 var(--k-gold),inset 0 0 0 2px #5c4a18;}',
'#s-car .cr-sec > .cr-tabs:not(.k-itabs) .k-tab[aria-selected="true"]::after{display:none;}',
'#s-car .cr-vgrid li{min-height:42px;}',
'#s-car .cr-vgrid li.got{color:#fff3c4;background:linear-gradient(180deg,#5c4614,#3a2c0c 60%,#2a2008);box-shadow:inset 0 0 0 2px var(--k-gold),inset 0 2px 0 rgba(255,236,170,.4),0 3px 0 #05070d;text-shadow:0 1px 0 #000;}',
'#s-car .cr-vgrid li.no{color:#58628a;background:#05070d;box-shadow:inset 0 3px 0 rgba(0,0,0,.6),inset 0 0 0 2px #1a2036;}',
'#s-car .cr-vgrid li.no .k-ico{opacity:.5;}',
'#s-car .cr-aentry{padding:8px 6px;margin:0 0 4px;background:rgba(255,255,255,.025);box-shadow:inset 0 0 0 1px rgba(143,160,214,.1);}',
'/* THE BUILDER: a player select screen. He stands on a lit podium, and the',
'   four steps are a track you move along. */',
'#s-car .cr-build .cr-pfig{background:#05070d;box-shadow:inset 0 0 0 2px var(--k-team-ring),0 4px 0 #05070d;}',
'#s-car .cr-build .cr-pfig::before{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;background:radial-gradient(60% 50% at 50% 0%,rgba(255,236,196,.28),transparent 70%);}',
'#s-car .cr-build .cr-pfig::after{content:"";position:absolute;left:12%;right:12%;bottom:2px;height:12px;z-index:0;background:radial-gradient(50% 50% at 50% 50%,color-mix(in srgb,var(--k-team-ring) 70%,transparent),transparent 72%);}',
'#s-car .cr-build .cr-pfig .rtf-baller{z-index:2;}',
'#s-car .cr-build .cr-povr .k-num{color:#fff;text-shadow:3px 3px 0 color-mix(in srgb,var(--k-team-1) 80%,#05070d);}',
'#s-car .cr-steps{position:relative;gap:6px;padding:4px 0 8px;}',
'#s-car .cr-stab{position:relative;background:linear-gradient(180deg,#1b2242,#131934);box-shadow:inset 0 0 0 2px #262f57,0 3px 0 #05070d;}',
'#s-car .cr-stab i{display:inline-grid;place-items:center;width:18px;height:18px;background:#05070d;color:var(--k-ink-2);}',
'#s-car .cr-stab.on{color:#160b02;background:linear-gradient(180deg,#ffe08c,#ffd166 60%,#e8b440);box-shadow:inset 0 0 0 2px #fff0bf,0 3px 0 #6a4600;}',
'#s-car .cr-stab.on i{background:#160b02;color:#ffd166;}',
'#s-car .cr-opt{background:linear-gradient(180deg,#1d2546,#151b36);}',
'#s-car .cr-opt.on{background:linear-gradient(180deg,#3a3014,#241d0c);}',
'#s-car .cr-build .lab{display:flex;align-items:center;gap:8px;font:400 10px/1.5 var(--k-f-pixel);color:#fff;letter-spacing:.06em;}',
'#s-car .cr-build .lab::after{content:"";flex:1;height:2px;background:repeating-linear-gradient(90deg,rgba(143,160,214,.3) 0 4px,transparent 4px 8px);}',
'#s-car .cr-name input{background:#05070d;}',
'#s-car .cr-cta{background:#070912;box-shadow:0 -16px 14px -4px rgba(7,9,18,.92);}',
'/* sheets wear the same plate */',
'#rtf-locker button{border-radius:0;}',
'.lk-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:8px;}',
'.lk-ban{position:relative;flex:1;min-width:0;height:128px;display:flex;align-items:flex-end;overflow:hidden;padding:0 0 10px 2px;}',
'.lk-rays{position:absolute;right:12%;top:50%;width:260px;height:260px;margin:-130px -130px 0 0;border-radius:50%;opacity:.3;pointer-events:none;background:repeating-conic-gradient(from 0deg,#f2c23a 0deg 7deg,transparent 7deg 22deg);-webkit-mask:radial-gradient(circle,#000 10%,transparent 62%);mask:radial-gradient(circle,#000 10%,transparent 62%);animation:lk-spin 30s linear infinite;}',
'@keyframes lk-spin{to{transform:rotate(360deg);}}',
'.lk-fan{position:absolute;right:4%;top:22px;width:150px;height:108px;}',
'.lk-fp{position:absolute;left:50%;top:6px;width:46px;margin-left:-23px;transform-origin:50% 140%;transform:rotate(calc((var(--i) - (var(--n) - 1) / 2) * 15deg)) translateY(calc(var(--i) * 0px));filter:drop-shadow(0 6px 8px rgba(0,0,0,.6));}',
'.lk-fp:nth-child(2){top:2px;}.lk-fp:nth-child(3){top:2px;}',
'.lk-fimg{width:100%;display:block;image-rendering:pixelated;}',
'.lk-fp::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,transparent 38%,rgba(255,255,255,.3) 50%,transparent 62%);background-size:260% 100%;mix-blend-mode:screen;animation:lk-foil 4.4s ease-in-out infinite;animation-delay:calc(var(--i) * .35s);}',
'@keyframes lk-foil{0%{background-position:120% 0;}60%,100%{background-position:-60% 0;}}',
'.lk-tt{position:relative;}',
'.lk-tt .k-h1{margin:0;text-shadow:0 3px 0 rgba(0,0,0,.6);}',
'.lk-sub{margin:4px 0 0;font:700 11px var(--k-f-text);text-transform:uppercase;letter-spacing:.12em;color:var(--k-gold);text-shadow:0 2px 0 rgba(0,0,0,.6);}',
/* the Locker's tabs stay at the top of the sheet as it scrolls, so Shop, Off
   court and On court are one tap away from the bottom of a long closet */
'.lk-tabs{position:sticky;top:calc(-1 * var(--k-s-5));z-index:4;background:var(--k-panel);margin-left:calc(-1 * var(--k-s-4));margin-right:calc(-1 * var(--k-s-4));padding:6px var(--k-s-4) 0;}',
'.lk-tabs .k-tab{display:inline-flex;flex-direction:column;align-items:center;gap:4px;}',
'.lk-ti{width:22px;height:22px;image-rendering:pixelated;opacity:.7;}',
'.lk-tabs .k-tab[aria-selected="true"] .lk-ti{opacity:1;filter:drop-shadow(0 0 6px rgba(242,194,58,.7));}',
'@media (prefers-reduced-motion:reduce){.lk-rays,.lk-fp::after{animation:none!important;}}',
'#cr-sheet .k-sheet,#rtf-locker .k-sheet{box-shadow:0 -3px 0 0 var(--k-team-ring),inset 0 2px 0 rgba(255,255,255,.06);}',
/* ═══ CAREER PATHS: your moves, shades of, the card back, deals, endings ═══ */
/* the stage button: the one that opens your moves, lit, with a count */
'.cr-acts .cr-mvbtn{flex:1 1 100%;display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:50px;font-size:14px;letter-spacing:.08em;}',
'.cr-mvbtn i{min-width:24px;height:22px;padding:0 6px;font:400 10px/22px var(--k-f-pixel);font-style:normal;color:#ffd166;background:#05070d;box-shadow:inset 0 0 0 2px #2a1a08;}',
'@media (min-width:720px){.cr-acts .cr-mvbtn{flex:1 1 0;}}',
/* the sheet: wider on a desktop, two tiles a row */
'@media (min-width:760px){#cr-sheet .k-sheet.cr-mvsheet{max-width:780px;}#cr-sheet .cr-mvlist{grid-template-columns:1fr 1fr;}}',
'.cr-mvhead .cash{margin-bottom:12px!important;}',
'.cr-mvtabs{display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;margin:0 0 12px;padding:6px 6px 0;background:#080b16;border-bottom:3px solid var(--k-frame);}',
'.cr-mvtab{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;min-height:58px;padding:7px 2px 6px;font:800 11px var(--k-f-text);letter-spacing:.06em;text-transform:uppercase;color:var(--k-ink-2);',
'  background:linear-gradient(180deg,#1b2242,#131934);box-shadow:inset 0 0 0 2px #262f57;border:0;cursor:pointer;}',
'.cr-mvtab i{position:absolute;top:4px;right:4px;min-width:16px;height:16px;padding:0 3px;font:400 10px/16px var(--k-f-pixel);font-style:normal;color:#05070d;background:var(--g);}',
'.cr-mvtab.none{opacity:.45;}.cr-mvtab.none i{display:none;}',
'.cr-mvtab[aria-selected="true"]{color:#fff;background:linear-gradient(180deg,color-mix(in srgb,var(--g) 30%,#1b2242),#151b36);box-shadow:inset 0 3px 0 var(--g),inset 0 0 0 2px color-mix(in srgb,var(--g) 50%,#262f57);}',
'.cr-mvtab[aria-selected="true"]::after{display:none;}',
'.cr-mvtab:focus-visible{outline:2px solid var(--k-gold);outline-offset:2px;}',
'.cr-mvlist{list-style:none;margin:0 0 12px;padding:0;display:grid;gap:8px;}',
'.cr-mv{display:grid;grid-template-columns:52px minmax(0,1fr);gap:12px;align-items:center;width:100%;min-height:76px;padding:10px 12px 10px 10px;border:0;text-align:left;cursor:pointer;color:var(--k-ink);font:inherit;',
'  background:linear-gradient(180deg,#1d2546,#151b36);box-shadow:inset 4px 0 0 var(--g),inset 0 0 0 2px #29335e,0 3px 0 #05070d;transition:box-shadow var(--k-m-snap),transform var(--k-m-snap);}',
'.cr-mv:hover,.cr-mv:focus-visible{outline:none;box-shadow:inset 4px 0 0 var(--g),inset 0 0 0 2px var(--g),0 3px 0 #05070d;}',
'.cr-mv:active{transform:translateY(2px);box-shadow:inset 4px 0 0 var(--g),inset 0 0 0 2px var(--g);}',
'.cr-mvic{display:grid;place-items:center;width:52px;height:52px;background:color-mix(in srgb,var(--g) 18%,#0a0e1c);box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--g) 45%,transparent),inset 0 -3px 0 rgba(0,0,0,.3);}',
'.cr-mvic.big{float:right;width:72px;height:72px;margin:0 0 8px 12px;}',
'.cr-mvt{min-width:0;display:grid;gap:3px;}',
'.cr-mvt b{font:800 15.5px/1.25 var(--k-f-text);color:#fff;}',
'.cr-mvt small{font:600 12.5px/1.35 var(--k-f-text);color:var(--k-ink-2);}',
'.cr-mvchips{display:flex;flex-wrap:wrap;gap:4px;margin-top:3px;}',
'.cr-mvchip{padding:2px 6px;font:800 10.5px/1.4 var(--k-f-text);letter-spacing:.04em;color:var(--k-ink);background:rgba(143,160,214,.14);}',
'.cr-mvchip.dec{color:#120b04;background:var(--g);}',
'.cr-mvchip.why{color:#ffd0a0;background:rgba(255,140,40,.12);box-shadow:inset 0 0 0 1px rgba(255,160,80,.45);}',
'.cr-mv.is-off{background:#0d1122;box-shadow:inset 4px 0 0 #3a4366,inset 0 0 0 2px #1f2645;}',
'.cr-mv.is-off .cr-mvic{filter:grayscale(1);opacity:.55;}',
'.cr-mv.is-off b{color:var(--k-ink-2);}',
'.cr-dnone{margin:4px 2px 12px;}',
/* the decision a move is */
'.cr-mvdec{margin:0 0 14px;background:radial-gradient(120% 80% at 50% 0%,color-mix(in srgb,var(--g) 18%,transparent),transparent 65%),#0c1022;box-shadow:0 0 0 2px var(--g),0 0 0 4px #05070d,0 0 26px color-mix(in srgb,var(--g) 25%,transparent);}',
'.cr-mvband{display:flex;align-items:center;gap:8px;padding:9px 14px;font:400 10px/1.2 var(--k-f-pixel);letter-spacing:.06em;text-transform:uppercase;color:#120b04;background:var(--g);}',
'.cr-mvdbody{padding:16px;}',
'.cr-mvdbody::after{content:"";display:block;clear:both;}',
'.cr-mvdbody .k-h1{font-size:34px;line-height:1;color:#fff;text-shadow:0 3px 0 #05070d;margin:0 0 8px;}',
'.cr-mvdbody .k-h1:focus{outline:none;}',
'.cr-mvdbody > p{margin:0 0 12px;font-size:15.5px;line-height:1.5;color:#d9dcef;}',
'.cr-mvfacts{clear:both;display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:0;}',
'.cr-mvfacts div{padding:8px 10px;background:#05070d;box-shadow:inset 3px 0 0 var(--g);}',
'.cr-mvfacts div.wide{grid-column:1/-1;}',
'.cr-mvfacts dt{font:400 10px/1.4 var(--k-f-pixel);letter-spacing:.06em;color:var(--k-ink-3);text-transform:uppercase;}',
'.cr-mvfacts dd{margin:4px 0 0;font:700 14.5px/1.35 var(--k-f-text);color:#fff;}',
'.cr-mvwhy{display:flex;align-items:center;gap:8px;margin:12px 0 0;padding:8px 10px;font:700 13.5px var(--k-f-text);color:#ffd0a0;background:rgba(255,140,40,.1);box-shadow:inset 0 0 0 1px rgba(255,160,80,.45);}',
'.cr-mvgo .k-btn{min-height:56px;}',
'.cr-mvgo .k-btn:first-child{flex:2 1 200px;font-size:16px;letter-spacing:.08em;}',
/* deals and brand marks */
'.cr-bmark{flex:none;display:inline-grid;place-items:center;width:40px;height:40px;background:#f4f1e8;box-shadow:inset 0 0 0 2px #05070d,inset 0 -4px 0 rgba(0,0,0,.18);}',
'.cr-bmark.big{width:56px;height:56px;}',
'.cr-deals{margin:0 0 14px;}.cr-deals .cr-sub{margin-top:4px;}.cr-lifeline + .cr-deals{margin-top:18px;}',
'.cr-dlist,.cr-cbbrands{list-style:none;margin:0;padding:0;display:grid;gap:4px;}',
'.cr-deal,.cr-cbbrands li{display:grid;grid-template-columns:40px minmax(0,1fr) auto auto;gap:10px;align-items:center;padding:7px 10px 7px 7px;background:rgba(255,255,255,.03);box-shadow:inset 3px 0 0 var(--k-gold),inset 0 0 0 1px rgba(255,209,102,.16);}',
'.cr-deal.shoe{grid-template-columns:40px minmax(0,1fr) auto;}',
'.cr-deal .who,.cr-cbbrands .who{min-width:0;display:grid;}',
'.cr-deal .who b,.cr-cbbrands .who b{font:800 14.5px/1.25 var(--k-f-text);color:#fff;overflow-wrap:anywhere;}',
'.cr-deal small,.cr-cbbrands small{font:600 11.5px/1.3 var(--k-f-text);color:var(--k-ink-2);}',
'.cr-deal .pay,.cr-deal .end,.cr-cbbrands .v{display:grid;text-align:right;}',
'.cr-deal .pay b,.cr-deal .end b,.cr-cbbrands .v b{font:400 10px/1.5 var(--k-f-pixel);color:#ffb347;white-space:nowrap;}',
'@media (max-width:380px){.cr-deal,.cr-cbbrands li{grid-template-columns:40px minmax(0,1fr) auto;}.cr-deal .end,.cr-cbbrands .v:last-child{grid-column:2/-1;text-align:left;display:flex;gap:6px;align-items:baseline;}}',
/* a brand on the deal card wears its mark */
'.cr-choice.cr-hasmark .cr-bmark{margin:0 2px 0 -2px;}',
/* cards that carry a line above the title: an ending, a move, the brands */
'#s-car .cr-card .cr-cbody > p.cr-eye{margin:0 0 6px;font:400 10px/1.5 var(--k-f-pixel);letter-spacing:.06em;text-transform:uppercase;color:var(--cr-edge);}',
'.cr-card.cr-mvcard,.cr-card.cr-end{box-shadow:0 0 0 2px var(--cr-edge),0 0 0 4px #05070d,0 0 30px color-mix(in srgb,var(--cr-edge) 32%,transparent),0 14px 30px rgba(3,5,10,.6);}',
'.cr-card.cr-mvcard{background:radial-gradient(120% 70% at 50% 0%,color-mix(in srgb,var(--cr-edge) 18%,transparent),transparent 60%),linear-gradient(180deg,#171a2c,#100f1d 55%,#0d0c17);}',
'.cr-card.cr-dealcard{--cr-edge:var(--k-gold);--cr-edge-ink:#1a1303;}',
/* THE ENDINGS: the weight is colour and light, never height */
'.cr-card.end-inj{--cr-edge:#ff5a4e;--cr-edge-ink:#1a0505;background:radial-gradient(120% 70% at 50% 0%,rgba(229,72,63,.24),transparent 62%),linear-gradient(180deg,#1f1016,#120c15 60%,#0b0a12);}',
'.cr-card.end-top{--cr-edge:var(--k-gold);--cr-edge-ink:#1a1303;background:linear-gradient(180deg,#241c0c,#141019 60%,#0d0c17);}',
'.cr-card.end-ret{--cr-edge:#b79bff;--cr-edge-ink:#120a24;background:radial-gradient(130% 70% at 50% 0%,rgba(155,123,234,.22),transparent 62%),linear-gradient(180deg,#1b1530,#110f1f 60%,#0b0a14);}',
'.cr-card.end-wait{--cr-edge:#9fb0e0;--cr-edge-ink:#0b0e1a;background:radial-gradient(130% 70% at 50% 0%,rgba(143,160,214,.18),transparent 62%),linear-gradient(180deg,#141a2c,#0e1120 60%,#0a0c15);}',
'.cr-card.cr-end .cr-band{position:relative;}',
'.cr-card.end-inj .cr-band::after{content:"";position:absolute;left:0;right:0;bottom:0;height:3px;background:linear-gradient(90deg,transparent,#fff 50%,transparent) 0 0/35% 100% no-repeat;animation:cr-ekg 1.8s steps(18) infinite;opacity:.7;}',
'@keyframes cr-ekg{from{background-position:-40% 0;}to{background-position:140% 0;}}',
'.cr-card.end-top::before{content:"";position:absolute;left:50%;top:-220px;width:560px;height:560px;margin-left:-280px;pointer-events:none;opacity:.2;',
'  background:repeating-conic-gradient(from 0deg,rgba(255,209,102,.7) 0 6deg,transparent 6deg 18deg);-webkit-mask:radial-gradient(circle,#000 0,#000 16%,transparent 56%);mask:radial-gradient(circle,#000 0,#000 16%,transparent 56%);animation:cr-spin 50s linear infinite;}',
'.cr-card.cr-end .cr-cbody{position:relative;}',
'.cr-card.cr-end .k-h1{font-size:34px;}',
'.cr-etag{display:inline-flex;align-items:center;gap:5px;margin:0 0 3px;font:400 10px/1.4 var(--k-f-pixel);letter-spacing:.06em;text-transform:uppercase;color:var(--k-ink-2);}',
'.cr-etag + .cr-ol{display:block;}',
'.cr-choice.cr-last{background:linear-gradient(180deg,color-mix(in srgb,var(--cr-edge) 22%,#1d1830),#14111f);box-shadow:inset 0 0 0 2px var(--cr-edge),inset 0 -4px 0 rgba(0,0,0,.3);}',
'.cr-choice.cr-last .cr-etag{color:var(--cr-edge);}',
'@media (max-width:719px){',
'  #s-car .cr-card.cr-mvcard,#s-car .cr-card.cr-end{box-shadow:0 -2px 0 0 var(--cr-edge),0 -4px 0 0 #05070d,0 -16px 34px color-mix(in srgb,var(--cr-edge) 28%,transparent),0 -24px 40px rgba(3,5,10,.7);}',
'  #s-car .cr-card.cr-end .k-h1{font-size:26px;}',
'  #s-car .cr-card .cr-cbody > p.cr-eye{margin:0 0 4px;font-size:10px;}',
'  #s-car .cr-card.end-top::before{top:-260px;}',
'}',
'@media (prefers-reduced-motion:reduce){.cr-card.end-inj .cr-band::after,.cr-card.end-top::before{animation:none;}}',
/* SHADES OF: three plates turn over, one at a time */
'.cr-shades{position:relative;margin:0 var(--k-px) 18px;padding:12px 12px 10px;text-align:center;overflow:hidden;',
'  background:radial-gradient(90% 120% at 50% 0%,rgba(255,209,102,.16),transparent 62%),#090c1a;box-shadow:0 0 0 3px var(--k-gold),0 0 0 5px #05070d,0 0 30px rgba(255,209,102,.2),0 8px 0 5px rgba(3,5,10,.75);}',
'.cr-shh{display:flex;align-items:center;gap:10px;margin:0 0 10px;font:400 10px/1.4 var(--k-f-pixel);letter-spacing:.08em;text-transform:uppercase;color:var(--k-gold);}',
'.cr-shh::before,.cr-shh::after{content:"";flex:1;height:2px;background:repeating-linear-gradient(90deg,rgba(255,209,102,.55) 0 4px,transparent 4px 8px);}',
'.cr-shl{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;perspective:600px;}',
'.cr-shades.shift .cr-shl{grid-template-columns:1fr;max-width:340px;margin:0 auto;}',
'.cr-shp{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:86px;padding:10px 6px;',
'  background:linear-gradient(180deg,#2a2412,#15110a);box-shadow:inset 0 0 0 2px #6a4f18,inset 0 3px 0 rgba(255,236,170,.25),0 4px 0 #05070d;}',
'.cr-shp .no{font:400 12px/1 var(--k-f-pixel);color:#05070d;background:var(--k-gold);padding:4px 6px;}',
'.cr-shp .nm{font:400 18px/1.05 var(--k-f-display);text-transform:uppercase;letter-spacing:.02em;color:#fff3c4;text-shadow:2px 2px 0 #05070d;overflow-wrap:anywhere;}',
'@media (min-width:720px){.cr-shp .nm{font-size:26px;}.cr-shp{min-height:104px;}}',
'.cr-shades.play .cr-shl li{animation:cr-shflip 520ms steps(6,end) both;animation-delay:calc(250ms + var(--i) * 420ms);}',
'.cr-shades.play .cr-shl li .cr-shp{animation:cr-shglow 900ms ease-out both;animation-delay:calc(700ms + var(--i) * 420ms);}',
'@keyframes cr-shflip{from{opacity:0;transform:rotateY(90deg);}to{opacity:1;transform:none;}}',
'@keyframes cr-shglow{0%{box-shadow:inset 0 0 0 2px #ffd166,inset 0 3px 0 rgba(255,236,170,.25),0 4px 0 #05070d,0 0 24px rgba(255,209,102,.7);}100%{box-shadow:inset 0 0 0 2px #6a4f18,inset 0 3px 0 rgba(255,236,170,.25),0 4px 0 #05070d;}}',
'.cr-shnote{margin:9px 0 0;font:600 12.5px/1.35 var(--k-f-text);color:var(--k-ink-2);}',
/* THE BACK OF THE CARD: a ruled card back, rows not prose */
'#s-car .cr-cback{padding:0;margin:0 var(--k-px) 18px;background:repeating-linear-gradient(135deg,rgba(255,255,255,.018) 0 6px,transparent 6px 12px),#0b0f20;}',
'.cr-cbhead{display:flex;align-items:center;gap:10px;padding:10px 14px;background:var(--k-team-1);color:var(--k-team-on);box-shadow:inset 0 -3px 0 rgba(0,0,0,.25);}',
'.cr-cbhead .no{font:400 12px/1 var(--k-f-pixel);padding:5px 6px;background:#05070d;color:#ffd166;}',
'.cr-cbhead b{min-width:0;flex:1;font:400 20px/1.05 var(--k-f-display);text-transform:uppercase;overflow-wrap:anywhere;}',
'.cr-cbhead .yr{font:800 10.5px var(--k-f-text);letter-spacing:.1em;white-space:nowrap;opacity:.85;}',
'.cr-cbsec{padding:12px 14px 14px;}',
'.cr-cbsec + .cr-cbsec{border-top:2px dashed rgba(143,160,214,.2);}',
'.cr-cbh{margin:0 0 8px;font:400 10px/1.5 var(--k-f-pixel);letter-spacing:.06em;text-transform:uppercase;color:var(--k-gold);}',
'.cr-cbcomps{list-style:none;margin:0;padding:0;display:grid;gap:4px;}',
'.cr-cbcomps li{display:flex;align-items:center;gap:10px;padding:8px 10px 8px 8px;background:rgba(255,255,255,.03);box-shadow:inset 0 0 0 1px rgba(143,160,214,.12);}',
'.cr-cbcomps .rk{flex:none;display:grid;place-items:center;width:28px;height:28px;font:400 11px var(--k-f-pixel);color:#05070d;background:#8fa0d6;}',
'.cr-cbcomps li:first-child .rk{background:var(--k-gold);}',
'.cr-cbcomps .nm{min-width:0;flex:1;font:400 20px/1.05 var(--k-f-display);text-transform:uppercase;color:#fff;overflow-wrap:anywhere;}',
'.cr-cbcomps i{flex:none;font:400 10px/1.4 var(--k-f-pixel);font-style:normal;letter-spacing:.06em;color:var(--k-gold);text-transform:uppercase;}',

/* THE APP SHELL (lifeView, shellHtml). The site bar and footer go while the
   career screen is up, and come back with any other screen. The shell shows
   only over a career in progress (.cr-app); the builder, the Hall and the
   Vault keep their own top. */
'#cr-shell{display:none;}',
'body:has(#s-car.active.cr-app) #cr-shell{display:block;}',
'body:has(#s-car.active) .appbar,body:has(#s-car.active) footer.legal{display:none;}',
'html:has(#s-car.active.cr-app){scroll-padding-top:calc(104px + env(safe-area-inset-top,0px));scroll-padding-bottom:calc(76px + env(safe-area-inset-bottom,0px));}',
'#s-car.cr-app{--cr-tabs:64px;padding-top:calc(106px + env(safe-area-inset-top,0px) + 8px);padding-bottom:calc(var(--cr-tabs) + env(safe-area-inset-bottom,0px) + 16px);}',
'@media (min-width:920px){#s-car.cr-app{--cr-tabs:0px;padding-top:calc(106px + env(safe-area-inset-top,0px) + 16px);}',
'  .wrap:has(#s-car.active.cr-app){margin-left:max(104px,calc((100vw - 1040px) / 2));}}',
'@media (min-width:1240px){.wrap:has(#s-car.active.cr-app){margin-left:max(104px,calc((100vw - 1160px) / 2));}}',
'body:has(#s-car.active.cr-app) .k-toasts{bottom:var(--cr-toast-b,calc(80px + env(safe-area-inset-bottom,0px)));}',
'body:has(#s-car.active.cr-app) .k-toast{pointer-events:none;}',
'body:has(#s-car.active.cr-app) .k-lane:not(.foot){top:calc(env(safe-area-inset-top,0px) + 100px);}',
/* the tray and the next button stand on the tab bar */
'@media (max-width:719px){#s-car.cr-app .cr-card{bottom:calc(var(--cr-tabs) + env(safe-area-inset-bottom,0px));padding-bottom:0;}',
'  #s-car.cr-app.cr-has-tray::before{bottom:calc(var(--cr-tray,0px) + var(--cr-tabs) + env(safe-area-inset-bottom,0px));}',
'  #s-car.cr-app.cr-has-tray .cr-grid{padding-bottom:calc(var(--cr-tray,0px) + 12px);}}',
'#s-car.cr-app .cr-dock{bottom:calc(var(--cr-tabs) + env(safe-area-inset-bottom,0px));padding-bottom:10px;}',
/* one screen, five views of it */
'#s-car.cr-app .cr-feedh,#s-car.cr-app .cr-pageh,#s-car.cr-app .cr-me{display:none;}',
'#s-car.cr-app .cr-feedh{align-items:center;gap:8px;margin:0 0 10px;}',
'#s-car.cr-app .cr-pageh{margin:4px var(--k-px) 12px;font-size:32px;line-height:1;color:#fff;}',
'#s-car.cr-app[data-ctab="now"] .cr-rtfold,#s-car.cr-app[data-ctab="now"] .cr-tabs{display:none;}',
'#s-car.cr-app[data-ctab="now"] .cr-feedh{display:flex;}',
'@media (max-width:919px){#s-car.cr-app[data-ctab="now"] .cr-id{display:none;}',
'  #s-car.cr-app[data-ctab="now"] .cr-grid{display:flex;flex-direction:column;}',
'  #s-car.cr-app[data-ctab="now"] .cr-main{display:contents;}',
'  #s-car.cr-app[data-ctab="now"] .cr-shades{order:0;}#s-car.cr-app[data-ctab="now"] .cr-stage{order:2;}#s-car.cr-app[data-ctab="now"] .cr-facts{order:4;}',
  /* the meters before the season's figures: what a press moved is what has to be seen over Age up */
'  #s-car.cr-app[data-ctab="now"] .cr-side{order:3;}#s-car.cr-app[data-ctab="now"] .cr-tabsec{order:5;}#s-car.cr-app[data-ctab="now"] .cr-dock{order:6;}}',
'#s-car.cr-app[data-ctab="team"] .cr-grid > :not(.cr-main),#s-car.cr-app[data-ctab="legacy"] .cr-grid > :not(.cr-main){display:none;}',
'#s-car.cr-app[data-ctab="team"] .cr-main > :not(.cr-tabsec):not(.cr-pageh),#s-car.cr-app[data-ctab="legacy"] .cr-main > :not(.cr-tabsec):not(.cr-pageh){display:none;}',
'#s-car.cr-app[data-ctab="team"] .cr-pageh,#s-car.cr-app[data-ctab="legacy"] .cr-pageh{display:block;}',
'#s-car.cr-app[data-ctab="team"] .cr-tabs [data-tg]:not([data-tg="team"]),#s-car.cr-app[data-ctab="legacy"] .cr-tabs [data-tg]:not([data-tg="legacy"]){display:none;}',
'@media (min-width:920px){#s-car.cr-app[data-ctab="team"] .cr-grid,#s-car.cr-app[data-ctab="legacy"] .cr-grid{display:block;}}',
'#s-car.cr-app[data-ctab="me"] .cr-shades,#s-car.cr-app[data-ctab="me"] .cr-stage,#s-car.cr-app[data-ctab="me"] .cr-facts,#s-car.cr-app[data-ctab="me"] .cr-tabsec,#s-car.cr-app[data-ctab="me"] .cr-dock{display:none;}',
'#s-car.cr-app[data-ctab="me"] .cr-me{display:block;}',
'#s-car.cr-app .cr-me{padding:12px 4px 4px;}#s-car.cr-app .cr-me > .k-eyebrow{margin:0 10px 8px;}',
/* Your moves is a tab: the same sheet, laid flat between the bars */
'#cr-sheet.cr-flat{position:fixed;top:calc(106px + env(safe-area-inset-top,0px));bottom:calc(var(--cr-tabs) + env(safe-area-inset-bottom,0px));left:0;right:0;z-index:30;display:block;',
'  overflow-y:auto;overscroll-behavior:contain;background:var(--k-floor);}',
'#cr-sheet.cr-flat[hidden]{display:none;}',
/* a screen between the bars, not a sheet: no scrim, so nothing to dim or soften */
'#cr-sheet.cr-flat{animation:none;-webkit-backdrop-filter:none;backdrop-filter:none;}',
'#cr-sheet.cr-flat .k-sheet{max-width:560px;max-height:none;overflow:visible;margin:0 auto;box-shadow:none;animation:none;background:none;}',
'#cr-sheet.cr-flat #cr-sheet-x{display:none;}',
'.cr-a2h{margin:12px 0 16px;padding-left:22px;color:var(--k-ink);font:600 15px/1.45 var(--k-f-text);}.cr-a2h li{margin:6px 0;}',
/* motion (batch 3): a tab fades in; the Moves screen fades in; the grid keeps
   its class through a patch, so the fade is removed when it ends */
'#cr-body > .cr-grid.cr-tabin{animation:cr-tabin 140ms var(--k-e-quick) both;}',
'@keyframes cr-tabin{from{opacity:.25;}to{opacity:1;}}',
'#cr-sheet.cr-flat .k-sheet{animation:cr-tabin 140ms var(--k-e-quick) both;}',
'@media (prefers-reduced-motion:reduce){#cr-body > .cr-grid.cr-tabin,#cr-sheet.cr-flat .k-sheet{animation:none;}}',
/* on a desktop it stands in the column every other tab stands in (.wrap, above): the same left edge, the same width */
'@media (min-width:920px){#cr-sheet.cr-flat{left:88px;}#cr-sheet.cr-flat .k-sheet{width:auto;max-width:1040px;margin:0 0 0 calc(max(104px,(100vw - 1040px) / 2) - 88px);padding:20px 16px 24px;}',
'  #cr-sheet.cr-flat .cr-mvlist{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;}}',
'@media (min-width:1240px){#cr-sheet.cr-flat .k-sheet{max-width:1160px;margin-left:calc(max(104px,(100vw - 1160px) / 2) - 88px);}}',
/* DESKTOP SPACING (2026-12-23), each a fault a 1440px window showed:
   the rotation put 700px between a name and his numbers, so the bench stands
   beside the starters; a heading runs edge to edge like every other panel's;
   the last fact of an odd number takes the row; two things for sale in a row
   are one height. check-career 7d holds them. */
'@media (min-width:920px){#s-car.cr-app .cr-tabsec .cr-rot{grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-flow:row dense;column-gap:16px;align-items:start;}',
'  #s-car.cr-app .cr-tabsec .cr-rot > li{grid-column:1;}#s-car.cr-app .cr-tabsec .cr-rot > .cr-rot-sep,#s-car.cr-app .cr-tabsec .cr-rot > .cr-rot-sep ~ li{grid-column:2;}',
'  #s-car.cr-app .cr-tabsec .cr-rot > .cr-rot-sep{display:grid;margin-top:0;color:var(--k-ink-3);}#s-car.cr-app .cr-tabsec .cr-rot > .cr-rot-sep .v{display:block;}',
'  #s-car.cr-app .cr-tabsec > .cr-feedh{margin:0 calc(var(--k-s-4)*-1) 12px;}#s-car.cr-app .cr-me > .k-eyebrow{margin:-12px -4px 8px;}',
'  #s-car .cr-spec > div:last-child:nth-child(odd){grid-column:1 / -1;}',
'  #s-car .cr-wlist > li{display:grid;}}',
/* a folded panel's heading is as wide as its panel: the strip's own margins are for a panel 16px in, and a fold is 10 */
'#s-car details.cr-sec.k-fold > summary.k-eyebrow{margin:-8px -10px;}#s-car details.cr-sec.k-fold[open] > summary.k-eyebrow{margin-bottom:12px;}',
/* AGE UP: the word, and under it what comes first */
'#s-car .cr-age{flex-direction:column;gap:6px;padding-top:11px;padding-bottom:10px;}',
'#s-car .cr-age .cr-age-w{display:inline-flex;align-items:center;gap:10px;font-size:20px;line-height:1;letter-spacing:.12em;}',
'#s-car .cr-age .cr-age-n{display:block;max-width:100%;font:800 14px/1.2 var(--k-f-text);letter-spacing:.02em;text-transform:none;text-shadow:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
/* the feed's fold: the league's news and the lines past the headlines */
'#s-car .cr-beats li.cr-fold{padding-top:0;padding-bottom:0;}',
'#s-car .cr-beats li.cr-fold:before{top:17px;background:#11162b;box-shadow:inset 0 0 0 2px var(--k-ink-3),0 0 0 3px #11162b;}',
'.cr-fold summary{display:flex;align-items:center;gap:8px;min-height:44px;cursor:pointer;list-style:none;font:800 11px/1.2 var(--k-f-text);letter-spacing:.1em;text-transform:uppercase;color:var(--k-ink-2);}',
'.cr-fold summary::-webkit-details-marker{display:none;}',
'.cr-fold summary b{margin-left:auto;color:var(--k-accent);}',
'.cr-fold details[open] summary .op,.cr-fold details:not([open]) summary .cl{display:none;}',
'.cr-fold ul{list-style:none;margin:0;padding:0 0 8px;}',
'#s-car .cr-beats .cr-fold ul li{padding:5px 0;font-size:13.5px;color:var(--k-ink-2);font-weight:400;animation:none;}',
'#s-car .cr-beats .cr-fold ul li:before,#s-car .cr-beats .cr-fold ul li::after{display:none;}',
/* THE YEAR SUMMARY: the back of a trading card, in the club the year was played for */
'#cr-sheet .k-sheet.cr-yr{display:flex;flex-direction:column;gap:10px;padding-top:0;padding-bottom:0;}',
'.cr-yr-head{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:center;margin:0 calc(var(--k-s-4)*-1);padding:14px var(--k-s-4) 12px;',
'  background:linear-gradient(180deg,var(--k-team-1) 0%,var(--k-team-1) 58%,rgba(0,0,0,.28) 100%),var(--k-team-1);color:var(--k-team-on);box-shadow:inset 0 -3px 0 0 var(--k-team-2);}',
'.cr-yr-age{display:flex;flex-direction:column;align-items:center;min-width:58px;padding:6px 8px 4px;background:rgba(5,7,13,.78);color:#fff;box-shadow:0 0 0 2px var(--k-team-2);}',
'.cr-yr-age small,.cr-yr-ovr small{font:400 10px/1.4 var(--k-f-pixel);letter-spacing:.08em;text-transform:uppercase;color:#c9d2e3;}',
'.cr-yr-age b{font:400 34px/1 var(--k-f-display);}',
'.cr-yr-who{min-width:0;}',
'#cr-sheet .cr-yr-who .k-eyebrow{margin:0 0 4px;color:inherit;font-size:10px;}',
'#cr-sheet .k-sheet.cr-yr .cr-yr-who h3{margin:0;font-size:26px;line-height:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
'.cr-yr-who p{margin:5px 0 0;font:700 12.5px/1.25 var(--k-f-text);}',
'.cr-yr-ovr{position:relative;display:flex;flex-direction:column;align-items:center;min-width:58px;padding:6px 8px 4px;background:rgba(5,7,13,.78);color:var(--k-gold);box-shadow:0 0 0 2px var(--k-gold);}',
'.cr-yr-ovr > b:first-child{font:400 34px/1 var(--k-f-display);}',
'.cr-yr-d{display:inline-flex;align-items:center;gap:3px;font:800 12px/1 var(--k-f-text);}',
'.cr-yr-d.up{color:var(--k-good);}.cr-yr-d.down{color:var(--k-bad);}',
'.cr-yr-ovr .cr-yr-d{margin-top:3px;font-size:13px;}',
'.cr-yr-moved{margin:0;font:700 14.5px/1.35 var(--k-f-text);color:var(--k-ink);}',
'.cr-yr-moved .up{color:var(--k-good);}.cr-yr-moved .down{color:var(--k-bad);}',
/* why a meter moved when the season was filed */
'.cr-yr-why{list-style:none;margin:0;padding:0;display:grid;gap:4px;}',
'.cr-yr-why li{display:grid;grid-template-columns:auto auto minmax(0,1fr) auto;align-items:center;gap:1px 8px;padding:5px 9px;background:rgba(143,160,214,.08);box-shadow:inset 3px 0 0 var(--k-ink-3);font:700 13.5px/1.25 var(--k-f-text);color:var(--k-ink);}',
'.cr-yr-why li.up{box-shadow:inset 3px 0 0 var(--k-good);}.cr-yr-why li.down{box-shadow:inset 3px 0 0 var(--k-bad);}',
'.cr-yr-why i,.cr-yr-why em{font-style:normal;color:var(--k-ink-2);}.cr-yr-why li > b{font:800 13.5px/1 var(--k-f-text);}.cr-yr-why li.up > b{color:var(--k-good);}.cr-yr-why li.down > b{color:var(--k-bad);}',
'.cr-yr-why small{grid-column:1 / -1;font:500 12.5px/1.3 var(--k-f-text);color:var(--k-ink-2);}',
'.cr-yr-why .cr-yr-aft{color:var(--k-ink);}',
'@media (min-width:640px){.cr-yr-why li{grid-template-columns:auto auto auto minmax(0,1fr) auto;}.cr-yr-why small{grid-column:4;grid-row:1;}.cr-yr-why .cr-yr-aft{grid-row:2;}.cr-yr-why li > b{grid-column:5;}}',
/* THE SUMMARY ON A DESKTOP (2026-12-23). With the closing rows on it the sheet
   ran 50 to 130px past a 900px window, the money and the meters under
   Continue, and 440px of empty window each side. It is two columns there. */
'.cr-yr-cols,.cr-yr-cols > div{display:contents;}',
'@media (min-width:920px){#cr-sheet .k-sheet.cr-yr:has(.cr-yr-cols){max-width:900px;}',
'  .cr-yr-cols{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start;margin-top:4px;}.cr-yr-cols > div{display:flex;flex-direction:column;gap:10px;min-width:0;}',
'  .cr-yr-cols .cr-yr-why li{grid-template-columns:auto auto minmax(0,1fr) auto;}.cr-yr-cols .cr-yr-why small{grid-column:1 / -1;grid-row:auto;}.cr-yr-cols .cr-yr-why li > b{grid-column:4;}}',
'.cr-yr-line{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;}',
'.cr-yr-line.sm{grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;}',
'.cr-yr-st{display:flex;flex-direction:column;align-items:center;min-width:0;padding:8px 2px 6px;background:rgba(143,160,214,.08);box-shadow:inset 0 2px 0 0 var(--k-team-ring);}',
'.cr-yr-st b{font:400 30px/1 var(--k-f-display);color:#fff;}',
'.cr-yr-st span{margin-top:4px;font:400 10px/1.4 var(--k-f-pixel);letter-spacing:.06em;color:var(--k-ink-2);}',
'.cr-yr-line.sm .cr-yr-st{padding:6px 0 4px;box-shadow:none;}',
'.cr-yr-line.sm .cr-yr-st b{font:800 13px/1.1 var(--k-f-text);}',
'.cr-yr-line.sm .cr-yr-st span{font-size:10px;}',
'.cr-yr-rec,.cr-yr-cash{display:grid;gap:6px;}',
'.cr-yr-rec{grid-template-columns:minmax(0,2fr) minmax(0,3fr);}',
'.cr-yr-cash{grid-template-columns:repeat(3,minmax(0,1fr));}',
'.cr-yr-cash.two{grid-template-columns:repeat(2,minmax(0,1fr));}',
'.cr-yr-rec > div,.cr-yr-cash > div{min-width:0;padding:7px 9px;background:rgba(143,160,214,.08);box-shadow:inset 2px 0 0 0 var(--k-team-ring);}',
'.cr-yr-rec small,.cr-yr-cash small{display:block;font:800 10px/1.2 var(--k-f-text);letter-spacing:.12em;text-transform:uppercase;color:var(--k-ink-2);}',
'.cr-yr-rec b,.cr-yr-cash b{display:inline-block;margin-top:3px;font:800 17px/1.15 var(--k-f-text);color:#fff;}',
'.cr-yr-rec b.w{display:flex;align-items:center;gap:6px;font-size:14.5px;line-height:1.2;}',
'.cr-yr-rec small span{margin-left:5px;letter-spacing:.04em;color:var(--k-ink);white-space:nowrap;}',
'.cr-yr-rec.champ > div{box-shadow:inset 2px 0 0 0 var(--k-gold);}.cr-yr-rec.champ b.w{color:var(--k-gold);}',
'.cr-yr-cash small .cr-yr-d{margin-left:6px;font-size:11px;letter-spacing:0;vertical-align:-1px;}',
/* a short phone: the same card, closer set, so the meters clear the button */
'@media (max-height:700px){#cr-sheet .k-sheet.cr-yr{gap:6px;}.cr-yr-head{padding-top:10px;padding-bottom:8px;}.cr-yr-age b,.cr-yr-ovr > b:first-child{font-size:28px;}',
'  .cr-yr-st{padding:6px 2px 4px;}.cr-yr-st b{font-size:25px;}.cr-yr-rec > div,.cr-yr-cash > div{padding:5px 8px;}.cr-yr-m{padding:5px 7px;}.cr-yr-foot{padding-top:4px;}}',
'.cr-yr-aw{display:flex;flex-wrap:wrap;gap:8px 10px;padding:2px;}',
'.cr-yr-meters{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;}',
'.cr-yr-m{display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;align-items:center;gap:3px 6px;padding:7px 8px;background:rgba(143,160,214,.08);}',
'.cr-yr-m .k{font:400 10px/1.4 var(--k-f-pixel);letter-spacing:.04em;color:var(--k-ink-2);overflow:hidden;white-space:nowrap;}',
'.cr-yr-m .v{font:400 10px/1 var(--k-f-pixel);color:#fff;}',
'.cr-yr-m i{min-width:26px;text-align:right;font:800 12px/1 var(--k-f-text);font-style:normal;}',
'.cr-yr-m i.up{color:var(--k-good);}.cr-yr-m i.down{color:var(--k-bad);}',
'.cr-yr-m .k-pips{grid-column:1 / -1;display:flex;gap:1px;}',
'.cr-yr-m .k-pips i{flex:1 1 0;min-width:0;height:8px;background:var(--k-panel-3);}',
'.cr-yr-m .k-pips i.on{background:var(--k-pip,var(--k-good));}',
'.cr-yr-m.is-down{box-shadow:inset 0 0 0 2px rgba(255,107,107,.55);}',
'.cr-yr-m.is-up .k-pips{animation:k-pulse-up 900ms steps(6) 1;}.cr-yr-m.is-down .k-pips{animation:k-pulse-down 900ms steps(6) 1;}',
'@media (prefers-reduced-motion:reduce){.cr-yr-m.is-up .k-pips,.cr-yr-m.is-down .k-pips{animation:none;}}',
/* what the year moved pops in once the sheet is up: the overall's change, the
   bank's, each meter's, then the line that says it in words (2026-11-30) */
'.cr-yr .cr-yr-d,.cr-yr .cr-yr-m > i.up,.cr-yr .cr-yr-m > i.down{animation:k-md-in 260ms var(--k-e-move) 160ms both;}',
'.cr-yr .cr-yr-moved > span{display:inline-block;animation:k-in 240ms var(--k-e-move) 220ms both;}',
'@media (prefers-reduced-motion:reduce){.cr-yr .cr-yr-d,.cr-yr .cr-yr-m > i.up,.cr-yr .cr-yr-m > i.down,.cr-yr .cr-yr-moved > span{animation:none;}}',
/* the dip between seasons (seasonDip): under the sheet's scrim, over the hub, no tap */
'.cr-dip{position:fixed;inset:0;z-index:69;pointer-events:none;opacity:0;visibility:hidden;background:radial-gradient(120% 80% at 50% 0%,#18204a,#070a1a 70%);}',
'.cr-dip.on{visibility:visible;animation:cr-dip 720ms ease-in-out both;}',
'.cr-dip-y{position:fixed;left:0;right:0;top:var(--cr-dip-y,40px);z-index:71;pointer-events:none;opacity:0;visibility:hidden;translate:0 -50%;text-align:center;font:400 44px/1 var(--k-f-display);letter-spacing:.02em;color:#fff;text-shadow:0 3px 0 #05070d,0 0 24px rgba(242,194,58,.35);}',
'.cr-dip-y[hidden]{display:none;}',
'.cr-dip-y.on{visibility:visible;animation:cr-dip-y 720ms var(--k-e-move) both;}',
'@keyframes cr-dip{0%{opacity:0;}30%{opacity:.94;}65%{opacity:.94;}100%{opacity:0;}}',
'@keyframes cr-dip-y{0%{opacity:0;translate:0 -30%;}30%{opacity:1;translate:0 -50%;}75%{opacity:1;}100%{opacity:0;}}',
'@media (prefers-reduced-motion:reduce){.cr-dip,.cr-dip-y{display:none;}}',
/* a toast that lands while the year is up (a new club's welcome) goes above the card, not across its meters */
'body:has(#cr-sheet:not([hidden]) .cr-yr) .k-toasts{bottom:auto;top:calc(env(safe-area-inset-top,0px) + 12px);}',
/* one tap continues, and the button is always on the sheet however short the screen */
'.cr-yr-foot{position:sticky;bottom:0;flex:0 0 auto;margin:0 calc(var(--k-s-4)*-1);padding:8px var(--k-s-4) calc(10px + env(safe-area-inset-bottom,0px));background:linear-gradient(180deg,rgba(14,18,37,0),#0e1225 26%);}',
/* THE HELD SUMMER: one line and Change, on the year summary and on Now */
'.cr-sm{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:10px;margin:8px 0 0;padding:8px 8px 8px 12px;background:rgba(62,207,142,.1);box-shadow:inset 4px 0 0 var(--k-good);}',
'.cr-sm p{margin:0;min-width:0;}',
'.cr-sm-l{display:block;font:800 14px/1.25 var(--k-f-text);color:#fff;overflow-wrap:anywhere;}',
'.cr-sm-h{display:block;margin-top:2px;font:500 12.5px/1.35 var(--k-f-text);color:var(--k-ink-2);}',
'.cr-sm .cr-sm-b{min-height:44px;min-width:0;padding:0 12px;font-size:12px;letter-spacing:.08em;}',
'#cr-sheet .cr-yr .cr-sm{margin:0;}',
'#cr-sheet .cr-yr .cr-yr-foot .cr-sm{margin:0 0 8px;background:#0f2a24;}',
'#cr-sheet .cr-smp .k-h1{margin:6px 0 14px;}',
'.cr-smp .k-opts{margin:0 0 12px;}',
'.cr-smp-o .cr-smp-on{align-self:center;font:800 10px/1.2 var(--k-f-text);letter-spacing:.1em;text-transform:uppercase;white-space:nowrap;}',
'#cr-sheet .cr-yr .cr-smp{padding:var(--k-s-4) 0;}',
'.cr-lt-job p.cr-lt-life{margin-top:4px;font-weight:500;}',
/* ── people and money (the BitLife plan, phases 2 and 3) ── */
'.cr-acts.cr-life{margin-top:4px;}',
'.cr-acts .cr-lfbtn{flex:1 1 0;min-width:0;display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:46px;font-size:13px;letter-spacing:.08em;}',
'.cr-lfbtn i{min-width:22px;height:20px;padding:0 5px;font:400 10px/20px var(--k-f-pixel);font-style:normal;color:#f29ab0;background:#05070d;box-shadow:inset 0 0 0 2px #3a1f2a;}',
'.cr-life-shut,.cr-w-broke{display:flex;align-items:center;gap:8px;margin:0 0 12px;padding:9px 10px;font:700 13.5px/1.35 var(--k-f-text);color:#ffd0a0;background:rgba(255,140,40,.1);box-shadow:inset 0 0 0 1px rgba(255,160,80,.45);}',
'.cr-w-broke{color:#ffb4ad;background:rgba(255,80,70,.12);box-shadow:inset 0 0 0 2px rgba(255,107,107,.6);}.cr-w-broke b{color:#fff;}',
'.cr-pp-head{display:flex;align-items:center;gap:10px;margin:0 0 12px;padding:9px 10px;background:#05070d;box-shadow:inset 3px 0 0 #f29ab0;}',
'.cr-pp-head p{margin:0;font:600 13.5px/1.3 var(--k-f-text);color:var(--k-ink-2);}.cr-pp-head b,.cr-pp-time b{color:#fff;}',
'.cr-pp-pips{display:flex;gap:3px;}.cr-pp-pips i{width:12px;height:12px;background:#2a2136;box-shadow:inset 0 0 0 2px #4a3350;}.cr-pp-pips i.on{background:#f29ab0;box-shadow:inset 0 -3px 0 rgba(0,0,0,.25);}',
'.cr-tabsec .cr-result,.cr-money .cr-result{margin:0 0 12px;}',
'.cr-pplist,.cr-wlist{list-style:none;margin:0 0 4px;padding:0;display:grid;gap:6px;}',
'#s-car .cr-pp{display:grid;grid-template-columns:36px minmax(0,1fr) 92px;gap:4px 10px;align-items:center;width:100%;min-height:60px;padding:9px 10px;border:0;text-align:left;cursor:pointer;color:var(--k-ink);font:inherit;background:#12172e;box-shadow:inset 0 0 0 2px #232a47;}',
'#s-car .cr-pp:hover,#s-car .cr-pp:focus-visible{outline:none;box-shadow:inset 3px 0 0 #f29ab0,inset 0 0 0 2px #f29ab0;}',
'#s-car .cr-pp:active{transform:translateY(1px);}',
'.cr-ppt{min-width:0;}.cr-ppt b{display:block;font:800 14.5px/1.25 var(--k-f-text);color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}.cr-ppt small{display:block;font:600 12px/1.3 var(--k-f-text);color:var(--k-ink-3);}',
'.cr-ppm{display:grid;gap:6px;justify-items:stretch;}.cr-ppm .cr-mvchip{justify-self:end;}',
'.cr-mood{justify-self:end;padding:2px 6px;font:800 10.5px/1.4 var(--k-f-text);letter-spacing:.04em;color:var(--k-ink);background:rgba(143,160,214,.16);white-space:nowrap;}',
'.cr-mood.good{color:#06130d;background:var(--k-good);}.cr-mood.bad{color:#fff;background:#a83a3a;}',
'.cr-pp .note{grid-column:2/-1;font:500 12.5px/1.35 var(--k-f-text);color:var(--k-ink-2);}',
'.cr-ppdone{margin-right:6px;padding:1px 5px;font:800 10px/1.4 var(--k-f-text);font-style:normal;letter-spacing:.04em;color:#ffd0a0;background:rgba(255,140,40,.12);box-shadow:inset 0 0 0 1px rgba(255,160,80,.45);}',
'#s-car .cr-pp.is-used,#s-car .cr-pp.is-off{background:#0d1122;}#s-car .cr-pp.is-off{cursor:default;}',
'.cr-pp-single .cr-ava{color:#f29ab0;}',
'.cr-pphero{display:grid;grid-template-columns:auto minmax(0,1fr);gap:14px;align-items:center;margin:0 0 4px;}',
'#cr-sheet .cr-ava{display:grid;place-items:center;font:400 10px var(--k-f-pixel);color:#fff;background:linear-gradient(180deg,#3a4677,#26305a);box-shadow:inset 0 0 0 2px #4a5c99,inset 0 -3px 0 rgba(0,0,0,.3);}',
'#cr-sheet .cr-ava.good{background:linear-gradient(180deg,#2f8a63,#1d5c42);box-shadow:inset 0 0 0 2px #3ecf8e,inset 0 -3px 0 rgba(0,0,0,.3);}',
'#cr-sheet .cr-ava.bad{background:linear-gradient(180deg,#8a3434,#5c1f1f);box-shadow:inset 0 0 0 2px #ff6b6b,inset 0 -3px 0 rgba(0,0,0,.3);}',
'#cr-sheet .cr-ava.big{width:64px;height:64px;font-size:16px;}',
'.cr-ppwho{min-width:0;}#cr-sheet .cr-ppwho h3{margin:0;font-size:30px;line-height:1;overflow-wrap:anywhere;}.cr-ppwho p{margin:4px 0 8px;font:600 13px/1.3 var(--k-f-text);color:var(--k-ink-2);}',
'.cr-ppwho .cr-ppm{grid-template-columns:auto minmax(0,1fr);align-items:center;gap:10px;max-width:260px;}.cr-ppwho .cr-mood{justify-self:start;}',
'.cr-ppnotes{margin:0;}.cr-ppnotes li{font-size:13.5px;}',
'#s-car .cr-ppsheet .cr-sub{margin:16px 0 8px;}',
'#cr-sheet .cr-pp-time{margin:0 0 10px!important;}',
'.cr-palist{margin-bottom:12px;}',
'.cr-pa.t-bad{--g:#ff6b6b;}.cr-pa.t-gold{--g:#ffd166;}',
'.cr-pa:disabled{cursor:default;}',
'@media (min-width:760px){#cr-sheet .k-sheet.cr-ppsheet{max-width:780px;}#cr-sheet .cr-palist{grid-template-columns:1fr 1fr;}}',
'#s-car.cr-app .cr-money{display:none;}#s-car.cr-app[data-ctab="me"] .cr-money{display:block;}',
'#s-car .cr-w-top{margin-bottom:12px;}#s-car .cr-w-top b{font-size:11px;}',
'.cr-wtabs{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));margin:0 0 4px;}',
'.cr-wtab{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:0;min-height:46px;padding:0 2px;letter-spacing:.06em;}',
'@media (max-width:479px){.cr-wtab .k-ico{display:none;}}',
'.cr-wtab i{min-width:16px;height:16px;padding:0 3px;font:400 10px/16px var(--k-f-pixel);font-style:normal;color:#05070d;background:var(--k-ink-3);}',
'.cr-wtab[aria-selected="true"] i{background:#ffd166;}',
'#s-car .cr-w{display:grid;grid-template-columns:36px minmax(0,1fr) auto;gap:10px;align-items:center;width:100%;min-height:60px;padding:9px 10px;border:0;text-align:left;cursor:pointer;color:var(--k-ink);font:inherit;background:#12172e;box-shadow:inset 0 0 0 2px #232a47;}',
'#s-car .cr-w:hover,#s-car .cr-w:focus-visible{outline:none;box-shadow:inset 3px 0 0 #ffd166,inset 0 0 0 2px #ffd166;}',
'#s-car .cr-w:active{transform:translateY(1px);}',
'#s-car .cr-w.is-off{background:#0d1122;}#s-car .cr-w.is-off .cr-wic{filter:grayscale(1);opacity:.55;}#s-car .cr-w.is-off b{color:var(--k-ink-2);}',
'.cr-wic{display:grid;place-items:center;width:36px;height:36px;background:#1d1a10;box-shadow:inset 0 0 0 2px rgba(255,209,102,.45),inset 0 -3px 0 rgba(0,0,0,.3);}',
'.cr-wt{min-width:0;display:grid;gap:2px;justify-items:start;}.cr-wt b{font:800 14.5px/1.25 var(--k-f-text);color:#fff;}.cr-wt small{font:600 12px/1.35 var(--k-f-text);color:var(--k-ink-2);}',
'.cr-wf{text-align:right;white-space:nowrap;}.cr-wf b{display:block;font:800 15px/1.2 var(--k-f-text);color:#ffd166;}.cr-wf small{display:block;font:600 11px/1.3 var(--k-f-text);color:var(--k-ink-3);}',
'.cr-money .cr-sub{margin-top:14px;}',
'@media (min-width:920px){.cr-wlist{grid-template-columns:1fr 1fr;}.cr-pplist{grid-template-columns:1fr 1fr;}}',
'.cr-amt{margin:12px 0 0;padding:12px;background:#05070d;box-shadow:inset 3px 0 0 #ffd166;}',
'.cr-amt-v{display:flex;align-items:baseline;justify-content:space-between;gap:10px;}.cr-amt-v small{font:400 10px/1.4 var(--k-f-pixel);letter-spacing:.06em;text-transform:uppercase;color:var(--k-ink-3);}',
'.cr-amt-v b{font:400 34px/1 var(--k-f-display);color:#ffd166;}',
'.cr-amt-r{display:grid;grid-template-columns:48px minmax(0,1fr) 48px;gap:8px;align-items:center;margin:10px 0;}',
'.cr-amt-r .cr-amt-b{min-width:0;min-height:48px;padding:0;font-size:20px;}',
'.cr-amt-r input[type=range]{width:100%;height:44px;margin:0;accent-color:#ffd166;background:transparent;}',
'.cr-amt-p{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;}.cr-amt-p .k-btn{min-width:0;min-height:44px;padding:6px 4px;font-size:12px;}',
'@media (min-width:640px){.cr-yr-st b{font-size:34px;}.cr-yr-line.sm .cr-yr-st b{font-size:15px;}.cr-yr-line.sm .cr-yr-st span{font-size:10px;}}',
/* THE WILD SIDE (career/wild.js). A sheet in a darker, redder room than the
   rest of the app. A habit is a bar with the line it takes hold at marked on
   it; past the line the whole row turns red. */
'.cr-acts .cr-wdbtn i{color:#ff8a80;box-shadow:inset 0 0 0 2px #4a1f1f;}',
'.cr-wd-sit{display:flex;align-items:center;gap:8px;margin:8px 0 12px;padding:10px;font:700 13.5px/1.35 var(--k-f-text);color:#ffd9d6;background:rgba(229,72,63,.16);box-shadow:inset 4px 0 0 #e5483f,inset 0 0 0 2px rgba(229,72,63,.55);}',
'#s-car #cr-sheet .k-sheet.cr-wildsheet{background:linear-gradient(180deg,#1d1016 0%,#130d17 46%,#0c0a12 100%);}',
'.cr-wd-head .k-h1{font-size:34px;line-height:1;margin:0 0 10px;color:#fff;text-shadow:3px 3px 0 #5a1410;}',
'.cr-wd-head .k-h1:focus{outline:none;}',
'.cr-pp-head.cr-wd-nights{box-shadow:inset 3px 0 0 #e5483f;}',
'.cr-wd-nights .cr-pp-pips i.on{background:#e5483f;}',
'.cr-wd-habits{list-style:none;margin:0 0 12px;padding:0;display:grid;gap:6px;}',
'.cr-wd-hab{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:5px 10px;align-items:center;padding:10px;background:#05070d;box-shadow:inset 3px 0 0 #58628a;}',
'.cr-wd-hab .n{display:flex;align-items:center;gap:6px;font:800 13.5px var(--k-f-text);color:#fff;}',
'.cr-wd-hab .v{font:400 11px var(--k-f-pixel);color:#d9dcef;}',
'.cr-wd-bar{grid-column:1/-1;position:relative;height:12px;background:#1a2036;box-shadow:inset 0 0 0 2px #2a3152;}',
'.cr-wd-bar i{position:absolute;left:0;top:0;bottom:0;background:#e2a03a;}',
'.cr-wd-bar em{position:absolute;top:-3px;bottom:-3px;width:2px;margin-left:-1px;background:#ff8a80;}',
'.cr-wd-hab .w{grid-column:1/-1;font:600 12.5px var(--k-f-text);color:var(--k-ink-2);}',
'.cr-wd-hab.is-hooked{background:#240b0e;box-shadow:inset 3px 0 0 #e5483f,inset 0 0 0 2px #e5483f;}',
'.cr-wd-hab.is-hooked .cr-wd-bar i{background:#e5483f;}',
'.cr-wd-hab.is-hooked .w,.cr-wd-hab.is-hooked .v{color:#ffb4ad;}',
'#s-car .cr-wd-top .up b{color:#3ecf8e;text-shadow:none;}#s-car .cr-wd-top .down b{color:#ff8a80;text-shadow:none;}',
'.cr-wd-more{list-style:none;margin:0 0 10px;padding:0;}',
'.cr-wd-more li{display:flex;gap:8px;align-items:center;padding:7px 9px;margin-top:4px;font:700 13.5px/1.35 var(--k-f-text);color:#ffd9d6;background:rgba(229,72,63,.16);box-shadow:inset 3px 0 0 #e5483f;}',
'.cr-wd-reclist{margin-top:0;}',
'.cr-mvchip.takes{color:#ffb4ad;box-shadow:inset 0 0 0 1px rgba(255,107,107,.6);}',
/* An arrest, an investigation: the heaviest card in the game. */
'.cr-card.cr-heavy{--cr-edge:#ff5a4e;--cr-edge-ink:#1a0505;background:linear-gradient(180deg,#260c10,#150a10 55%,#0a080d);box-shadow:0 0 0 2px var(--cr-edge),0 0 0 4px #05070d,0 0 44px rgba(229,72,63,.4),0 14px 30px rgba(3,5,10,.7);}',
'.cr-card.cr-heavy .cr-band{position:relative;padding-bottom:13px;}',
'.cr-card.cr-heavy .cr-band::after{content:"";position:absolute;left:0;right:0;bottom:0;height:5px;background:repeating-linear-gradient(90deg,#e5483f 0 24px,#05070d 24px 30px,#3b6cff 30px 54px,#05070d 54px 60px);animation:cr-lights 1.4s steps(2,jump-none) infinite;}',
'@keyframes cr-lights{from{background-position:0 0;}to{background-position:30px 0;}}',
'@media (prefers-reduced-motion:reduce){.cr-card.cr-heavy .cr-band::after{animation:none;}}',
'#s-car .cr-card.cr-heavy .k-h1{color:#fff;text-shadow:0 2px 0 #05070d,0 0 18px rgba(229,72,63,.45);}',
'#s-car .cr-card .cr-cbody > p.cr-hveye{color:#ff8a80;}',
'@media (max-width:719px){#s-car .cr-card.cr-heavy{box-shadow:0 -2px 0 0 var(--cr-edge),0 -4px 0 0 #05070d,0 -30px 70px rgba(160,20,20,.55),0 -24px 40px rgba(3,5,10,.8);}}',
/* THE RIBBON: a band with notched ends, the headline of the end screen. */
'.cr-rib{position:relative;display:grid;justify-items:center;gap:7px;margin:0 auto 12px;max-width:420px;}',
'.cr-rib-k{display:inline-flex;align-items:center;gap:6px;padding:4px 8px;font:400 10px/1.4 var(--k-f-pixel);letter-spacing:.08em;text-transform:uppercase;color:#ffe9e6;background:#05070d;}',
'.cr-rib-n{display:block;box-sizing:border-box;width:100%;padding:12px 30px;font:400 36px/1 var(--k-f-display);letter-spacing:.02em;text-transform:uppercase;color:#fff;text-shadow:0 3px 0 #5a0f0a;background:linear-gradient(180deg,#d83a2f,#a8231b);clip-path:polygon(0 0,100% 0,calc(100% - 16px) 50%,100% 100%,0 100%,16px 50%);overflow-wrap:anywhere;}',
'.cr-rib-l{display:block;max-width:30em;padding:5px 9px;font:700 14.5px/1.4 var(--k-f-text);color:#fff;background:rgba(5,7,13,.72);}',
'.cr-gone .cr-rib-n{background:linear-gradient(180deg,#4a5578,#333c5a);text-shadow:0 3px 0 #161b2e;}',
/* it unfurls once as the end screen lands, so the one line a life is
   remembered by is the first thing that moves (2026-11-30) */
'#s-car .cr-rib .cr-rib-n{animation:cr-rib-in 300ms var(--k-e-move) 120ms both;}',
'#s-car .cr-rib .cr-rib-k,#s-car .cr-rib .cr-rib-l{animation:k-in 240ms var(--k-e-move) both;}#s-car .cr-rib .cr-rib-l{animation-delay:300ms;}',
'@keyframes cr-rib-in{0%{opacity:0;transform:scaleX(.4);}70%{opacity:1;transform:scaleX(1.04);}100%{transform:none;}}',
'@media (prefers-reduced-motion:reduce){#s-car .cr-rib .cr-rib-n,#s-car .cr-rib .cr-rib-k,#s-car .cr-rib .cr-rib-l{animation:none;}}',
/* A man who died young: the same card with the colour let out of it. */
'#s-car .cr-final.cr-gone{--cr-f1:#aab3cc;--cr-f2:#6b7594;--cr-f3:#1c2236;}',
'#s-car .cr-final.cr-gone .cr-hset{filter:grayscale(1) brightness(.6);}',
'#s-car .cr-final.cr-gone .rtf-baller{filter:grayscale(.85) drop-shadow(0 8px 0 rgba(5,7,13,.6));}',
'#s-car .cr-final.cr-gone .v{font-size:40px;color:#e6e9f5;text-shadow:3px 3px 0 #05070d;}',
'#s-car .cr-final.cr-gone .eye{color:#d5dbec;box-shadow:inset 0 0 0 2px #6b7594;}',
'.cr-final p.cr-gone-when{margin:6px auto 12px;font:400 10px/1.6 var(--k-f-pixel);color:#d5dbec;}',
/* The son, up front, and the years after the game. */
'.cr-heir p,.cr-ltoffer p{margin:8px 0 10px;font-size:14.5px;line-height:1.45;color:var(--k-ink);}',
'.cr-heir .cr-sonbtn{margin:0;display:flex;align-items:center;justify-content:center;gap:8px;min-height:56px;}',
'.cr-ltoffer .k-btn{min-height:50px;}',
/* THE LIFE CARD: one card, the thing that is shared. */
'.cr-lc{position:relative;margin:6px auto 14px;max-width:420px;padding:14px 14px 16px;text-align:center;background:linear-gradient(180deg,#1a2244,#0d1124 60%);box-shadow:0 0 0 2px #05070d,0 0 0 5px var(--k-gold),0 0 0 7px #05070d;}',
'.cr-lc-top{display:flex;justify-content:space-between;gap:10px;margin:0 0 10px;font:400 10px/1.4 var(--k-f-pixel);letter-spacing:.08em;text-transform:uppercase;color:var(--k-gold);}',
'.cr-lc-rib b{display:block;padding:10px 26px;font:400 28px/1 var(--k-f-display);letter-spacing:.02em;text-transform:uppercase;color:#fff;text-shadow:0 2px 0 #5a0f0a;background:linear-gradient(180deg,#d83a2f,#a8231b);clip-path:polygon(0 0,100% 0,calc(100% - 14px) 50%,100% 100%,0 100%,14px 50%);overflow-wrap:anywhere;}',
'.cr-lc-rib span{display:block;margin-top:8px;font:700 13.5px/1.4 var(--k-f-text);color:#d9dcef;}',
'.cr-lc-n{margin:14px 0 2px;font:400 26px/1.05 var(--k-f-display);letter-spacing:.02em;text-transform:uppercase;color:#fff;overflow-wrap:anywhere;}',
'.cr-lc p.cr-lc-sub{margin:0;font:600 12.5px/1.4 var(--k-f-text);color:var(--k-ink-2);}',
'.cr-lc p.cr-lc-v{margin:8px 0 0;font:400 10px/1.5 var(--k-f-pixel);text-transform:uppercase;color:var(--k-gold);}',
'.cr-lc-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin:12px 0 0;}',
'.cr-lc-stats div{padding:9px 4px;background:#05070d;box-shadow:inset 0 0 0 2px #232a47;}',
'.cr-lc-stats b{display:block;font:400 10px/1.4 var(--k-f-pixel);color:#fff;overflow-wrap:anywhere;}',
'.cr-lc-stats span{display:block;margin-top:4px;font:800 10px var(--k-f-text);letter-spacing:.1em;text-transform:uppercase;color:var(--k-ink-2);}',
'.cr-lc-facts{list-style:none;margin:12px 0 0;padding:0;text-align:left;}',
'.cr-lc-facts li{padding:6px 8px;margin-top:3px;font:600 13.5px/1.35 var(--k-f-text);color:var(--k-ink);background:rgba(255,255,255,.04);box-shadow:inset 3px 0 0 var(--k-gold);}',
'.cr-lcbox .k-btn{min-height:46px;}',
/* The ribbon shelf in the Vault. */
'.cr-ribshelf{margin:0 0 16px;}',
'.cr-ribhead{display:flex;align-items:center;gap:10px;padding:12px 8px 12px 10px;background:linear-gradient(90deg,rgba(216,58,47,.18),transparent 70%);box-shadow:inset 3px 0 0 #d83a2f;}',
'.cr-ribhead h3{flex:1 1 auto;margin:0;font:800 14px/1.2 var(--k-f-text);color:#fff;}',
'.cr-ribhead b{flex:none;font:400 10px/1.4 var(--k-f-pixel);color:var(--k-gold);}',
'.cr-ribhead .cr-vbar{flex:0 0 72px;}',
'.cr-ribsay{margin:8px 2px;}',
/* the ribbons are tiles on the Vault's own grid (.cr-vgrid), in the ribbon's red */
'#s-car .cr-ribgrid{margin:0;padding:0;background:none;box-shadow:none;}',
'#s-car .cr-ribgrid li{display:grid;grid-template-columns:auto minmax(0,1fr);gap:3px 8px;align-items:center;align-content:center;min-height:44px;padding:8px;color:#8791b5;background:#05070d;box-shadow:inset 0 0 0 2px #1a2036;}',
'#s-car .cr-ribgrid li .n{font:800 13px/1.25 var(--k-f-text);}',
'#s-car .cr-ribgrid li small{grid-column:1/-1;font:600 12px/1.35 var(--k-f-text);color:#ffe9e6;}',
'#s-car .cr-ribgrid li.got{color:#fff;background:linear-gradient(180deg,#8f2018,#5a130e);box-shadow:inset 0 0 0 2px #ff8a80,0 3px 0 #05070d;text-shadow:0 1px 0 #000;}',
'.cr-chn{display:inline-block;margin-left:8px;padding:2px 6px;font:400 10px/1.4 var(--k-f-pixel);color:#120b04;background:var(--k-gold);vertical-align:middle;}',
/* LIFE AFTER BASKETBALL. No app around it: the age, the job, the money and
   the body, the feed, and a card or the one button. */
'.cr-ltgrid{display:block;}',
'@media (min-width:920px){.cr-ltgrid{display:grid;grid-template-columns:minmax(0,420px) minmax(0,1fr);gap:20px;align-items:start;}}',
'.cr-lt-head{display:flex;align-items:center;gap:14px;margin:0 0 12px;}',
'.cr-lt-age{flex:none;display:grid;justify-items:center;min-width:88px;padding:8px 10px;background:#05070d;box-shadow:inset 0 0 0 2px var(--k-gold);}',
'.cr-lt-age small{font:400 10px/1.4 var(--k-f-pixel);letter-spacing:.08em;text-transform:uppercase;color:var(--k-ink-2);}',
'.cr-lt-age b{font:400 56px/1 var(--k-f-display);color:#fff;}',
'.cr-lt-job{min-width:0;}',
'.cr-lt-job .k-h1{font-size:28px;line-height:1.02;margin:4px 0;color:#fff;overflow-wrap:anywhere;}',
'.cr-lt-job p{margin:0;font:600 14px/1.4 var(--k-f-text);color:var(--k-ink-2);}.cr-lt-job p b{color:var(--k-gold);}',
'#s-car .cr-lt-figs .down b{color:#ff8a80;text-shadow:none;}',
'.cr-lt-hp{display:flex;align-items:center;gap:8px;}.cr-lt-hp .k-pips{display:flex;gap:1px;}',
'.cr-lt-acts{margin:0 0 4px;}',
'.cr-ltpp-h{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 12px;}.cr-ltpp-h .k-eyebrow{margin:0;}',
'.cr-ltpp-x{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 14px;font-size:12px;letter-spacing:.08em;}',
'.cr-lt-dock{position:sticky;bottom:0;z-index:5;padding:10px 0 calc(10px + env(safe-area-inset-bottom,0px));background:linear-gradient(180deg,rgba(7,9,18,0),#070912 40%);}',
'#s-car .k-panel.cr-pgcard{padding:0;overflow:hidden;}',
'.cr-pgcard .cr-band{display:flex;align-items:center;gap:8px;padding:9px 14px;font:400 10px/1.3 var(--k-f-pixel);letter-spacing:.06em;text-transform:uppercase;color:#120b04;background:var(--k-gold);}',
'.cr-pgcard .cr-when{margin-left:auto;}',
'.cr-pgcard .cr-cbody{padding:14px;}',
'.cr-pgcard .k-h1{font-size:28px;line-height:1.03;margin:0 0 8px;color:#fff;}.cr-pgcard .k-h1:focus{outline:none;}',
'.cr-pgcard .cr-cbody > p{margin:0 0 12px;font-size:15px;line-height:1.5;color:#d9dcef;}',
'.cr-pgcard .cr-choice{min-height:52px;}',
'.cr-ltend{max-width:520px;margin:0 auto;text-align:center;}',
'.cr-ltend p.cr-lt-eye{margin:10px 0;font:400 10px/1.5 var(--k-f-pixel);letter-spacing:.08em;text-transform:uppercase;color:var(--k-ink-2);}',
'.cr-ltend p.cr-lt-line{margin:0 0 20px;padding:18px 16px;font:600 17px/1.55 var(--k-f-text);color:#fff;background:#05070d;box-shadow:inset 0 0 0 2px #3a4366;}',
'.cr-ltend .cr-rib{margin-bottom:18px;}',
/* CHILDHOOD: a scrapbook. Paper, tape, a photo corner, the age as big as the
   page allows, and answers a thumb cannot miss. No bar, no tabs, no meters. */
'.cr-kid{max-width:480px;margin:0 auto;padding:4px 0 24px;}',
'.cr-kid-top{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 10px;}',
'.cr-kid-name{font:400 22px/1 var(--k-f-display);letter-spacing:.02em;text-transform:uppercase;color:#fff;overflow-wrap:anywhere;}',
'.cr-kid-dots{display:flex;gap:4px;margin:0 0 18px;}',
'.cr-kid-dots i{flex:1;height:8px;background:#1a2036;box-shadow:inset 0 0 0 2px #2a3152;}',
'.cr-kid-dots i.done{background:#c98b4e;box-shadow:none;}.cr-kid-dots i.on{background:#fff1a8;box-shadow:none;}',
'.cr-kid p.cr-kid-then{margin:0 8px 18px;padding:10px 12px;font:600 14.5px/1.45 var(--k-f-text);font-style:italic;color:#2a2118;background:#efe2c2;box-shadow:0 3px 0 #05070d;transform:rotate(-.6deg);}',
'.cr-kid-page{position:relative;padding:24px 16px 16px;color:#2a2118;background:repeating-linear-gradient(0deg,rgba(90,60,20,.07) 0 1px,transparent 1px 28px),#f6ecd4;box-shadow:0 0 0 2px #05070d,0 6px 0 #05070d,0 14px 30px rgba(3,5,10,.6);}',
'.cr-kid-page::before,.cr-kid-page::after{content:"";position:absolute;top:-9px;width:74px;height:20px;background:rgba(255,220,120,.9);box-shadow:0 1px 0 rgba(0,0,0,.25);}',
'.cr-kid-page::before{left:18px;transform:rotate(-4deg);}.cr-kid-page::after{right:18px;transform:rotate(3deg);}',
'.cr-kid-head{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;}',
'.cr-kid-age small{display:block;font:400 10px/1.4 var(--k-f-pixel);letter-spacing:.08em;text-transform:uppercase;color:#5c4526;}',
'.cr-kid-age b{display:block;font:400 104px/.86 var(--k-f-display);color:#2a2118;}',
'.cr-kid-pic{flex:none;display:grid;place-items:center;width:84px;height:84px;margin:0 8px 8px 0;background:#1a2036;box-shadow:0 0 0 5px #fff,0 0 0 6px #b9a57a,0 5px 0 6px rgba(0,0,0,.2);transform:rotate(3deg);}',
'.cr-kid p.cr-kid-tag{margin:16px 0 4px;font:400 10px/1.5 var(--k-f-pixel);letter-spacing:.08em;text-transform:uppercase;color:#5c4526;}',
'.cr-kid-h{margin:0 0 8px;font:400 30px/1.02 var(--k-f-display);letter-spacing:.01em;text-transform:uppercase;color:#2a2118;}.cr-kid-h:focus{outline:none;}',
'.cr-kid p.cr-kid-x{margin:0 0 14px;font:600 15.5px/1.5 var(--k-f-text);color:#3a2e20;}',
'.cr-kid-opts{list-style:none;margin:0;padding:0;display:grid;gap:8px;}',
'.cr-kid-o{display:block;width:100%;min-height:56px;padding:10px 14px;border:0;text-align:left;cursor:pointer;font:inherit;color:#fff;background:#2a2118;box-shadow:inset 4px 0 0 #e2762a,0 3px 0 rgba(0,0,0,.35);}',
'.cr-kid-o b{display:block;font:800 16px/1.25 var(--k-f-text);}',
'.cr-kid-o small{display:block;margin-top:2px;font:600 13px/1.3 var(--k-f-text);color:#e9d9b8;}',
'.cr-kid-o:hover,.cr-kid-o:focus-visible{outline:none;box-shadow:inset 4px 0 0 #e2762a,inset 0 0 0 2px #e2762a,0 3px 0 rgba(0,0,0,.35);}',
'.cr-kid-o:active{transform:translateY(2px);}',
'.cr-kid-o:disabled{opacity:.7;}',
'@media (min-width:920px){.cr-kid{max-width:560px;padding-top:20px;}.cr-kid-age b{font-size:128px;}.cr-kid-h{font-size:36px;}}',
].join('\n');
(function(){
  if (document.getElementById('cr-css')) return;
  var st = document.createElement('style');
  st.id = 'cr-css';
  st.textContent = CSS;
  document.head.appendChild(st);
})();

// ─── pieces ─────────────────────────────────────────────────────────────────

function skin(code){
  if (!code) return { primary: '#2b3242', secondary: '#c9ccd6', bg: '#2b3242', on: '#fff' };
  return E.clubSkin ? E.clubSkin(code) : { primary: '#2b3242', secondary: '#c9ccd6', bg: '#2b3242', on: '#fff' };
}
/* His look: the one he chose, or one off his seed for a career started
   before looks existed. baller.js is the only reader of what is in it. */
function lookOf(L){
  var B = window.RTF_BALLER;
  var look = L && L.look && Object.keys(L.look).length ? L.look : B ? B.lookFor(L ? L.seed : 'x') : {};
  /* his height and weight are the body's: they ride on the look when drawn,
     never in the saved look (cleanLook keeps the look to small numbers) */
  return withSize(look, L);
}
/* ONE IDENTITY (batch 5). Who the player is, read in one place: his name,
   number, position, look, club colours, club and overall. A career in
   progress is read off the engine; a finished one off the card filed at the
   end (finish() fills that card from here too). Every place that shows him
   (the app bar, the player card, the year summary, the Hall card, the Vault
   and the two share cards) takes it from ident(), and every face carries
   data-ident: the key of what drew it, so a check can hold them together.
   Clothes are the wardrobe's, not the identity: they are left out of it. */
function ident(src){
  var B = window.RTF_BALLER, out;
  if (src && src.history && src.m) {
    var k = C.colorsOf(src), v = C.view(src);
    out = { name: src.name, num: src.num, pos: src.pos, look: lookOf(src), c1: k.primary, c2: k.secondary, age: src.age, ovr: String(C.show(v.ovr)), club: clubOf(src) };
  } else {
    var c = src || {};
    out = { name: c.name, num: c.num, pos: c.pos, look: c.look || null, c1: c.c1 || '#2b3242', c2: c.c2 || '#c9ccd6', age: c.age, ovr: null, club: null };
  }
  var nl = out.look && B && B.normal ? B.normal(out.look) : out.look;
  out.key = identKey(nl, out.c1, out.c2, out.num);
  out.numText = '#' + out.num;
  return out;
}
function identKey(look, c1, c2, num){
  var t = JSON.stringify([look, String(c1 || '').toLowerCase(), String(c2 || '').toLowerCase(), num]), h = 0;
  for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0;
  return 'id' + (h >>> 0).toString(36);
}
/* his figure, from the identity, tagged with its key */
function face(id, o){
  var B = window.RTF_BALLER;
  if (!B || !id.look) return '';
  var html = B.img(id.look, Object.assign({ c1: id.c1, c2: id.c2, num: id.num, age: id.age }, o || {}));
  return html.replace(/^<(img|canvas)\b/, '<$1 data-ident="' + id.key + '"');
}
function withSize(look, L){
  if (!L || !(L.ht > 0)) return look;
  return Object.assign({}, look, { ht: L.ht, wt: L.wt });
}
/* The player, drawn, in whatever he is wearing right now. Falls back to the
   jersey below if baller.js did not load, so the card is never empty. */
function portrait(L, o){
  var B = window.RTF_BALLER;
  if (!B) return jersey(L);
  var id = ident(L);
  o = o || {};
  /* the first scene walks him on: paint that in the background now */
  try { if (window.RTF_SCENES && window.RTF_SCENES.warm) window.RTF_SCENES.warm(L); } catch (x) {}
  return face(id, dressed({ c1: id.c1, c2: id.c2, num: id.num, age: id.age, pose: o.pose || 'stand', scale: o.scale || 3 }));
}
/* A jersey in the club's colours with your number on it. The fallback
   picture, and the shape the hero used before the player was drawn. */
function jersey(L){
  var k = L && C.colorsOf ? C.colorsOf(L) : skin(null);
  var num = L && L.num != null ? L.num : '';
  return '<svg class="cr-jersey" viewBox="0 0 64 70" aria-hidden="true">'
    + '<path d="M14 4 L24 4 Q32 14 40 4 L50 4 L60 14 L54 26 L50 24 L50 66 L14 66 L14 24 L10 26 L4 14 Z" fill="' + k.primary + '" stroke="' + k.secondary + '" stroke-width="2.5" stroke-linejoin="round"/>'
    + '<path d="M24 4 Q32 14 40 4" fill="none" stroke="' + k.secondary + '" stroke-width="3"/>'
    + '<text x="32" y="50" text-anchor="middle" font-family="Anton, Impact, sans-serif" font-size="24" fill="' + k.secondary + '" stroke="rgba(0,0,0,.35)" stroke-width=".6">' + esc(String(num)) + '</text>'
    + '</svg>';
}
/* a debt reads -$300K, the sign before the dollar */
function money(m){ return m < 0 ? '-' + C.money(-m) : C.money(m); }
function teamName(c){ return c ? E.teamName(c) : 'No club'; }
/* A scout's letter for the ceiling, because the number would be a promise. */
function grade(L){
  var gap = L.pot;
  return gap >= 92 ? 'A+' : gap >= 88 ? 'A' : gap >= 84 ? 'B+' : gap >= 80 ? 'B' : gap >= 76 ? 'C+' : 'C';
}
function seasonTag(y){ return (y - 1) + '-' + String(y).slice(2); }
function tag(text, cls){ return '<span class="k-tag' + (cls ? ' ' + cls : '') + '">' + esc(text) + '</span>'; }

/* Which room the player card stands in. The stage follows the life: a high
   school gym, a college arena, a hall abroad, the G League, the league. */
function stageKind(L){
  var a = L && L.am;
  if (a && C.isAm && C.isAm(L)) return a.level === 'hs' ? 'hs' : a.level === 'col' ? 'col' : a.route === 'intl' ? 'intl' : 'gl';
  return 'nba';
}
function setArt(kind, c1, c2, seed, scale){ return K.img(K.room(kind, 132, 80, { c1: c1, c2: c2, spotAt: 0.3, seed: seed }), scale || 3); }
/* The desktop layout (920px and up, see the CSS) draws the builder's player
   at twice the phone's whole-number scale, on a set one scale up. */
function wideNow(){ return !!(window.matchMedia && window.matchMedia('(min-width:920px)').matches); }
function figScale(look){ var s = look ? 4 : 2; return wideNow() ? s * (look ? 1.5 : 2) : s; }

// ─── the builder ────────────────────────────────────────────────────────────

var form = null;
function freshForm(){
  /* the look the front page's stage showed, so the builder opens on him */
  var seed = heroSeed(); heroLook.seed = null;
  var B = window.RTF_BALLER;
  return { seed: seed, name: C.randomName(seed), num: Math.floor(Math.random() * 100), pos: 'SF', arch: 'sf_wing', bg: 'oad', start: proOpen() ? 'hs' : 'gen',
    origin: '', legend: true, look: B ? B.lookFor(seed) : {}, diff: 'normal', challenge: '', ht: 79, wt: C.wtFor(79) };
}
/* A new position keeps the kind of player and the size where it still fits:
   the archetype on the same base, and the height and weight pulled into the
   new position's range. */
function setPos(p){
  var was = C.ARCHES[form.arch] || {}, keys = C.archesFor(p);
  form.pos = p;
  if (keys.indexOf(form.arch) < 0) form.arch = keys.filter(function(k){ return C.ARCHES[k].base === (was.base || form.arch); })[0] || keys[0];
  var z = C.POS_SIZE[p];
  if (!(form.ht >= z.ht[0] && form.ht <= z.ht[1])) form.ht = z.mid;
  fitWt();
}
function fitWt(){ var r = C.wtRange(form.ht); if (!(form.wt >= r[0] && form.wt <= r[1])) form.wt = C.wtFor(form.ht); }
/* What the size does, in one line: read off the same tilt the engine adds. */
function sizeLine(){
  var t = C.sizeTilt(form.pos, form.ht, form.wt), name = { reb: 'rebounding', def: 'defense', fin: 'finishing', ath: 'athleticism', pla: 'playmaking', sho: 'shooting' };
  var up = [], down = [];
  Object.keys(t).sort(function(a, b){ return Math.abs(t[b]) - Math.abs(t[a]); }).forEach(function(k){ var v = Math.round(t[k]); if (v > 0) up.push('+' + v + ' ' + name[k]); else if (v < 0) down.push(v + ' ' + name[k]); });
  if (!up.length && !down.length) return 'Right in the middle for a ' + C.POS_NAME[form.pos].toLowerCase() + '. No trade-offs.';
  var z = C.POS_SIZE[form.pos], dh = form.ht - z.mid, dw = form.wt - C.wtFor(form.ht);
  var big = dh > 0 || dw > 0 ? ' Big bodies break down sooner.' : dw < 0 ? ' A light frame holds up a little better.' : '';
  return (up.length ? up.slice(0, 3).join(', ') + '. ' : '') + (down.length ? down.slice(0, 3).join(', ') + '.' : '') + big;
}
/* RUN THE FLOOR PRO IS WHAT PLAYS THE ROAD (PLAN.md Phase E). A guest and a
   free account start on draft night from a road generated for them, a new one
   every career; Pro can start at fifteen. Asked of modes-ui.js, which owns the
   purchase, so a lapse or PRO_LIVE off is decided in one place. A career
   already started is never taken away: the gate is this screen's start button. */
function proOpen(){ var M = window.RTF_MODES_UI; return !!(M && M.proOpen && M.proOpen()); }
function askPro(why){ var M = window.RTF_MODES_UI; if (M && M.openPro) M.openPro(why); }
function lifeOpts(){
  return { seed: form.seed, name: form.name, num: form.num, pos: form.pos, arch: form.arch, bg: form.bg, start: form.start, look: form.look, league: league(), ht: form.ht, wt: form.wt,
    origin: form.origin || undefined, legend: form.legend !== false, parent: form.parent || undefined, parentLeague: form.parentLeague || undefined,
    diff: form.diff || 'normal', challenge: form.challenge || undefined };
}
/* The look chooser, shared by the builder and the Look sheet mid-career. The
   options are the sprite's own (baller.js) and are listed, never changed. */
function lookRows(look, c1, c2, num, noFig){
  var B = window.RTF_BALLER;
  if (!B) return '';
  var L = B.normal(look);
  var chips = function(key, list){
    return '<div class="cr-lrow"><span class="k k-label">' + key[1] + '</span><div class="cr-sw" role="group" aria-label="' + key[1] + '">' + list.map(function(x){
      var on = String(L[key[0]]) === String(x[0]);
      return '<button type="button" data-lk="' + key[0] + '" data-lv="' + x[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '">' + esc(x[1]) + '</button>';
    }).join('') + '</div></div>';
  };
  var dots = function(key, cols){
    return '<div class="cr-lrow"><span class="k k-label">' + key[1] + '</span><div class="cr-sw" role="group" aria-label="' + key[1] + '">' + cols.map(function(c, i){
      var on = L[key[0]] === i;
      return '<button type="button" class="dot' + (on ? ' on' : '') + '" data-lk="' + key[0] + '" data-lv="' + i + '" style="background:' + c + '" aria-pressed="' + on + '" aria-label="' + key[1] + ' ' + (i + 1) + '"></button>';
    }).join('') + '</div></div>';
  };
  /* Facial hair colour is its own choice, shown once there is facial hair to
     colour. Match is the natural colour that goes with the hair. */
  var bcRow = L.beard === 'none' ? '' : '<div class="cr-lrow"><span class="k k-label">Facial hair color</span><div class="cr-sw" role="group" aria-label="Facial hair color">'
    + '<button type="button" data-lk="bc" data-lv="auto" class="' + (L.bc < 0 ? 'on' : '') + '" aria-pressed="' + (L.bc < 0) + '">Match</button>'
    + B.HAIR_COLORS.map(function(x, i){
      var on = L.bc === i;
      return '<button type="button" class="dot' + (on ? ' on' : '') + '" data-lk="bc" data-lv="' + i + '" style="background:' + x[1] + '" aria-pressed="' + on + '" aria-label="Facial hair color ' + (i + 1) + '"></button>';
    }).join('') + '</div></div>';
  return '<div class="cr-look' + (noFig ? ' cr-look-nofig' : '') + '">' + (noFig ? '' : '<div>' + B.img(L, { c1: c1, c2: c2, num: num, scale: 3 }) + '</div>') + '<div>'
    + dots(['skin', 'Skin'], B.SKINS)
    + chips(['hair', 'Hair'], B.HAIRS)
    + dots(['hc', 'Hair color'], B.HAIR_COLORS.map(function(x){ return x[1]; }))
    + chips(['beard', 'Facial hair'], B.BEARDS)
    + bcRow
    + '<details class="cr-gear"' + (gearOpen ? ' open' : '') + '><summary>Gear and build</summary>'
    + chips(['band', 'Headband'], B.BANDS)
    + chips(['sleeve', 'Arm sleeve'], B.SLEEVES)
    + chips(['shoes', 'Shoes'], B.SHOES)
    + chips(['build', 'Build'], B.BUILDS)
    + '</details></div></div>';
}
/* The gear fold stays the way it was left: a press redraws the chooser. */
var gearOpen = false;
function wireLook(root, look, onChange){
  var g = root.querySelector('.cr-gear');
  if (g) g.ontoggle = function(){ gearOpen = g.open; };
  root.querySelectorAll('[data-lk]').forEach(function(b){
    b.onclick = function(){
      var k = b.getAttribute('data-lk'), v = b.getAttribute('data-lv');
      if (v === 'auto') delete look[k];
      else look[k] = k === 'skin' || k === 'hc' || k === 'bc' ? +v : v;
      onChange();
    };
  });
}
/* The builder's preview is the career the start button would make: the road
   generated, or the sophomore. A generated road is a few milliseconds. */
var PV = { k: null, L: null };
function preview(){
  var o = lifeOpts();
  /* Only what changes the career is in the key: the name, the number and the
     look are laid over the same career, so typing does not replay a road. */
  var k = [o.seed, o.pos, o.arch, o.start, o.origin, o.legend, o.parent ? o.parent.id : '', o.diff, o.challenge, o.ht, o.wt].join('|');
  /* a life from birth previews as the sophomore it grows into: the childhood
     shapes him, it does not make him stronger (career/childhood.js) */
  if (PV.k !== k) { PV.k = k; PV.L = form.start === 'hs' || form.start === 'kid' ? C.newLife(Object.assign({}, o, { start: 'hs' })) : C.generateRoad(o); }
  var L = PV.L;
  L.name = String(form.name || '') || L.name; L.num = form.num; L.look = C.cleanLook(form.look);
  return L;
}
var LEAGUE = null;
/* TODAY'S ROSTERS (data/rosters.json): the clubs as they stand for the season a
   career joins, refreshed by a workflow and fetched no-cache with no ?v=,
   because a bot rewrites it under one name. Until it has answered, a league is
   seeded without it and not kept, so the first career started after it lands
   joins the real clubs. No file, or a stale one, is the data's last season. */
var ROSTERS = null, ROSTERS_DONE = false;
function loadRosters(){
  if (ROSTERS_DONE || loadRosters.asked) return;
  loadRosters.asked = true;
  /* The real ratings and salaries (data/ratings.json) ride on the rosters.
     Without them a man is read off his box scores, as before. */
  var done = function(j){ ROSTERS = j && j[0] && j[0].clubs ? j[0] : null; if (ROSTERS && j[1] && j[1].men) ROSTERS.ratings = j[1]; ROSTERS_DONE = true; LEAGUE = null; };
  var get = function(u){ return fetch(u, { cache: 'no-cache' }).then(function(r){ return r.ok ? r.json() : null; }, function(){ return null; }); };
  try {
    Promise.all([get('data/rosters.json'), get('data/ratings.json')]).then(done, function(){ done(null); });
  } catch (e) { done(null); }
}
loadRosters();
function league(){
  if (LEAGUE) return LEAGUE;
  var d = P.data;
  if (!d || !d.allPlayers) return null;
  var rows = [];
  for (var k in d.allPlayers) rows.push(d.allPlayers[k]);
  var lg = C.seedLeague(rows, ROSTERS);
  if (ROSTERS_DONE) LEAGUE = lg;
  return lg;
}
function rtRows(L, prev, fill){
  var w = C.WEIGHTS[L.pos];
  return C.RATINGS.map(function(k){
    var d = prev && prev[k] != null ? C.show(L.rt[k]) - C.show(prev[k]) : 0;
    return '<div class="k-row' + (w[k] >= 0.2 ? ' is-key' : '') + '"><span>' + C.RATING_NAME[k] + '</span>'
      + K.bar(C.show(L.rt[k]), w[k] >= 0.2 ? 'var(--k-good)' : null, fill && d !== 0)
      + '<span class="k-v">' + C.show(L.rt[k]) + '</span>'
      + '<span class="k-delta ' + (d > 0 ? 'up' : d < 0 ? 'down' : '') + '">' + (d ? (d > 0 ? '+' : '') + d : '') + '</span></div>';
  }).join('');
}

/* The road a generated career took, as a short list. In the builder it says
   that New draws another. */
function roadHtml(L, builder){
  var lines = C.roadStory ? C.roadStory(L) : [];
  if (!lines.length) return '';
  var list = '<ul class="cr-list">' + lines.map(function(t){ return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>';
  /* In the career it is a fold, one line until it is opened: it is history,
     and on a phone it stood between the player and the card he has to answer. */
  /* THE ROAD IS A REVEAL. The builder never shows it: it is played the moment
     the career starts, and the first screen of the career opens on it, line
     by line. After the first press it folds to one line, because by then it
     is history. */
  if (!builder) {
    var rev = !!stage.reveal;
    if (rev) list = '<ul class="cr-list cr-reveal">' + lines.map(function(t, i){ return '<li style="animation-delay:' + (i * 0.35).toFixed(2) + 's">' + esc(t) + '</li>'; }).join('') + '</ul>';
    return '<details class="k-panel k-tight cr-roadbox' + (rev ? ' k-in' : '') + '" id="cr-roadbox"' + (rev ? ' open' : '') + '><summary class="k-eyebrow">' + K.iconHtml('clip', 2) + (rev ? 'Your road to the draft' : 'How you got here') + '</summary>' + list + '</details>';
  }
  return '<div class="k-panel k-tight cr-roadbox" id="cr-roadbox">' + list
    + '<p class="k-small" style="margin:8px 0 0">Played for you. Press New for another road.</p></div>';
}
/* Difficulty and a challenge (Phase E). A challenge that fixes the difficulty
   holds the chips where it put them. */
function setHtml(){
  if (!C.DIFFS) return '';
  var fixed = form.challenge && C.CHALLENGES[form.challenge] && C.CHALLENGES[form.challenge].diff;
  var dk = fixed || form.diff || 'normal';
  var diff = C.DIFF_KEYS.map(function(k){ var on = dk === k;
    return '<button class="k-chip' + (on ? ' on' : '') + '" data-diff="' + k + '" aria-pressed="' + on + '"' + (fixed && !on ? ' disabled' : '') + '>' + esc(C.DIFFS[k].name) + '</button>'; }).join('');
  var ch = C.CHALLENGES[form.challenge];
  var list = '<button class="cr-opt' + (!form.challenge ? ' on' : '') + '" data-ch="" aria-pressed="' + !form.challenge + '"><b>No challenge</b><small>Just a career.</small></button>'
    + C.CHALLENGE_KEYS.map(function(k){ var c = C.CHALLENGES[k], on = form.challenge === k, got = !!store().vault['c:' + k];
      return '<button class="cr-opt' + (on ? ' on' : '') + '" data-ch="' + k + '" aria-pressed="' + on + '"><b>' + esc(c.name) + (got ? ' ' + K.iconHtml('check', 1) : '') + '</b><small>' + esc(c.blurb) + '</small></button>'; }).join('');
  return '<span class="lab k-label">Difficulty</span><div class="cr-chips" id="cr-diff" role="group" aria-label="Difficulty">' + diff + '</div>'
    + '<p class="cr-town">' + esc(C.DIFFS[dk].blurb) + '</p>'
    + '<details class="cr-gear cr-chal"' + (form.challenge || chOpen ? ' open' : '') + '><summary>' + (ch ? 'Challenge: ' + esc(ch.name) : 'Play a challenge') + '<span class="cr-chn" id="cr-ch-n">' + C.CHALLENGE_KEYS.length + '</span></summary>'
    + '<div class="cr-opts" id="cr-ch">' + list + '</div></details>';
}
var chOpen = false;
/* Height and weight: two steppers inside the position's range, and a line
   saying what the size buys and costs. */
function sizeHtml(){
  var z = C.POS_SIZE[form.pos], r = C.wtRange(form.ht);
  /* A SLIDER BETWEEN THE TWO BUTTONS. Drag it and the player in the preview
     grows, shrinks, fills out and thins as you go (sizeLive redraws only the
     figure, so the drag is never interrupted); let go and the rest of the
     screen catches up. The buttons are the fine step and the keyboard's. */
  var step = function(id, key, label, val, lo, hi, min, max, inc, now){
    return '<div class="cr-step" role="group" aria-label="' + label + '"><span class="k-label">' + label + ' <output id="' + id + '" aria-live="polite">' + val + '</output></span>'
      + '<button type="button" class="k-btn k-sec" data-size="' + key + ':-' + inc + '"' + (lo ? ' disabled' : '') + ' aria-label="' + label + ' down">-</button>'
      + '<input type="range" class="cr-range" data-range="' + key + '" min="' + min + '" max="' + max + '" step="' + inc + '" value="' + now + '" aria-label="' + label + '">'
      + '<button type="button" class="k-btn k-sec" data-size="' + key + ':' + inc + '"' + (hi ? ' disabled' : '') + ' aria-label="' + label + ' up">+</button></div>';
  };
  return '<span class="lab k-label">Height and weight</span><div class="cr-size">'
    + step('cr-ht', 'ht', 'Height', C.heightText(form.ht), form.ht <= z.ht[0], form.ht >= z.ht[1], z.ht[0], z.ht[1], 1, form.ht)
    + step('cr-wt', 'wt', 'Weight', form.wt + ' lb', form.wt <= r[0], form.wt >= r[1], r[0], r[1], 5, form.wt)
    + '</div><p class="cr-town" id="cr-sizeline">' + esc(sizeLine()) + '</p>';
}
/* While a slider moves: the numbers, the weight range (a taller man carries
   more), the line under them and the figure, and nothing else. */
var sizeRaf = 0;
function sizeLive(){
  if (sizeRaf) return;
  sizeRaf = requestAnimationFrame(function(){
    sizeRaf = 0;
    var root = $('s-car'); if (!root) return;
    var r = C.wtRange(form.ht), ht = $('cr-ht'), wt = $('cr-wt'), line = $('cr-sizeline');
    if (ht) ht.textContent = C.heightText(form.ht);
    if (wt) wt.textContent = form.wt + ' lb';
    var ws = root.querySelector('[data-range="wt"]');
    if (ws) { ws.min = r[0]; ws.max = r[1]; ws.value = form.wt; }
    if (line) line.textContent = sizeLine();
    var B = window.RTF_BALLER, fig = root.querySelector('.cr-pfig .rtf-baller'), L = PV.L;
    if (B && fig && L) {
      var k = C.colorsOf(L), tmp = document.createElement('div');
      tmp.innerHTML = B.img(withSize(C.cleanLook(form.look), { ht: form.ht, wt: form.wt }), idleIf({ c1: k.primary, c2: k.secondary, num: form.num, pose: bstep === 'look' ? 'stand' : 'ball', scale: figScale(bstep === 'look'), still: true }));
      if (tmp.firstChild) fig.parentNode.replaceChild(tmp.firstChild, fig);
    }
  });
}
function buildView(){
  if (!form) { form = freshForm(); bstep = 'player'; }
  if (C.archesFor(form.pos).indexOf(form.arch) < 0 || !(form.ht > 0)) setPos(form.pos);
  var L = preview(), k = C.colorsOf(L);
  var pos = C.POS.map(function(p){ var on = form.pos === p; return '<button class="k-chip' + (on ? ' on' : '') + '" data-pos="' + p + '" aria-pressed="' + on + '">' + p + '</button>'; }).join('');
  var arch = C.archesFor(form.pos).map(function(key){ var a = C.ARCHES[key], on = form.arch === key;
    return '<button class="cr-opt' + (on ? ' on' : '') + '" data-arch="' + key + '" aria-pressed="' + on + '"><b>' + esc(a.name) + '</b><small>' + esc(a.blurb) + '</small></button>'; }).join('');
  var archOn = C.ARCHES[form.arch];
  /* FROM BIRTH (career/childhood.js) is the high school start with a
     childhood in front of it, and it is Pro's by the same gate. How many
     moments, and the ages they run to, are the engine's. */
  var birth = form.start === 'kid', road = form.start === 'hs' || birth, pro = proOpen();
  var kidN = C.KID ? C.KID.length : 0, kidTo = C.KID_AGES ? C.KID_AGES[C.KID_AGES.length - 1] : 0;
  var starts = (kidN ? '<button class="cr-opt' + (birth ? ' on' : '') + (pro ? '' : ' cr-locked') + '" data-start="kid" aria-pressed="' + birth + '"><b>From birth'
    + (pro ? '' : ' <span class="k-tag k-gold cr-pro">Pro</span>') + '</b><small>' + kidN + ' moments, birth to ' + kidTo + '. Then high school.</small></button>' : '')
    + '<button class="cr-opt' + (road && !birth ? ' on' : '') + (pro ? '' : ' cr-locked') + '" data-start="hs" aria-pressed="' + (road && !birth) + '"><b>High school'
    + (pro ? '' : ' <span class="k-tag k-gold cr-pro">Pro</span>') + '</b><small>Age 15. Play recruiting, college and March yourself.</small></button>'
    + '<button class="cr-opt' + (!road ? ' on' : '') + '" data-start="gen" aria-pressed="' + !road + '"><b>Draft night</b><small>Your road to the draft is played for you. A new one every career.</small></button>';
  var rv = road && C.roadView ? C.roadView(L) : null;
  /* Where you are from (Phase D). Left on Surprise me, the seed draws one and
     the line under the chips says which. */
  var ori = '';
  if (form.parent) {
    var fp = form.parent;
    ori = '<div class="k-panel k-tight k-gold cr-son"><div class="k-eyebrow">' + K.iconHtml('tree', 2) + 'A legacy career</div>'
      + '<p><b>Son of ' + esc(fp.name) + '.</b> ' + esc(fp.verdict) + '. ' + fp.pts.toLocaleString('en-US') + ' points over ' + fp.seasons + (fp.seasons === 1 ? ' season.' : ' seasons.') + '</p>'
      + '<p class="k-small">You start in ' + (L.year - 1) + ', years after he retired. Pass his ' + fp.pts.toLocaleString('en-US') + ' points if you can.</p></div>';
  } else if (C.ORIGIN_KEYS) {
    var any = !form.origin;
    ori = '<span class="lab k-label">Where you are from</span><div class="cr-opts cr-pick" id="cr-origin" role="group" aria-label="Where you are from">'
      + '<button class="cr-opt' + (any ? ' on' : '') + '" data-origin="" aria-pressed="' + any + '"><b>Surprise me</b><small>One of these, drawn for you.</small></button>'
      + C.ORIGIN_KEYS.map(function(o){ var on = form.origin === o; return '<button class="cr-opt' + (on ? ' on' : '') + '" data-origin="' + o + '" aria-pressed="' + on + '"><b>' + esc(C.ORIGINS[o].name) + '</b><small>' + esc(C.ORIGINS[o].blurb) + '</small></button>'; }).join('')
      + '</div>' + (any && L.origin ? '<p class="cr-town" id="cr-origin-line">Drawn: <b>' + esc(C.ORIGINS[L.origin].name) + '.</b> ' + esc(C.ORIGINS[L.origin].blurb) + '</p>'
        : !any ? '<p class="cr-town">' + esc(C.ORIGINS[form.origin].blurb) + '</p>' : '')
      + '<span class="lab k-label">Legend moments</span><div class="cr-chips" id="cr-legend" role="group" aria-label="Legend moments">'
      + '<button class="k-chip' + (form.legend ? ' on' : '') + '" data-legend="1" aria-pressed="' + !!form.legend + '">On</button>'
      + '<button class="k-chip' + (!form.legend ? ' on' : '') + '" data-legend="0" aria-pressed="' + !form.legend + '">Off</button></div>'
      + '<p class="cr-town">Rare, larger than life stories. Off keeps every story grounded.</p>';
  }
  var B = window.RTF_BALLER;
  /* FOUR SHORT STEPS, NOT ONE LONG FORM. On a phone the builder was four and
     a half screens of scrolling with the start button at the bottom. Now the
     player is always on top (the figure, the overall and every rating, so a
     change in any step shows at once), the steps are tabs, and the start
     button is pinned to the foot of the screen: a career can start from any
     step. Every step stays in the page and the others are hidden, so nothing
     a step holds is ever lost by moving between them. */
  var steps = [['player', 'Player'], ['look', 'Look'], ['story', 'Story'], ['start', 'Start']];
  var si = 0; steps.forEach(function(x, i){ if (x[0] === bstep) si = i; });
  var tabs = '<div class="cr-steps" role="tablist" aria-label="Build your player">' + steps.map(function(x, i){
    var on = x[0] === bstep;
    return '<button type="button" role="tab" class="cr-stab' + (on ? ' on' : '') + '" data-bstep="' + x[0] + '" aria-selected="' + on + '"><i>' + (i + 1) + '</i>' + x[1] + '</button>';
  }).join('') + '</div>';
  var pane = function(id, html){ return '<div class="cr-pane" role="tabpanel" data-pane="' + id + '"' + (id === bstep ? '' : ' hidden') + '>' + html + '</div>'; };
  var next = steps[si + 1];
  var goText = birth ? (pro ? 'Start at day one' : 'Get Pro to start from birth') : road ? (pro ? 'Start your sophomore year' : 'Get Pro to start in high school') : 'Go to the draft combine';
  return '<div class="cr-top"><div class="cr-topl"><h2 class="k-h1">' + (form.parent ? 'Your son' : 'New career') + '</h2><div class="cr-hud"><b>Step ' + (si + 1) + ' of ' + steps.length + '</b><span>' + esc(steps[si][1]) + '</span></div></div><div class="cr-topbtns">'
    + (form.parent ? '<button class="k-btn k-quiet" id="cr-noson" type="button">Not a son</button>' : '')
    + ib('cr-vault', 'vault', 'Vault') + ib('cr-home', 'home', 'Home', { attr: 'aria-label="Home"' }) + '</div></div>'
    + '<div class="k-panel cr-build">'
    /* On the Look step the figure is drawn at twice the size and framed on the
       head and shoulders, because hair is what is being chosen there. */
    + '<div class="cr-bgrid"><div class="cr-preview"><div class="cr-pfig' + (bstep === 'look' ? ' cr-zoom' : '') + '">' + setArt(stageKind(L), k.primary, k.secondary, form.seed, wideNow() ? 4 : 3)
    + (B ? B.img(lookOf(L), idleIf({ c1: k.primary, c2: k.secondary, num: form.num, age: L.age, pose: bstep === 'look' ? 'stand' : 'ball', scale: figScale(bstep === 'look') })) : '') + '</div>'
    + '<div class="cr-pside"><div class="cr-povr"><span class="k-num">' + C.show(C.ovrOf(L)) + '</span><span class="k-label">Overall</span>'
    + '<span class="cr-ceil">Ceiling <b>' + grade(L) + '</b></span></div>'
    + '<div class="cr-rt k-rows">' + rtRows(L, null, false) + '</div></div></div>'
    + '<div class="cr-bmain">'
    + (form.parent ? ori : '')
    + tabs
    + pane('player', '<span class="lab k-label">Name and number</span>'
      + '<div class="cr-name"><input id="cr-name" maxlength="28" value="' + esc(form.name) + '" aria-label="Player name" aria-describedby="cr-namehint" placeholder="Blank picks one for you" autocomplete="off">'
      + '<input id="cr-num" class="cr-num" inputmode="numeric" maxlength="2" value="' + form.num + '" aria-label="Jersey number">'
      + '<button class="k-btn k-sec" id="cr-dice" type="button" aria-label="New random name">New</button></div>'
      + '<p class="cr-namehint" id="cr-namehint" aria-live="polite">' + nameHint(form.name) + '</p>'
      + '<span class="lab k-label">Position</span><div class="cr-chips" id="cr-pos" role="group" aria-label="Position">' + pos + '</div>'
      + sizeHtml()
      + '<span class="lab k-label">Your game as a ' + esc(C.POS_NAME[form.pos].toLowerCase()) + '</span><div class="cr-opts cr-pick" id="cr-arch">' + arch + '</div>'
      + (archOn ? '<p class="cr-town">' + esc(archOn.blurb) + '</p>' : ''))
    + pane('look', lookRows(form.look, k.primary, k.secondary, form.num, true))
    + pane('story', (form.parent ? '' : ori) + setHtml())
    + pane('start', '<p class="cr-intro">Your player is made up. The schools and the league are real.</p>'
      + '<span class="lab k-label">Where it starts</span><div class="cr-opts" id="cr-start">' + starts + '</div>'
      + (birth ? '<p class="cr-town" id="cr-kid-say">You grow up first. What you choose shapes the player. Then ' + esc(rv.what) + ' at ' + esc(rv.where) + '.</p>'
        : road ? '<p class="cr-town">' + esc(rv.what) + ' at ' + esc(rv.where) + '. ' + esc(rv.sub) + '.</p>'
        : '<p class="cr-town">Your road to the draft is played the moment you start. You see how it went at the combine.</p>')
      + '<p class="cr-grade">Scouts grade your ceiling <b>' + grade(L) + '</b>. Age ' + L.age + '. How high you go is up to you.</p>')
    + '<div class="cr-cta">' + (next ? '<button class="k-btn k-sec" id="cr-bnext" type="button" data-bstep="' + next[0] + '">' + next[1] + ' ' + K.iconHtml('arrow', 1) + '</button>' : '')
    + '<button class="k-btn k-block k-big" id="cr-go">' + goText + '</button></div>'
    + '</div></div></div>';
}
/* THE NAME IS SAID BEFORE THE CAREER STARTS, not found missing at the end.
   The Career board takes a name made of letters, spaces, an apostrophe, a
   stop or a hyphen (C.boardName, which is the board's own rule), and files
   anything else as no name. The builder used to take whatever was typed and
   say nothing, so "Big Mike 23" played a whole career and then was nobody
   on the board. A blank name is fine and is picked at random, so the line
   says that too. The press offers the cleaned name rather than refusing. */
function nameHint(v){
  var n = String(v || '').replace(/\s+/g, ' ').trim();
  if (!n) return 'Leave it blank and we pick a name.';
  if (!C.boardName || C.boardName(n)) return '';
  var c = C.cleanName ? C.cleanName(n) : '';
  return 'The Career board takes letters, spaces, periods, hyphens and apostrophes. This name will not show there.'
    + (c && C.boardName(c) ? ' <button class="cr-namefix" type="button" data-fix="' + esc(c) + '">Use ' + esc(c) + '</button>' : '');
}
function paintNameHint(){
  var h = $('cr-namehint');
  if (!h) return;
  var html = form ? nameHint(form.name) : '';
  if (h.innerHTML !== html) { h.innerHTML = html; wireNameHint(); }
  h.classList.toggle('bad', !!form && !!String(form.name || '').trim() && !!C.boardName && !C.boardName(String(form.name).replace(/\s+/g, ' ').trim()));
}
function wireNameHint(){
  var f = document.querySelector('#cr-namehint .cr-namefix');
  if (f) f.onclick = function(){ form.name = f.getAttribute('data-fix'); var nm = $('cr-name'); if (nm) nm.value = form.name; paintNameHint(); };
}
var bstep = 'player';
function wireBuild(){
  var root = $('s-car');
  var nm = $('cr-name'), nu = $('cr-num');
  if (nm) nm.oninput = function(){ form.name = nm.value; paintNameHint(); };
  paintNameHint();
  if (nu) nu.oninput = function(){ var v = nu.value.replace(/\D/g, '').slice(0, 2); nu.value = v; form.num = v === '' ? 0 : +v; };
  $('cr-dice').onclick = function(){ var s = String(Math.floor(Math.random() * 1e9)); form.seed = s; form.name = C.randomName(s); render(); };
  root.querySelectorAll('[data-pos]').forEach(function(b){ b.onclick = function(){ setPos(b.getAttribute('data-pos')); render(); }; });
  root.querySelectorAll('[data-size]').forEach(function(b){ b.onclick = function(){
    var p = b.getAttribute('data-size').split(':'), z = C.POS_SIZE[form.pos];
    if (p[0] === 'ht') { form.ht = Math.max(z.ht[0], Math.min(z.ht[1], form.ht + +p[1])); fitWt(); }
    else { var r = C.wtRange(form.ht); form.wt = Math.max(r[0], Math.min(r[1], form.wt + +p[1])); }
    render();
  }; });
  root.querySelectorAll('[data-range]').forEach(function(sl){
    sl.oninput = function(){
      var v = +sl.value, r;
      if (sl.getAttribute('data-range') === 'ht') {
        form.ht = v; fitWt();
        /* a taller man carries more: the weight slider's range moves now, not
           a frame later, or a quick drag lands outside it */
        r = C.wtRange(form.ht);
        var ws = root.querySelector('[data-range="wt"]');
        if (ws) { ws.min = r[0]; ws.max = r[1]; ws.value = form.wt; }
      } else { r = C.wtRange(form.ht); form.wt = Math.max(r[0], Math.min(r[1], v)); }
      sizeLive();
    };
    sl.onchange = function(){ render(); var again = $('s-car').querySelector('[data-range="' + sl.getAttribute('data-range') + '"]'); if (again) again.focus({ preventScroll: true }); };
  });
  root.querySelectorAll('[data-arch]').forEach(function(b){ b.onclick = function(){ form.arch = b.getAttribute('data-arch'); render(); }; });
  root.querySelectorAll('[data-origin]').forEach(function(b){ b.onclick = function(){ form.origin = b.getAttribute('data-origin'); render(); }; });
  root.querySelectorAll('[data-diff]').forEach(function(b){ b.onclick = function(){ form.diff = b.getAttribute('data-diff'); render(); }; });
  root.querySelectorAll('[data-ch]').forEach(function(b){ b.onclick = function(){ form.challenge = b.getAttribute('data-ch'); chOpen = true; render(); }; });
  var cg = root.querySelector('.cr-chal'); if (cg) cg.ontoggle = function(){ chOpen = cg.open; };
  root.querySelectorAll('[data-legend]').forEach(function(b){ b.onclick = function(){ form.legend = b.getAttribute('data-legend') === '1'; render(); }; });
  root.querySelectorAll('[data-start]').forEach(function(b){ b.onclick = function(){
    var v = b.getAttribute('data-start');
    if ((v === 'hs' || v === 'kid') && !proOpen()) { askPro('career'); return; }
    form.start = v; render();
  }; });
  root.querySelectorAll('[data-bstep]').forEach(function(b){ b.onclick = function(){
    bstep = b.getAttribute('data-bstep'); render();
    var t = root.querySelector('.cr-steps');
    if (t && t.getBoundingClientRect().top < 0) t.scrollIntoView({ block: 'start' });
  }; });
  $('cr-home').onclick = goHome;
  $('cr-vault').onclick = openVault;
  var ns = $('cr-noson');
  if (ns) ns.onclick = function(){ form = null; render(); };
  wireLook(root, form.look, render);
  $('cr-go').onclick = function(){
    var played = form.start === 'hs' || form.start === 'kid';
    if (played && !proOpen()) { askPro('career'); return; }
    if (form.parent && !proOpen()) { askPro('family'); return; }
    var name = String(form.name || '').replace(/\s+/g, ' ').trim() || C.randomName(form.seed);
    var o = lifeOpts(); o.name = name;
    var L = played ? C.newLife(o) : C.generateRoad(o);
    store().cur = L;
    store().rest = null;
    var gen = !played;
    form = null;
    stage = { beats: [], result: null, reveal: gen, shades: true };
    save();
    K.wipe();
    render();
    window.scrollTo(0, 0);
  };
}

// ─── the life ───────────────────────────────────────────────────────────────

/* What the last press produced, which is not saved: a reload starts from the
   card on top rather than replaying the sentence that led to it. `delta` is
   what that press moved, read once by the next paint for the pulses, the
   count-up and the rating deltas, and then dropped, so a tab press does not
   replay them. */
var stage = { beats: [], result: null, draft: null };
var tab = 'log';
function snap(L){
  var a = L.am, col = a && a.level === 'col' && L.stage !== 'nba', board = L.phase === 'combine' || L.phase === 'draft', pp = {}, v = L.stage === 'nba' && L.team && L.season ? C.roleOf(L) : null;
  for (var id in L.people || {}) pp[id] = L.people[id].rel;
  return { ovr: C.show(C.ovrOf(L)), m: Object.assign({}, L.m), rt: Object.assign({}, L.rt), team: L.team, sh: (L.shades || []).join('|'), cash: L.cash,
    /* where the board has him, the class ranking, his minutes, and how he
       stands with the people he knows: all the engine's own */
    pick: board ? C.projectedPick(L) : col ? C.projectedPick(L, a.stock || 0) : null, rank: a && a.level === 'hs' && L.stage !== 'nba' ? a.rank : null,
    min: v ? v.min : null, rk: v ? v.rank : null, pp: pp, per: C.personaOf ? C.personaOf(L) : '' };
}
/* WHAT MOVED (the owner, 2026-11-30). A meter, the bank or the overall that a
   press moved wears a small signed delta in its direction, and its figure
   counts from where it was to where the engine has it now. The delta is the
   press's mark (stage.mark): it stays on until the next press, so a change
   made inside a scene is still there when the scene closes, and a tab or a
   repaint never replays it. The count runs once, on the paint the press
   made (wireLife), and lands on the number already in the markup. */
function markHtml(d, unit){
  if (!d) return '';
  return '<span class="k-md ' + (d > 0 ? 'up' : 'down') + '" aria-hidden="true">' + (d > 0 ? '+' : '-') + (unit === '$' ? money(Math.abs(d)) : Math.abs(d)) + '</span>';
}
function countMoved(L, d){
  [].forEach.call(document.querySelectorAll('#s-car .cr-meters .k-meter'), function(m){
    var k = ((m.className.match(/cr-m-(\w+)/) || [])[1]), was = d.m ? d.m[k] : null, val = L.m[k];
    if (was != null && val !== was) K.countUp(m.querySelector('.k-mv'), val, { from: was, ms: 600 });
  });
  var bk = document.querySelector('#s-car .cr-bank > b');
  if (bk && cashMoved(L, d)) K.countUp(bk, L.cash, { from: d.cash, ms: 700, format: money });
  var ab = $('cr-ab-ovr');
  if (ab && ovrMoved(L, d)) K.countUp(ab, C.show(C.ovrOf(L)), { from: d.ovr, ms: 600 });
  flyMoved(L, d);
}
/* WHAT MOVED FLIES THERE (2026-12-22). After an answer, pips leave the receipt
   for each meter the press moved and bills for the bank, and the meter pops as
   they land; a loss leaves the meter and falls away. What moved is read the
   way countMoved reads it (the press's snapshot against the engine's life),
   and no piece carries a figure: the meter's own number, counting as before,
   is the engine's. It waits a frame for the page to scroll the stage in, and
   flies nothing under a scene or a sheet. A press with no receipt (Age up)
   flies nothing. */
function flyMoved(L, d){
  if (!K.fly || K.reduced() || !d) return;
  K.flyStop();
  requestAnimationFrame(function(){
    var rc = document.querySelector('#s-car .cr-result.k-in'), SC = window.RTF_SCENES, sh = $('cr-sheet');
    if (!rc || !rc.getClientRects().length || (SC && SC.isOpen && SC.isOpen()) || yearOpen || outOpen || (sh && !sh.hidden)) return;
    var rows = [].filter.call(rc.querySelectorAll('li'), function(li){ return li.querySelector('b.up, b.down') && li.getBoundingClientRect().height > 0; });
    var from = function(label){
      for (var i = 0; i < rows.length; i++) if (rows[i].textContent.indexOf(label) >= 0) return rows[i];
      return rc.querySelector('.cr-rows') || rc;
    };
    var go = [];
    [].forEach.call(document.querySelectorAll('#s-car .cr-meters .k-meter'), function(m){
      var k = ((m.className.match(/cr-m-(\w+)/) || [])[1]), was = d.m ? d.m[k] : null, val = L.m[k];
      if (was == null || val === was) return;
      var pip = m.querySelector('.k-pips i.on') || m.querySelector('.k-pips i'), col = pip ? getComputedStyle(pip).backgroundColor : '';
      go.push({ to: m, key: k, out: val < was, color: col, label: k === 'trust' ? 'Coach' : TIPS[k] ? TIPS[k][0] : k });
    });
    var bk = document.querySelector('#s-car .cr-bank'), dc = cashMoved(L, d);
    if (bk && dc) go.push({ to: bk, key: 'cash', out: dc < 0, money: true, label: 'Cash' });
    go.forEach(function(g, i){
      setTimeout(function(){ K.fly(from(g.label), g.to, { n: 3, key: g.key, out: g.out, money: g.money, color: g.color }); }, i * 90);
    });
  });
}
function cashMoved(L, d){ return d && d.cash != null && C.money(d.cash) !== C.money(L.cash) ? L.cash - d.cash : 0; }
function ovrMoved(L, d){ return d && d.ovr != null ? C.show(C.ovrOf(L)) - d.ovr : 0; }

var TIPS = {
  health: ['Health', 'Your body. Under 40 and injuries come more often and last longer. Rest and treatment bring it back.'],
  morale: ['Morale', 'How you feel about where you are. Losing, benchings and drama pull it down. Happy players play better.'],
  fame: ['Fame', 'How big your name is. It drives endorsements, All-Star votes and what the media asks you.'],
  trust: ['Coach', 'How much your coach believes in you. It decides your minutes and your role.'],
};
var METER_ICON = { health: 'heart', morale: 'face', fame: 'star', trust: 'whistle', cash: 'cash', bond: 'people' };

function idCard(L){
  var v = C.view(L), id = ident(L), k = { primary: id.c1, secondary: id.c2 };
  var ct = L.contract;
  var rv = C.roadView(L);
  var club = id.club;
  /* A spec sheet rather than loose lines: each fact has a label, so the eye
     finds the contract without reading the coach's name first. */
  var spec = [];
  spec.push(['Age', String(L.age)]);
  if (v.role) spec.push(['Role', v.role.label]);
  if (rv) spec.push(['Level', rv.sub]);
  if ((L.team || rv) && v.coach) spec.push(['Coach', v.coach]);
  if (!rv && ct && ct.kind !== 'overseas') spec.push(['Contract', money(ct.salary) + ' · ' + ct.years + (ct.years === 1 ? ' yr left' : ' yrs left')]);
  if (L.season && L.season.goal && C.GOALS[L.season.goal]) spec.push(['Chasing', C.GOALS[L.season.goal][0]]);
  var cs = C.challengeOf ? C.challengeOf(L) : null;
  if (cs) spec.push(['Challenge', cs.name + ' · ' + (cs.met ? 'Done' : cs.out ? 'Out of reach' : cs.prog)]);
  if (L.opt && L.opt.diff) spec.push(['Difficulty', C.DIFFS[L.opt.diff].name]);
  if (L.shades && L.shades.length && L.stage === 'nba') spec.push(['Shades of', L.shades.join(' · ')]);
  var per = C.personaOf ? C.personaOf(L) : '';
  var strip = tag(id.pos + ' · ' + C.ARCHES[L.arch].name, 'k-team') + tag(id.numText + (L.ht ? ' · ' + C.heightText(L.ht) + ' ' + L.wt : ''))
    + (per && per !== 'Still writing it' ? '<span class="k-tag k-gold cr-persona" title="How the league sees you">' + esc(per) + '</span>' : '');
  return '<div class="k-panel k-team k-card-player cr-id" data-ident="' + id.key + '">'
    + '<div class="k-stage"><div class="k-set">' + setArt(stageKind(L), k.primary, k.secondary, L.seed) + '</div>'
    + '<div class="cr-bignum" aria-hidden="true">' + esc(String(id.num)) + '</div><div class="cr-stripes" aria-hidden="true"></div>'
    + '<div class="k-teamwash"></div><div class="k-scrim-r"></div>'
    + '<div class="k-actor">' + portrait(L, { pose: L.team || rv ? 'ball' : 'stand', scale: 3 }) + '</div>'
    + '<div class="k-id"><h3 class="k-hero">' + esc(id.name) + '</h3>' + tag(club, 'k-team')
    + '</div><div class="k-ovr cr-shield"><span class="k-num" id="cr-ovr">' + id.ovr + '</span><span class="k-pix">OVR</span></div></div>'
    + '<div class="cr-lines">' + (L.nick ? '<p class="cr-nick">"' + esc(L.nick) + '"</p>' : '')
    + '<dl class="k-spec cr-spec">' + spec.map(function(x){ return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl></div>'
    + '<div class="k-strip">' + strip + '</div>' + knownHtml(L) + '</div>';
}
/* What the career has shown: revealed traits (with the reason on hover and
   for a screen reader), the signature move and the skill badges. */
/* Traits, the signature move and the skill badges are icons too, read the
   same way the awards are: tap one for its name. */
/* Every trait and badge has a picture of its own, drawn for what it means
   (career-kit.js ICON16): a buzzer clock for Clutch, a piggy bank for the
   Saver, a backboard for the Glass cleaner, a ball on the rise for Board man.
   Two of them sharing one picture is two things a player cannot tell apart. */
var TRAIT_ICON = { clutch: ['clock', '#f4f1e8'], coachable: ['whistle', '#c9d2e3'], injuryProne: ['bandage', '#e9c39b'], lateBloomer: ['sprout', '#3ecf8e'],
  lockerVoice: ['megaphone', '#ff7a1a'], gymRat: ['dumbbell', '#8f9bb8'], hothead: ['angry', '#e5483f'], bigStage: ['spotlight', '#fff1a8'], ironMan: ['anvil', '#8f9bb8'],
  filmJunkie: ['film', '#c9d2e3'], spender: ['bag', '#e5483f'], saver: ['piggy', '#f29ab0'], showman: ['tophat', '#9b7bea'], loyal: ['home', '#c98b4e'], mercenary: ['moneybag', '#c9a15a'] };
var BADGE_ICON = { deadeye: ['target', '#e5483f'], floorgen: ['play', '#1e8c5b'], lockdown: ['lock', '#ffc94a'], glass: ['board', '#cfe4ff'], finisher: ['dunk', '#e2762a'],
  flight: ['wings', '#7fb2ff'], brain: ['bulb', '#fff1a8'], bucket: ['bucket', '#c9d2e3'], dimes: ['dime', '#e2762a'], boards: ['grab', '#e2762a'] };
function iconTile(ic, name, cls){
  return '<button type="button" class="cr-awi ' + (cls || '') + '" style="--ic:' + (ic[1] || '#b8c3e6') + '" data-aw="' + esc(name) + '" title="' + esc(name) + '" aria-label="' + esc(name) + '">' + (K.badgeHtml ? K.badgeHtml(ic[0], ic[1]) : K.iconHtml(ic[0], 6, ic[1])) + '</button>';
}
function knownHtml(L){
  var out = [];
  (C.TRAITS || []).forEach(function(k){ var t = L.traits && L.traits[k]; if (t && t.known) out.push(iconTile(TRAIT_ICON[k] || ['star', '#ffd166'], C.TRAIT_NAME[k] + (t.why ? '. ' + t.why : ''), 'cr-awi-pro')); });
  if (L.sig) out.push(iconTile(['bolt', '#ffc94a'], 'Signature move: ' + L.sig.name, 'cr-awi-col'));
  (C.badgeList ? C.badgeList(L) : []).forEach(function(b){ out.push(iconTile(BADGE_ICON[b.k] || ['medal', '#b8c3e6'], 'Badge: ' + b.name, 'cr-awi-hs')); });
  return out.length ? '<div class="cr-known cr-aw" aria-label="Known for"><span class="cr-awgrid">' + out.join('') + '</span><span class="cr-awcap" aria-live="polite">Tap one to see what it is.</span></div>' : '';
}
function meters(L, d){
  var m = L.m;
  var one = function(key){
    var t = TIPS[key], val = m[key], was = d && d.m ? d.m[key] : val;
    var cls = val > was ? ' is-up' : val < was ? ' is-down' : '';
    return '<button type="button" class="k-meter k-has-tip cr-m-' + key + cls + '" aria-label="' + t[0] + ' ' + val + ' of 100. ' + esc(t[1]) + '">'
      + K.iconHtml(METER_ICON[key], 2) + '<span class="k-pips">' + K.pips(val) + '</span>'
      + '<span class="k-mv">' + val + '</span>' + markHtml(val - was) + '<span class="k-mk">' + t[0] + '</span>'
      + '<span class="k-tip' + (key === 'health' ? ' k-left' : key === 'trust' ? ' k-right' : '') + '" role="tooltip"><b>' + t[0] + '</b>' + esc(t[1]) + '</span></button>';
  };
  return '<div class="k-panel k-tight k-meters cr-meters">' + one('health') + one('morale') + one('fame') + one('trust') + '</div>';
}
function facts(L){
  var s = L.season, v = C.view(L);
  var rec = s ? s.w + '-' + s.l : '-';
  /* the season and the game are in the bar on top: this says what is left of it */
  var left = SEASON_G - (s ? s.g : 0);
  var recSub = !s ? 'No season yet' : !s.g ? 'Not started' : L.stage !== 'nba' ? 'This season' : left > 0 ? left + ' to play' : 'Season over';
  /* the number alone is the big figure and its unit leads the line under
     it: "20.1 pts" in the pixel face is wider than a third of a phone, and a
     number a player reads is never cut ("20. 1...") */
  var line = v.line ? String(v.line.pts) : '-';
  var lineSub = v.line ? v.line.reb + ' reb · ' + v.line.ast + ' ast' : 'A game';
  return '<div class="cr-facts">'
    + '<div class="cr-fact"><span class="k">Record</span><b>' + rec + '</b><small>' + esc(recSub) + '</small></div>'
    + '<div class="cr-fact"><span class="k">Points</span><b>' + line + '</b><small>' + lineSub + '</small></div>'
    + thirdFact(L)
    + '</div>';
}

/* The third fact is the one that matters at this stage of a life: the class
   ranking in high school, the mock draft in college, the money after. */
function thirdFact(L){
  var a = L.am, lv = a && L.stage !== 'nba' ? a.level : null;
  if (lv === 'hs') return '<div class="cr-fact"><span class="k">Ranking</span><b>' + (a.rank > 600 ? '-' : '#' + a.rank) + '</b><small>' + (a.rank > 600 ? 'Unranked' : C.starsOf(a.rank) + ' stars') + '</small></div>';
  if (lv === 'col') {
    var p = C.projectedPick(L, a.stock || 0);
    return '<div class="cr-fact"><span class="k">Mock draft</span><b>' + (p <= 60 ? C.ordinal(p) : '-') + '</b><small>NIL ' + money(L.cash) + '</small></div>';
  }
  return '<div class="cr-fact cr-bank"><span class="k">Bank' + markHtml(cashMoved(L, stage.mark), '$') + '</span><b>' + money(L.cash) + '</b><small>' + money(L.earned) + ' earned</small></div>';
}

/* A decision. Numbered so a keyboard can answer it (1 to 4), and the hint
   under each answer is the consequence, written plainly. */
/* THE ENDINGS (career/endings.js and the retirement card). The biggest
   moments of a career wear their own card: a band in the ending's colour,
   a line above the title, and the answer that ends it all marked as the
   last one. An ending card is never taller than any other card. */
var ENDINGS = {
  careerinj: { cls: 'end-inj', eye: 'This could be the end', icon: 'bandage' },
  ontop: { cls: 'end-top', eye: 'Go out on top', icon: 'crown' },
  retire: { cls: 'end-ret', eye: 'The last chapter', icon: 'home' },
  nooffer: { cls: 'end-wait', eye: 'The phone is quiet', icon: 'clock' },
};
/* What an answer on an ending card does, read off its own act or words. */
var END_ACT = { retire: ['home', 'The end'], tenday: ['clock', 'One more call'], finale: ['globe', 'One last year'], overseas: ['arrow', 'A year away'], more: ['ball', 'Play on'], top: ['crown', 'The end'] };
function endAct(c, o){
  if (o.act && END_ACT[o.act]) return o.act;
  if (/^retire$/i.test(o.label) || /walk away on top/i.test(o.label)) return /on top/i.test(o.label) ? 'top' : 'retire';
  return null;
}
/* THE LAW AND THE LEAGUE (career/wild.js). An arrest and an investigation are
   cards like any other, and they must not read like any other: a dark card
   with a red edge, a bar of lights across the top, and a line that says what
   this is before the title does. */
var HEAVY = { wildarrest: { cls: 'hv-arrest', eye: 'Under arrest', icon: 'lock' }, wildprobe: { cls: 'hv-probe', eye: 'Under investigation', icon: 'paper' } };
function cardHtml(L, c, fresh){
  var cls = c.kind === 'clutch' ? ' clutch k-gold' : c.kind === 'fa' ? ' fa' : '';
  var hv = HEAVY[c.id] || null;
  if (hv) cls += ' cr-heavy ' + hv.cls;
  var end = ENDINGS[c.id] || null, mv = moveOfCard(c), mg = mv ? GROUP_BY[(C.ACTS[mv] && C.ACTS[mv].group) || 'life'] : null;
  var deal = c.id === 'deal' && c.ctx && c.ctx.list ? c.ctx.list : null;
  if (end) cls += ' cr-end ' + end.cls;
  if (mg) cls += ' cr-mvcard';
  if (deal) cls += ' cr-dealcard';
  var opts = c.options.map(function(o, i){
    /* An answer that is a club carries a second, smaller button: the club's
       roster, so a man can see who he would be playing with before he signs. */
    var ros = o.club && C.clubView ? '<button type="button" class="cr-ros" data-ros="' + i + '" aria-label="See the ' + esc(o.club) + ' roster">' + K.iconHtml('clip', 2) + '<span>Roster</span></button>' : '';
    /* a brand on the deal card wears its mark; an answer on an ending card
       says what kind of answer it is */
    var mark = deal && deal[i] ? brandMark(deal[i].id) : '';
    var ea = end ? endAct(c, o) : null, oc = ea ? ' cr-ea-' + ea + (ea === 'retire' || ea === 'top' ? ' cr-last' : '') : '';
    var tagE = ea ? '<span class="cr-etag">' + K.iconHtml(END_ACT[ea][0], 2) + esc(END_ACT[ea][1]) + '</span>' : '';
    return '<li' + (ros ? ' class="cr-hasros"' : '') + '><button class="k-opt cr-choice' + (mark ? ' cr-hasmark' : '') + oc + '" data-i="' + i + '"' + (i < 9 ? ' aria-keyshortcuts="' + (i + 1) + '"' : '') + '>'
      + '<span class="k-key" aria-hidden="true">' + (i + 1) + '</span>' + mark + '<span>' + tagE + '<span class="cr-ol">' + esc(o.label) + '</span>' + (o.hint ? '<small>' + esc(o.hint) + '</small>' : '') + '</span></button>' + ros + '</li>';
  }).join('');
  /* On a phone the card is the tray: it rises once when a decision arrives
     and fades its contents when one replaces another, and never moves when a
     redraw keeps the same card. */
  var key = cardKey(c), motion = '';
  if (trayMode()) motion = !trayKey ? ' cr-tray-rise' : trayKey !== key ? ' cr-tray-swap' : '';
  else if (fresh) motion = ' k-in';
  trayKey = key;
  /* The band: where you are, then when. A card with no place of its own says
     the date where the place would be. */
  var when = c.eyebrow || 'Your call';
  var scene = c.scene ? c.scene : when;
  var icon = c.kind === 'clutch' ? 'ball' : hv ? hv.icon : end ? end.icon : mv ? MOVE_ICON[mv] : sceneIcon(scene);
  /* A card a move left wears the move's colour and says so, so the step
     from the moves screen to the card reads as one decision. */
  var tagline = hv ? '<p class="cr-eye cr-hveye">' + esc(hv.eye) + '</p>' : end ? '<p class="cr-eye">' + esc(end.eye) + '</p>' : mg ? '<p class="cr-eye cr-mvtag">Your move · ' + esc(mg[1]) + '</p>' : deal ? '<p class="cr-eye cr-dealtag">Endorsements · pick one or none</p>'
    /* a goal card can be titled one word ("WHY?"), so it says what is being picked */
    : c.id === 'goal' ? '<p class="cr-eye cr-goaltag">Your goal this season · pick one</p>' : '';
  return '<div class="k-panel k-decision cr-card' + cls + motion + '" id="cr-card" role="group" aria-labelledby="cr-card-h"' + (mg ? ' style="--cr-edge:' + mg[3] + ';--cr-edge-ink:#120b04"' : '') + '>'
    + '<span class="cr-grip" aria-hidden="true"></span>'
    + '<div class="cr-band">' + K.iconHtml(icon, 2) + '<span class="cr-scene">' + esc(scene) + '</span>' + (c.scene ? '<span class="cr-when">' + esc(when) + '</span>' : '') + '</div>'
    + '<div class="cr-cbody">' + tagline + (c.lead ? '<p class="cr-lead" id="cr-card-lead">' + esc(c.lead) + '</p>' : '') + '<h3 class="k-h1" id="cr-card-h">' + esc(c.title) + '</h3>'
    + (c.text ? '<p class="cr-clamp" id="cr-card-p">' + esc(c.text) + '</p><button type="button" class="cr-more" id="cr-card-more" hidden>More</button>' : '')
    + '<ol class="k-opts">' + opts + '</ol></div></div>';
}
/* An icon for the place, read off the words in it. */
var SCENE_ICONS = [[/trainer|doctor|surgeon|hospital|rehab|medical|treatment|surgery/i, 'heart'], [/plane|road|flight|hotel|airport|bus/i, 'plane'], [/home|house|kitchen|mom|family|couch|living/i, 'home'],
  [/bank|agent|office|contract|money|sponsor|deal|bill/i, 'cash'], [/media|press|mic|podcast|interview|studio|camera|tv|show/i, 'mic'],
  [/trainer|doctor|hospital|rehab|medical|treatment|surgery/i, 'heart'], [/draft|stage|green room/i, 'star'],
  [/phone|text|dm|group chat|feed|timeline/i, 'share'], [/shoe|sneaker|store|mall/i, 'shoe'], [/trophy|award|banquet|parade|hall/i, 'trophy']];
function sceneIcon(s){ for (var i = 0; i < SCENE_ICONS.length; i++) if (SCENE_ICONS[i][0].test(s || '')) return SCENE_ICONS[i][1]; return 'whistle'; }
/* The tray is a phone layout: a wide screen has room, so the card stays in
   the column. */
var trayKey = null;
function trayMode(){ return !(window.matchMedia && window.matchMedia('(min-width:720px)').matches); }
function cardKey(c){ return (c.key || c.id || '') + '|' + c.title; }
/* A TOAST NEVER SITS ON A CONTROL (2026-11-30). It used to land 80px off the
   foot of a phone, which is where the tray and Age up stand: it covered the
   answers for three seconds and took the tap meant for Age up. Now it stands
   just above whichever of them is up (read off their own box, not their
   animation), and takes no tap at all. The tab bar counts too when it runs
   along the foot; a desktop's rail does not. */
function toastLift(){
  var lim = window.innerHeight;
  [$('cr-card'), $('cr-dock'), document.querySelector('#cr-shell .k-tabbar')].forEach(function(e){
    if (!e) return;
    var cs = getComputedStyle(e);
    if (cs.display === 'none') return;
    /* the tray and the tabs are fixed (a desktop's narrow rail is not at the
       foot); Age up's dock is sticky, held at the foot while the column
       scrolls, so its own box says where it stands */
    var top;
    if (cs.position === 'fixed') { if (e.offsetWidth < window.innerWidth * 0.6) return; top = window.innerHeight - (parseFloat(cs.bottom) || 0) - e.offsetHeight; }
    else if (cs.position === 'sticky') { var r = e.getBoundingClientRect(); if (r.bottom < window.innerHeight * 0.75 || r.top >= window.innerHeight) return; top = r.top; }
    else return;
    if (top > 0 && top < lim) lim = top;
  });
  document.documentElement.style.setProperty('--cr-toast-b', Math.max(16, Math.round(window.innerHeight - lim + 10)) + 'px');
}
/* After a paint: pad the column by the tray's real height, and offer More
   only when the setup really is cut. */
function fitTray(){
  var root = $('s-car'), card = $('cr-card');
  if (!root) return;
  toastLift();
  var on = !!(card && trayMode() && getComputedStyle(card).position === 'fixed');
  root.classList.toggle('cr-has-tray', on);
  if (!card) trayKey = null;
  if (!on) { root.style.removeProperty('--cr-tray'); return; }
  root.style.setProperty('--cr-tray', Math.ceil(card.getBoundingClientRect().height) + 'px');
  var p = $('cr-card-p'), more = $('cr-card-more');
  if (p && more) {
    more.hidden = !(p.classList.contains('cr-clamp') && p.scrollHeight > p.clientHeight + 2);
    more.onclick = function(){ p.classList.remove('cr-clamp'); more.hidden = true; fitTray(); };
  }
}
var trayRO = window.ResizeObserver ? new ResizeObserver(function(){ fitTray(); }) : null;
window.addEventListener('resize', function(){ if (onScreen && onScreen()) fitTray(); });
/* THE YEAR'S TEXT (the BitLife pace, 2026-11-24). One press of Age up can play
   several stretches, so what comes back is a year of beats, not a stretch of
   them. The feed is the headlines: the record as it stands (the latest, not
   one a stretch), your role, an award, a trade, an injury, the summer done at
   tip-off. News from around
   the league folds under them, and so does anything past FEED_MAX lines, with
   the toned beats (gold, good, bad) kept ahead of the plain ones. Nothing is
   dropped: the fold opens. */
var FEED_MAX = 6;
function feedOf(list){
  var lastRec = -1;
  list.forEach(function(b, i){ if (b.kind === 'record') lastRec = i; });
  var head = [], more = [];
  list.forEach(function(b, i){
    if (b.kind === 'news' || (b.kind === 'record' && i !== lastRec)) more.push(b);
    else head.push(b);
  });
  if (head.length > FEED_MAX) {
    var keep = [];
    /* the summer he planned, done at tip-off, is a headline whatever else the press played */
    head.forEach(function(b, i){ if (b.kind === 'summer') keep.push(i); });
    /* and so is every big beat (BIG_BEAT): an award never folds under the record */
    head.forEach(function(b, i){ if (keep.indexOf(i) < 0 && BIG_BEAT[b.kind]) keep.push(i); });
    /* and why a meter fell (kind filed) */
    head.forEach(function(b, i){ if (b.kind === 'filed') keep.push(i); });
    head.forEach(function(b, i){ if (keep.indexOf(i) < 0 && (b.tone || b.kind === 'record' || b.kind === 'year')) keep.push(i); });
    head.forEach(function(b, i){ if (keep.indexOf(i) < 0) keep.push(i); });
    keep = keep.slice(0, FEED_MAX);
    var out = [];
    head.forEach(function(b, i){ if (keep.indexOf(i) >= 0) out.push(b); else more.push(b); });
    head = out;
  }
  /* a press that was only news leads with the first of it */
  if (!head.length && more.length) head.push(more.shift());
  return { head: head, more: more };
}
/* BIG BEATS (the owner, 2026-11-30: "a lot of information gets lost"). A
   year's feed is mostly routine: the record, a role, the league's news. The
   lines that change a life were told the same size as the rest, so an award,
   a trade or an injury went by as one more line. A big beat is read off the
   engine's own kind, never its words: a banner in its tone with its icon,
   landing with a short punch, while the routine lines around it go quiet.
   The words are the engine's, untouched. `trade` is your own trade; another
   club's deadline deal (club_trade) is the league's news and stays quiet. */
var BIG_BEAT = { award: 'trophy', champ: 'ring', finals_loss: 'trophy', trade: 'plane', injury: 'bandage', trait: 'star', wild: 'lock', milestone: 'medal', dynasty: 'crown',
  summer: 'dumbbell', cut: 'paper', retire: 'home', sign: 'moneybag', draft: 'star' };
function beatLi(b, i){
  var big = BIG_BEAT[b.kind] || null;
  /* the season was filed and a meter fell: its icon, the engine's line, the size */
  if (b.kind === 'filed' && METER_ICON[b.k]) {
    var fd = b.now - b.was;
    return '<li class="cr-filed ' + (fd > 0 ? 'up' : 'down') + '" data-k="filed" style="animation-delay:' + (REDUCED ? 0 : i * 90) + 'ms">' + K.iconHtml(METER_ICON[b.k], 2) + '<span data-d="' + signed(fd) + '">' + esc(b.text) + '</span></li>';
  }
  return '<li class="' + (b.tone || '') + (big ? ' cr-big' : '') + '" data-k="' + esc(b.kind || '') + '" style="animation-delay:' + (REDUCED ? 0 : i * 90) + 'ms">'
    + (big ? K.iconHtml(big, 2) : '') + '<span>' + esc(b.text) + '</span></li>';
}
function beatsHtml(list, fresh){
  if (!list || !list.length) return '';
  var f = feedOf(list);
  var fold = f.more.length ? '<li class="cr-fold" style="animation-delay:' + (REDUCED ? 0 : f.head.length * 90) + 'ms"><details><summary><span>' + f.more.length + ' more</span><b class="op">Show</b><b class="cl">Hide</b></summary><ul>'
    + f.more.map(function(b){ return beatLi(b, 0); }).join('') + '</ul></details></li>' : '';
  return '<ul class="k-panel k-tight cr-beats' + (fresh ? ' k-in' : '') + '" id="cr-feed">' + f.head.map(beatLi).join('') + fold + '</ul>';
}
/* ─── THE OUTCOME (the owner, 2026-12-23: "we need to emphasize the outcome of
   the scenarios you choose") ──────────────────────────────────────────────
   The result of an answer used to be one more grey panel over a bright orange
   tray that already asked the next thing, and most players would never have
   read it. Now an answer is told before anything else is asked: a sheet with
   how it went in a word, by colour and size, then what you chose, what
   happened, and each thing it moved, from what it was to what it is.
     outcomeOf   reads the press: the engine's result and the life before and
                 after it. EVERY FIGURE IS THE ENGINE'S, on the scale the
                 screen prints it (C.show for a rating, C.money for the bank),
                 so a row can never disagree with the meter it is about
     openOut     the sheet. Any tap takes it away, and so do Enter, Escape and
                 back; nothing is waited for. The tap that made the choice is
                 the one thing it does not hear (ARM_MS)
   The word is read off what the engine says, never guessed: a played moment by
   its game and its shot, a contest by its place, then the engine's tone, and
   an answer the engine gives no tone by the balance of what it moved.
   Under the rows, quieter, is what has no meter (alsoRows). */
var OUT_WORD = { gold: 'Huge', good: 'That worked', bad: 'That hurt', mixed: 'Give and take', flat: 'Locked in', paid: 'Money spent' };
/* A TRADE OFF SAYS WHICH WAY IT LEANED (2026-12-23). Half of what a season asks
   gives with one hand and takes with the other, and half of all sheets said the
   same three words. When it gave more than it took the word is the biggest thing
   it gave; when it took more it says so; only an even one is give and take. */
var OUT_LEAD = { trust: 'Coach likes it', fame: 'People notice', morale: 'Feels good', health: 'Good for the body', bond: 'Closer now', cash: 'Money in', min: 'More minutes', pick: 'Stock is up', rank: 'Rank is up' };
function outLean(rows, up, down){
  if (down > up) return 'It costs you';
  var top = up > down ? rows.filter(function(r){ return r.up; })[0] : null;
  return top ? OUT_LEAD[top.k] || 'You got better' : OUT_WORD.mixed;
}
var OUT_ICON = { gold: 'trophy', good: 'up', bad: 'down', mixed: 'arrow', flat: 'check', paid: 'cash' };
/* how much one point of a thing is worth against another, for the balance and
   the size of the sheet. Drawing only: nothing here is shown or saved. */
var OUT_WT = { rt: 3, min: 1.5, cash: 2, pick: 1.5, rank: 0.1, bond: 0.4 };
function outRows(L, b, res){
  var out = [];
  var add = function(k, label, was, now, o){
    var d = now - was; if (!d) return;
    o = o || {};
    out.push({ k: k, label: label, was: o.f ? o.f(was) : String(was), now: o.f ? o.f(now) : String(now), a: was, b: now, up: o.low ? d < 0 : d > 0,
      d: o.fd ? o.fd(d) : (d > 0 ? '+' : '-') + Math.abs(d), bar: !!o.bar, ic: o.ic, w: Math.abs(d) * (o.w || 1), cnt: !o.f && !o.low });
  };
  if (b.pick != null) add('pick', 'Mock draft', b.pick, C.projectedPick(L, L.phase === 'combine' || L.phase === 'draft' ? 0 : (L.am || {}).stock || 0), { low: 1, ic: 'clip', w: OUT_WT.pick, f: function(p){ return p > 60 ? 'Undrafted' : C.ordinal(p); }, fd: function(d){ return (d < 0 ? 'Up ' : 'Down ') + Math.abs(d); } });
  if (b.rank != null && L.am && L.am.level === 'hs' && Math.min(b.rank, L.am.rank) <= 600) add('rank', 'Class rank', b.rank, L.am.rank, { low: 1, ic: 'clip', w: OUT_WT.rank, f: function(r){ return r > 600 ? '-' : '#' + r; }, fd: function(d){ return (d < 0 ? 'Up ' : 'Down ') + Math.abs(d); } });
  add('ovr', 'Overall', b.ovr, C.show(C.ovrOf(L)), { bar: 1, ic: 'star', w: 4 });
  ['health', 'morale', 'fame', 'trust'].forEach(function(k){ add(k, k === 'trust' ? 'Coach trust' : TIPS[k][0], b.m[k], L.m[k], { bar: 1, ic: METER_ICON[k] }); });
  /* a small bill out of a big bank prints the same before and after ($12M):
     the row still says what it cost, beside the one figure */
  if (cashMoved(L, b) || (res.diff || []).some(function(x){ return x.k === 'cash'; })) add('cash', 'Cash', b.cash, L.cash, { ic: 'cash', w: OUT_WT.cash, f: money, fd: function(d){ return (d > 0 ? '+' : '-') + money(Math.abs(d)); } });
  C.RATINGS.forEach(function(k){ add(k, C.RATING_NAME[k], C.show(b.rt[k]), C.show(L.rt[k]), { bar: 1, ic: 'ball', w: OUT_WT.rt }); });
  /* his minutes, when the engine says the answer moved them */
  var mn = (res.diff || []).filter(function(x){ return x.k === 'min'; })[0];
  if (mn && L.team && L.season) { var now = Math.round(C.roleOf(L).min); add('min', 'Minutes a night', now - mn.d, now, { ic: 'clock', w: OUT_WT.min }); }
  for (var id in L.people || {}) if (b.pp && b.pp[id] != null) add('bond', 'With ' + L.people[id].n, b.pp[id], L.people[id].rel, { bar: 1, ic: 'people', w: OUT_WT.bond });
  return out.sort(function(x, y){ return y.w - x.w; });
}
/* WHAT ELSE IT MOVED (2026-12-23). The engine's `also` rows: fans, respect,
   work ethic, durability, a club's interest before the draft. No meter shows
   them, so nothing else on the page says they moved. Its own was and now. */
var ALSO_ICON = { fans: 'mic', resp: 'shield', eth: 'dumbbell', dur: 'bandage', club: 'shirt' };
function alsoRows(res){
  return (res.also || []).map(function(x){ return { k: x.k, label: x.label, was: x.was, now: x.now, up: x.d > 0, d: (x.d > 0 ? '+' : '-') + Math.abs(x.d), ic: ALSO_ICON[x.k] || 'check' }; });
}
function alsoHtml(rows){
  return rows.length ? '<ul class="cr-also">' + rows.map(function(r){
    return '<li data-k="' + esc(r.k) + '">' + K.iconHtml(r.ic, 1) + '<span>' + esc(r.label) + '</span><i>' + r.was + ' <em aria-label="to">&gt;</em> ' + r.now + '</i><b class="' + (r.up ? 'up' : 'down') + '">' + esc(r.d) + '</b></li>';
  }).join('') + '</ul>' : '';
}
/* Which night a card is: a playoff night by its round and its game (ctx.po, or
   a Game 7's own round), a night of the season by its number. */
function nightOf(c){
  var x = c && c.ctx;
  if (!x || (c.kind !== 'moment' && c.id !== 'clutch')) return c && c.eyebrow || '';
  var g = c.id === 'clutch' ? { round: x.round, n: 7 } : x.po;
  var t = g ? (C.ROUNDS[g.round] ? C.ROUNDS[g.round] + ' · ' : '') + 'Game ' + g.n : x.g ? 'Game ' + x.g : '';
  return !t ? c.eyebrow || '' : t + (x.opp ? (x.home === undefined ? ' against the ' : x.home ? ' vs ' : ' at ') + (E.TEAM_NAMES[x.opp] || x.opp) : '');
}
function outcomeOf(L, b, res){
  if (!res) return null;
  var rows = outRows(L, b, res), up = 0, down = 0, pay = 0;
  rows.forEach(function(r){ if (r.k === 'cash' && !r.up) pay += r.w; else if (r.up) up += r.w; else down += r.w; });
  var also = alsoRows(res), aUp = also.some(function(r){ return r.up; }), aDn = also.some(function(r){ return !r.up; });
  var most = rows.length ? rows[0].w : 0, o = { rows: rows, also: also, night: res.won != null ? nightOf(res.card) : '', tone: '', word: '', play: null, big: false, lines: [] };
  var ct = res.contest && res.contest.rows ? res.contest.rows.filter(function(x){ return x.you; })[0] : null;
  var made = typeof res.made === 'number' ? res.made : null, hit = res.made != null && res.tone !== '' && (made != null ? made === 2 : !!res.made), miss = res.made != null && res.tone === 'bad';
  if (res.won != null) {
    /* a played moment: the game is the team's, the play is yours */
    o.word = res.won ? 'You win' : 'You lose';
    o.tone = res.won ? (hit && res.tone === 'gold' ? 'gold' : 'good') : 'bad';
    /* a night a card only asks about has a game and no play of yours: the same
       words, said at the size of any other answer */
    o.play = made != null ? { t: made + ' of 2 at the line', up: made > 0 } : hit ? { t: 'Your play worked', up: true } : miss ? { t: 'Your play missed', up: false } : null;
    o.big = res.made != null;
  } else if (res.made != null && (hit || miss || made != null)) {
    o.word = made != null ? made + ' for 2' : hit ? 'You made it' : 'You missed';
    o.tone = hit ? 'gold' : miss ? 'bad' : 'mixed'; o.big = true;
  } else if (ct) {
    o.word = ct.place === 1 ? 'You won it' : ct.place ? 'You finish ' + C.ordinal(ct.place) : OUT_WORD.mixed;
    o.tone = ct.place === 1 ? 'gold' : 'mixed'; o.big = ct.place === 1;
  } else {
    o.tone = OUT_WORD[res.tone] ? res.tone : /* only slow things moved: they say which way */ !rows.length ? (aUp && aDn ? 'mixed' : aUp ? 'good' : aDn ? 'bad' : 'flat') : !up && !down ? 'paid' : up >= down * 3 && up >= pay ? 'good' : down >= up * 4 ? 'bad' : 'mixed';
    o.word = (most ? most <= 3 : also.length) && !res.tone ? (o.tone === 'good' ? 'A little help' : o.tone === 'bad' ? 'A small hit' : OUT_WORD[o.tone]) : OUT_WORD[o.tone];
    if (o.tone === 'mixed') o.word = outLean(rows, up, down + pay);
    /* an answer that puts the ball in your hands has not gone well or badly yet */
    var pb = L.pending[0], cb = res.card && res.card.ctx && res.card.ctx.b;
    if (cb && pb && pb.kind === 'moment' && pb.ctx && pb.ctx.b === cb) { o.tone = 'flat'; o.word = 'Your play'; }
    /* a deal is a signature, whatever the size of it */
    if (o.tone === 'gold' && res.card && res.card.kind === 'fa') o.word = 'Signed';
    o.big = o.tone === 'gold' || most >= 8;
  }
  /* what else the answer set off, in the engine's lines: an injury, a trade */
  o.lines = (res.beats || []).filter(function(x){ return BIG_BEAT[x.kind]; }).slice(0, 2).map(function(x){ return { ic: BIG_BEAT[x.kind], t: x.text, tone: x.tone || '' }; });
  if (o.lines.length) o.big = true;
  /* minutes are a place on the club, so a small thing can be worth a lot of
     them when it carries you past somebody: then it says that is why */
  var rk = rows.some(function(r){ return r.k === 'min'; }) && L.team === b.team ? C.roleOf(L).rank : null;
  if (rk && b.rk && rk !== b.rk) o.lines.push({ ic: 'clock', t: (rk < b.rk ? 'You move up' : 'You slide down') + ' the depth chart, ' + C.ordinal(b.rk) + ' to ' + C.ordinal(rk) + '.', tone: rk < b.rk ? 'good' : 'bad' });
  var per = C.personaOf ? C.personaOf(L) : '';
  if (b.per != null && per && per !== b.per && per !== 'Still writing it') o.lines.push({ ic: 'mic', t: 'Around the league now: ' + per + '.', tone: '' });
  return o;
}
var OUT_MAX = 6;
function outRowHtml(r, i){
  /* how two people stand runs from -100 to 100; everything else from nought */
  var at = function(v){ return Math.max(0, Math.min(100, r.k === 'bond' ? (v + 100) / 2 : v)); }, lo = at(Math.min(r.a, r.b)), hi = at(Math.max(r.a, r.b));
  return '<li class="cr-o-r ' + (r.up ? 'up' : 'down') + '" data-k="' + esc(r.k) + '" data-was="' + esc(r.was) + '" data-now="' + esc(r.now) + '" style="--i:' + i + '">'
    + K.iconHtml(r.ic, 2) + '<span class="l">' + esc(r.label) + '</span>'
    + '<span class="v">' + (r.was === r.now ? '' : '<i>' + esc(r.was) + '</i><em aria-label="to">&gt;</em>') + '<b>' + esc(r.now) + '</b></span><span class="d">' + esc(r.d) + '</span>'
    + (r.bar ? '<span class="g" aria-hidden="true"><i style="width:' + lo + '%"></i><i class="m" style="left:' + lo + '%;width:' + (hi - lo) + '%"></i></span>' : '') + '</li>';
}
function outHtml(L, res, o){
  var rest = o.rows.length - OUT_MAX, nx = L.pending[0];
  return '<div class="cr-o-top"><span class="cr-o-rays" aria-hidden="true"></span>' + K.iconHtml(OUT_ICON[o.tone], o.big ? 4 : 3, null) + '<h3 id="cr-o-w">' + esc(o.word) + '</h3>'
    + (o.play ? '<span class="cr-o-play ' + (o.play.up ? 'up' : 'down') + '">' + K.iconHtml(o.play.up ? 'check' : 'close', 2) + esc(o.play.t) + '</span>' : '') + (o.night ? '<span class="cr-o-when">' + esc(o.night) + '</span>' : '') + '</div>'
    + '<div class="cr-o-in"><p class="cr-o-you"><span>You chose</span> ' + esc(res.label) + '</p><p class="cr-o-t">' + esc(res.text) + '</p>'
    + (o.lines.length ? '<ul class="cr-o-ls">' + o.lines.map(function(x){ return '<li class="' + x.tone + '">' + K.iconHtml(x.ic, 2) + '<span>' + esc(x.t) + '</span></li>'; }).join('') + '</ul>' : '')
    + (o.rows.length ? '<ul class="cr-o-rs">' + o.rows.slice(0, OUT_MAX).map(outRowHtml).join('') + '</ul>' + (rest > 0 ? '<p class="cr-o-more">' + rest + ' more on your screen.</p>' : '') : '')
    + (o.also.length ? '<div class="cr-o-al"><p>Also</p>' + alsoHtml(o.also) + '</div>' : '')
    + contestHtml(res.contest) + '</div>'
    + '<div class="cr-o-ft"><button class="k-btn k-block k-big" id="cr-o-go" type="button" disabled><span>Continue</span>' + (nx ? '<small>Next: ' + esc(nx.kind === 'moment' ? nightOf(nx) : nx.scene || nx.eyebrow || nx.title) + '</small>' : '') + '</button></div>';
}
var outOpen = null;
function openOut(res, o, then){
  var L = store().cur;
  if (!L || !res || !o) { if (then) then(); return; }
  if (outOpen) outOpen.close();
  var ov = $('cr-out');
  if (!ov) { ov = document.createElement('div'); ov.id = 'cr-out'; ov.className = 'k-root k-scrim cr-outov'; ov.hidden = true; ov.innerHTML = '<div class="k-sheet cr-out"></div><span class="cr-o-arm" aria-hidden="true"></span>'; document.body.appendChild(ov); }
  var box = ov.firstChild, arm = ov.lastChild, k = C.colorsOf(L), was = kbd || kbdFocus(), root = $('s-car');
  /* the next card waits behind it, and arrives (its rise, its band) when it goes */
  root.classList.add('cr-telling');
  K.theme(ov, k.primary, k.secondary);
  box.className = 'k-sheet cr-out ' + o.tone + (o.big ? ' big' : '') + (K.reduced() ? '' : ' play');
  box.innerHTML = outHtml(L, res, o);
  box.scrollTop = 0;
  outOpen = K.dialog(ov, { label: o.word + '. ' + res.label, onClose: function(){ outOpen = null; box.innerHTML = ''; root.classList.remove('cr-telling'); if (then) then(was); } });
  /* the second tap of a double tap: the sheet does not hear it while Continue
     is arming, and a shield behind the sheet stops one that lands beside it,
     where a desktop's does */
  var go = box.querySelector('#cr-o-go');
  box.onclick = function(){ if (outOpen && !go.disabled) outOpen.close(); };
  arm.hidden = false;
  setTimeout(function(){
    if (!go.isConnected) return;
    arm.hidden = true; go.disabled = false; go.focus({ preventScroll: true });
  }, ARM_MS);
  if (K.reduced()) return;
  [].forEach.call(box.querySelectorAll('.cr-o-r'), function(li, i){
    var r = o.rows[i];
    if (r && r.cnt) K.countUp(li.querySelector('.v b'), r.b, { from: r.a, ms: 420 + i * 60 });
  });
}
/* The rows on the receipt, which stays on the page after the sheet has gone. */
function outChips(o){
  return o.rows.length ? '<ul class="cr-rows">' + o.rows.slice(0, OUT_MAX).map(function(r){
    return '<li>' + K.iconHtml(r.ic, 2) + '<span>' + esc(r.label) + '</span><i>' + (r.was === r.now ? '' : esc(r.was) + ' &gt; ') + esc(r.now) + '</i><b class="' + (r.up ? 'up' : 'down') + '">' + esc(r.d) + '</b></li>';
  }).join('') + '</ul>' : '';
}
/* The receipt: what you chose, what happened, and what it moved. */
function resultHtml(r, fresh){
  if (!r) return '';
  var o = stage.out || { rows: [], also: alsoRows(r), night: '', tone: r.tone || 'flat', word: OUT_WORD[r.tone] || OUT_WORD.flat };
  return '<div class="k-panel k-receipt cr-result ' + o.tone + (fresh ? ' k-in' : '') + '" aria-live="polite">'
    + '<div class="cr-res-h"><b class="cr-res-w">' + K.iconHtml(OUT_ICON[o.tone], 2) + esc(o.word) + '</b><span class="cr-you">You: ' + esc(r.label) + '</span>' + (o.night ? '<span class="cr-res-n">' + esc(o.night) + '</span>' : '') + '</div><p class="k-what">' + esc(r.text) + '</p>'
    + (r.more && r.more.length ? '<ul class="cr-wd-more">' + r.more.map(function(t){ return '<li>' + K.iconHtml('flame', 2) + '<span>' + esc(t) + '</span></li>'; }).join('') + '</ul>' : '')
    + contestHtml(r.contest) + outChips(o) + alsoHtml(o.also) + '</div>';
}
/* A Saturday contest: who was in it, round one, the final, and where you
   finished. Out in round one is a hyphen in the final column. */
function contestHtml(c){
  if (!c || !c.rows) return '';
  var head = '<div class="cr-ct-r cr-ct-h" role="row"><span role="columnheader">The field</span><span role="columnheader">Rd 1</span><span role="columnheader">Final</span></div>';
  return '<div class="cr-ct" role="table" aria-label="' + esc(c.name) + ' results">' + head + c.rows.map(function(x){
    return '<div class="cr-ct-r' + (x.you ? ' you' : '') + (x.place === 1 ? ' win' : '') + '" role="row">'
      + '<span role="cell"><b>' + x.place + '</b>' + esc(x.you ? 'You' : x.n) + ' <i>' + esc(x.club) + '</i></span>'
      + '<span role="cell">' + x.r1 + '</span><span role="cell">' + (x.f == null ? '-' : x.f) + '</span></div>';
  }).join('') + '</div>';
}
function draftHtml(L, d){
  if (!d) return '';
  var k = skin(d.team);
  return '<div class="k-panel k-team cr-draft" id="cr-draftbox" data-c1="' + k.primary + '" data-c2="' + k.secondary + '">'
    + '<div class="cr-dset">' + setArt('nba', k.primary, k.secondary, 'draft' + d.pick) + '</div><div class="cr-din">'
    + '<div class="tick" id="cr-tick">' + esc(C.say ? C.say(L, '{commish}') : 'The commissioner') + ' steps up</div>'
    + '<div class="pk" id="cr-pk">#' + d.pick + '</div>'
    + '<div class="tm" id="cr-tm">' + esc(teamName(d.team)) + '</div></div></div>';
}

function stageHtml(L, fresh){
  var out = '';
  /* the road that got him here opens a career; after a press, what the press did goes first */
  var road = L.opt && L.opt.gen && !L.draft && L.stage === 'nba' ? roadHtml(L, false) : '';
  if (!stage.result) { out += road; road = ''; }
  if (stage.draft) out += draftHtml(L, stage.draft);
  out += resultHtml(stage.result, fresh);
  out += beatsHtml(stage.beats, fresh) + road;
  if (L.pending.length) out += cardHtml(L, L.pending[0], fresh);
  var tk = stage.tick && window.RTF_TICKER ? [].concat(stage.tick).map(function(t){ return window.RTF_TICKER.strip(t); }).join('') : '';
  if (L.pending.length) out += tk;
  else {
    var acts = C.actsOpen(L);
    if (acts.length) {
      out += '<div class="cr-acts">';
      if (acts.some(function(a){ return a.id === 'coach'; })) out += btnAct(acts, 'coach');
      if (acts.some(function(a){ return a.id === 'trade'; })) out += btnAct(acts, 'trade');
      var nm = movesOf(L).filter(function(a){ return a.ok; }).length;
      out += '<button class="k-btn k-sec cr-mvbtn" id="cr-off" type="button">' + K.iconHtml('bolt', 2) + '<span>Your moves</span>'
        + (nm ? '<i aria-label="' + nm + ' you can make">' + nm + '</i>' : '') + '</button></div>';
    }
    /* the life off the court, one tap from Now: his people and his money */
    if (C.wealthOpen && C.wealthOpen(L)) {
      var pl = C.peopleOpen(L).length ? C.bondsLeft(L) : 0;
      out += '<div class="cr-acts cr-life"><button class="k-btn k-sec cr-lfbtn" id="cr-go-people" type="button">' + K.iconHtml('people', 2) + '<span>People</span>'
        + (pl ? '<i aria-label="' + pl + ' left this year">' + pl + '</i>' : '') + '</button>'
        + '<button class="k-btn k-sec cr-lfbtn" id="cr-go-money" type="button">' + K.iconHtml('cash', 2) + '<span>Money</span></button>';
      /* the wild side: the nights left this year on its button, and when he
         is sitting out or owes games, said here too */
      var WV = C.wildOpen ? C.wildOpen(L) : null;
      if (WV) out += '<button class="k-btn k-sec cr-lfbtn cr-wdbtn" id="cr-go-wild" type="button">' + K.iconHtml('flame', 2) + '<span>Wild side</span>'
        + (WV.left ? '<i aria-label="' + WV.left + ' nights left this year">' + WV.left + '</i>' : '') + '</button>';
      out += '</div>' + wildSitHtml(WV, 'cr-now-sit');
    }
    /* the held summer, until the season tips off */
    out += summerLineHtml(L, 'cr-now-sm');
    out += tk;
  }
  return '<div class="cr-stage" id="cr-stage">' + out + '</div>';
}
function btnAct(acts, id){
  var a = acts.filter(function(x){ return x.id === id; })[0];
  return '<button class="k-btn k-sec" data-act="' + id + '"' + (a.ok ? '' : ' disabled') + '>' + esc(a.name) + (a.used ? ' (done)' : '') + '</button>';
}
/* The one action when nothing is asked, where the thumb is. AGE UP: one press
   plays the season on to the next decision, the turn of the year or the end
   (doAge). The line under the word says what comes first, in the engine's own
   words. The id is the one the button has always had. */
function dockHtml(L){
  if (L.pending.length) return '';
  var lab = C.nextLabel(L);
  if (!lab) return '';
  return '<div class="cr-dock" id="cr-dock"><button class="k-btn k-block k-big cr-next cr-age" id="cr-next" type="button">'
    + '<span class="cr-age-w">' + K.iconHtml('up', 2) + 'Age up</span><small class="cr-age-n">' + esc(lab) + '</small></button></div>';
}

/* The ratings are a fold on a phone, so the decision card and the season
   numbers come first. It opens itself when a press has just moved a rating,
   stays the way it was left otherwise, and is always open on a wide screen. */
var rtOpen = false;
function ratingsHtml(L, d){
  var moved = !!(d && d.rt && C.RATINGS.some(function(k){ return d.rt[k] != null && d.rt[k] !== L.rt[k]; }));
  var wide = window.matchMedia && window.matchMedia('(min-width:720px)').matches;
  var open = wide || rtOpen || moved || ctab === 'me';
  return '<details class="k-panel cr-sec cr-rtfold"' + (open ? ' open' : '') + '><summary class="k-eyebrow">' + K.iconHtml('up', 2) + 'Ratings'
    + '<span class="cr-rtsum">' + C.show(C.ovrOf(L)) + ' OVR · Ceiling ' + grade(L) + '</span></summary>'
    + '<p class="k-small" style="margin:0 0 10px">Green counts most at ' + esc(L.pos) + '. Ceiling ' + grade(L) + '.</p>'
    + '<div class="cr-rt cr-two k-rows">' + rtRows(L, d && d.rt, !!d) + '</div></details>';
}
function tabsHtml(L){
  var body = '';
  if (tab === 'log') {
    var log = L.log.slice().reverse().slice(0, 160);
    body = '<ul class="cr-log">' + log.map(function(e){ return '<li class="' + (e.tone || '') + '"><span class="yr">' + e.y + '</span><span>' + esc(e.t) + '</span></li>'; }).join('') + '</ul>';
  } else if (tab === 'team' && C.rotationOf && C.rotationOf(L)) body = teamHtml(L);
  else if (tab === 'seasons') body = seasonsTable(L);
  else if (tab === 'people') body = peopleHtml(L);
  else if (tab === 'legacy') body = legacyHtml(L);
  else if (tab === 'news') body = newsHtml(L);
  else body = trophies(L);
  var TI = { log: 'clip', team: 'shirt', seasons: 'chart', trophies: 'trophy', people: 'people', legacy: 'crown', news: 'paper' };
  var t = function(id, name){ var on = tab === id; return '<button class="k-tab k-itab" role="tab" aria-selected="' + on + '" data-tab="' + id + '" data-tg="' + TAB_GROUP[id] + '">' + K.iconHtml(TI[id], 2) + '<span>' + name + '</span></button>'; };
  return '<div class="k-panel cr-sec cr-tabsec"><h3 class="k-eyebrow cr-feedh">' + K.iconHtml('clip', 2) + 'Story</h3><div class="k-tabs k-itabs cr-tabs" role="tablist">' + t('log', 'Story') + (C.rotationOf && C.rotationOf(L) ? t('team', 'Team') : '') + t('seasons', 'Seasons') + t('trophies', 'Trophies')
    + t('people', 'People') + t('legacy', 'Legacy') + t('news', 'News') + '</div>'
    + '<div role="tabpanel">' + body + '</div></div>';
}
/* YOUR CLUB: the thirteen in rotation order, where you stand, and the
   minutes. A teammate's points are an estimate at this season's minutes (see
   rotationOf); yours are the season you are playing. */
function teamHtml(L){
  var R = C.rotationOf(L), s = L.season, pg = s && s.gp ? C.perGame(s) : null;
  var ord = function(n){ var v = n % 100, x = ['th', 'st', 'nd', 'rd']; return n + (x[(v - 20) % 10] || x[v] || x[0]); };
  var head = '<div class="cr-leg"><div><b>' + ord(R.rank) + '</b><span>In the rotation</span></div>'
    + '<div><b>' + R.min + '</b><span>' + (R.played ? 'Minutes a night' : 'Minutes planned') + '</span></div>'
    + '<div><b>' + esc(R.slot ? 'Start ' + R.slot : R.role) + '</b><span>Your role</span></div></div>';
  var line = esc(teamName(R.club)) + (s && s.gp ? ' · ' + s.w + '-' + s.l : '') + (pg ? ' · You: ' + pg.pts + ' points, ' + pg.reb + (pg.reb === 1 ? ' rebound, ' : ' rebounds, ') + pg.ast + (pg.ast === 1 ? ' assist' : ' assists') : '');
  var rows = R.list.map(function(x, i){
    var pts = x.you ? (pg ? pg.pts : '-') : x.min > 0 ? x.pts : '-';
    var sep = i === 5 ? '<li class="cr-rot-sep" aria-hidden="true"><span class="n"></span><span class="who">Bench</span><span class="v">Ovr</span><span class="v pay">Pay</span><span class="v">Min</span><span class="v">Pts</span></li>' : '';
    var at = x.slot && x.slot !== x.pos ? x.pos + ', playing ' + x.slot : x.pos || '';
    return sep + '<li class="cr-rot-r' + (x.you ? ' you' : '') + (x.min <= 0 ? ' dnp' : '') + '"><span class="n">' + (x.slot || i + 1) + '</span>'
      + '<span class="who"><b>' + esc(x.you ? x.n + ' (you)' : x.n) + '</b><small>' + esc(at) + ' · ' + x.age + (x.pg ? ' · Pot ' + x.pg : '') + (x.yrs != null ? ' · ' + (x.yrs <= 1 ? 'expiring' : x.yrs + ' yrs') : '') + ' · ' + esc(x.role) + '</small></span>'
      + '<span class="v ovr' + (x.ovr != null ? ' ' + ovrTier(C.show(x.ovr)) : '') + '">' + (x.ovr != null ? C.show(x.ovr) : '-') + '</span><span class="v pay">' + (x.pay ? money(x.pay) : '-') + '</span><span class="v">' + (x.min > 0 ? x.min : '-') + '</span><span class="v">' + pts + '</span></li>';
  }).join('');
  return head + '<p class="k-small cr-rot-line">' + line + '</p>'
    + '<ol class="cr-rot" aria-label="Rotation"><li class="cr-rot-h" aria-hidden="true"><span class="n"></span><span class="who">Starters</span><span class="v">Ovr</span><span class="v pay">Pay</span><span class="v">Min</span><span class="v">Pts</span></li>' + rows + '</ol>'
    + picksHtml(L, R.club);
}
/* An overall wears its tier, the way a ratings card colours it. */
function ovrTier(o){ return o >= 90 ? 'tier-a' : o >= 84 ? 'tier-b' : o >= 78 ? 'tier-c' : 'tier-d'; }
/* The club's draft picks, four drafts out, and the firsts it has traded away. */
function picksHtml(L, c){
  var P = C.picksText ? C.picksText(L, c) : null;
  if (!P || !P.have) return '';
  return '<h3 class="cr-sub">Draft picks</h3><p class="k-small cr-picks">' + (P.have.length ? esc(P.have.join(' · ')) : 'None left.')
    + (P.owe.length ? '<br><span class="owe">Owed: ' + esc(P.owe.join(' · ')) + '</span>' : '') + '</p>';
}
/* ─── PEOPLE (career/bonds.js, the BitLife plan, phase 2) ─────────────────
   Everybody in his life, by the engine's groups, the partner on top. A row is
   a person: the mood the engine gives them, the meter, and the last thing
   they remember. A tap opens the person: every act open on them, what it
   costs and, when it cannot be taken, why. An act is C.personAct and nothing
   else; what it said and what it moved is the receipt on top of the list.
   EVERY FIGURE IS THE ENGINE'S: the acts left this year are C.bondsLeft of
   C.BOND_MAX, a cost is the act's own, a mood is the word peopleOpen hands
   over. People with nothing open on them (an old partner, somebody the
   engine files under no group) are listed under the rest, to be read.

   WHERE IT LIVES: Team, on the People tab that was there to be read. One
   list of people, not two. A button on Now goes straight to it. */
var PP_GROUPS = [['partner', 'Partner'], ['family', 'Family'], ['friend', 'Friends'], ['mate', 'Teammates'], ['press', 'Press'], ['foe', 'Rivals']];
var PP_TONE = { Close: 'good', Good: 'good', Strained: 'bad', 'Bad blood': 'bad', 'Cut off': 'bad' };
var PP_ICON = { time: 'clock', gift: 'bag', house: 'home', ask: 'cash', argue: 'angry', cut: 'lock', mend: 'heart', hang: 'people', train: 'dumbbell', callout: 'megaphone',
  scoop: 'mic', freeze: 'close', trash: 'flame', peace: 'check', date: 'heart', propose: 'ring', elope: 'ring', family: 'sprout', fight: 'angry', leave: 'arrow' };
function initials(n){ return String(n).split(/\s+/).map(function(w){ return w.charAt(0); }).join('').slice(0, 2).toUpperCase(); }
function relBar(rel, word){
  var w = Math.min(50, Math.abs(rel) / 2);
  return '<div class="cr-rel" role="img" aria-label="' + esc((word ? word + ', ' : '') + rel) + '"><i class="' + (rel >= 0 ? 'up' : 'dn') + '" style="width:' + w + '%"></i></div>';
}
function lastNote(p){ var n = p.notes && p.notes.length ? p.notes[p.notes.length - 1] : null; return n ? n[0] + ': ' + n[1] : ''; }
/* What a person is to him, in a word: a partner is where the two of them
   stand (the engine's own word), everybody else the role they came with. */
function roleWord(L, p){
  if (p.group !== 'partner') return p.role;
  var r = C.lifeOf ? C.lifeOf(L).rel : '';
  return r ? r.charAt(0).toUpperCase() + r.slice(1) : p.role;
}
/* Why an act shows and cannot be taken: the engine says which (`why`: the
   year's time, this person already, or the cash) and this is its sentence. */
/* What the acts are counted over, in the engine's word (C.bondsPeriod): a
   year in the career, four years a press in the later life. */
function bondPer(L){ return C.bondsPeriod ? C.bondsPeriod(L) : 'year'; }
function bondThis(L){ var p = bondPer(L); return p === 'year' ? 'this year' : 'these ' + p; }
function bondWhy(L, p, a){
  if (a.ok) return '';
  if (a.why === 'year') return 'No time left ' + bondThis(L);
  if (a.why === 'person') return 'One act a person ' + (bondPer(L) === 'year' ? 'each year' : 'every ' + bondPer(L));
  if (a.why === 'cash') return 'Costs ' + money(a.cost) + '. You have ' + money(L.cash) + '.';
  return 'Not open right now';
}
function lifeShut(L){ return L.pending.length ? 'A decision is waiting. Answer it first.' : C.isAm && C.isAm(L) ? 'This opens when you reach the league.' : ''; }
/* `only`: the people C.peopleOpen lists and nobody else (the later life,
   where the locker room, the press and real men are not his to see). */
function peopleHtml(L, only){
  /* everybody in the ledger, with the engine's mood word (C.peopleAll) */
  var all = C.peopleAll ? C.peopleAll(L).map(function(p){ return { id: p.id, p: p }; }) : Object.keys(L.people || {}).map(function(k){ return { id: k, p: L.people[k] }; });
  var open = C.peopleOpen ? C.peopleOpen(L) : [], on = {};
  open.forEach(function(p){ on[p.id] = 1; });
  var mingle = C.actsOpen(L).filter(function(a){ return a.id === 'mingle'; })[0];
  if (only) all = [];
  else if (!all.length && !mingle) return '<p class="k-small">Nobody yet. Give it a season.</p>';
  var out = '';
  if (open.length || mingle) {
    var left = C.bondsLeft(L), max = C.BOND_MAX, pips = '';
    for (var i = 0; i < max; i++) pips += '<i' + (i < left ? ' class="on"' : '') + '></i>';
    out += '<div class="cr-pp-head" id="cr-pp-head"><span class="cr-pp-pips" aria-hidden="true">' + pips + '</span>'
      + '<p><b id="cr-pp-left">' + left + ' of ' + max + '</b> left ' + bondThis(L) + '. One a person.</p></div>';
  } else {
    var shut = lifeShut(L);
    if (shut) out += '<p class="cr-life-shut" id="cr-pp-shut" role="note">' + K.iconHtml('lock', 2) + '<span>' + esc(shut) + '</span></p>';
  }
  if (stage.at === 'people') out += resultHtml(stage.result, true);
  var row = function(p){
    var tone = PP_TONE[p.mood] || '', note = lastNote(p);
    return '<li><button type="button" class="cr-pp' + (p.used ? ' is-used' : '') + '" data-person="' + esc(p.id) + '" aria-label="' + esc(p.n + ', ' + roleWord(L, p) + '. ' + p.mood + '.') + '">'
      + '<span class="cr-ava ' + tone + '" aria-hidden="true">' + esc(initials(p.n)) + '</span>'
      + '<span class="cr-ppt"><b>' + esc(p.n) + '</b><small>' + esc(roleWord(L, p)) + ' · since ' + p.met + '</small></span>'
      + '<span class="cr-ppm"><span class="cr-mood ' + tone + '">' + esc(p.mood) + '</span>' + relBar(p.rel, '') + '</span>'
      + (note || p.used ? '<span class="note">' + (p.used ? '<i class="cr-ppdone">Done ' + bondThis(L) + '</i>' : '') + esc(note) + '</span>' : '') + '</button></li>';
  };
  if (mingle && !open.some(function(p){ return p.group === 'partner'; })) {
    var why = moveWhy(L, mingle);
    out += '<h3 class="cr-sub">Partner</h3><ul class="cr-pplist"><li><button type="button" class="cr-pp cr-pp-single' + (mingle.ok ? '' : ' is-off') + '" id="cr-pp-mingle"' + (mingle.ok ? '' : ' disabled') + '>'
      + '<span class="cr-ava" aria-hidden="true">' + K.iconHtml('heart', 2) + '</span>'
      + '<span class="cr-ppt"><b>' + esc(mingle.name) + '</b><small>' + esc(mingle.blurb) + '</small></span>'
      + '<span class="cr-ppm"><span class="cr-mvchip">' + (mingle.cost ? esc(money(mingle.cost)) : 'Free') + '</span></span>'
      + (why ? '<span class="note"><i class="cr-ppdone">' + esc(why) + '</i></span>' : '') + '</button></li></ul>';
  }
  PP_GROUPS.forEach(function(g){
    var mine = open.filter(function(p){ return p.group === g[0]; });
    if (mine.length) out += '<h3 class="cr-sub">' + g[1] + '</h3><ul class="cr-pplist" data-pgroup="' + g[0] + '">' + mine.map(row).join('') + '</ul>';
  });
  /* everybody else: there to be read */
  var rest = all.filter(function(x){ return !on[x.id]; });
  rest.sort(function(a, b){ return Math.abs(b.p.rel) - Math.abs(a.p.rel) || b.p.met - a.p.met; });
  if (rest.length) out += (open.length ? '<h3 class="cr-sub">Also in your life</h3>' : '') + '<ul class="cr-ppl">' + rest.slice(0, 24).map(function(x){
    var p = x.p, note = lastNote(p);
    var tone = p.mood ? PP_TONE[p.mood] || '' : p.rel >= 10 ? 'good' : p.rel <= -10 ? 'bad' : '';
    return '<li><span class="cr-ava ' + tone + '" aria-hidden="true">' + esc(initials(p.n)) + '</span><div><b>' + esc(p.n) + '</b><small>' + esc(p.role === 'Partner' ? 'Used to be together' : p.role) + ' · since ' + p.met + (p.mood ? ' · ' + esc(p.mood) : '') + '</small></div>'
      + relBar(p.rel, p.mood || '') + (note ? '<div class="note">' + esc(note) + '</div>' : '') + '</li>';
  }).join('') + '</ul>';
  return out;
}
/* ONE PERSON: who they are to him, what they remember, and what he can do. */
/* The life the People screen is showing: the career, or the man behind his
   Hall card while the rest of his life is played. */
function lifeNow(){ var st = store(); return st.cur || (view === 'later' && st.last ? restOf(st.last) : null); }
function openPerson(pid){
  var L = lifeNow(), p = L && C.peopleOpen(L).filter(function(x){ return x.id === pid; })[0];
  if (!p) return;
  var tone = PP_TONE[p.mood] || '', left = C.bondsLeft(L);
  var notes = p.notes.slice().reverse().map(function(n){ return '<li><span class="yr">' + n[0] + '</span>' + esc(n[1]) + '</li>'; }).join('');
  var acts = p.acts.map(function(a){
    var why = bondWhy(L, p, a);
    return '<li><button type="button" class="cr-mv cr-pa' + (a.ok ? '' : ' is-off') + (a.tone ? ' t-' + a.tone : '') + '" data-pact="' + a.id + '"' + (a.ok ? '' : ' disabled')
      + ' aria-label="' + esc(a.name + '. ' + a.blurb + (why ? ' ' + why + '.' : '')) + '">'
      + '<span class="cr-mvic">' + K.iconHtml(PP_ICON[a.id] || 'people', 4) + '</span>'
      + '<span class="cr-mvt"><b>' + esc(a.name) + '</b><small>' + esc(a.blurb) + '</small><span class="cr-mvchips">' + (a.cost ? '<span class="cr-mvchip">' + esc(money(a.cost)) + '</span>' : '')
      + (a.takes ? '<span class="cr-mvchip takes">Takes ' + esc(money(a.takes)) + '</span>' : '')
      + (why ? '<span class="cr-mvchip why">' + esc(why) + '</span>' : '') + '</span></span></button></li>';
  }).join('');
  openSheet('<div class="cr-pphero"><span class="cr-ava big ' + tone + '" aria-hidden="true">' + esc(initials(p.n)) + '</span>'
    + '<div class="cr-ppwho"><h3 class="k-h1" id="cr-pp-h">' + esc(p.n) + '</h3><p>' + esc(roleWord(L, p)) + ' · since ' + p.met + '</p>'
    + '<div class="cr-ppm"><span class="cr-mood ' + tone + '" id="cr-pp-mood">' + esc(p.mood) + '</span>' + relBar(p.rel, p.mood) + '</div></div></div>'
    + (notes ? '<h3 class="cr-sub">They remember</h3><ul class="cr-list cr-ppnotes">' + notes + '</ul>' : '')
    + '<h3 class="cr-sub">What you can do</h3>'
    + '<p class="cash cr-pp-time"><b id="cr-pa-left">' + left + ' of ' + C.BOND_MAX + '</b> left ' + bondThis(L) + '.' + (p.used ? ' You already made time for ' + esc(String(p.n).split(' ')[0]) + '.' : '') + '</p>'
    + '<ul class="cr-mvlist cr-palist" style="--g:#f29ab0">' + acts + '</ul>'
    + '<button class="k-btn k-sec k-block" id="cr-sheet-x" type="button">Close</button>', p.n, 'cr-ppsheet');
  var sh = $('cr-sheet');
  sh.querySelectorAll('[data-pact]').forEach(function(b){ b.onclick = function(){ doBond(pid, b.getAttribute('data-pact')); }; });
  $('cr-sheet-x').onclick = closeOff;
}
/* The receipt is on the screen the act was made from, and on Now. */
function lifeDone(at, res, before){
  closeOff();
  var o = outcomeOf(lifeNow() || store().cur, before, res);
  /* what an act did to the two of them goes first, whatever else it moved */
  if (o && at === 'people') o.rows.sort(function(x, y){ return (y.k === 'bond') - (x.k === 'bond'); });
  stage = { beats: [], result: res, draft: null, delta: before, at: at, out: o };
  save();
  render();
  var el = at === 'people' ? document.querySelector('#s-car .cr-tabsec, #cr-ltpp') : $('cr-money');
  if (el) { var r = el.getBoundingClientRect(); if (r.top < 116 || r.top > window.innerHeight * 0.5) window.scrollTo({ top: Math.max(0, window.scrollY + r.top - 126), behavior: REDUCED ? 'auto' : 'smooth' }); }
}
function doBond(pid, aid){
  var L = lifeNow();
  if (!L || !L.people[pid]) return;
  var before = snap(L);
  var res = C.personAct(L, pid, aid);
  if (!res) return;
  /* what it did to the two of them goes first, in the person's name: the
     engine's own before and after (res.rel) */
  var d = res.rel ? res.rel.to - res.rel.from : 0;
  var diff = (d ? [{ k: 'bond', label: 'With ' + String(res.who).split(' ')[0], d: d }] : []).concat(res.diff || []);
  lifeDone('people', Object.assign({}, res, { label: res.title + ' · ' + res.who, diff: diff }), before);
}
function doMingle(){
  var L = store().cur;
  if (!L) return;
  var before = snap(L), res = C.act(L, 'mingle');
  if (res) lifeDone('people', res, before);
}
function goPeople(){
  var L = store().cur;
  if (!L) return;
  if (ctab === 'team') { tab = 'people'; render(); window.scrollTo(0, 0); return; }
  tabMem.team = { sub: 'people', y: 0 };
  goTab('team');
}

/* ─── MONEY (career/wealth.js, the BitLife plan, phase 3) ─────────────────
   What the money is for. On top, three figures: cash, net worth and what the
   lifestyle costs a year. Under them three shelves, each what he has and
   then what is for sale: things (homes, cars, toys), the payroll, and money
   put to work. A row opens one decision (the price, the upkeep, what a sale
   pays now, an amount to put in) and only its button runs C.wealthAct. The
   receipt lands on top of the shelves. EVERY FIGURE IS C.wealthOpen's. When
   he has gone broke it says so, in the year the engine wrote down.

   WHERE IT LIVES: Player. It is his, like his ratings and his look, and the
   bank was already there. A button on Now goes straight to it. */
var W_TABS = [['things', 'Things', 'home'], ['staff', 'Payroll', 'people'], ['inv', 'Invest', 'chart']];
var W_ICON = { home: 'home', car: 'bolt', chain: 'ring', boat: 'globe', jet: 'plane', chef: 'flame', stylist: 'shirt', security: 'shield', adviser: 'brain', crew: 'people',
  fund: 'chart', rental: 'home', eatery: 'flame', startup: 'bulb', coins: 'cash' };
var wTab = 'things';
function wIcon(id, kind){ return W_ICON[id] || W_ICON[kind] || 'cash'; }
function wRow(kind, id, icon, name, sub, fig, figWord, off){
  return '<li><button type="button" class="cr-w' + (off ? ' is-off' : '') + '" data-deal="' + kind + '" data-id="' + esc(String(id)) + '" aria-label="' + esc(name + '. ' + fig + ' ' + figWord + '.' + (off ? ' ' + off : '')) + '">'
    + '<span class="cr-wic">' + K.iconHtml(icon, 2) + '</span><span class="cr-wt"><b>' + esc(name) + '</b><small>' + esc(sub) + '</small>'
    + (off ? '<span class="cr-mvchip why">' + esc(off) + '</span>' : '') + '</span>'
    + '<span class="cr-wf"><b>' + esc(fig) + '</b><small>' + esc(figWord) + '</small></span></button></li>';
}
function short(L, need){ return 'Needs ' + money(need) + '. You have ' + money(L.cash) + '.'; }
function moneyHtml(L){
  var V = C.wealthOpen ? C.wealthOpen(L) : null;
  var cash = V ? V.cash : L.cash, worth = V ? V.worth : C.netWorth(L), upkeep = V ? V.upkeep : C.upkeepOf(L);
  /* `broke` is the year while he still has next to nothing; `wasBroke` keeps
     the year for good (the engine's two fields) */
  var was = V ? V.wasBroke || V.broke : (L.flags && L.flags.broke) || null, broke = V ? V.broke : was;
  var out = '<section class="k-panel cr-sec cr-money" id="cr-money" aria-label="Money"><h3 class="k-eyebrow">' + K.iconHtml('cash', 2) + 'Money</h3>';
  if (broke) out += '<p class="cr-w-broke" id="cr-w-broke" role="note">' + K.iconHtml('down', 2) + '<span><b>You went broke in ' + broke + '.</b> Everything was sold. The payroll walked.</span></p>';
  else if (was) out += '<p class="cr-life-shut cr-w-was" id="cr-w-was" role="note">' + K.iconHtml('up', 2) + '<span>You went broke in ' + was + '. You are back on your feet.</span></p>';
  out += '<div class="cr-leg cr-w-top"><div><b id="cr-w-cash">' + esc(money(cash)) + '</b><span>Cash</span></div>'
    + '<div><b id="cr-w-worth">' + esc(money(worth)) + '</b><span>Net worth</span></div>'
    + '<div><b id="cr-w-upkeep">' + esc(money(upkeep)) + '</b><span>Upkeep a year</span></div></div>';
  if (stage.at === 'money') out += resultHtml(stage.result, true);
  if (!V) {
    var shut = lifeShut(L);
    return out + (shut ? '<p class="cr-life-shut" id="cr-w-shut" role="note">' + K.iconHtml('lock', 2) + '<span>' + esc(shut) + '</span></p>' : '') + '</section>';
  }
  var n = { things: V.own.length, staff: V.staff.length, inv: V.inv.length };
  out += '<div class="k-tabs cr-wtabs" role="tablist" aria-label="Your money">' + W_TABS.map(function(t){
    return '<button type="button" class="k-tab cr-wtab" role="tab" data-wtab="' + t[0] + '" aria-selected="' + (t[0] === wTab) + '">' + K.iconHtml(t[2], 2) + '<span>' + t[1] + '</span><i>' + n[t[0]] + '</i></button>';
  }).join('') + '</div><div class="cr-wpane" role="tabpanel" data-wpane="' + wTab + '">';
  var list = function(rows, none){ return rows.length ? '<ul class="cr-wlist">' + rows.join('') + '</ul>' : '<p class="k-small cr-dnone">' + none + '</p>'; };
  if (wTab === 'things') {
    out += '<h3 class="cr-sub">You own</h3>' + list(V.own.map(function(o){
      return wRow('sell', o.i, wIcon(o.id, o.kind), o.name, 'Bought ' + o.y + ' for ' + money(o.paid) + ' · ' + money(o.keep) + ' a year', money(o.val), 'worth now');
    }), 'Nothing yet.');
    out += '<h3 class="cr-sub">For sale</h3>' + list(V.shop.map(function(o){
      return wRow('buy', o.id, wIcon(o.id, o.kind), o.name, o.blurb, money(o.cost), money(o.keep) + ' a year', o.ok ? '' : short(L, o.cost));
    }), 'You own all of it.');
  } else if (wTab === 'staff') {
    out += '<h3 class="cr-sub">On your payroll</h3>' + list(V.staff.map(function(o){
      return wRow('fire', o.id, wIcon(o.id), o.name, 'Since ' + o.since, money(o.pay), 'a year');
    }), 'Nobody yet.');
    out += '<h3 class="cr-sub">Hire</h3>' + list(V.hire.map(function(o){
      return wRow('hire', o.id, wIcon(o.id), o.name, o.blurb, money(o.pay), 'a year', o.ok ? '' : short(L, o.pay));
    }), 'Everybody is hired.');
  } else {
    out += '<h3 class="cr-sub">Your money at work</h3>' + list(V.inv.map(function(o){
      return wRow('cashout', o.id, wIcon(o.id), o.name, 'Put in ' + money(o.put) + ' · since ' + o.y, money(o.val), 'worth now');
    }), 'Nothing put to work yet.');
    out += '<h3 class="cr-sub">Put money in</h3>' + list(V.invest.map(function(o){
      return wRow('invest', o.id, wIcon(o.id), o.name, o.blurb, money(o.min), 'the least', o.ok ? '' : short(L, o.min));
    }), '');
  }
  return out + '</div></section>';
}
/* ONE DECISION about money: what it is, the figures that matter, one button. */
var W_VERB = { buy: ['Buy', 'Bought '], sell: ['Sell', 'Sold'], hire: ['Hire', 'Hired '], fire: ['Let go', 'Let go'], invest: ['Invest', 'Put money in '], cashout: ['Cash out', 'Cashed out'] };
function lowerFirst(t){ t = String(t); return t.charAt(0).toLowerCase() + t.slice(1); }
function openDeal(verb, id){
  var L = store().cur, V = L && C.wealthOpen(L);
  if (!V) return;
  var by = function(list, key){ return list.filter(function(x){ return String(x[key]) === String(id); })[0]; };
  var o = verb === 'buy' ? by(V.shop, 'id') : verb === 'sell' ? by(V.own, 'i') : verb === 'hire' ? by(V.hire, 'id') : verb === 'fire' ? by(V.staff, 'id') : verb === 'invest' ? by(V.invest, 'id') : by(V.inv, 'id');
  if (!o) return;
  var fact = function(k, v, wide){ return '<div' + (wide ? ' class="wide"' : '') + '><dt>' + k + '</dt><dd>' + esc(v) + '</dd></div>'; };
  var facts = '', why = '', ok = true, extra = '', go = W_VERB[verb][0];
  if (verb === 'buy') { facts = fact('It costs', money(o.cost)) + fact('To keep, a year', money(o.keep)) + fact('In the bank', money(V.cash), 1); ok = o.ok; if (!ok) why = short(L, o.cost); }
  else if (verb === 'sell') facts = fact('You paid', money(o.paid)) + fact('Worth now', money(o.val)) + fact('Selling pays', money(o.sell)) + fact('Saves a year', money(o.keep));
  else if (verb === 'hire') { facts = fact('Costs now', money(o.pay)) + fact('Then every year', money(o.pay)) + fact('In the bank', money(V.cash), 1); ok = o.ok; if (!ok) why = short(L, o.pay); }
  else if (verb === 'fire') facts = fact('Saves a year', money(o.pay)) + fact('On the payroll since', String(o.since));
  else if (verb === 'cashout') facts = fact('You put in', money(o.put)) + fact('Worth now', money(o.val)) + fact('Cashing out pays', money(o.out), 1);
  else {
    ok = o.ok; if (!ok) why = short(L, o.min);
    var held = by(V.inv, 'id');
    facts = fact('The least', money(o.min)) + fact('In the bank', money(o.max)) + (held ? fact('Already in', money(held.val), 1) : '');
    if (ok) extra = '<div class="cr-amt" id="cr-amt"><div class="cr-amt-v"><small>You put in</small><b id="cr-amt-v">' + esc(money(o.min)) + '</b></div>'
      + '<div class="cr-amt-r"><button type="button" class="k-btn k-sec cr-amt-b" id="cr-amt-dn" aria-label="Less">-</button>'
      + '<input type="range" id="cr-amt-in" min="' + o.min + '" max="' + o.max + '" step="0.1" value="' + o.min + '" aria-label="How much to put in">'
      + '<button type="button" class="k-btn k-sec cr-amt-b" id="cr-amt-up" aria-label="More">+</button></div>'
      + '<div class="cr-amt-p"><button type="button" class="k-btn k-sec" data-amt="min">Least</button><button type="button" class="k-btn k-sec" data-amt="half">Half</button><button type="button" class="k-btn k-sec" data-amt="max">All of it</button></div></div>';
  }
  var icon = wIcon(o.id, o.kind);
  openSheet('<div class="cr-mvdec cr-wdec" style="--g:#ffd166"><div class="cr-mvband">' + K.iconHtml('cash', 2) + '<span>Money · ' + esc(go) + '</span></div>'
    + '<div class="cr-mvdbody"><span class="cr-mvic big">' + K.iconHtml(icon, 6) + '</span><h3 class="k-h1" id="cr-w-h" tabindex="-1">' + esc(o.name) + '</h3>'
    + (o.blurb ? '<p>' + esc(o.blurb) + '</p>' : '') + '<dl class="cr-mvfacts">' + facts + '</dl>' + extra
    + (why ? '<p class="cr-mvwhy" role="note">' + K.iconHtml('lock', 2) + '<span>' + esc(why) + '</span></p>' : '') + '</div></div>'
    + '<div class="cr-btnrow cr-mvgo"><button class="k-btn k-big" type="button" id="cr-w-go"' + (ok ? '' : ' disabled') + '>' + esc(go) + '</button>'
    + '<button class="k-btn k-sec" type="button" id="cr-sheet-x">Back</button></div>', o.name, 'cr-wsheet');
  $('cr-sheet-x').onclick = closeOff;
  var amt = verb === 'invest' && ok ? o.min : null, inp = $('cr-amt-in');
  if (inp) {
    var r1 = function(x){ return Math.round(x * 10) / 10; };
    var set = function(x){
      amt = Math.max(o.min, Math.min(o.max, r1(x)));
      inp.value = amt; $('cr-amt-v').textContent = money(amt); $('cr-w-go').textContent = go + ' ' + money(amt);
    };
    inp.oninput = function(){ set(+inp.value); };
    $('cr-amt-dn').onclick = function(){ set(amt - (amt > 10 ? 1 : 0.1)); };
    $('cr-amt-up').onclick = function(){ set(amt + (amt >= 10 ? 1 : 0.1)); };
    $('cr-sheet').querySelectorAll('[data-amt]').forEach(function(b){ b.onclick = function(){ var k = b.getAttribute('data-amt'); set(k === 'min' ? o.min : k === 'max' ? o.max : Math.max(o.min, o.max / 2)); }; });
    set(o.min);
  }
  $('cr-w-go').onclick = function(){ doWealth(verb, verb === 'sell' ? o.i : o.id, amt, o.name); };
}
function doWealth(verb, id, arg, name){
  var L = store().cur;
  if (!L) return;
  var before = snap(L), res = C.wealthAct(L, verb, id, arg);
  if (!res) return;
  var w = W_VERB[verb][1];
  lifeDone('money', Object.assign({}, res, { label: / $/.test(w) ? w + lowerFirst(name) : w }), before);
}
function goMoney(){
  var L = store().cur;
  if (!L) return;
  if (ctab !== 'me') { tabMem.me = { y: 0 }; goTab('me'); }
  var el = $('cr-money');
  if (el) window.scrollTo(0, Math.max(0, window.scrollY + el.getBoundingClientRect().top - 126));
}
/* ─── THE WILD SIDE (career/wild.js, the BitLife plan, phase 4) ───────────
   What a man does at night, on purpose: the tables, a bet with a bookie, a
   big night out, pills for the pain, rehab. The screen is C.wildOpen and a
   tap is C.wildAct, nothing else. On it: how many nights are left this year,
   tonight's choices (an act that asks how much has a stake picker between the
   engine's least and what is in the bank), each habit as a meter that turns
   red once it has hold of him, what the gambling has won or lost, how closely
   the league is watching, and the record (arrests, suspensions, time inside).
   When he is sitting out, or owes games next season, it says so here and on
   Now. EVERY FIGURE IS C.wildOpen's.

   WHERE IT LIVES: a sheet over Now, behind a third button beside People and
   Money. It is somewhere he goes, not something he is (Player) or somebody
   he knows (Team), and a night out ends back on Now, where an arrest lands
   as the card on top. Nobody real is named or drawn on it. */
var WILD_ICON = { casino: 'cash', bookie: 'ball', party: 'tophat', pills: 'bandage', rehab: 'heart' };
var wildSel = null;
function capFirst(t){ t = String(t); return t.charAt(0).toUpperCase() + t.slice(1); }
/* Why a night shows and cannot be had, in the engine's words: wildOpen marks
   every closed night with `why` (the year's nights are spent, it is not for
   him yet, the bank cannot cover it) and says it in `note`. */
function wildWhy(L, V, a){
  if (a.ok) return '';
  return a.note || 'Not open right now.';
}
/* Sitting out now, or games owed next season: one line. A suspension being
   served is the engine's sentence (sitting.text). */
function wildSit(V){
  if (!V) return '';
  if (V.sitting) return V.sitting.text || 'You are sitting out. Out through game ' + V.sitting.until + '.';
  /* games owed are the engine's sentence too (owedText) */
  if (V.owed) return V.owedText;
  return '';
}
function wildSitHtml(V, id){
  var t = wildSit(V);
  return t ? '<p class="cr-wd-sit" id="' + id + '" role="note">' + K.iconHtml('lock', 2) + '<span>' + esc(t) + '</span></p>' : '';
}
/* The record counted is the engine's (wildOpen().counts). */
function wildCount(V){
  return { arrest: V.counts.arrests, susp: V.counts.suspensions, jail: V.counts.inside };
}
function wildHtml(L, V){
  var pips = '';
  for (var i = 0; i < V.of; i++) pips += '<i' + (i < V.left ? ' class="on"' : '') + '></i>';
  var out = '<div class="cr-wd-head"><h3 class="k-h1" id="cr-wd-h" tabindex="-1">The wild side</h3>'
    + '<div class="cr-pp-head cr-wd-nights"><span class="cr-pp-pips" aria-hidden="true">' + pips + '</span><p><b id="cr-wd-left">' + V.left + ' of ' + V.of + '</b> nights left this year.</p></div></div>'
    + wildSitHtml(V, 'cr-wd-sit');
  if (stage.at === 'wild') out += resultHtml(stage.result, true);
  out += '<h3 class="cr-sub">Tonight</h3>';
  out += V.acts.length ? '<ul class="cr-mvlist cr-wdlist" style="--g:#e5483f">' + V.acts.map(function(a){
    var why = wildWhy(L, V, a);
    var chip = a.amt ? 'You pick the stake' : a.cost ? money(a.cost) : 'Free';
    return '<li><button type="button" class="cr-mv cr-wa' + (a.ok ? '' : ' is-off') + '" data-wact="' + a.id + '"' + ' aria-label="' + esc(a.name + '. ' + a.blurb + (why ? ' ' + why : '')) + '">'
      + '<span class="cr-mvic">' + K.iconHtml(WILD_ICON[a.id] || 'flame', 4) + '</span>'
      + '<span class="cr-mvt"><b>' + esc(a.name) + '</b><small>' + esc(a.blurb) + '</small><span class="cr-mvchips"><span class="cr-mvchip">' + esc(chip) + '</span>'
      + (why ? '<span class="cr-mvchip why">' + esc(why) + '</span>' : '') + '</span></span></button></li>';
  }).join('') + '</ul>' : '<p class="k-small cr-dnone">Nothing is open tonight.</p>';
  out += '<h3 class="cr-sub">Habits</h3><ul class="cr-wd-habits">' + V.habits.map(function(h){
    var word = h.hooked ? 'Has hold of you since ' + h.since : h.level > 0 ? 'Growing' : 'None';
    return '<li class="cr-wd-hab' + (h.hooked ? ' is-hooked' : '') + '" data-habit="' + h.id + '" role="img" aria-label="' + esc(capFirst(h.name) + ', ' + h.level + ' of 100. ' + word + '.') + '">'
      + '<span class="n">' + (h.hooked ? K.iconHtml('flame', 2) : '') + esc(capFirst(h.name)) + '</span><b class="v">' + h.level + '</b>'
      + '<span class="cr-wd-bar"><i style="width:' + Math.max(0, Math.min(100, h.level)) + '%"></i><em style="left:' + C.HOOKED_AT + '%"></em></span>'
      + '<small class="w">' + esc(word) + '</small></li>';
  }).join('') + '</ul>';
  var net = V.net, nc = wildCount(V);
  out += '<div class="cr-leg cr-wd-top"><div class="' + (net > 0 ? 'up' : net < 0 ? 'down' : '') + '"><b id="cr-wd-net">' + (net > 0 ? 'Up ' + esc(money(net)) : net < 0 ? 'Down ' + esc(money(-net)) : 'Even') + '</b><span>Gambling</span></div>'
    + '<div class="' + (V.heat >= 30 ? 'down' : '') + '"><b id="cr-wd-heat">' + V.heat + '</b><span>League heat</span></div>'
    + '<div><b id="cr-wd-owed">' + V.owed + '</b><span>Games owed</span></div></div>';
  out += '<h3 class="cr-sub">Your record</h3><div class="cr-leg cr-wd-rec" id="cr-wd-rec"><div><b id="cr-wd-arr">' + nc.arrest + '</b><span>Arrests</span></div>'
    + '<div><b id="cr-wd-susp">' + nc.susp + '</b><span>Suspensions</span></div><div><b id="cr-wd-jail">' + nc.jail + '</b><span>Time inside</span></div></div>';
  out += V.record.length ? '<ul class="cr-list cr-wd-reclist">' + V.record.slice().reverse().map(function(r){
    /* the record in the engine's words (record[].text) */
    return '<li><span class="yr">' + r.y + '</span>' + esc(r.text || 'On the record.') + '</li>';
  }).join('') + '</ul>' : '<p class="k-small cr-dnone">Clean. Nothing on it.</p>';
  return out + '<button class="k-btn k-sec k-block" id="cr-sheet-x" type="button">Close</button>';
}
/* ONE NIGHT: what it is, what it costs or the stake, one button. */
function wildDecHtml(L, V, a){
  var why = wildWhy(L, V, a);
  var fact = function(k, v, wide){ return '<div' + (wide ? ' class="wide"' : '') + '><dt>' + k + '</dt><dd>' + esc(v) + '</dd></div>'; };
  var facts = (a.amt ? fact('The least', money(a.min)) : fact('It costs', a.cost ? money(a.cost) : 'Nothing')) + fact('In the bank', money(L.cash))
    + fact('Nights left', V.left + ' of ' + V.of, 1);
  var top = wildTop(L, a);
  var pick = a.amt && a.ok ? '<div class="cr-amt cr-wd-amt" id="cr-amt"><div class="cr-amt-v"><small>Your stake</small><b id="cr-amt-v">' + esc(money(a.min)) + '</b></div>'
    + '<div class="cr-amt-r"><button type="button" class="k-btn k-sec cr-amt-b" id="cr-amt-dn" aria-label="Less">-</button>'
    + '<input type="range" id="cr-amt-in" min="' + a.min + '" max="' + top + '" step="0.01" value="' + a.min + '" aria-label="How much to stake">'
    + '<button type="button" class="k-btn k-sec cr-amt-b" id="cr-amt-up" aria-label="More">+</button></div>'
    + '<div class="cr-amt-p"><button type="button" class="k-btn k-sec" data-amt="min">Least</button><button type="button" class="k-btn k-sec" data-amt="half">Half</button><button type="button" class="k-btn k-sec" data-amt="max">All of it</button></div></div>' : '';
  return '<div class="cr-mvdec cr-wddec" style="--g:#e5483f"><div class="cr-mvband">' + K.iconHtml('flame', 2) + '<span>The wild side · Tonight</span></div>'
    + '<div class="cr-mvdbody"><span class="cr-mvic big">' + K.iconHtml(WILD_ICON[a.id] || 'flame', 6) + '</span><h3 class="k-h1" id="cr-wd-dh" tabindex="-1">' + esc(a.name) + '</h3>'
    + '<p>' + esc(a.blurb) + '</p><dl class="cr-mvfacts">' + facts + '</dl>' + pick
    + (why ? '<p class="cr-mvwhy" role="note">' + K.iconHtml('lock', 2) + '<span>' + esc(why) + '</span></p>' : '') + '</div></div>'
    + '<div class="cr-btnrow cr-mvgo"><button class="k-btn k-big" type="button" id="cr-wd-go"' + (a.ok ? '' : ' disabled') + '>Do it</button>'
    + '<button class="k-btn k-sec" type="button" id="cr-wd-back">Back</button></div>';
}
/* The most a stake can be: the engine's max, never more than the bank holds
   to the cent (wildAct turns away a stake above the cash). */
function wildTop(L, a){ return Math.max(a.min, Math.floor(Math.min(a.max, L.cash) * 100 + 1e-6) / 100); }
function openWild(){
  var L = store().cur;
  if (!L || !C.wildOpen || !C.wildOpen(L)) return;
  wildSel = null;
  if (stage.at === 'wild') stage.at = null;
  openSheet('<div class="cr-wdroot" id="cr-wild"></div>', 'The wild side', 'cr-wildsheet');
  drawWild();
}
function drawWild(){
  var L = store().cur, root = $('cr-wild');
  if (!L || !root) return;
  var V = C.wildOpen(L);
  if (!V) { closeOff(); return; }
  var a = wildSel ? V.acts.filter(function(x){ return x.id === wildSel; })[0] : null;
  var box = $('cr-sheet').querySelector('.in');
  if (!a) {
    wildSel = null;
    root.innerHTML = wildHtml(L, V);
    root.querySelectorAll('[data-wact]').forEach(function(b){ b.onclick = function(){ wildSel = b.getAttribute('data-wact'); drawWild(); }; });
    $('cr-sheet-x').onclick = closeOff;
    box.scrollTop = 0;
    return;
  }
  root.innerHTML = wildDecHtml(L, V, a);
  box.scrollTop = 0;
  var go = $('cr-wd-go'), amt = a.amt && a.ok ? a.min : null, inp = $('cr-amt-in'), top = wildTop(L, a);
  if (inp) {
    var r2 = function(x){ return Math.round(x * 100) / 100; };
    var set = function(x){
      amt = Math.max(a.min, Math.min(top, r2(x)));
      inp.value = amt; $('cr-amt-v').textContent = money(amt); go.textContent = 'Stake ' + money(amt);
    };
    var by = function(){ return amt >= 10 ? 1 : amt >= 1 ? 0.1 : 0.05; };
    inp.oninput = function(){ set(+inp.value); };
    $('cr-amt-dn').onclick = function(){ set(amt - by()); };
    $('cr-amt-up').onclick = function(){ set(amt + by()); };
    root.querySelectorAll('[data-amt]').forEach(function(b){ b.onclick = function(){ var k = b.getAttribute('data-amt'); set(k === 'min' ? a.min : k === 'max' ? top : Math.max(a.min, top / 2)); }; });
    set(a.min);
  }
  go.onclick = function(){ doWild(a.id, amt); };
  $('cr-wd-back').onclick = function(){ var id = wildSel; wildSel = null; drawWild(); var t = root.querySelector('[data-wact="' + id + '"]'); if (t) t.focus({ preventScroll: true }); };
  var h = $('cr-wd-dh'); if (h) h.focus({ preventScroll: true });
}
/* A night: C.wildAct. An arrest is a card (res.card), so the sheet closes on
   Now with the card on top; anything else stays here, with what happened on
   top and one night fewer. */
function doWild(id, amt){
  var L = store().cur;
  if (!L) return;
  var before = snap(L), res = C.wildAct(L, id, amt);
  if (!res) return;
  stage = { beats: [], result: Object.assign({}, res, { label: res.title + (amt != null ? ' · ' + money(amt) : '') }), draft: null, delta: before, at: 'wild', out: outcomeOf(L, before, res) };
  save();
  wildSel = null;
  if (res.card || !C.wildOpen(L)) { closeOff(); render(); scrollStage(); arm(); return; }
  render();
  drawWild();
}
/* Where the career stands with the Hall, what it chased, what it keeps. */
function legacyHtml(L){
  var v = C.legacyView(L), G = L.goals || [], M = C.memories ? C.memories(L) : [];
  var out = '<div class="cr-leg"><div><b>' + esc(v.rung) + '</b><span>Today</span></div>'
    + '<div><b>' + (v.next ? '+' + v.next.need : 'Top') + '</b><span>' + esc(v.next ? 'To ' + v.next.name : 'Of the ladder') + '</span></div>'
    + '<div><b>' + v.hof + '%</b><span>Hall chance</span></div></div>';
  if (C.routesOf) {
    var road = [L.origin ? C.ORIGINS[L.origin].name : null].concat(C.routesOf(L).map(function(k){ return C.ROUTES[k][0]; })).filter(Boolean);
    if (road.length) out += '<h3 class="cr-sub">Your road</h3><p class="cr-road">' + esc(road.join(' · ')) + '</p>';
  }
  if (v.watch.length) out += '<h3 class="cr-sub">Records watch</h3><ul class="cr-list">' + v.watch.map(function(w){ return '<li>' + w.left.toLocaleString('en-US') + ' ' + esc(w.word) + ' to ' + w.m.toLocaleString('en-US') + '.</li>'; }).join('') + '</ul>';
  if (G.length) out += '<h3 class="cr-sub">Goals · ' + G.filter(function(g){ return g.met; }).length + ' of ' + G.length + ' met</h3><ul class="cr-list">'
    + G.slice().reverse().slice(0, 10).map(function(g){ return '<li class="' + (g.met ? 'met' : '') + '"><span class="yr">' + g.y + '</span>' + esc(C.GOALS[g.k][0]) + (g.met ? '. Done.' : '. Missed.') + '</li>'; }).join('') + '</ul>';
  if (M.length) out += '<h3 class="cr-sub">Moments</h3><ul class="cr-list">' + M.map(function(m){ return '<li><span class="yr">' + m.y + '</span>' + esc(m.t) + '</li>'; }).join('') + '</ul>';
  return out;
}
/* The news: the MVP ladder while a season is on, then the feed, newest first. */
function newsHtml(L){
  var s = L.season, out = '';
  if (s && s.race && s.race.length) {
    out += '<h3 class="cr-sub" style="margin-top:0">MVP ladder · the break</h3><table class="k-table cr-race"><tbody>'
      + s.race.map(function(x){ return '<tr class="' + (x.you ? 'you' : '') + '"><td>' + x.rank + '</td><td>' + esc(x.n) + '</td><td>' + esc(x.club ? E.TEAM_NAMES[x.club] || x.club : '') + '</td></tr>'; }).join('') + '</tbody></table>';
  }
  out += leagueHtml(L);
  var F = (L.feed || []).slice().reverse().slice(0, 60);
  if (!F.length) return out + '<p class="k-small">Nothing written about you yet.</p>';
  return out + '<ul class="cr-feed">' + F.map(function(f){ return '<li class="' + (f.k === 'debate' ? 'debate' : '') + '"><span class="src">' + esc(f.s) + ' · ' + f.y + '</span>' + esc(f.t) + '</li>'; }).join('') + '</ul>';
}
/* The league office: last season's standings and every move, folded so the
   news still leads. */
function leagueHtml(L){
  if (!C.leagueTable) return '';
  var out = '', st = C.leagueTable(L), tx = C.transactions(L);
  if (st) {
    var col = function(name, list){ return '<div><b class="cr-st-h">' + name + '</b><ol class="cr-st">' + list.map(function(r){
      return '<li class="' + (r[0] === L.team ? 'you' : '') + '"><span>' + esc(E.TEAM_NAMES[r[0]] || r[0]) + '</span><span class="v">' + r[1] + '-' + r[2] + '</span></li>'; }).join('') + '</ol></div>'; };
    out += '<details class="k-fold"><summary>Standings · ' + (st.y - 1) + '-' + String(st.y).slice(2) + '</summary><div class="cr-st2">' + col('East', st.E) + col('West', st.W) + '</div></details>';
  }
  if (tx.length) out += '<details class="k-fold"><summary>Transactions · ' + tx.length + '</summary><ul class="cr-feed cr-tx">' + tx.slice(0, 60).map(function(x){
    var mine = L.team && x.c && x.c.indexOf(L.team) >= 0;
    return '<li class="' + (mine ? 'you' : '') + '"><span class="src">' + esc(TX_KIND[x.k] || 'Move') + ' · ' + x.y + '</span>' + esc(x.t) + '</li>'; }).join('') + '</ul></details>';
  return out;
}
var TX_KIND = { trade: 'Trade', fa: 'Free agency', deal: 'Re-signed', draft: 'Draft', retire: 'Retired' };
function td(l, v, cls){ return '<td data-l="' + l + '"' + (cls ? ' class="' + cls + '"' : '') + '>' + v + '</td>'; }
/* YOUR ARC. The Seasons tab was a table, which answers any one season and
   hides the shape of a career: when it took off, when it peaked, how long it
   held. So above the table every season played is one column, oldest on the
   left, as tall as the overall you finished it at, on a zero baseline so a
   column twice as tall is twice the number. Before the league is blue and the
   NBA is orange (validated against this panel for colour blindness), the peak
   wears its number, and a title season carries a ring above it: a SHAPE, so
   no fact here rests on colour alone. Every column is a button, and a tap
   says which season it was in the line under the strip. The table stays,
   because it is the readable view of the same numbers. Drawn from history
   the career already keeps, so it moves nothing the season reads. */
function arcHtml(L){
  var cols = (L.amHist || []).map(function(h){
    return { y: h.y, am: true, o: C.show(h.ovr), who: h.school, pts: h.pts, ring: /champion/i.test(h.finish || '') };
  }).concat((L.history || []).map(function(h){
    return { y: h.y, am: false, o: C.show(h.ovr), who: h.t ? E.TEAM_NAMES[h.t] || h.t : '', pts: h.pts, ring: h.po === 'Champion' };
  })).filter(function(c){ return c.o != null && !isNaN(c.o); });
  if (cols.length < 2) return '';
  var peak = 0;
  cols.forEach(function(c, i){ if (c.o > cols[peak].o) peak = i; });
  var both = cols.some(function(c){ return c.am; }) && cols.some(function(c){ return !c.am; });
  var bars = cols.map(function(c, i){
    var cap = seasonTag(c.y) + ' · ' + (c.who || '') + ' · ' + c.o + ' OVR · ' + c.pts + ' a night' + (c.ring ? ' · Champion' : '') + (i === peak ? ' · Your peak' : '');
    return '<button type="button" class="cr-arcb' + (c.am ? ' am' : '') + (i === peak ? ' pk' : '') + '" data-arc-cap="' + esc(cap) + '" aria-label="' + esc(cap) + '">'
      + (i === peak ? '<em>' + c.o + '</em>' : '') + (c.ring ? '<i class="cr-arcring" aria-hidden="true"></i>' : '')
      + '<span style="height:' + Math.max(4, Math.min(100, c.o)).toFixed(0) + '%"></span></button>';
  }).join('');
  var first = cols[0], last = cols[cols.length - 1];
  return '<div class="cr-arc"><div class="cr-archead"><b>Your arc</b><span>Overall by season. Tap one.</span></div>'
    + '<div class="cr-arcbars" role="group" aria-label="Overall each season">' + bars + '</div>'
    + '<div class="cr-arcx"><span>' + seasonTag(first.y) + '</span><span>' + seasonTag(last.y) + '</span></div>'
    + '<div class="cr-arcleg">' + (both ? '<span><i class="am"></i>Before the league</span><span><i></i>NBA</span>' : '')
    + (cols.some(function(c){ return c.ring; }) ? '<span><i class="ring"></i>Title</span>' : '') + '</div>'
    + '<p class="cr-arccap" aria-live="polite">Peak: ' + cols[peak].o + ' in ' + seasonTag(cols[peak].y) + (cols[peak].who ? ', ' + esc(cols[peak].who) : '') + '.</p></div>';
}
document.addEventListener('click', function(e){
  var b = e.target && e.target.closest && e.target.closest('.cr-arcb');
  if (!b) return;
  var wrap = b.closest('.cr-arc'), cap = wrap && wrap.querySelector('.cr-arccap');
  if (!cap) return;
  wrap.querySelectorAll('.cr-arcb.on').forEach(function(x){ x.classList.remove('on'); });
  b.classList.add('on');
  cap.textContent = b.getAttribute('data-arc-cap') + '.';
});
function seasonsTable(L){
  var am = amTable(L.amHist || []);
  var arc = arcHtml(L);
  if (!L.history.length) return am ? arc + am : '<p class="k-small">No seasons yet.</p>';
  var rows = L.history.slice().reverse().map(function(h){
    return '<tr class="' + (h.po === 'Champion' ? 'champ is-best' : '') + '">' + td('Season', seasonTag(h.y)) + td('Team', esc(h.t ? E.TEAM_NAMES[h.t] || h.t : '-'), 'cr-wide')
      + td('OVR', C.show(h.ovr)) + td('GP', h.gp) + td('PTS', h.pts) + td('REB', h.reb) + td('AST', h.ast)
      + td('Record', h.w + '-' + h.l) + td('Finish', esc(h.po), 'cr-wide') + '</tr>';
  }).join('');
  return arc + '<div class="cr-tblw k-tablewrap"><table class="k-table cr-tbl"><thead><tr><th>Season</th><th>Team</th><th>OVR</th><th>GP</th><th>PTS</th><th>REB</th><th>AST</th><th>Record</th><th>Finish</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
    + (am ? '<h3 class="cr-sub">Before the league</h3>' + am : '');
}
/* High school, college and a pro year, newest first. */
function amTable(list){
  if (!list.length) return '';
  var rows = list.slice().reverse().map(function(h){
    var fin = h.finish || '-';
    if (h.seed) fin = h.seed + ' seed · ' + fin;
    return '<tr class="' + (/champion/i.test(fin) ? 'champ is-best' : '') + '">' + td('Season', seasonTag(h.y)) + td('School', esc(h.school), 'cr-wide')
      + td('OVR', C.show(h.ovr)) + td('GP', h.gp) + td('PTS', h.pts) + td('REB', h.reb) + td('AST', h.ast)
      + td('Record', h.w + '-' + h.l) + td('Finish', esc(fin), 'cr-wide') + '</tr>';
  }).join('');
  return '<div class="cr-tblw k-tablewrap"><table class="k-table cr-tbl"><thead><tr><th>Season</th><th>School</th><th>OVR</th><th>GP</th><th>PTS</th><th>REB</th><th>AST</th><th>Record</th><th>Finish</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
}
function awardCounts(L){
  var n = {};
  /* A generated road (free, draft night) is backstory, so its high school and
     college hardware is not on the shelf. A road you played (Pro) is. */
  var am = L.opt && L.opt.gen ? [] : (L.amHist || []);
  L.history.concat(am).forEach(function(h){ (h.aw || []).forEach(function(a){ n[a] = (n[a] || 0) + 1; }); });
  var order = ['champ', 'mvp', 'fmvp', 'an1', 'an2', 'an3', 'dpoy', 'star', 'roy', '6moy', 'mip', 'scor', 'ad1', 'ad2', 'olympic',
    'c_champ', 'c_npoy', 'c_mop', 'c_aa1', 'c_aa2', 'c_f4', 'c_fr', 'c_cpoy', 'c_allconf', 'hs_state', 'hs_mrbb', 'hs_aag', 'hs_allstate'];
  return order.filter(function(k){ return n[k]; }).map(function(k){ return { k: k, n: n[k], name: C.AWARD_NAME[k] }; });
}
/* AN AWARD IS AN ICON, not a sentence. A wall of pills was too much to read,
   so each award is its picture, colored for its tier, with a count in the
   corner. Tap one and its name shows under the shelf. */
var AW_ICON = {
  champ: ['trophy', '#ffc94a'], mvp: ['crown', '#ffc94a'], fmvp: ['starcup', '#ffc94a'], an1: ['med1', '#ffc94a'],
  an2: ['med2', '#c9d2e3'], an3: ['med3', '#d08a4a'], dpoy: ['shield', '#7fb2ff'], star: ['star', '#ffc94a'],
  roy: ['sprout', '#3ecf8e'], '6moy': ['six', '#ffc94a'], mip: ['chart', '#3ecf8e'], scor: ['flame', '#ff7a1a'],
  ad1: ['shield', '#c9d2e3'], ad2: ['shield', '#d08a4a'], olympic: ['torch', '#ffc94a'],
  c_champ: ['trophy', '#7fb2ff'], c_npoy: ['crown', '#7fb2ff'], c_mop: ['star', '#7fb2ff'], c_aa1: ['med1', '#7fb2ff'],
  c_aa2: ['med2', '#9fb6d8'], c_f4: ['net', '#e2762a'], c_fr: ['sprout', '#7fb2ff'], c_cpoy: ['crown', '#9fb6d8'], c_allconf: ['medal', '#5fc4c4'],
  hs_state: ['trophy', '#d08a4a'], hs_mrbb: ['crown', '#3ecf8e'], hs_aag: ['star', '#3ecf8e'], hs_allstate: ['medal', '#3ecf8e'],
};
function awardTags(aw){
  var tiles = aw.map(function(a){
    var ic = AW_ICON[a.k] || ['medal', '#ffd166'];
    var lvl = /^c_/.test(a.k) ? 'col' : /^hs_/.test(a.k) ? 'hs' : 'pro';
    var name = (a.n > 1 ? a.n + 'x ' : '') + a.name;
    return '<button type="button" class="cr-awi cr-awi-' + lvl + '" style="--ic:' + (ic[1] || '#b8c3e6') + '" data-aw="' + esc(name) + '" title="' + esc(name) + '" aria-label="' + esc(name) + '">'
      + (K.badgeHtml ? K.badgeHtml(ic[0], ic[1]) : K.iconHtml(ic[0], 6, ic[1])) + (a.n > 1 ? '<i>' + a.n + '</i>' : '') + '</button>';
  }).join('');
  return '<span class="cr-awgrid">' + tiles + '</span><span class="cr-awcap" aria-live="polite">Tap a badge to see what it is.</span>';
}
document.addEventListener('click', function(e){
  var b = e.target && e.target.closest && e.target.closest('.cr-awi');
  if (!b) return;
  var wrap = b.closest('.cr-aw'), cap = wrap && wrap.querySelector('.cr-awcap');
  if (!cap) return;
  wrap.querySelectorAll('.cr-awi.on').forEach(function(x){ x.classList.remove('on'); });
  b.classList.add('on');
  cap.textContent = b.getAttribute('data-aw');
});
function totalsHtml(T, second){
  return '<div class="cr-tot">'
    + '<div><b>' + T.pts.toLocaleString('en-US') + '</b><span>Points</span></div>'
    + (second || '<div><b>' + T.reb.toLocaleString('en-US') + '</b><span>Rebounds</span></div><div><b>' + T.ast.toLocaleString('en-US') + '</b><span>Assists</span></div>')
    + '<div><b>' + T.rings + '</b><span>Rings</span></div></div>';
}
function trophies(L){
  var T = C.totals(L);
  var aw = awardCounts(L);
  var chips = aw.length ? '<div class="cr-aw">' + awardTags(aw) + '</div>' : '<p class="k-small">Nothing yet. Go get something.</p>';
  return totalsHtml(T) + chips + rivalHtml(L)
    + '<p class="cr-lifeline">Off the floor: <b>' + esc(C.lifeLine(L)) + '</b></p>' + dealsHtml(L);
}
/* You against the man drafted next to you. */
function rivalHtml(L){
  var r = L.rival;
  if (!r) return '';
  var T = C.totals(L);
  var row = function(lab, a, b){ return '<tr>' + td('', lab) + td('You', a.toLocaleString('en-US'), a > b ? 'win' : '') + td(esc(r.name.split(' ').slice(-1)[0]), b.toLocaleString('en-US'), b > a ? 'win' : '') + '</tr>'; };
  var last = r.seasons[r.seasons.length - 1];
  var B = window.RTF_BALLER, rk = last && E.clubSkin ? E.clubSkin(last.team) : null;
  var pic = B ? B.img(B.lookFor(r.name), { c1: rk ? rk.primary : '#2b3242', c2: rk ? rk.secondary : '#c9ccd6', num: B.hash(r.name) % 99, scale: 1, still: true }) : '';
  return '<h3 class="cr-sub">Your rival</h3>'
    + '<div class="cr-rivalpic">' + pic + '<p class="cr-rivalwho"><b>' + esc(r.name) + '</b>, drafted ' + C.ordinal(r.pick) + '. '
    + (r.retired ? 'Retired.' : last ? E.teamName(last.team) + ', ' + last.pts + ' a night last season.' : 'Rookie year ahead.') + '</p></div>'
    + '<table class="k-table cr-tbl cr-vs"><thead><tr><th></th><th>You</th><th>' + esc(r.name.split(' ').slice(-1)[0]) + '</th></tr></thead><tbody>'
    + row('Points', T.pts, r.pts) + row('All-Star', T.star, r.star) + row('MVP', T.mvp, r.mvp) + row('Rings', T.rings, r.rings)
    + '</tbody></table>';
}

/* A pixel icon button with its word under it: four of them fit beside the
   title on a phone, and nobody has to guess what a square does. */
function ib(id, icon, word, more){
  return '<button class="k-ib cr-ib' + (more && more.cls ? ' ' + more.cls : '') + '" id="' + id + '" type="button"' + (more && more.attr ? ' ' + more.attr : '') + '>'
    + K.iconHtml(icon, 2) + '<span>' + esc(word) + '</span>' + (more && more.dot ? '<i aria-hidden="true"></i>' : '') + '</button>';
}
/* SHADES OF (career/comps.js). On the first screen of a new career, the
   three real players his game has shades of, the way NBA 2K says it: three
   plates turn over one at a time. NAMES ONLY: a real player is never drawn
   here, not even as the faceless rig. The names are L.shades, the ones the
   Story log says, so the reveal and the log never disagree. When the lead
   name changes later ("Your game looks more like X's now"), the press that
   changed it shows the new name on one plate. */
function shadesHtml(L, d){
  var sh = L.shades || [];
  if (!sh.length) return '';
  var shift = d && d.sh != null && d.sh !== '' && d.sh !== sh.join('|') && !stage.shades;
  if (!stage.shades && !shift) return '';
  var list = shift ? [sh[0]] : sh;
  return '<section class="cr-shades' + (shift ? ' shift' : '') + (REDUCED ? '' : ' play') + '" id="cr-shades" aria-label="' + (shift ? 'Your game looks more like' : 'Scouts see shades of') + '">'
    + '<div class="cr-shh"><span>' + (shift ? 'Your game looks more like' : 'Scouts see shades of') + '</span></div>'
    + '<ol class="cr-shl">' + list.map(function(n, i){
      return '<li style="--i:' + i + '"><span class="cr-shp"><b class="no">' + (shift ? 'NOW' : i + 1) + '</b><span class="nm">' + esc(n) + '</span></span></li>';
    }).join('') + '</ol>'
    + '<p class="cr-shnote">' + (shift ? 'The comparison moves with your game.' : 'Real players your game looks like. Play your way and they change.') + '</p></section>';
}
function lifeView(L, d){
  /* THE APP SHELL (the owner's call, 2026-11-10). The top bar is gone from
     here: the app bar outside the screen is the player (shellHtml). The one
     career screen is drawn whole every time, and the tab on top (ctab, as
     data-ctab on the screen) says which parts of it show, so every reader of
     an id or a class still finds it. Retire now is a row on Player. */
  var pageh = ctab === 'team' ? clubOf(L) : ctab === 'legacy' ? 'Legacy' : '';
  return '<div class="cr-grid">' + shadesHtml(L, d) + '<div class="cr-side">' + idCard(L) + meters(L, d || stage.mark) + '</div>'
    + '<div class="cr-main">' + (pageh ? '<h2 class="k-h1 cr-pageh">' + esc(pageh) + '</h2>' : '') + stageHtml(L, !!d) + facts(L) + moneyHtml(L) + ratingsHtml(L, d) + tabsHtml(L)
    + meRows(L) + dockHtml(L) + '</div></div>';
}
/* WHO YOU ARE, one way everywhere: the club as the player card says it. */
function clubOf(L){
  var rv = C.roadView(L);
  return rv ? rv.what + (rv.level === 'High school' ? ' at ' + rv.where : '')
    : L.team ? teamName(L.team) : (L.draft && !L.draft.team ? 'Undrafted' : 'Draft prospect');
}
/* PLAYER: the rows that were buttons in the top bar and at the foot of the
   column. Your look, the Locker with the coins the site bar used to carry,
   sound, the way home, and Retire now last, in red, behind its own sheet. */
/* ADD TO HOME SCREEN (batch 6, the owner's call). A quiet row on Player that
   does something only when tapped. Where the browser has offered to install,
   the game held that offer back (the listener at the foot of this file), and
   the tap hands it over. On an iPhone, which never offers, and anywhere the
   offer is gone, the tap opens a short how-to sheet. Nothing opens by itself:
   no banner, no badge. Once he plays it installed, the row is not drawn. */
var heldInstall = null;
function standaloneNow(){ return !!((window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone); }
function iPhoneNow(){ return /iPhone|iPad|iPod/.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
function addToHome(){
  var e = heldInstall;
  if (e && e.prompt) {
    heldInstall = null;
    try { var r = e.prompt(); if (r && r.catch) r.catch(function(){}); } catch (x) {}
    return;
  }
  var steps = iPhoneNow()
    ? ['Tap Share at the bottom of Safari.', 'Choose Add to Home Screen.', 'Tap Add.']
    : ['Open your browser menu.', 'Choose Add to Home screen.'];
  openSheet('<h3 class="k-h1">Add to home screen</h3><p class="cash">Run The Floor opens like an app. It works with no signal.</p>'
    + '<ol class="cr-a2h">' + steps.map(function(t){ return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>'
    + '<div class="cr-btnrow"><button class="k-btn k-sec" id="cr-sheet-x" type="button">Got it</button></div>', 'Add to home screen');
  $('cr-sheet-x').onclick = closeOff;
}
function meRows(L){
  var SC = window.RTF_SCENES, SN = window.RTF_SOUND, W = window.RTF_WARD;
  var coins = null; try { coins = W && W.wallet ? W.wallet.balance() : null; } catch (e) {}
  var row = function(attr, icon, title, sub, cls){
    return '<button type="button" class="k-lrow' + (cls ? ' ' + cls : '') + '" ' + attr + '>' + K.iconHtml(icon, 4) + '<span class="k-lt">' + esc(title)
      + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span><span class="k-lgo" aria-hidden="true">&gt;</span></button>';
  };
  var out = '';
  if (window.RTF_BALLER) out += row('data-prow="look"', 'shirt', 'Your look', 'Body, off court and on court');
  if (window.RTF_CLOSET && W) out += row('data-prow="locker"', 'bag', 'Locker and shop', coins != null ? coins.toLocaleString('en-US') + ' coins' : '');
  if (SC && SN) out += row('data-prow="sound" aria-pressed="' + SN.on() + '"', SN.on() ? 'sound' : 'mute', 'Sound in scenes', SN.on() ? 'On' : 'Off');
  if (!standaloneNow()) out += row('data-prow="install"', 'share', 'Add to home screen', 'Opens like an app. Works with no signal.');
  out += row('id="cr-home"', 'home', 'Leave to the front page', 'Your career is saved');
  if (L.phase !== 'after') out += row('id="cr-quit"', 'lock', 'Retire now', 'The career ends here. There is no coming back.', 'k-danger');
  return '<section class="k-panel cr-sec cr-me" aria-label="You"><h3 class="k-eyebrow">You</h3><div class="k-lrows">' + out + '</div></section>';
}

/* ─── THE APP SHELL ──────────────────────────────────────────────────────
   One app bar that is the player (his face from the rig, his name, position,
   number and club, his overall), one line under it that says when, and five
   tabs: a bar at the foot of a phone, a rail down the left of a desktop.
   Drawn outside #s-car, so the screen's own layout checks never measure it,
   and shown only while the career screen is up (CSS :has). The tray and the
   next button sit on the tabs; a card waiting while you read another tab is a
   bar that takes you back to it. */
var CTABS = [['now', 'Now', 'ball'], ['moves', 'Moves', 'bolt'], ['team', 'Team', 'people'], ['me', 'Player', 'shirt'], ['legacy', 'Legacy', 'crown']];
var TAB_GROUP = { log: 'now', team: 'team', people: 'team', news: 'team', seasons: 'legacy', trophies: 'legacy', legacy: 'legacy' };
var ctab = 'now', lastCur = null;
/* WHERE EACH TAB WAS (batch 2): its scroll and its sub-tab, so coming back
   to a tab lands where you left it. And the tabs you came through, so back
   steps through them to Now. */
var tabMem = {}, tabTrail = [];
function rememberTab(){
  var m = tabMem[ctab] || (tabMem[ctab] = {});
  m.y = ctab === 'moves' ? (($('cr-sheet') || {}).scrollTop || 0) : window.scrollY;
  if (TAB_GROUP[tab] === ctab) m.sub = tab;
}
/* WHERE THE SEASON IS (2026-12-23). The line under the app bar said "2026-27 ·
   Game 55" and left a new player to know what that is out of, and it still said
   Game 82 all summer. Now the season is four steps, the one he is in lit and
   filled as far as he has played it, and the line counts the games. Read off
   the engine's own phase and game count. */
var SEASON_G = 82;
var STEP_AT = { combine: [0, 0], draft: [0, 1], drafted: [1, 0], pre: [1, 0], early: [1, 1], mid: [1, 1], late: [1, 1], po: [1, 2], off: [1, 3],
  hs_pre: [1, 0], hs_mid: [1, 1], hs_reg: [1, 1], hs_po: [1, 2], hs_off: [1, 3], col_pre: [2, 0], col_early: [2, 1], col_mid: [2, 1], col_late: [2, 1], col_po: [2, 2], col_off: [2, 3] };
var STEPS = [['Combine', 'Draft night', 'First season'], ['Preseason', 'Season', 'Playoffs', 'Summer'], ['Preseason', 'Season', 'March', 'Summer']];
function whenOf(L){
  var s = L.season, nba = L.stage === 'nba';
  if (!s) return L.phase === 'combine' || L.phase === 'draft' ? 'The ' + (L.year - 1) + ' draft' : L.year ? 'Summer ' + (L.year - 1) : '';
  if (L.phase === 'off' || L.phase === 'hs_off' || L.phase === 'col_off') return 'Summer ' + s.year;
  if (L.phase === 'po' || L.phase === 'hs_po' || L.phase === 'col_po') return seasonTag(s.year) + ' · Playoffs';
  return seasonTag(s.year) + (s.g ? ' · Game ' + s.g + (nba ? ' of ' + SEASON_G : '') : ' · Preseason');
}
function trackHtml(L){
  var at = STEP_AT[L.phase], s = L.season;
  if (!at || (at[0] && !s)) return '';
  var list = STEPS[at[0]], of = at[0] === 1 && L.stage === 'nba' && at[1] === 1 ? Math.min(100, Math.round(s.g / SEASON_G * 100)) : 100;
  return '<ol class="k-trk" id="cr-trk">' + list.map(function(n, i){
    return '<li class="' + (i < at[1] ? 'done' : i === at[1] ? 'on' : '') + '"' + (i === at[1] ? ' aria-current="step"' : '') + '><i style="width:' + (i < at[1] ? 100 : i === at[1] ? of : 0) + '%"></i><span>' + n + '</span></li>';
  }).join('') + '</ol>';
}
function shellEl(){
  var s = $('cr-shell');
  if (!s) { s = document.createElement('div'); s.id = 'cr-shell'; s.className = 'k-root k-shell'; document.body.appendChild(s); }
  return s;
}
function shellHtml(L){
  var id = ident(L), B = window.RTF_BALLER, SC = window.RTF_SCENES, SN = window.RTF_SOUND;
  var ovr = id.ovr, s = L.season, rv = C.roadView(L);
  var fc = B ? face(id, Object.assign(dressed({ c1: id.c1, c2: id.c2, num: id.num, age: id.age, pose: 'stand', scale: 1 }), { still: true })) : '';
  var when = whenOf(L);
  var where = rv ? rv.what : L.team ? teamName(L.team) + (s ? ' ' + s.w + '-' + s.l : '') : '';
  var nm = movesOf(L).filter(function(a){ return a.ok; }).length, wait = L.pending.length && ctab !== 'now';
  return '<header class="k-abar">'
    + (B ? '<button class="k-av" id="cr-lookbtn" type="button" aria-label="Your look">' + fc + '</button>' : '')
    + '<div class="k-who" data-ident="' + id.key + '"><b>' + esc(id.name) + '</b><span>' + esc(id.pos + ' · ' + id.numText + ' · ' + id.club) + '</span></div>'
    + '<div class="k-aovr" role="img" aria-label="Overall ' + ovr + '"><b id="cr-ab-ovr">' + ovr + '</b><small>OVR</small>' + markHtml(ovrMoved(L, stage.mark)) + '</div>'
    + (SC && SN ? ib('cr-sound', SN.on() ? 'sound' : 'mute', SN.on() ? 'Sound' : 'Muted', { cls: 'cr-snd', attr: 'aria-pressed="' + SN.on() + '" aria-label="Sound in scenes, ' + (SN.on() ? 'on' : 'off') + '"' }) : '')
    + '</header>'
    + '<div class="k-actx"><b>' + esc(when) + '</b><span class="k-sp"></span><span>' + esc(where) + '</span>' + trackHtml(L) + '</div>'
    + '<nav class="k-tabbar" aria-label="Career">' + CTABS.map(function(t){
      var badge = t[0] === 'moves' && nm ? '<i aria-label="' + nm + ' you can make">' + nm + '</i>' : t[0] === 'now' && wait ? '<i class="k-dot" aria-label="A decision is waiting">1</i>' : '';
      return '<button type="button" id="cr-t-' + t[0] + '" data-ctab="' + t[0] + '"' + (ctab === t[0] ? ' aria-current="page"' : '') + '>' + K.iconHtml(t[2], 4) + '<span>' + t[1] + '</span>' + badge + '</button>';
    }).join('') + '</nav>'
    + '<div class="k-waitbar" id="cr-wait" role="status"' + (wait ? '' : ' hidden') + '>' + (wait ? '<div class="k-wt"><small>A decision is waiting</small><span>' + esc(L.pending[0].title) + '</span></div>'
      + '<button class="k-btn" type="button" id="cr-wait-go">Answer</button>' : '') + '</div>';
}
/* NO FULL REPAINT (batch 3). The career screen and the shell are drawn as
   strings, as always, but put on the page by parts: a part whose markup did
   not change keeps its node, so the player, his face, the meters and the tab
   bar do not flash or restart on a press or a tab switch, and only what moved
   is new. A part is keyed by its id or its last cr- or k- class; the grid, its
   two columns, the app bar and the tab bar are opened up and patched inside.
   A part is compared with the markup it was drawn from (__kh), never with the
   live page, which scripts change after (a fitted font size, an open fold). */
/* The player card and its stage are opened too (2026-12-21): his overall, age
   or contract moves on most presses now, and the whole card went with it, his
   figure redrawn for a new number. Opened, the number changes and he stays. */
var PATCH_OPEN = { 'cr-grid': 1, 'cr-side': 1, 'cr-main': 1, 'k-abar': 1, 'k-tabbar': 1, 'cr-id': 1, 'k-stage': 1 };
var PATCH_RUNTIME = { 'cr-tabin': 1, 'k-more-r': 1, 'is-open': 1 };
function partKey(el){
  if (el.id) return '#' + el.id;
  var cl = (el.getAttribute('class') || '').split(/\s+/).filter(function(c){ return !PATCH_RUNTIME[c]; });
  for (var i = 0; i < cl.length; i++) if (PATCH_OPEN[cl[i]]) return cl[i];
  var cr = cl.filter(function(c){ return /^cr-/.test(c); }), k = cl.filter(function(c){ return /^k-/.test(c); });
  return cr.length ? cr[cr.length - 1] : k.length ? k[k.length - 1] : el.tagName;
}
/* A live figure gets a fresh id every time it is drawn (baller.js live());
   the id alone is not a change, and the kept canvas goes on breathing. An id
   that is drawn and not kept expires on its own. */
function partHtml(el){ return el.outerHTML.replace(/ data-live="L\d+"/g, ''); }
function stampParts(p){
  for (var i = 0; i < p.children.length; i++) { var c = p.children[i]; if (PATCH_OPEN[partKey(c)]) { c.__kh = null; stampParts(c); } else c.__kh = partHtml(c); }
}
function patchParts(oldP, newP){
  var olds = [].slice.call(oldP.children), news = [].slice.call(newP.children);
  var out = news.map(function(n){
    var k = partKey(n), o = null;
    for (var i = 0; i < olds.length; i++) if (olds[i] && partKey(olds[i]) === k) { o = olds[i]; olds[i] = null; break; }
    if (o && PATCH_OPEN[k] && o.tagName === n.tagName) {
      /* an opened part keeps its node, so its own attributes are carried over
         (the card's data-ident is the face it shows) */
      [].slice.call(o.attributes).forEach(function(a){ if (!n.hasAttribute(a.name)) o.removeAttribute(a.name); });
      [].slice.call(n.attributes).forEach(function(a){ if (o.getAttribute(a.name) !== a.value) o.setAttribute(a.name, a.value); });
      patchParts(o, n); return o;
    }
    var h = PATCH_OPEN[k] ? null : partHtml(n);
    if (o && h !== null && o.__kh === h) return o;
    if (o) o.remove();
    if (PATCH_OPEN[k]) stampParts(n); else n.__kh = h;
    return n;
  });
  olds.forEach(function(o){ if (o) o.remove(); });
  out.forEach(function(el, i){ if (oldP.children[i] !== el) oldP.insertBefore(el, oldP.children[i] || null); });
}
function patchHtml(host, html){
  if (!host.__life || !host.firstElementChild) { host.innerHTML = html; stampParts(host); host.__life = true; return; }
  var t = document.createElement('div'); t.innerHTML = html;
  patchParts(host, t);
}
function paintShell(L){
  var sh = shellEl(), k = C.colorsOf(L);
  K.theme(sh, k.primary, k.secondary);
  sh.__life = !!sh.firstElementChild;
  patchHtml(sh, shellHtml(L));
  sh.querySelectorAll('[data-ctab]').forEach(function(b){ b.onclick = function(){ goTab(b.getAttribute('data-ctab')); }; });
  var lb = $('cr-lookbtn'); if (lb) lb.onclick = function(){ openLook(); };
  var sn = $('cr-sound'); if (sn) sn.onclick = toggleSound;
  var w = $('cr-wait-go'); if (w) w.onclick = function(){ goTab('now'); };
}
function toggleSound(){ var SN = window.RTF_SOUND; SN.setOn(!SN.on()); if (SN.on()) SN.cue('chime'); render(); }
/* The tab on top, without a repaint when nothing in the column changes. */
function applyTab(){
  var root = $('s-car'), L = store().cur;
  if (root) root.setAttribute('data-ctab', ctab);
  if (L) paintShell(L);
}
/* A tab arrives on a short fade of what it shows, opacity alone: a transform
   on an ancestor would pin the fixed tray to it. None with reduced motion. */
function tabIn(){
  if (window.matchMedia ? window.matchMedia('(prefers-reduced-motion:reduce)').matches : REDUCED) return;
  var g = document.querySelector('#cr-body > .cr-grid');
  if (!g) return;
  g.classList.remove('cr-tabin'); void g.offsetWidth; g.classList.add('cr-tabin');
}
function goTab(t, back){
  var L = store().cur;
  if (!L || t === ctab) return;
  var kb = kbdFocus() || (document.activeElement && document.activeElement.closest && document.activeElement.closest('.k-tabbar') && document.activeElement.matches(':focus-visible'));
  rememberTab();
  if (!back) { tabTrail = tabTrail.filter(function(x){ return x !== ctab; }); tabTrail.push(ctab); }
  var m = tabMem[t] || {};
  if (t === 'moves') { ctab = 'moves'; applyTab(); openOff(); var sh = $('cr-sheet'); if (sh) sh.scrollTop = m.y || 0; return; }
  var was = ctab;
  ctab = t;
  if (was === 'moves') closeOff();
  if (t === 'team') tab = m.sub && TAB_GROUP[m.sub] === 'team' ? m.sub : C.rotationOf && C.rotationOf(L) ? 'team' : 'people';
  else if (t === 'legacy') tab = m.sub && TAB_GROUP[m.sub] === 'legacy' ? m.sub : 'seasons';
  else tab = 'log';
  render();
  window.scrollTo(0, m.y || 0);
  tabIn();
  if (kb) { var b = $('cr-t-' + t); if (b) b.focus({ preventScroll: true }); }
}

/* BACK STAYS IN CAREER (batch 2). While a career is on screen one history
   entry sits above the page's own, so a phone's back or the browser's lands
   here first: it closes a sheet, then steps back through the tabs you came
   through, then holds on Now. It never leaves the game: that is Player's
   Leave row, which takes the entry away first. Back across the rest of the
   game is the page's (page/boot.js), not this. */
var guarded = false, dropPop = false;
function guard(){
  if (guarded || !history.pushState) return;
  /* The browser restores its own scroll after a back, over the tab's. Off on
     the entry under the guard (set before the push, since it is per entry) and
     on the guard, while Career holds back. */
  try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; history.pushState({ rtfCareer: 1 }, ''); guarded = true; if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) {}
}
function unguard(){
  if (!guarded) return;
  guarded = false; dropPop = true;
  try { if ('scrollRestoration' in history) history.scrollRestoration = 'auto'; } catch (e) {}
  try { history.back(); } catch (e) { dropPop = false; }
}
/* The first back on Now says a second one leaves; a second back while that
   toast is up leaves the game, the same as Leave on Player. */
var LEAVE_MS = 3200, leaveAt = 0;
function onBack(){
  if (dropPop) { dropPop = false; return; }
  if (!guarded) return;
  guarded = false;
  var st = store();
  if (!onScreen() || !st.cur) return;
  var SC = window.RTF_SCENES;
  var busy = (SC && SC.isOpen && SC.isOpen()) || (window.RTF_TICKER && window.RTF_TICKER.isOpen());
  if (!busy && ctab === 'now' && !document.querySelector('#cr-sheet:not([hidden]), #rtf-locker:not([hidden])') && Date.now() - leaveAt < LEAVE_MS) {
    leaveAt = 0;
    try { if ('scrollRestoration' in history) history.scrollRestoration = 'auto'; } catch (e) {}
    closeOff(); P.goHome();
    return;
  }
  guard();
  if (busy) return;
  if (K.closeTop && K.closeTop()) return;
  if (ctab !== 'now') {
    var to = tabTrail.pop() || 'now';
    while (to === ctab && tabTrail.length) to = tabTrail.pop();
    if (to === ctab) to = 'now';
    goTab(to, true);
    return;
  }
  leaveAt = Date.now();
  K.toast(K.iconHtml('home', 2) + '<span>Press back again to leave.</span>', '', LEAVE_MS);
}
window.addEventListener('popstate', onBack);

function wireLife(L, d){
  var root = $('s-car');
  var rf = root.querySelector('.cr-rtfold');
  if (rf) rf.ontoggle = function(){ if (!(window.matchMedia && window.matchMedia('(min-width:720px)').matches)) rtOpen = rf.open; };
  var hm = $('cr-home');
  if (hm) hm.onclick = goHome;
  root.querySelectorAll('[data-prow]').forEach(function(b){
    var w = b.getAttribute('data-prow');
    b.onclick = w === 'look' ? function(){ openLook(); } : w === 'locker' ? function(){ openLocker('shop'); } : w === 'install' ? addToHome : toggleSound;
  });
  var nx = $('cr-next');
  if (nx) nx.onclick = function(){ doAge(); };
  root.querySelectorAll('.cr-choice').forEach(function(b){
    b.onclick = function(){ doChoose(+b.getAttribute('data-i')); };
  });
  root.querySelectorAll('[data-ros]').forEach(function(b){
    b.onclick = function(){ openRoster(+b.getAttribute('data-ros')); };
  });
  root.querySelectorAll('[data-act]').forEach(function(b){ b.onclick = function(){ doAct(b.getAttribute('data-act')); }; });
  /* a tab inside a page belongs to one of the five: Story is the feed on Now */
  root.querySelectorAll('[data-tab]').forEach(function(b){ b.onclick = function(){ tab = b.getAttribute('data-tab'); ctab = TAB_GROUP[tab] || ctab; render(); var t = root.querySelector('[data-tab="' + tab + '"]'); if (t) t.focus(); }; });
  /* The tab row scrolls sideways on a phone: the chosen tab is brought into it,
     and a fade on the right says there is more while there is. */
  var strip = root.querySelector('.k-itabs');
  if (strip) {
    var on = strip.querySelector('[aria-selected="true"]'), sec = strip.parentNode;
    if (on && on.offsetLeft + on.offsetWidth > strip.clientWidth) strip.scrollLeft = on.offsetLeft - 8;
    var edge = function(){ sec.classList.toggle('k-more-r', strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 4); };
    strip.onscroll = edge; edge();
  }
  var off = $('cr-off');
  if (off) off.onclick = function(){ goTab('moves'); };
  /* people and money */
  var gw = $('cr-go-wild');
  if (gw) gw.onclick = openWild;
  var sm = root.querySelector('#cr-now-sm .cr-sm-b');
  if (sm) sm.onclick = openSummer;
  var gp = $('cr-go-people'), gm = $('cr-go-money'), mg = $('cr-pp-mingle');
  if (gp) gp.onclick = goPeople;
  if (gm) gm.onclick = goMoney;
  if (mg) mg.onclick = doMingle;
  root.querySelectorAll('[data-person]').forEach(function(b){ b.onclick = function(){ openPerson(b.getAttribute('data-person')); }; });
  root.querySelectorAll('[data-wtab]').forEach(function(b){ b.onclick = function(){ wTab = b.getAttribute('data-wtab'); render(); var t = root.querySelector('[data-wtab="' + wTab + '"]'); if (t) t.focus({ preventScroll: true }); }; });
  root.querySelectorAll('[data-deal]').forEach(function(b){ b.onclick = function(){ openDeal(b.getAttribute('data-deal'), b.getAttribute('data-id')); }; });
  var q = $('cr-quit');
  if (q) q.onclick = function(){ openRetire(L); };
  K.wireTips(root);
  var dr = $('cr-draftbox');
  if (dr) K.theme(dr, dr.getAttribute('data-c1'), dr.getAttribute('data-c2'));
  if (d && d.ovr != null && d.ovr !== C.show(C.ovrOf(L))) K.countUp($('cr-ovr'), C.show(C.ovrOf(L)), { from: d.ovr, ms: 700 });
  /* under an outcome the counting waits for it to go (told) */
  if (d && !stage.tell) countMoved(L, d);
  if (stage.draft) animateDraft();
  fitTray();
  var tc = $('cr-card');
  if (trayRO) { trayRO.disconnect(); if (tc) trayRO.observe(tc); }
}
function openRetire(L){
  openSheet('<h3 class="k-h1">Retire now?</h3><p class="cash">The career ends here and goes in your Hall of Fame. There is no coming back.</p>'
    + '<div class="cr-btnrow"><button class="k-btn" id="cr-retire-yes" type="button">Retire</button><button class="k-btn k-sec" id="cr-sheet-x" type="button">Keep playing</button></div>', 'Retire now?');
  $('cr-sheet-x').onclick = closeOff;
  $('cr-retire-yes').onclick = function(){
    closeOff();
    var before = snap(L);
    var beats = C.retireNow(L);
    if (L.retired) return finish();
    stage = { beats: beats, result: null, draft: null, delta: before };
    save();
    render();
    scrollStage();
  };
}

/* Answer the card on top with a number key, the way the options are labelled.
   Never while typing, while a sheet is open or while a scene is playing. */
var kbd = false;
function onKey(e){
  /* A held key repeats, and every repeat used to answer the next card: one
     second of holding 1 answered both combine interviews, the workout and
     the agent before any of them was on screen. A key answers once per press. */
  if (e.repeat || !onScreen() || e.ctrlKey || e.metaKey || e.altKey) return;
  var t = e.target, tn = t && t.tagName;
  if (tn === 'INPUT' || tn === 'TEXTAREA' || tn === 'SELECT') return;
  var sh = $('cr-sheet');
  if ((sh && !sh.hidden) || outOpen) return;
  var SC = window.RTF_SCENES;
  if (SC && SC.isOpen && SC.isOpen()) return;
  if (window.RTF_TICKER && window.RTF_TICKER.isOpen()) return;
  var L = store().cur;
  if (!L || !L.pending.length) return;
  var n = parseInt(e.key, 10);
  if (!(n >= 1 && n <= L.pending[0].options.length)) return;
  e.preventDefault();
  var b = document.querySelector('.cr-choice[data-i="' + (n - 1) + '"]');
  if (b) b.classList.add('is-pressed');
  kbd = true;
  doChoose(n - 1);
}
document.addEventListener('keydown', onKey);

/* Every press redraws the screen, which drops focus on the floor. A keyboard
   or screen reader user is put back where the next thing is: the heading of
   the card on top (so it is read out, and Tab reaches the answers), or the
   next button. Never on a mouse or touch press, and never with a scroll. */
function refocus(was){
  if (!was) return;
  var t = $('cr-card-h') || $('cr-next');
  if (!t) return;
  if (t.id === 'cr-card-h') t.setAttribute('tabindex', '-1');
  try { t.focus({ preventScroll: true }); } catch (e) { t.focus(); }
}
/* A NEW CARD ARRIVES UNDER THE SAME THUMB. On a phone the card on top is a
   tray docked to the bottom of the screen, so the next card's first answer is
   drawn exactly where the last one was pressed, in the same frame. A quick
   double tap (about 110ms between taps) answered the next card unseen on a
   quarter of cards, and a double tap on Next played two stretches of the
   season. So after a TOUCH or MOUSE press the fresh answers and the Next
   button are disabled for ARM_MS: long enough to swallow the second tap of a
   double tap, short enough that nobody reading reaches it. Disabled rather than
   a timestamp the click handler checks, because a disabled button is what a
   person can see (it fades in) and what an automated click waits on. A
   keyboard press is not armed: focus moves to the next card's heading, and
   the held key is the repeat check in onKey. */
var ARM_MS = 320, armT = 0;
function arm(){
  var root = $('s-car');
  if (!root) return;
  var els = root.querySelectorAll('.cr-choice, #cr-next');
  if (!els.length) return;
  els.forEach(function(b){ b.disabled = true; b.classList.add('cr-arming'); });
  clearTimeout(armT);
  armT = setTimeout(function(){
    els.forEach(function(b){ b.disabled = false; b.classList.remove('cr-arming'); });
  }, ARM_MS);
}
function kbdFocus(){ var a = document.activeElement, r = $('s-car'); return !!(a && r && r.contains(a) && a.matches && a.matches(':focus-visible')); }
/* ─── AGE UP (the BitLife pace, the owner's call of 2026-11-24) ───────────
   One press is C.ageUp: the season plays on until a decision is waiting, the
   year turns or the career ends. It is C.step repeated, so the career is the
   one a press a stretch would have played. What the press shows:
     the feed      the headlines of everything it played (beatsHtml)
     the ticker    live for the playoffs: YOUR games at the speed they have
                   always had, then the rest of the bracket, which always
                   plays out, a little faster (the owner's call, 2026-11-25).
                   A stretch of the regular season goes by as the finished
                   strip under the feed, with no overlay
     a scene       whatever big night it produced (a title, a trade, a first
                   All-Star), as before
     the year      when the year turned, the year summary, once, last
   A card waiting stops Age up in the engine, and the dock is not drawn while
   one waits, so a decision is never skipped. Saved after every press. */
function viewAs(L, o){ var V = Object.create(L); for (var k in o) V[k] = o[k]; return V; }
/* How much faster than your own games a bracket you are out of runs. */
var REST_PACE = 1.5;
/* The boards for a press that may have played several stretches. The ticker
   reads the season the engine left, so it is asked once for your playoff
   games (as the round press used to ask) and once for the bracket that
   finished without you (as the press that filed the season used to). `s0` is
   the season the press began in: a press that also turned the year has left a
   new one on the life, and the bracket to play out is the old one's. */
var IN_SEASON = { pre: 1, early: 1, mid: 1, late: 1, po: 1 };
function ticksFor(L, was, beats, s0){
  var TK = window.RTF_TICKER, out = { strip: [], live: [] }, s = s0 || L.season, po = s && s.po;
  if (!TK || !s) return out;
  var get = function(life, before){ try { return TK.dataFor(life, before, beats); } catch (e) { return null; } };
  var filed = L.season !== s || !IN_SEASON[L.phase];
  if (po && (L.phase === 'po' || filed) && was.phase !== 'off') {
    var mine = get(viewAs(L, { season: s, phase: 'po', stage: 'nba' }), { phase: was.phase === 'po' ? 'po' : 'late', poDone: was.poDone });
    var rest = filed ? get(viewAs(L, { season: s, phase: 'off', stage: 'nba' }), { phase: 'po', poDone: was.poDone }) : null;
    if (mine) { out.strip.push(mine); out.live.push({ d: mine, pace: 1 }); }
    if (rest) { out.strip.push(rest); out.live.push({ d: rest, pace: REST_PACE }); }
    return out;
  }
  if (L.season !== s) return out;
  var rs = get(L, was);
  if (rs) out.strip.push(rs);
  return out;
}
function doAge(){
  var L = store().cur;
  /* never under the year summary: a scripted or keyboard press on the button
     behind the sheet would play a year nobody saw */
  if (!L || yearOpen) return;
  if (outOpen) { outOpen.close(); if (window.RTF_SCENES && RTF_SCENES.isOpen()) return; }
  var before = snap(L), kb = kbdFocus(), s0 = L.season;
  var was = { phase: L.phase, poDone: L.season && L.season.po ? L.season.po.results.length : 0 };
  var res = C.ageUp(L);
  stage = { beats: res.beats || [], result: null, draft: null, delta: before };
  var TK = window.RTF_TICKER, SC = window.RTF_SCENES;
  /* the season the press closed is the engine's (ageUp().closed) when the year turned */
  var tk = ticksFor(L, was, res.beats, res.closed || s0);
  stage.tick = tk.strip.length ? tk.strip : null;
  var d = (res.beats || []).filter(function(b){ return b.kind === 'draft' && b.pick; })[0];
  if (d) stage.draft = { pick: d.pick, team: d.team };
  if (L.retired) return finish();
  /* the year, read at its turn: a card answered in a scene after this moves
     the bank and the meters, and the summary is of the year that closed */
  var yr = res.turned ? yearOf(L) : null;
  save();
  render();
  var land = function(){ scrollStage(); refocus(kb); if (!kb) arm(); };
  /* The year turned: the big night first, then the summary, and only then
     the card the new year opened with (in its scene, when it has one). */
  var after = yr ? function(){ openYear(yr, function(){ if (!scene({ beats: [] })) land(); }); } : land;
  var tell = function(){ if (!scene(res, yr ? { moment: true, then: after } : null)) after(); };
  /* the boards, one after another: yours, then the bracket playing out */
  var boards = TK && SC && SC.on() ? tk.live.slice() : [];
  var roll = function(){
    var b = boards.shift();
    if (!b) return tell();
    TK.play(b.d, { done: roll, pace: b.pace });
  };
  roll();
}

/* ─── THE YEAR SUMMARY ────────────────────────────────────────────────────
   When Age up turns the year, the season that closed is one screen, read
   like the back of a trading card: age and season, club and role, the line,
   the record and how the playoffs went, awards, the overall and its change,
   the money, and the four meters. One tap continues. EVERY FIGURE IS
   C.yearSummary's: the overall as it is printed everywhere and its change
   (ovrShown, ovrShownChange), how the playoffs went in words (playoffsText),
   net worth and what the lifestyle costs a year (worth, upkeep), and where
   the meters and the bank stood when the year began (start), which is what a
   change is held against. A save from before the engine marked the year has
   no start, and shows no change rather than a guess. */
var yearOpen = false;
function yearOf(L){
  var s = C.yearSummary ? C.yearSummary(L) : null;
  /* only the season that just closed: a year overseas files none */
  if (!s || s.y !== L.year - 1) return null;
  var id = ident(L);
  return { s: s, id: id, name: id.name, pos: id.pos, num: id.num, base: s.start ? { m: s.start.meters, cash: s.start.cash } : null };
}
var YR_METERS = [['health', 'Health'], ['morale', 'Morale'], ['fame', 'Fame'], ['trust', 'Coach']];
function signed(n){ return (n > 0 ? '+' : '') + n; }
function yearHtml(yr){
  var s = yr.s, ln = s.line, base = yr.base;
  var ovr = s.ovrShown, dOvr = s.ovrShownChange || 0;
  var champ = s.playoffs === 'Champion';
  var chip = function(d, unit){ return d ? '<b class="cr-yr-d ' + (d > 0 ? 'up' : 'down') + '">' + K.iconHtml(d > 0 ? 'up' : 'down', 2) + (unit === '$' ? money(Math.abs(d)) : Math.abs(d)) + '</b>' : ''; };
  /* what moved, in words, biggest first: the overall, then the meter that
     fell furthest and the one that rose furthest. Over the closing rows
     (filed, below) it is headed as the whole year and says where each ended,
     so a year that rose 14 does not read against a close that took 3. */
  var closed = !!(s.filed && s.filed.length), to = function(v){ return (closed ? ' to ' + v : '') + '.'; };
  var moved = [];
  if (dOvr) moved.push({ t: 'Overall ' + (dOvr > 0 ? 'up ' : 'down ') + Math.abs(dOvr) + to(ovr), c: dOvr > 0 ? 'up' : 'down' });
  var md = base ? YR_METERS.map(function(m){ return { k: m[0], n: m[1], d: s.meters[m[0]] - base.m[m[0]] }; }) : [];
  var fell = md.filter(function(x){ return x.d < 0; }).sort(function(a, b){ return a.d - b.d; })[0];
  var rose = md.filter(function(x){ return x.d > 0; }).sort(function(a, b){ return b.d - a.d; })[0];
  if (fell) moved.push({ t: fell.n + ' down ' + Math.abs(fell.d) + to(s.meters[fell.k]), c: 'down' });
  if (rose) moved.push({ t: rose.n + ' up ' + rose.d + to(s.meters[rose.k]), c: 'up' });
  var dCash = base ? Math.round((s.cash - base.cash) * 10) / 10 : 0;
  /* WHY (2026-12-23): what filing the season did to fame, morale and the coach,
     with the engine's reason for each. A save from before has none (null).
     The summer's answers come after the close and before this screen, and most
     years they move a meter again. A row that is not where the meter stands now
     says where it went, so the rows always end on the headline's figure. */
  var why = (s.filed || []).map(function(r){
    return '<li class="' + (r.d > 0 ? 'up' : 'down') + '" data-k="' + esc(r.k) + '">' + K.iconHtml(METER_ICON[r.k], 2) + '<span>' + esc(r.label) + '</span><i>' + r.was + ' <em aria-label="to">&gt;</em> ' + r.now + '</i><b>' + signed(r.d) + '</b>'
      + (r.why ? '<small>' + esc(r.why) + '</small>' : '')
      + (s.meters[r.k] !== r.now ? '<small class="cr-yr-aft">After the offseason: ' + s.meters[r.k] + '.</small>' : '') + '</li>';
  }).join('');
  var stat = function(k, v, big){ return '<div class="cr-yr-st' + (big ? ' big' : '') + '"><b>' + v + '</b><span>' + k + '</span></div>'; };
  var one = function(n){ return n == null ? '-' : n; };
  var aw = (s.awards || []).map(function(a){ return tag(C.AWARD_NAME[a] || a, 'k-gold'); }).join('');
  var meters = YR_METERS.map(function(m){
    var v = s.meters[m[0]], d = base ? v - base.m[m[0]] : 0;
    return '<div class="cr-yr-m cr-m-' + m[0] + (d > 0 ? ' is-up' : d < 0 ? ' is-down' : '') + '" data-m="' + m[0] + '">' + K.iconHtml(METER_ICON[m[0]], 2) + '<span class="k">' + m[1] + '</span>'
      + '<b class="v">' + v + '</b>' + (d ? '<i class="' + (d > 0 ? 'up' : 'down') + '">' + signed(d) + '</i>' : '') + '<span class="k-pips">' + K.pips(v) + '</span></div>';
  }).join('');
  return '<div class="cr-yr-head' + (champ ? ' champ' : '') + '">'
    + '<div class="cr-yr-age"><small>Age</small><b id="cr-yr-age">' + s.age + '</b></div>'
    + '<div class="cr-yr-who"><span class="k-eyebrow" id="cr-yr-season">' + esc(seasonTag(s.y)) + ' season</span><h3 class="k-h1" id="cr-yr-h"' + (yr.id ? ' data-ident="' + yr.id.key + '"' : '') + '>' + esc(yr.name) + '</h3>'
    + '<p id="cr-yr-club">' + esc(teamName(s.team)) + (s.role ? ' · ' + esc(s.role) : '') + '</p></div>'
    + '<div class="cr-yr-ovr" role="img" aria-label="Overall ' + ovr + (dOvr ? ', ' + (dOvr > 0 ? 'up ' : 'down ') + Math.abs(dOvr) : '') + '"><b id="cr-yr-ovr">' + ovr + '</b><small>OVR</small>' + chip(dOvr) + '</div></div>'
    /* "A steady year" is only said when the engine marked where the year
       began and nothing moved: with no mark, the line is left out */
    /* two columns on a desktop, one on a phone in this same order (.cr-yr-cols) */
    + (closed ? '<div class="cr-yr-cols"><div>' : '')
    + (closed && (moved.length || base) ? '<div class="cr-yr-wh"><small class="k-eyebrow" id="cr-yr-whole">The whole year</small>' : '')
    + (moved.length || base ? '<p class="cr-yr-moved" id="cr-yr-moved">' + (moved.length ? moved.map(function(x){ return '<span class="' + x.c + '">' + esc(x.t) + '</span>'; }).join(' ') : '<span>A steady year.</span>') + '</p>' : '') + (closed && (moved.length || base) ? '</div>' : '')
    + (why ? '<div class="cr-yr-wh"><small class="k-eyebrow">When the season closed</small><ul class="cr-yr-why" id="cr-yr-why">' + why + '</ul></div>' : '')
    + '<div class="cr-yr-line" id="cr-yr-line">' + stat('PTS', one(ln.pts), 1) + stat('REB', one(ln.reb), 1) + stat('AST', one(ln.ast), 1) + '</div>'
    + '<div class="cr-yr-line sm">' + stat('GP', one(s.gp)) + stat('MIN', one(ln.min)) + stat('STL', one(ln.stl)) + stat('BLK', one(ln.blk)) + stat('FG%', one(ln.fgp)) + stat('3P%', one(ln.tpp)) + stat('FT%', one(ln.ftp)) + '</div>'
    + (closed ? '</div><div>' : '')
    + '<div class="cr-yr-rec' + (champ ? ' champ' : '') + '"><div><small>Record' + (s.seed ? ' <span>' + C.ordinal(s.seed) + ' seed</span>' : '') + '</small><b id="cr-yr-rec">' + s.record[0] + '-' + s.record[1] + '</b></div>'
    + '<div><small>Playoffs</small><b id="cr-yr-po" class="w">' + (champ ? K.iconHtml('trophy', 2) : '') + esc(s.playoffsText || '-') + '</b></div></div>'
    + (aw ? '<div class="cr-yr-aw" id="cr-yr-aw">' + aw + '</div>' : '')
    + '<div class="cr-yr-cash"><div><small>Salary</small><b id="cr-yr-sal">' + money(s.salary) + '</b></div>'
    + '<div><small>Bank' + chip(dCash, '$') + '</small><b id="cr-yr-cash">' + money(s.cash) + '</b></div>'
    + '<div><small>Career earnings</small><b id="cr-yr-earned">' + money(s.earned) + '</b></div></div>'
    + '<div class="cr-yr-cash two"><div><small>Net worth</small><b id="cr-yr-worth">' + money(s.worth) + '</b></div>'
    + '<div><small>Upkeep a year</small><b id="cr-yr-upkeep">' + money(s.upkeep) + '</b></div></div>'
    + '<div class="cr-yr-meters" id="cr-yr-meters">' + meters + '</div>'
    + (closed ? '</div></div>' : '')
    /* the summer the engine is holding for the year that just opened */
    /* THE HELD SUMMER rides in the foot, above Continue: the foot is sticky,
       and a line drawn above it in the column ended under it whenever the
       sheet had to scroll (51px too tall at 390x844). In the foot it is never
       covered, however long the season was. */
    + '<div class="cr-yr-foot">' + summerLineHtml(store().cur, 'cr-yr-sm') + '<button class="k-btn k-block k-big" id="cr-yr-go" type="button">Continue</button></div>';
}
/* The summary is a sheet like every other (focus goes in, Escape, back and
   the scrim close it), and every way of closing it is the one tap that
   continues. */
function openYear(yr, then){
  var sh = $('cr-sheet');
  if (!sh || !yr) { if (then) then(); return; }
  var k = skin(yr.s.team), box = sh.querySelector('.in');
  box.className = 'k-sheet in cr-yr';
  drawYear(box, yr);
  sh.classList.remove('cr-flat');
  if (k) K.theme(box, k.primary, k.secondary);
  yearOpen = true;
  dlg = K.dialog(sh, { label: 'Your ' + seasonTag(yr.s.y) + ' season', onClose: function(){
    /* the sheet is every sheet's: leave it empty and in no club's colours */
    dlg = null; yearOpen = false; box.removeAttribute('style'); box.className = 'k-sheet in'; box.innerHTML = '';
    if (then) then();
  } });
  /* Continue holds the focus, as it always has: Change sits ahead of it in the sheet */
  var go = $('cr-yr-go'); if (go) go.focus({ preventScroll: true });
  seasonDip(yr, box);
  /* the overall counts from where the year began to the engine's figure */
  var dO = yr.s.ovrShownChange || 0;
  if (dO) K.countUp($('cr-yr-ovr'), yr.s.ovrShown, { from: yr.s.ovrShown - dO, ms: 600 });
}
/* THE SEASON TURNS (2026-12-22), a dip like closing time.
   As the summary rises, the screen behind it dips through dark navy and
   back, with the new season's years in the band the sheet leaves above it.
   It sits under the sheet and takes no tap, so Continue is there and live at
   once; the pops the close raised wait until it has gone. Once a closed
   season; reduced motion gets the summary alone. */
var dipEl = null, DIP_MS = 720;
function seasonDip(yr, box){
  if (K.reduced() || !yr || !yr.s) return;
  if (!dipEl || !dipEl.isConnected){
    dipEl = document.createElement('div'); dipEl.className = 'cr-dip'; dipEl.setAttribute('aria-hidden', 'true'); document.body.appendChild(dipEl);
    /* the years ride over the scrim, in the band the sheet leaves, so they are not dimmed with the hub */
    var yb = document.createElement('b'); yb.className = 'cr-dip-y'; yb.setAttribute('aria-hidden', 'true'); document.body.appendChild(yb); dipEl._y = yb;
  }
  var y = yr.s.y + 1, b = dipEl._y;
  b.textContent = seasonTag(y);
  /* the years sit in the band over the sheet, or not at all */
  var top = box ? box.offsetTop : 0;
  b.hidden = top < 72;
  dipEl.setAttribute('data-y', String(y));
  dipEl.setAttribute('data-runs', String((+dipEl.getAttribute('data-runs') || 0) + 1));
  b.style.setProperty('--cr-dip-y', Math.round(top / 2) + 'px');
  [dipEl, b].forEach(function(e){ e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); });
  clearTimeout(dipEl._t);
  dipEl._t = setTimeout(function(){ dipEl.classList.remove('on'); b.classList.remove('on'); }, DIP_MS);
  if (K.laneHold) K.laneHold(DIP_MS - 120);
}
function drawYear(box, yr){
  box.innerHTML = yearHtml(yr);
  box.scrollTop = 0;
  $('cr-yr-go').onclick = closeOff;
  var ch = box.querySelector('#cr-yr-sm .cr-sm-b');
  if (ch) ch.onclick = function(){ drawYearSummer(box, yr); };
}

/* ─── THE HELD SUMMER (the owner's call, 2026-11-26) ──────────────────────
   A routine summer is no longer a card. The engine holds a plan from the turn
   of the year until the season tips off, and does it then. What a player
   sees is one line, "Your summer: <program>" with its hint and a Change
   button: on the year summary, and on Now for as long as the plan is held.
   Change lists the programs on offer this summer, the planned one marked. A
   tap is C.summerPick and nothing else, saved at once, and the line reads the
   new plan. EVERY WORD OF A PROGRAM IS C.summerOf's: its label and its hint
   are never restated here. At tip-off the engine's `summer` beat is one of
   the feed's headlines (feedOf). */
function summerLineHtml(L, id){
  var S = L && C.summerOf ? C.summerOf(L) : null;
  if (!S) return '';
  return '<div class="cr-sm" id="' + id + '" data-summer="' + esc(S.key) + '">' + K.iconHtml('dumbbell', 2)
    + '<p><b class="cr-sm-l">Your summer: ' + esc(S.label) + '</b><small class="cr-sm-h">' + esc(S.hint) + '</small></p>'
    + '<button class="k-btn k-sec cr-sm-b" type="button" aria-label="Change your summer">Change</button></div>';
}
function summerPickHtml(S, back){
  return '<div class="cr-smp" id="cr-smp"><div class="k-eyebrow">' + K.iconHtml('dumbbell', 2) + 'Before the season</div>'
    + '<h3 class="k-h1" id="cr-smp-h" tabindex="-1">Your summer</h3>'
    + '<ol class="k-opts cr-smp-list">' + S.options.map(function(o){
      var on = o.key === S.key;
      return '<li><button type="button" class="k-opt cr-smp-o' + (on ? ' is-chosen' : '') + '" data-summer="' + esc(o.key) + '" aria-pressed="' + on + '">'
        + '<span><span class="cr-ol">' + esc(o.label) + '</span><small>' + esc(o.hint) + '</small></span>' + (on ? '<span class="k-tone cr-smp-on">Your plan</span>' : '') + '</button></li>';
    }).join('') + '</ol>'
    + '<button class="k-btn k-sec k-block" id="cr-smp-x" type="button">' + (back ? 'Back' : 'Close') + '</button></div>';
}
/* A tap on a program: the engine changes the plan, and it is saved. */
function summerTake(key){
  var L = store().cur;
  if (!L || !C.summerPick) return false;
  var S = C.summerOf(L);
  if (!S) return false;
  if (key !== S.key) { if (!C.summerPick(L, key)) return false; save(); }
  return true;
}
/* Now was drawn under the summary before the plan was changed on it: its
   line is redrawn in place, so the summary never closes on the old plan. */
function summerNowSync(){
  var e = $('cr-now-sm'), L = store().cur;
  if (!e || !L) return;
  var t = document.createElement('div');
  t.innerHTML = summerLineHtml(L, 'cr-now-sm');
  if (!t.firstChild) return;
  e.parentNode.replaceChild(t.firstChild, e);
  var b = document.querySelector('#cr-now-sm .cr-sm-b');
  if (b) b.onclick = openSummer;
}
/* From Now: its own sheet, and the line on Now reads the new plan. */
function openSummer(){
  var L = store().cur, S = L && C.summerOf ? C.summerOf(L) : null;
  if (!S || yearOpen) return;
  openSheet(summerPickHtml(S, false), 'Your summer', 'cr-smsheet');
  var done = function(){ closeOff(); if (onScreen()) render(); var b = document.querySelector('#cr-now-sm .cr-sm-b'); if (b) b.focus({ preventScroll: true }); };
  $('cr-sheet').querySelectorAll('.cr-smp-o').forEach(function(b){ b.onclick = function(){ if (summerTake(b.getAttribute('data-summer'))) done(); }; });
  $('cr-smp-x').onclick = done;
  var h = $('cr-smp-h'); if (h) h.focus({ preventScroll: true });
}
/* From the year summary: the same list in the summary's own sheet, and back
   to the summary. The sheet stays the one dialog, so every way of closing it
   is still the one tap that continues. */
function drawYearSummer(box, yr){
  var L = store().cur, S = L && C.summerOf ? C.summerOf(L) : null;
  if (!S) return;
  box.innerHTML = summerPickHtml(S, true);
  box.scrollTop = 0;
  var back = function(){ drawYear(box, yr); var b = box.querySelector('#cr-yr-sm .cr-sm-b'); if (b) b.focus({ preventScroll: true }); };
  box.querySelectorAll('.cr-smp-o').forEach(function(b){ b.onclick = function(){ if (summerTake(b.getAttribute('data-summer'))) { summerNowSync(); back(); } }; });
  $('cr-smp-x').onclick = back;
  var h = $('cr-smp-h'); if (h) h.focus({ preventScroll: true });
}
function doChoose(i){
  var L = store().cur;
  /* the card the new year opened with is answered after the summary, not under it */
  if (!L || yearOpen) return;
  /* and never under the last answer's outcome: a scripted press takes that
     away first, and stops there if it opened a scene */
  if (outOpen) { outOpen.close(); if (window.RTF_SCENES && RTF_SCENES.isOpen()) return; }
  if (L.stage === 'kid') return doKid(i);
  /* a card you play is played, not rolled: however its plain answers came to
     be pressed, the press puts it on its court */
  if (resume()) { kbd = false; return; }
  var before = snap(L), kb = kbd || kbdFocus();
  kbd = false;
  var res = C.choose(L, i);
  if (!res) return;
  stage = { beats: res.beats || [], result: res, draft: null, delta: before, out: outcomeOf(L, before, res), tell: true };
  if (L.retired) return finish();
  save();
  render();
  /* the outcome first, then the scene it set off or the next card */
  openOut(res, stage.out, function(key){ told(before); if (!scene(res)) { scrollStage(); refocus(kb || key); if (!kb && !key) arm(); } });
}
/* The sheet has gone: the meters count, and what moved flies to them. */
function told(before){
  var L = store().cur;
  stage.tell = false;
  if (L && !L.retired && onScreen() && ctab === 'now') countMoved(L, before);
}

/* ─── scenes (hoops/scenes.js) ───────────────────────────────────────────
   After the engine moves, the moment it produced is told as a scene, and a
   decision it put on the table (a press conference, Game 7, signing day) is
   asked inside it. The screen behind is already redrawn, so a scene closed
   or skipped leaves the plain card there to answer. A card is put in a scene
   once, and not again after a reload, unless it is one you play. */
var seenCard = {};
/* A CARD YOU PLAY IS ALWAYS PLAYED (2026-12-24). A reload with Play it up, or in
   the middle of the possession, came back to the plain card, and its first
   answer was rolled as if the play had been made and missed. The engine is
   asked only at the end of a play, so nothing had been answered: the same card
   goes back in its scene, and it is still answered once. A press conference or
   a signing is read the same on the page, so those stay there. */
function resume(){
  var SC = window.RTF_SCENES, L = store().cur, c = L && !L.retired && L.pending[0];
  if (!c || yearOpen || outOpen || !SC || !SC.on() || SC.isOpen() || !SC.plays || !SC.plays(L, c)) return false;
  delete seenCard[c.key];
  return scene({ beats: [] });
}
/* `o.moment` tells the moment and leaves the card on the table for later
   (the year summary comes between them); `o.then` runs when the scene ends. */
function scene(res, o){
  var SC = window.RTF_SCENES, L = store().cur;
  if (!SC || !SC.on() || !L) return false;
  var beats;
  try {
    if (o && o.moment) { var pick = SC.pickScene(res, L); beats = pick ? SC.build(L, pick, null).beats : []; }
    else beats = SC.chain(L, res, seenCard);
  } catch (e) { return false; }
  if (!beats || !beats.length) return false;
  var b = SC.build(L, null, null);
  try {
    SC.play(beats, b.ctx, {
      card: function(){
        var L2 = store().cur, c = L2 && L2.pending[0];
        return c && SC.PRESENTABLE.indexOf(c.id) >= 0 ? c : null;
      },
      choose: function(n, extra){
        var L2 = store().cur;
        if (!L2) return null;
        var before = snap(L2);
        var r = C.choose(L2, n, extra);
        if (!r) return null;
        stage = { beats: r.beats || [], result: r, draft: null, delta: before, out: outcomeOf(L2, before, r), tell: true, was: before };
        if (!L2.retired) { save(); render(); }
        return r;
      },
      /* the outcome, told over the room the answer was given in */
      tell: function(r, cb){
        var L2 = store().cur;
        if (!L2 || L2.retired || !stage.out || stage.result !== r) { cb(); return; }
        openOut(r, stage.out, cb);
      },
      follow: function(r){
        var L2 = store().cur;
        if (!L2 || L2.retired) return [];
        try { return SC.chain(L2, r, seenCard); } catch (e) { return []; }
      },
      done: function(){
        var L2 = store().cur;
        if (L2 && L2.retired) { finish(); return; }
        var was = stage.tell ? stage.was : null;
        render();
        if (was) told(was);
        if (o && o.then) { o.then(); return; }
        scrollStage();
      },
    });
  } catch (e) { return false; }
  return true;
}

/* ─── the Look sheet, mid-career ─────────────────────────────────────────── */
function openLook(tab){
  var L = store().cur;
  if (!L || !window.RTF_BALLER) return;
  var look = Object.assign({}, window.RTF_BALLER.normal(lookOf(L)));
  var k = C.colorsOf(L);
  var first = true, tabNow = tab || 'body';
  var closet = !!(window.RTF_CLOSET && window.RTF_WARD);
  /* the body and face are this career's; the clothes are the account's */
  var TABS = [['body', 'Body'], ['street', 'Off court'], ['court', 'On court']].concat(window.RTF_SHOP ? [['shop', 'Shop']] : []);
  var draw = function(){
    var tabs = closet ? '<div class="k-tabs cr-ltabs" role="tablist">' + TABS.map(function(t){
      return '<button type="button" class="k-tab" role="tab" data-ltab="' + t[0] + '" aria-selected="' + (t[0] === tabNow) + '">' + t[1] + '</button>'; }).join('') + '</div>' : '';
    var html = '<h3 class="k-h1">Your look</h3>' + tabs;
    if (tabNow === 'body' || !closet) html += '<p class="cash">How you look on the floor and in every scene.</p>'
      + lookRows(look, k.primary, k.secondary, L.num)
      + '<div class="cr-btnrow" style="margin:14px 0 0"><button class="k-btn" id="cr-look-save" type="button">Save</button><button class="k-btn k-sec" id="cr-sheet-x" type="button">Cancel</button></div>';
    else html += '<div id="cr-closet"></div><div class="cr-btnrow" style="margin:14px 0 0"><button class="k-btn" id="cr-sheet-x" type="button">Done</button></div>';
    if (first) { openSheet(html, 'Your look'); first = false; }
    else $('cr-sheet').querySelector('.in').innerHTML = html;
    var sh = $('cr-sheet');
    sh.querySelectorAll('[data-ltab]').forEach(function(b){ b.onclick = function(){ tabNow = b.getAttribute('data-ltab'); draw(); }; });
    if (tabNow === 'body' || !closet) {
      wireLook(sh, look, draw);
      $('cr-look-save').onclick = function(){ C.setLook(L, look); save(); closeOff(); render(); };
      $('cr-sheet-x').onclick = closeOff;
    } else {
      if (tabNow === 'shop') window.RTF_SHOP.pane($('cr-closet'), { look: withSize(look, L), c1: k.primary, c2: k.secondary, num: L.num });
      else window.RTF_CLOSET.pane($('cr-closet'), { ctx: tabNow, look: withSize(look, L), c1: k.primary, c2: k.secondary, num: L.num, toShop: window.RTF_SHOP ? function(){ tabNow = 'shop'; draw(); } : null });
      /* what he put on is saved already: Done only has to show it */
      $('cr-sheet-x').onclick = function(){ closeOff(); render(); };
    }
  };
  draw();
}
/* THE LOCKER: the closet and the shop from anywhere. The Look sheet above
   lives in the career screen and dresses the man in the career on screen, so
   a player between careers, or one who never started, had no way to the shop
   at all. Run The Tour's shop is one tap from every screen, and so is this:
   the coin pill and the front page's row open it. It dresses the career in
   progress, else the newest Hall card's player, else the look a new career
   starts from. The body belongs to a career, so this sheet has no Body tab. */
var lockerDlg = null;
function lockerPlayer(){
  var st = store(), L = st.cur && !st.cur.retired ? st.cur : null, B = window.RTF_BALLER;
  if (L) { var k = C.colorsOf(L); return { look: withSize(Object.assign({}, B.normal(lookOf(L))), L), c1: k.primary, c2: k.secondary, num: L.num }; }
  var h = (st.hof || [])[0];
  if (h && h.look) return { look: B.normal(h.look), c1: h.c1 || '#1d428a', c2: h.c2 || '#ffc72c', num: h.num || 23 };
  return { look: B.normal(B.lookFor('locker')), c1: '#c9ccd6', c2: '#2b3242', num: 23 };
}
/* THE BANNER IS THE PACK ART: the four packs fanned in their own light
   behind the word, so the place the clothes come from is the first thing
   the Locker says. Drawn from hoops/itemart.js, never a picture file. */
function lockerBanner(){
  var A = window.RTF_ART, PK = window.RTF_PACKS;
  var ids = PK ? PK.IDS.filter(function(id){ return id !== 'season' || PK.available(id); }) : [];
  var fan = A ? ids.map(function(id, i){ return '<span class="lk-fp" style="--i:' + i + ';--n:' + ids.length + '">' + A.pack(id, 'lk-fimg') + '</span>'; }).join('') : '';
  return '<div class="lk-ban"><span class="lk-rays" aria-hidden="true"></span><span class="lk-fan" aria-hidden="true">' + fan + '</span>'
    + '<div class="lk-tt"><h3 class="k-h1">Locker</h3><p class="lk-sub">Every piece comes from a pack.</p></div></div>';
}
function lockerTabIcon(id){
  var A = window.RTF_ART; if (!A) return '';
  if (id === 'shop') return A.pack('street', 'lk-ti');
  var slot = id === 'court' ? 'band' : 'top';
  return '<img class="lk-ti" alt="" src="' + A.iconURL({ id: 'slot:' + slot, slot: slot, k: '', c: ['#c9ccd6', '#7d8396'] }) + '">';
}
function openLocker(tab){
  if (!window.RTF_CLOSET || !window.RTF_WARD || !window.RTF_BALLER) return false;
  var sh = document.getElementById('rtf-locker');
  if (!sh) {
    sh = document.createElement('div');
    sh.className = 'k-scrim k-root'; sh.id = 'rtf-locker'; sh.hidden = true;
    sh.innerHTML = '<div class="k-sheet in"></div>';
    document.body.appendChild(sh);
  }
  var TABS = (window.RTF_SHOP ? [['shop', 'Shop']] : []).concat([['street', 'Off court'], ['court', 'On court']]);
  var now = TABS.some(function(t){ return t[0] === tab; }) ? tab : TABS[0][0];
  var who = lockerPlayer();
  var draw = function(){
    sh.querySelector('.in').innerHTML = '<div class="lk-head">' + lockerBanner() + K.closeX('Close the locker', 'lk-x') + '</div>'
      + '<div class="k-tabs cr-ltabs lk-tabs" role="tablist">' + TABS.map(function(t){
        return '<button type="button" class="k-tab" role="tab" data-ktab="' + t[0] + '" aria-selected="' + (t[0] === now) + '">' + lockerTabIcon(t[0]) + '<span>' + t[1] + '</span></button>'; }).join('') + '</div>'
      + '<div id="lk-pane"></div>';
    sh.querySelectorAll('[data-ktab]').forEach(function(b){ b.onclick = function(){ now = b.getAttribute('data-ktab'); draw(); }; });
    sh.querySelector('.lk-x').onclick = function(){ if (lockerDlg) { var d = lockerDlg; lockerDlg = null; d.close(); } };
    var o = Object.assign({}, who);
    if (now === 'shop') window.RTF_SHOP.pane(document.getElementById('lk-pane'), o);
    else window.RTF_CLOSET.pane(document.getElementById('lk-pane'), Object.assign(o, { ctx: now, toShop: window.RTF_SHOP ? function(){ now = 'shop'; draw(); } : null }));
  };
  draw();
  lockerDlg = K.dialog(sh, { label: 'Locker', onClose: function(){ lockerDlg = null; if (onScreen()) render(); } });
  return true;
}
/* Paint options for the invented player in a look (hoops/wardrobe.js). A
   page without the closet draws him as he always was. */
function dressed(o, ctx){ return window.RTF_WARD ? window.RTF_WARD.dress(o, ctx || 'court') : o; }
/* the builder's figure does the court idle he wears, except on the Look step,
   where he stands still to have his hair chosen */
function idleIf(o){ return o.pose === 'ball' && window.RTF_WARD && window.RTF_WARD.idle ? window.RTF_WARD.idle(o, 'court') : o; }
function doAct(id){
  var L = store().cur;
  if (!L) return;
  var before = snap(L);
  var res = C.act(L, id);
  if (!res) return;
  closeOff();
  /* a move that leaves a card is answered on the card */
  var ask = L.pending.length > 0;
  stage = { beats: res.beats || [], result: res, draft: null, delta: before, out: outcomeOf(L, before, res), tell: !ask };
  save();
  render();
  if (ask) scrollStage(); else openOut(res, stage.out, function(){ told(before); scrollStage(); });
}
/* The stage is where the eye goes after a press, not the top of the page. */
function scrollStage(){
  var st = $('cr-stage');
  if (!st) return;
  var r = st.getBoundingClientRect();
  /* A decision is what the eye has to land on: if its first answer would
     sit below the fold, the screen moves to it even when the stage itself
     starts on screen. */
  /* In the tray the answers are pinned on screen already, so the page only
     has to bring what happened into view above it. */
  var ch = trayMode() && document.querySelector('#s-car.cr-has-tray') ? null : st.querySelector('.cr-choice'), cr = ch ? ch.getBoundingClientRect() : null;
  var low = cr && cr.bottom > window.innerHeight - 24;
  var bar = document.querySelector('#s-car.cr-app') ? 116 : 60;
  if (r.top < bar || r.top > window.innerHeight * 0.55 || low) {
    /* When a receipt and the beats stand above the card, the stage top is
       further up than the answers can afford: the answers win. */
    var to = low ? Math.max(window.scrollY + r.top - bar - 10, window.scrollY + cr.bottom - window.innerHeight * 0.7) : window.scrollY + r.top - bar - 10;
    /* A PRESS NEVER LEAVES THE NEXT ONE UNDER THE BAR (2026-12-23). Pressed
       from down the page, the fresh screen was drawn with its first answer
       behind the fixed bar and glided out from under it for 100 to 250ms, so
       a quick click landed on the bar. When what to press starts up there the
       page is simply there; it glides only when nothing is hidden by it. */
    var next = document.querySelector('#cr-stage .cr-choice') || $('cr-next'), under = next && next.getBoundingClientRect().top < bar;
    window.scrollTo({ top: Math.max(0, to), behavior: REDUCED || under ? 'auto' : 'smooth' });
  }
}

/* Draft night counts through the picks before yours, then lands. */
function animateDraft(){
  var d = stage.draft, tick = $('cr-tick'), pk = $('cr-pk'), tm = $('cr-tm');
  if (!d || !tick || REDUCED) return;
  var L = store().cur;
  var order = C.draftOrder(L);
  var n = 1;
  pk.style.visibility = 'hidden'; tm.style.visibility = 'hidden';
  var step = Math.max(28, Math.min(90, 1400 / Math.max(1, d.pick)));
  var t = setInterval(function(){
    if (!document.body.contains(tick)) { clearInterval(t); return; }
    if (n >= d.pick) {
      clearInterval(t);
      tick.textContent = 'With the ' + C.ordinal(d.pick) + ' pick';
      pk.style.visibility = ''; tm.style.visibility = '';
      stage.draft = null;
      return;
    }
    tick.textContent = 'Pick ' + n + ': the ' + (E.TEAM_NAMES[order[n - 1]] || order[n - 1]) + ' are on the clock';
    n++;
  }, step);
}

// ─── off the court ──────────────────────────────────────────────────────────

/* One sheet for everything off the main line: a phone gets it from the
   bottom, a desktop a centred modal, and focus stays inside it. */
var dlg = null;
function openSheet(html, label, cls, o){
  var sh = $('cr-sheet'), flat = !!(o && o.flat);
  sh.querySelector('.in').className = 'k-sheet in' + (cls ? ' ' + cls : '');
  sh.querySelector('.in').innerHTML = html;
  /* a sheet over the Moves tab ends the tab: closing it lands on Now */
  if (!flat && ctab === 'moves') { ctab = 'now'; applyTab(); }
  sh.classList.toggle('cr-flat', flat);
  if (dlg) { dlg = null; }
  dlg = K.dialog(sh, { label: label, flat: flat, onClose: function(){ dlg = null; sh.classList.remove('cr-flat'); if (flat && ctab === 'moves') { ctab = 'now'; if (store().cur) applyTab(); } } });
  K.wireTips(sh);
}
/* ─── YOUR MOVES (career/moves.js) ─────────────────────────────────────────
   The things a player does on purpose, by the five groups the engine files
   them under. A move is a decision, not a setting: a tile says what it is,
   what it costs, whether a choice follows and, when it cannot be taken, why;
   a tap turns the sheet into that one decision, and only Make the move runs
   it (C.act, as before). A move that leaves a card hands it to the tray in
   the same colour, so the move and its card read as one decision. The coach
   talk and the trade request stay on the stage. */
var MOVE_GROUPS = [['team', 'Team', 'shirt', '#ff8a3d'], ['court', 'Court', 'ball', '#7fb2ff'], ['body', 'Body', 'dumbbell', '#3ecf8e'], ['brand', 'Brand', 'star', '#ffd166'], ['life', 'Life', 'home', '#f29ab0']];
var GROUP_BY = {}; MOVE_GROUPS.forEach(function(g){ GROUP_BY[g[0]] = g; });
var MOVE_ICON = { contender: 'ring', recruit: 'people', holdout: 'lock', supermax: 'moneybag', discount: 'home', buyout: 'cash', ringchase: 'trophy', agent: 'paper',
  rest: 'clock', position: 'arrow', mentor: 'sprout', legend: 'crown', body: 'dumbbell', proam: 'flame', trainer: 'bolt', shoe: 'shoe', podcast: 'mic', stake: 'chart',
  union: 'megaphone', speak: 'spotlight', vacation: 'globe', party: 'tophat', house: 'home', foundation: 'heart', coach: 'whistle', trade: 'plane' };
/* The moves that put a decision on the table (a card in L.pending), and the
   card each one leaves. check-career holds this table to what C.act really
   does, so a move the engine changes cannot quietly lie on its tile. */
var MOVE_CARD = { holdout: 'holdout', position: 'posmove', legend: 'legendcamp', body: 'bodymove', shoe: 'shoemove', supermax: 'smax' };
var MOVE_LATER = { contender: 1, ringchase: 1 };
function moveOfCard(c){
  if (!c) return null;
  for (var k in MOVE_CARD) if (MOVE_CARD[k] === c.id || (c.id === 'extension' && c.key === MOVE_CARD[k])) return k;
  return null;
}
/* Why a move shows and cannot be taken: actsOpen lists only moves that are
   open, so ok is false for one of two reasons. */
function moveWhy(L, a){
  if (a.ok) return '';
  if (a.used) return 'Done this season';
  if (L.cash < a.cost) return 'Costs ' + money(a.cost) + '. You have ' + money(L.cash) + '.';
  return 'Not open right now';
}
function movesOf(L){ return C.actsOpen(L).filter(function(a){ return a.id !== 'coach' && a.id !== 'trade'; }); }
var mvTab = null, mvSel = null;
function moveTile(L, a){
  var g = GROUP_BY[a.group] || GROUP_BY.life, why = moveWhy(L, a);
  var chips = '<span class="cr-mvchip">' + (a.cost ? esc(money(a.cost)) : 'Free') + '</span>'
    + (MOVE_CARD[a.id] ? '<span class="cr-mvchip dec">Then you decide</span>' : MOVE_LATER[a.id] ? '<span class="cr-mvchip">In the summer</span>' : '')
    + (why ? '<span class="cr-mvchip why">' + esc(why) + '</span>' : '');
  return '<li><button type="button" class="cr-mv' + (a.ok ? '' : ' is-off') + '" data-mv="' + a.id + '" data-g="' + g[0] + '" style="--g:' + g[3] + '"'
    + ' aria-label="' + esc(a.name + '. ' + a.blurb + (why ? ' ' + why + '.' : '')) + '">'
    + '<span class="cr-mvic">' + K.iconHtml(MOVE_ICON[a.id] || g[2], 4) + '</span>'
    + '<span class="cr-mvt"><b>' + esc(a.name) + '</b><small>' + esc(a.blurb) + '</small><span class="cr-mvchips">' + chips + '</span></span></button></li>';
}
/* YOUR DEALS: every brand paying you now, what it pays and when it ends. */
function dealsNow(L){ return (L.deals || []).filter(function(x){ return !x.dropped && x.until >= L.year; }); }
var DEAL_WHAT = null;
function dealWhat(id){
  if (!DEAL_WHAT) { DEAL_WHAT = {}; (C.DEALS || []).forEach(function(d){ DEAL_WHAT[d.id] = d.what; }); }
  return DEAL_WHAT[id] || '';
}
function brandMark(id, big){
  var ic = K.ICON16 && K.ICON16.indexOf('b_' + id) >= 0 ? 'b_' + id : 'shoe';
  return '<span class="cr-bmark' + (big ? ' big' : '') + '" aria-hidden="true">' + K.iconHtml(ic, big ? 6 : 4) + '</span>';
}
function dealsHtml(L, empty){
  var D = dealsNow(L), shoe = L.flags && typeof L.flags.shoe === 'string' ? L.flags.shoe : null;
  if (!D.length && !shoe) return empty ? '<p class="k-small cr-dnone">No deals yet. The brands call when your name sells.</p>' : '';
  var rows = D.map(function(x){
    return '<li class="cr-deal" data-deal="' + esc(x.id) + '">' + brandMark(x.id) + '<span class="who"><b>' + esc(x.n) + '</b><small>' + esc(dealWhat(x.id)) + '</small></span>'
      + '<span class="pay"><b>' + esc(money(x.pay)) + '</b><small>a year</small></span>'
      + '<span class="end"><b>' + esc(seasonTag(x.until)) + '</b><small>final season</small></span></li>';
  }).join('');
  if (shoe) rows += '<li class="cr-deal shoe">' + brandMark('shoe') + '<span class="who"><b>' + esc(shoe) + '</b><small>your signature shoe</small></span><span class="pay"><b>Signed</b><small>your name on it</small></span></li>';
  return '<div class="cr-deals"><h3 class="cr-sub">Your deals</h3><ul class="cr-dlist" aria-label="Your deals">' + rows + '</ul></div>';
}
function openOff(){
  var L = store().cur;
  if (!L) return;
  var acts = movesOf(L);
  if (!mvTab || !acts.some(function(a){ return a.group === mvTab; })) {
    var first = MOVE_GROUPS.filter(function(g){ return acts.some(function(a){ return a.group === g[0] && a.ok; }); })[0]
      || MOVE_GROUPS.filter(function(g){ return acts.some(function(a){ return a.group === g[0]; }); })[0];
    mvTab = first ? first[0] : 'brand';
  }
  mvSel = null;
  openSheet('<div class="cr-mvroot"></div>', 'Your moves', 'cr-mvsheet', { flat: true });
  drawMoves();
  /* the tiles exist only now: focus goes to the group on top */
  var sh = $('cr-sheet'), g = sh.querySelector('[data-mgroup][aria-selected="true"]');
  if (g && !sh.contains(document.activeElement)) g.focus({ preventScroll: true });
}
function drawMoves(){
  var L = store().cur, root = $('cr-sheet').querySelector('.cr-mvroot');
  if (!L || !root) return;
  var acts = movesOf(L), sel = mvSel && acts.filter(function(a){ return a.id === mvSel; })[0];
  if (sel) {
    var g = GROUP_BY[sel.group] || GROUP_BY.life, why = moveWhy(L, sel);
    var next = MOVE_CARD[sel.id] ? 'A decision comes next.' : MOVE_LATER[sel.id] ? 'It plays out in the summer.' : 'It happens now.';
    root.innerHTML = '<div class="cr-mvdec" style="--g:' + g[3] + '">'
      + '<div class="cr-mvband">' + K.iconHtml(g[2], 2) + '<span>Your move · ' + esc(g[1]) + '</span></div>'
      + '<div class="cr-mvdbody"><span class="cr-mvic big">' + K.iconHtml(MOVE_ICON[sel.id] || g[2], 6) + '</span>'
      + '<h3 class="k-h1" id="cr-mv-h" tabindex="-1">' + esc(sel.name) + '</h3><p>' + esc(sel.blurb) + '</p>'
      + '<dl class="cr-mvfacts"><div><dt>It costs</dt><dd>' + (sel.cost ? esc(money(sel.cost)) : 'Nothing') + '</dd></div>'
      + '<div><dt>In the bank</dt><dd>' + esc(money(L.cash)) + '</dd></div><div class="wide"><dt>Then</dt><dd>' + next + '</dd></div></dl>'
      + (why ? '<p class="cr-mvwhy" role="note">' + K.iconHtml('lock', 2) + '<span>' + esc(why) + '</span></p>' : '') + '</div></div>'
      + '<div class="cr-btnrow cr-mvgo"><button class="k-btn k-big" type="button" data-oact="' + sel.id + '"' + (sel.ok ? '' : ' disabled') + '>Make the move</button>'
      + '<button class="k-btn k-sec" type="button" id="cr-mv-back">Back</button></div>';
    root.querySelector('[data-oact]').onclick = function(){ doAct(sel.id); };
    $('cr-mv-back').onclick = function(){ mvSel = null; drawMoves(); var t = root.querySelector('[data-mv="' + sel.id + '"]'); if (t) t.focus(); };
    var h = $('cr-mv-h'); if (h) h.focus({ preventScroll: true });
    $('cr-sheet').querySelector('.in').scrollTop = 0;
    return;
  }
  var count = function(g){ return acts.filter(function(a){ return a.group === g && a.ok; }).length; };
  var tabs = MOVE_GROUPS.map(function(g){
    var n = count(g[0]), any = acts.some(function(a){ return a.group === g[0]; }) || (g[0] === 'brand' && dealsHtml(L));
    return '<button type="button" class="k-tab cr-mvtab' + (any ? '' : ' none') + '" role="tab" data-mgroup="' + g[0] + '" style="--g:' + g[3] + '" aria-selected="' + (g[0] === mvTab) + '">'
      + K.iconHtml(g[2], 2) + '<span>' + g[1] + '</span><i>' + n + '</i></button>';
  }).join('');
  var mine = acts.filter(function(a){ return a.group === mvTab; });
  mine.sort(function(a, b){ return (b.ok ? 1 : 0) - (a.ok ? 1 : 0); });
  var g = GROUP_BY[mvTab];
  root.innerHTML = '<div class="cr-mvhead"><h3 class="k-h1">Your moves</h3><p class="cash">Bank <b>' + esc(money(L.cash)) + '</b> · each move once a season</p></div>'
    + '<div class="k-tabs cr-mvtabs" role="tablist" aria-label="Kinds of move">' + tabs + '</div>'
    + '<div class="cr-mvpane" role="tabpanel" style="--g:' + g[3] + '">'
    + (mvTab === 'brand' ? dealsHtml(L, true) : '')
    + (mine.length ? '<ul class="cr-mvlist">' + mine.map(function(a){ return moveTile(L, a); }).join('') + '</ul>'
      : '<p class="k-small cr-dnone">Nothing to do here right now. Moves open with the calendar and your name.</p>')
    + '</div><button class="k-btn k-sec k-block" id="cr-sheet-x" type="button">Close</button>';
  root.querySelectorAll('[data-mgroup]').forEach(function(b){ b.onclick = function(){ mvTab = b.getAttribute('data-mgroup'); drawMoves(); var t = root.querySelector('[data-mgroup="' + mvTab + '"]'); if (t) t.focus(); }; });
  root.querySelectorAll('[data-mv]').forEach(function(b){ b.onclick = function(){ mvSel = b.getAttribute('data-mv'); drawMoves(); }; });
  $('cr-sheet-x').onclick = closeOff;
}
/* A CLUB'S ROSTER, from a card that offers it: who is there, best first,
   with you placed where your overall puts you, and the same answer as the
   card one press away. */
function openRoster(i){
  var L = store().cur, c = L && L.pending && L.pending[0], o = c && c.options[i];
  if (!o || !o.club) return;
  var V = C.clubView(L, o.club);
  if (!V) return;
  var ord = function(n){ var v = n % 100, x = ['th', 'st', 'nd', 'rd']; return n + (x[(v - 20) % 10] || x[v] || x[0]); };
  var rows = V.list.map(function(m){
    return '<li><span class="n">' + esc(m.pos || '') + '</span><span class="who"><b>' + esc(m.n) + '</b><small>' + m.age + (m.pg ? ' · Pot ' + m.pg : '') + (m.yrs != null ? ' · ' + (m.yrs <= 1 ? 'expiring' : m.yrs + ' yrs') : '') + '</small></span>'
      + '<span class="v ovr">' + C.show(m.ovr) + '</span><span class="v pay">' + (m.pay ? money(m.pay) : '-') + '</span></li>';
  });
  var you = '<li class="you"><span class="n">' + esc(L.pos || '') + '</span><span class="who"><b>' + esc(L.name) + ' (you)</b><small>' + L.age + '</small></span><span class="v ovr">' + C.show(V.me) + '</span><span class="v pay">' + (o.hint && /\$[\d.]+M/.test(o.hint) ? o.hint.match(/\$[\d.]+M/)[0] : '-') + '</span></li>';
  rows.splice(Math.min(V.at - 1, rows.length), 0, you);
  var k = skin(V.club);
  openSheet('<h3 class="k-h1 cr-ros-h" style="border-left:6px solid ' + k.primary + '">' + esc(teamName(V.club)) + '</h3>'
    + '<p class="cash">' + esc(V.tier) + (V.coach ? ' · Coach ' + esc(V.coach) : '') + '. You would be their ' + (V.at === 1 ? '<b>best</b> player' : '<b>' + ord(V.at) + '</b> best player') + '.</p>'
    + (o.hint ? '<p class="k-small cr-ros-deal">' + esc(o.hint) + '</p>' : '')
    + '<ol class="cr-rot cr-rot-ros" aria-label="Roster"><li class="cr-rot-h" aria-hidden="true"><span class="n"></span><span class="who">Player</span><span class="v">Ovr</span><span class="v pay">Pay</span></li>' + rows.join('') + '</ol>'
    + '<div class="cr-btnrow" style="margin:14px 0 0"><button class="k-btn" id="cr-ros-go" type="button">' + esc(o.label) + '</button><button class="k-btn k-sec" id="cr-sheet-x" type="button">Back</button></div>', teamName(V.club) + ' roster');
  $('cr-ros-go').onclick = function(){ closeOff(); doChoose(i); };
  $('cr-sheet-x').onclick = closeOff;
}
function closeOff(){
  if (dlg) { var d = dlg; dlg = null; d.close(); return; }
  var sh = $('cr-sheet'); if (sh) sh.hidden = true;
}

// ─── the end ────────────────────────────────────────────────────────────────

/* One line about the road, for the Hall of Fame card and the share. */
function collegeOf(L){
  var col = (L.amHist || []).filter(function(h){ return h.lvl === 'NCAA'; });
  if (!col.length) {
    var pro = (L.amHist || []).filter(function(h){ return h.lvl !== 'HS'; })[0];
    return pro ? (pro.lvl === 'Overseas' ? 'Turned pro overseas out of high school' : 'Went to the G League out of high school') : '';
  }
  var schools = [];
  col.forEach(function(h){ if (schools.indexOf(h.school) < 0) schools.push(h.school); });
  var titles = col.filter(function(h){ return (h.aw || []).indexOf('c_champ') >= 0; }).length;
  var yrs = col.length === 1 ? 'One and done at ' : col.length + ' years at ';
  return yrs + (schools.length > 2 ? schools.slice(0, -1).join(', ') + ' and ' + schools[schools.length - 1] : schools.join(' and ')) + (titles ? '. National champion' : '');
}

/* The league a son starts in, kept small: the slot is half a megabyte for
   everything. The news flags only stop a headline twice and are left. */
function trimLeague(lg){
  var o = {};
  for (var k in lg) if (k !== 'news' && k !== 'rost' && k !== 'rostY' && k !== 'lines' && k !== 'pool' && k !== 'fa' && k !== 'fo') o[k] = lg[k];
  if (o.figs) o.figs = o.figs.filter(function(f){ return !f.gone; });
  if (o.champs) { var ks = Object.keys(o.champs).sort().slice(-40), c = {}; ks.forEach(function(y){ c[y] = o.champs[y]; }); o.champs = c; }
  return JSON.parse(JSON.stringify(o));
}
/* A finished career leaves the slot and goes on the shelf of Hall of Fame
   cards, so the next one can start while this one is still on screen. */
function finish(){
  var st = store(), L = st.cur;
  if (!L) return;
  var f = L.final || C.legacy(L);
  var teams = [];
  L.history.forEach(function(h){ if (h.t && teams.indexOf(h.t) < 0) teams.push(h.t); });
  var me = ident(L);
  var card = { name: me.name, num: me.num, pos: me.pos, verdict: f.verdict, blurb: f.blurb, score: f.score,
    look: me.look, c1: me.c1, c2: me.c2, age: L.age, persona: C.personaOf ? C.personaOf(L) : '',
    from: L.history.length ? L.history[0].y : L.year, to: L.history.length ? L.history[L.history.length - 1].y : L.year,
    teams: teams, totals: f.totals, awards: awardCounts(L), history: L.history, amHist: L.amHist || [], college: collegeOf(L),
    after: f.after || '', jersey: f.jersey || null, rival: f.rival || null, life: f.life || '',
    sons: C.sonsOf ? C.sonsOf(L) : 0,
    /* REPLAY: the one ribbon this life gets and the whole life on a card,
       both the engine's, read now because the life leaves the slot. A man who
       died young keeps the year and his age. */
    ribbon: C.ribbonOf ? C.ribbonOf(L) : null, lc: C.lifeCard ? C.lifeCard(L) : null,
    died: L.flags && L.flags.died ? { y: L.flags.died, age: L.age, born: L.year - L.age } : null,
    nick: f.nick || null, traits: f.traits || null, sig: f.sig || null, badges: f.badges || null, moments: f.moments || null, goals: f.goals || null,
    team: teams[teams.length - 1] || null, at: Date.now(),
    origin: f.origin || null, epilogue: f.epilogue || '',
    ending: f.ending ? { tier: f.ending.tier, tierName: f.ending.tierName, names: f.ending.names || [], secretName: f.ending.secretName || null, routes: f.ending.routes || [] } : null,
    /* Phase E: who this was, whose son, the story, the Vault ids, and the
       league as he left it for a son to start in. */
    id: String(L.seed), parent: L.parent ? L.parent.id : null, gen: L.parent ? (L.parent.gen || 1) + 1 : 1,
    story: C.careerStory ? C.careerStory(L) : null,
    /* The back of the card: the two chapters careerStory writes as sentences
       ("Who you were like", "Your face sold"), kept as the rows they are.
       The same calls and the same filter the chapters use. */
    comps: L.history.length && C.careerComps ? C.careerComps(L) : [],
    brands: (L.deals || []).filter(function(x){ return !x.dropped; }).map(function(x){ return { id: x.id, n: x.n, pay: x.pay, until: x.until }; }),
    ids: f.ending ? { tier: f.ending.tier, outs: f.ending.outcomes || [], secret: f.ending.secret || null,
      routes: C.routesOf ? C.routesOf(L) : [], origin: L.origin || null } : null,
    lg: C.leagueEnd ? trimLeague(C.leagueEnd(L)) : null,
    diff: L.opt && L.opt.diff ? L.opt.diff : null,
    ch: C.challengeOf && C.challengeOf(L) ? { id: L.challenge, met: C.challengeOf(L).met } : null };
  var easy = card.diff === 'easy';
  /* The badges, through the page's one feat writer, so a Career badge is
     kept on the account the way every other mode's is. */
  var BD = window.RTF_BADGES;
  /* AN EASY CAREER IS FOR THE STORY: no badges and no board. It is still
     kept in the Vault, which records what happened rather than ranks it. */
  if (!easy && BD && BD.careerFeats && C.featSummary && P.feats && L.history.length) P.feats(BD.careerFeats(C.featSummary(L)));
  var sum = C.boardSummary && !easy ? C.boardSummary(L) : null;
  st.hof.unshift(card);
  if (st.hof.length > 20) st.hof.length = 20;
  st.arc = (st.arc || []).filter(function(a){ return a.id !== card.id; });
  st.arc.unshift(compact(card));
  if (st.arc.length > ARC_MAX) st.arc.length = ARC_MAX;
  card.found = vaultAdd(st, card);
  /* The finish pays off the Hall tier the ending gave, half on Easy. */
  if (window.RTF_EARN) { try { window.RTF_EARN.finish(L, f.ending && f.ending.tier); } catch (e) {} }
  st.cur = null;
  st.last = card;
  /* the man himself stays behind the card while there is a life left to live */
  st.rest = C.laterOf && C.laterOf(L).can ? L : null;
  view = null;
  save();
  render();
  window.scrollTo(0, 0);
  if (sum) fileCareer(card, sum);
  else if (!easy && L.flags && L.flags.banned && L.history.length) { card.board = { banned: true }; save(); paintPlace(card); }
  ceremony(L, card);
}
/* The career ends on a stage: the Hall of Fame for a Hall of Famer, the
   press room for everybody else. Told, never asked: there is nothing left
   to decide. */
function ceremony(L, card){
  var SC = window.RTF_SCENES;
  /* a man who died young gets no stage and no host: the card is quiet */
  if (!SC || !SC.on() || !L.history.length || (L.flags && L.flags.died)) return;
  try {
    var b = SC.build(L, null, null);
    var hof = card.score >= 55;
    b.ctx.from = card.from; b.ctx.to = card.to; b.ctx.verdict = card.verdict; b.ctx.blurb = card.blurb;
    var beats = hof ? SC.SCENES.hall.map(function(x){
      var o = {}; for (var k in x) o[k] = x[k];
      o.tx = typeof x.tx === 'function' ? x.tx(b.ctx) : x.tx; return o;
    }) : [{ who: 'hollis', room: 'studio', pic: 'me', pose: 'suit', tx: card.verdict + '. ' + card.blurb }];
    SC.play(beats, b.ctx, {});
  } catch (e) {}
}

/* ─── the Career board ──────────────────────────────────────────────────────
   A career that reached the league is filed once, when it ends
   (supabase/130_hoops_careers.sql). The board is optional like everywhere in
   this game: every call fails soft to null and the Hall card never waits for
   it. The row's id is kept ON THE CARD, which rides in the life slot, so it
   is on the account and a guest's careers can be claimed on sign in. */
function BB(){ return P.board ? P.board() : null; }
function signedIn(){ var a = P.auth && P.auth(); return !!(a && a.state && a.state().signedIn); }
function fileCareer(card, sum){
  var B = BB();
  if (!B || !B.submitCareer) return;
  var guest = !signedIn();
  B.submitCareer(sum).then(function(id){
    if (!id) {
      card.board = { off: true, migration: !!B.needsMigration };
      save(); paintPlace(card);
      return;
    }
    card.board = { id: id, guest: guest };
    save(); paintPlace(card);
  });
}
/* Where the career sits, asked fresh every time the card is drawn, because
   the field keeps growing after it was filed. */
function paintPlace(card){
  var el = $('cr-place');
  if (!el || store().last !== card) return;
  var b = card.board;
  if (!b) { el.hidden = true; return; }
  if (b.banned) { el.hidden = false; el.innerHTML = '<span>Banned for life. Not on the Career board.</span>'; return; }
  if (b.off) {
    el.hidden = false;
    el.innerHTML = '<span>' + (b.migration ? 'The Career board is not set up on this site yet.' : 'Career board not reachable right now. This career still counts here.') + '</span>';
    return;
  }
  var B = BB();
  el.hidden = false;
  el.innerHTML = '<span>On the Career board.</span><button class="k-btn k-sec" id="cr-board">See the board</button>';
  wireBoardBtn();
  if (!B || !B.careerPlace) return;
  B.careerPlace(card.score).then(function(pl){
    if (!pl || store().last !== card || !$('cr-place')) return;
    var total = Math.max(pl.total, pl.place);
    el.innerHTML = '<span><b>' + ordinal(pl.place) + '</b> of ' + total.toLocaleString('en-US') + (total === 1 ? ' career' : ' careers')
      + (b.guest && !signedIn() ? '. On the board as Guest. Sign in to put your name on it.' : '.') + '</span>'
      + '<button class="k-btn k-sec" id="cr-board">See the board</button>';
    wireBoardBtn();
  });
}
function wireBoardBtn(){
  var b = $('cr-board');
  if (b) b.onclick = function(){ if (P.openBoard) P.openBoard({ door: 'career' }); };
}
function ordinal(n){
  var s = ['th', 'st', 'nd', 'rd'], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
/* Every career this browser or this account filed, for the board's own
   marking of your rows. */
function boardIds(){
  var st = store(), ids = {};
  (st.hof || []).concat(st.last ? [st.last] : []).forEach(function(c){ if (c && c.board && c.board.id) ids[c.board.id] = 1; });
  return ids;
}
/* A career finished signed out, taken over on the way in. */
function claimGuests(){
  if (!signedIn()) return;
  var B = BB(), st = store(), any = false;
  if (!B || !B.claimCareer) return;
  (st.hof || []).concat(st.last ? [st.last] : []).forEach(function(c){
    if (!c || !c.board || !c.board.id || !c.board.guest) return;
    c.board.guest = false;
    any = true;
    B.claimCareer(c.board.id);
  });
  if (any) save();
}

/* THE RIVAL IN SHORT SENTENCES, and a zero said in words (2026-12-21): the line
   read "2,116 points, 0x All-Star, 0 rings." */
function rivalLine(r){
  return r.name + ': ' + r.pts.toLocaleString('en-US') + ' points. '
    + (r.star ? r.star + 'x All-Star. ' : 'Never an All-Star. ')
    + (r.rings ? r.rings + (r.rings === 1 ? ' ring.' : ' rings.') : 'No rings.');
}
function finalView(card){
  var T = card.totals;
  var gp = Math.max(1, T.gp);
  /* A MAN WHO DIED YOUNG. The same card, quiet: no gold, no rays, no foil, no
     trophy, and it says when. Nothing on it is played for a laugh. */
  var gone = card.died || null;
  var hof = card.score >= 55 && !gone;
  var aw = card.awards && card.awards.length ? '<div class="cr-aw">' + awardTags(card.awards) + '</div>' : '';
  var hist = { history: card.history || [], amHist: card.amHist || [] };
  var B = window.RTF_BALLER;
  return '<div class="cr-top"><div class="cr-topl"><h2 class="k-h1" id="cr-end-h">' + (gone ? 'Gone too soon' : 'Career over') + '</h2><div class="cr-hud"><b>' + (gone ? gone.born + '-' + gone.y : card.from + '-' + card.to) + '</b><span>' + esc(card.name) + '</span></div></div><div class="cr-topbtns">' + ib('cr-vault2', 'vault', 'Vault') + ib('cr-home', 'home', 'Home', { cls: 'cr-home', attr: 'aria-label="Home"' }) + '</div></div>'
    + (card.parent ? '<p class="cr-gen">' + K.iconHtml('tree', 2) + ' Generation ' + (card.gen || 2) + '</p>' : '')
    /* the front of the card and its buttons, then everything behind it: one
       column on a phone, two on a desktop (see THE DESKTOP LAYOUT) */
    + '<div class="cr-hgrid"><div class="cr-hfront">'
    + '<div class="k-panel ' + (hof ? 'k-gold' : 'k-team') + ' cr-final' + (gone ? ' cr-gone' : '') + '"' + (gone ? ' id="cr-gone"' : '') + '><div class="cr-hcard">'
    + '<div class="cr-hset" data-kind="' + (hof ? 'hall' : 'nba') + '" data-c1="' + esc(hof ? '#a8761c' : card.c1 || '') + '" data-c2="' + esc(hof ? '#ffd166' : card.c2 || '') + '" data-seed="' + esc('hall' + card.name) + '">'
    + setArt(hof ? 'hall' : 'nba', hof ? '#a8761c' : card.c1, hof ? '#ffd166' : card.c2, 'hall' + card.name) + '</div>' + (gone ? '' : '<div class="cr-rays" aria-hidden="true"></div>') + '<div class="cr-hin">'
    /* the ribbon is the headline, above the verdict */
    + ribbonHtml(card.ribbon, 'cr-rib')
    + (B && card.look ? face(ident(card), { pose: !gone && card.totals && card.totals.rings ? 'trophy' : 'suit', scale: 3, still: !!gone }) : '')
    + (gone ? '<p class="cr-gone-when" id="cr-gone-when">' + gone.born + '-' + gone.y + ' · Age ' + gone.age + '</p>' : '')
    + '<div class="eye">' + (gone ? 'Remembered as' : hof ? 'The Hall of Fame' : 'The verdict') + '</div><div class="v">' + esc(card.verdict) + '</div>'
    + '<div class="nm" data-ident="' + ident(card).key + '"><span>' + esc(card.name) + ' · ' + esc(ident(card).numText) + ' · ' + card.from + '-' + card.to + '</span></div>'
    /* the verdict's blurb is written for a living man ("Bring a suit"); a man who died gets none */
    + (gone ? '' : '<p>' + esc(card.blurb) + '</p>')
    + (card.nick ? '<p class="cr-col">They called you ' + esc(card.nick) + '.</p>' : '')
    + (card.persona && card.persona !== 'Still writing it' ? '<p class="cr-col">The league knew you as: ' + esc(card.persona) + '.</p>' : '')
    + (card.college ? '<p class="cr-col">' + esc(card.college) + '</p>' : '')
    + (card.jersey ? '<p class="cr-col">Your #' + esc(String(card.num)) + ' hangs in the rafters for the ' + esc(E.TEAM_NAMES[card.jersey] || card.jersey) + '.</p>' : '')
    + totalsHtml(T, '<div><b>' + (T.pts / gp).toFixed(1) + '</b><span>A game</span></div><div><b>' + T.seasons + '</b><span>' + (T.seasons === 1 ? 'Season' : 'Seasons') + '</span></div>')
    + aw + '</div>' + (gone ? '' : '<i class="cr-foil" aria-hidden="true"></i>') + '</div></div>'
    /* GENERATIONS UP FRONT: a man with a son is offered the son first, in
       gold, above everything else there is to press. Pro's, as it was: a free
       player sees the offer and the Pro sheet. */
    + (canFather(card) ? '<div class="k-panel k-tight k-gold cr-heir" id="cr-heir"><div class="k-eyebrow">' + K.iconHtml('tree', 2) + 'The next generation</div>'
      + '<p>' + (gone ? 'He left a son.' : 'You have a son.') + ' He starts in the league ' + (gone ? 'his father' : 'you') + ' left, with ' + T.pts.toLocaleString('en-US') + ' points to chase.</p>'
      + '<button class="k-btn k-block k-big cr-sonbtn" id="cr-son" type="button">' + K.iconHtml('tree', 2) + ' Play on as your son' + (proOpen() ? '' : ' <span class="k-tag k-gold cr-pro">Pro</span>') + '</button></div>' : '')
    + '<div class="cr-btnrow"><button class="k-btn' + (canFather(card) ? ' k-sec' : '') + '" id="cr-share">' + (card.lc ? 'Share your life' : 'Share it') + '</button><button class="k-btn k-sec" id="cr-again">New career</button></div>'
    + laterOffer(card)
    + '</div><div class="cr-hback">'
    + (card.after || card.rival || card.life || card.ending ? '<div class="k-panel cr-sec cr-epi">'
      + (card.ending && card.ending.secretName ? '<p class="cr-secret"><span class="k">A secret ending</span>' + esc(card.ending.secretName) + '</p>' : '')
      + (card.ending ? '<p><span class="k">The Hall</span>' + esc(card.ending.tierName) + '</p>' : '')
      + (card.ending && card.ending.names.length ? '<p><span class="k">Remembered as</span>' + esc(card.ending.names.join(' · ')) + '</p>' : '')
      + (card.origin || (card.ending && card.ending.routes.length) ? '<p><span class="k">The road</span>' + esc([card.origin].concat(card.ending ? card.ending.routes : []).filter(Boolean).join(' · ')) + '</p>' : '')
      + (card.epilogue ? '<p><span class="k">Years later</span>' + esc(card.epilogue) + '</p>'
        : card.after ? '<p><span class="k">' + (gone ? 'Opening night' : 'After basketball') + '</span>' + esc(card.after) + '</p>' : '')
      + (card.rival ? '<p><span class="k">Your rival</span>' + esc(rivalLine(card.rival))
        + (card.totals.pts > card.rival.pts ? ' You had the better career.' : ' He had the better career.') + '</p>' : '')
      + (card.life ? '<p><span class="k">Off the floor</span>' + esc(card.life) + '.</p>' : '')
      + (card.traits && (card.traits.length || card.sig) ? '<p><span class="k">Known for</span>' + esc(card.traits.concat(card.sig ? [card.sig] : []).join(' · ')) + '.</p>' : '')
      + (card.moments && card.moments.length ? '<p><span class="k">Moments</span></p><ul class="cr-list">' + card.moments.map(function(m){ return '<li><span class="yr">' + m.y + '</span>' + esc(m.t) + '</li>'; }).join('') + '</ul>' : '')
      + '</div>' : '')
    /* the life card, under what the Hall said: the thing that is shared */
    /* ONE SHARE (2026-12-21): "Share this card" under it sent the same picture and
       the same words as Share your life at the top, so it is gone */
    + (card.lc ? '<div class="k-panel cr-sec cr-lcbox"><h3 class="k-eyebrow">' + K.iconHtml('share', 2) + 'Your life card</h3>' + lifeCardHtml(card.lc, 'cr-lc') + '</div>' : '')
    + '<div class="k-panel k-tight cr-place" id="cr-place" hidden></div>'
    + (card.ch && C.CHALLENGES && C.CHALLENGES[card.ch.id] ? '<div class="k-panel k-tight ' + (card.ch.met ? 'k-gold' : '') + ' cr-chres"><div class="k-eyebrow">' + K.iconHtml(card.ch.met ? 'check' : 'lock', 2) + 'Challenge · ' + esc(C.CHALLENGES[card.ch.id].name) + '</div><p>' + (card.ch.met ? 'Met. It is in the Vault.' : 'Not met. ' + esc(C.CHALLENGES[card.ch.id].blurb)) + '</p></div>' : '')
    + (card.diff === 'easy' ? '<p class="k-small cr-easy">Played on Easy. Not on the Career board and no badges.</p>' : '')
    + foundHtml(card)
    + cardBack(card)
    + storyHtml(card.story, card)
    + '<details class="k-panel cr-sec k-fold"><summary class="k-eyebrow">' + K.iconHtml('up', 2) + 'Season by season<span class="k-foldn">' + T.seasons + '</span></summary>' + seasonsTable(hist) + '</details>'
    + '</div></div>';
}
function shareText(card){
  var T = card.totals;
  var bits = [card.name + ': ' + card.verdict + '.', T.pts.toLocaleString() + ' points over ' + T.seasons + ' seasons.'];
  if (T.rings) bits.push(T.rings + (T.rings === 1 ? ' ring.' : ' rings.'));
  if (T.mvp) bits.push(T.mvp + 'x MVP.');
  if (T.star) bits.push(T.star + 'x All-Star.');
  if (card.college) bits.push(card.college + '.');
  return 'Run The Floor · Career\n' + bits.join(' ') + '\nLive your own NBA life: ' + P.SHARE_URL;
}
/* THE SHARE CARD (Phase E): the Hall card as a trading card, 540 by 756, in
   the kit's colours with the player drawn at a whole-number scale. Only what
   the card already says is on it. */
function drawCard(card){
  var B = window.RTF_BALLER, T = card.totals || {};
  var W = 540, H = 756, cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  var x = cv.getContext('2d');
  var hof = card.ending ? HOF_IN[card.ending.tier] : card.score >= 55;
  var edge = hof ? '#ffd166' : (card.c2 || '#c9ccd6');
  x.fillStyle = '#0a0d18'; x.fillRect(0, 0, W, H);
  x.fillStyle = edge; x.fillRect(12, 12, W - 24, H - 24);
  x.fillStyle = '#111629'; x.fillRect(20, 20, W - 40, H - 40);
  var g = x.createLinearGradient(0, 20, 0, 420);
  g.addColorStop(0, card.c1 || '#2b3242'); g.addColorStop(1, '#111629');
  x.fillStyle = g; x.fillRect(20, 20, W - 40, 400);
  x.fillStyle = 'rgba(5,7,13,.35)';
  for (var i = 0; i < 30; i++) x.fillRect(20, 20 + i * 14, W - 40, 6);
  x.textAlign = 'center';
  x.fillStyle = '#ffd166'; x.font = '14px "Press Start 2P", monospace';
  x.fillText('RUN THE FLOOR · CAREER', W / 2, 54);
  if (B && card.look) {
    var cid = ident(card), fig = B.canvas(cid.look, { c1: cid.c1, c2: cid.c2, num: cid.num, age: cid.age, pose: T.rings ? 'trophy' : 'suit', scale: 5 });
    x.imageSmoothingEnabled = false;
    x.drawImage(fig, (W - fig.width) / 2, 82);
  }
  /* THE WEIGHT IS ITS OWN ARGUMENT (2026-12-21). Lines in Archivo passed
     '600 17px "Archivo", ...' as the face, so the font was built as
     "17px 600 17px ..." which a canvas refuses, and the line kept the 40px
     Anton set before it: the ribbon's line ran off both edges of every shared
     life card. */
  var fit = function(t, max, size, face, wt){ var n = size; do { x.font = (wt ? wt + ' ' : '') + n + 'px ' + face; n -= 1; } while (x.measureText(t).width > max && n > 9); };
  x.fillStyle = '#eef2f9';
  fit(String(card.name).toUpperCase(), W - 80, 52, '"Anton", Impact, sans-serif');
  x.fillText(String(card.name).toUpperCase(), W / 2, 466);
  x.fillStyle = '#b8c3e6'; x.font = '600 18px "Archivo", system-ui, sans-serif';
  x.fillText(ident(card).numText + ' · ' + card.pos + ' · ' + card.from + '-' + card.to + (card.gen > 1 ? ' · Generation ' + card.gen : ''), W / 2, 496);
  x.fillStyle = hof ? '#ffd166' : '#ff7a1a';
  fit(String(card.verdict).toUpperCase(), W - 80, 34, '"Anton", Impact, sans-serif');
  x.fillText(String(card.verdict).toUpperCase(), W / 2, 540);
  var cells = [[(T.pts || 0).toLocaleString('en-US'), 'Points'], [String(T.rings || 0), 'Rings'], [String(T.star || 0), 'All-Star'], [String(T.mvp || 0), 'MVP']];
  var cw = (W - 80) / 4;
  cells.forEach(function(c, k){
    var cx = 40 + cw * k;
    x.fillStyle = '#18203a'; x.fillRect(cx + 4, 566, cw - 8, 86);
    x.fillStyle = '#eef2f9'; x.font = '18px "Press Start 2P", monospace';
    fit(c[0], cw - 20, 18, '"Press Start 2P", monospace');
    x.fillText(c[0], cx + cw / 2, 608);
    x.fillStyle = '#8fa0d6'; x.font = '800 13px "Archivo", system-ui, sans-serif';
    x.fillText(c[1].toUpperCase(), cx + cw / 2, 636);
  });
  var foot = card.ending ? card.ending.tierName + (card.ending.secretName ? ' · ' + card.ending.secretName : '') : '';
  if (foot) { x.fillStyle = '#b8c3e6'; fit(foot, W - 80, 18, '"Archivo", system-ui, sans-serif', 600); x.fillText(foot, W / 2, 684); }
  x.fillStyle = '#8fa0d6'; x.font = '12px "Press Start 2P", monospace';
  x.fillText(String(P.SHARE_URL || 'runthe.gg/hoops').replace(/^https?:\/\//, '').replace(/\/$/, ''), W / 2, 718);
  return cv;
}
function shareCard(card){
  var text = shareText(card);
  var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  ready.then(function(){
    var cv = null;
    try { cv = drawCard(card); } catch (e) { if (window.console) console.error('career card failed to draw', e); }
    if (!cv || !cv.toBlob || !P.shareImage) { P.shareText(text); return; }
    cv.toBlob(function(blob){ P.shareImage(text, blob); }, 'image/png');
  });
}
function wireFinal(card){
  $('cr-home').onclick = goHome;
  var sb = $('cr-son'); if (sb) sb.onclick = function(){ startSon(card); };
  $('cr-vault2').onclick = openVault;
  $('cr-again').onclick = function(){ store().last = null; store().rest = null; save(); form = null; K.wipe(); render(); window.scrollTo(0, 0); };
  $('cr-share').onclick = function(){ if (card.lc) shareLife(card); else shareCard(card); };
  var lt = $('cr-later'); if (lt) lt.onclick = function(){ openLater(card); };
  paintPlace(card);
  fitHall();
}
/* THE HALL CARD'S SET, drawn at the card's own shape: one cell 4px (3 on a
   narrow phone), so it is never stretched or cropped to a strip in the
   middle, with the floor line where his feet are. Refit when the card
   changes size (a font landing, a window turned), the way fitPix refits a
   scene. */
/* A HELD COLUMN NEVER HIDES ITS OWN FOOT. On a desktop the left column of
   the life view, the builder and the Hall card is sticky. One taller than
   the window would stick by its top and keep its foot (the meters, Share
   and New career) off the screen until the right column ran out, so its top
   is set to where its foot meets the bottom of the window instead: it
   scrolls until all of it has been seen, then holds. */
var STICK_TOP = 64, STICK_APP = 108;
function stickFit(){
  var root = $('s-car');
  if (!root) return;
  var list = root.querySelectorAll('.cr-grid > .cr-side,.cr-hgrid > .cr-hfront,.cr-bgrid > .cr-preview');
  for (var i = 0; i < list.length; i++) {
    var el = list[i];
    if (!wideNow()) { el.style.removeProperty('top'); continue; }
    var h = el.getBoundingClientRect().height;
    el.style.top = Math.min(root.classList.contains('cr-app') ? STICK_APP : STICK_TOP, Math.floor(window.innerHeight - h - 12)) + 'px';
  }
}
window.addEventListener('resize', function(){ if (onScreen()) stickFit(); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ if (onScreen()) stickFit(); });
var hallRO = null;
function fitHall(){
  var card = document.querySelector('#s-car .cr-hcard'), set = card && card.querySelector('.cr-hset');
  if (!set || !K.room) return;
  var r = card.getBoundingClientRect();
  if (!(r.width > 0 && r.height > 0)) return;
  var px = r.width < 360 ? 3 : 4, w = Math.ceil(r.width / px), h = Math.ceil(r.height / px / 8) * 8;
  var fig = card.querySelector('.cr-hin .rtf-baller'), feet = fig ? fig.getBoundingClientRect().bottom - r.top - 4 : r.height * 0.4;
  var at = Math.max(0.12, Math.min(0.6, Math.round(feet / px) / h));
  var key = [w, h, at.toFixed(3)].join('|');
  card.style.setProperty('--cr-feet', Math.round(feet) + 'px');
  if (set.getAttribute('data-fit') !== key) {
    set.setAttribute('data-fit', key);
    set.style.setProperty('--cr-setw', w * px + 'px'); set.style.setProperty('--cr-seth', h * px + 'px');
    set.innerHTML = K.img(K.room(set.getAttribute('data-kind') || 'nba', w, h, { c1: set.getAttribute('data-c1') || undefined, c2: set.getAttribute('data-c2') || undefined, spotAt: 0.3, floorAt: at, seed: set.getAttribute('data-seed') }), px);
  }
  if (window.ResizeObserver && (!hallRO || hallRO.el !== card)) {
    if (!hallRO) hallRO = new ResizeObserver(function(){ requestAnimationFrame(fitHall); });
    hallRO.disconnect(); hallRO.observe(card); hallRO.el = card;
  }
  stickFit();
}


/* ─── REPLAY: THE RIBBON AND THE LIFE CARD (career/ribbons.js, phase 7) ───
   Every finished life gets ONE ribbon (C.ribbonOf) and fits on one card
   (C.lifeCard). finish() reads both off the life as it leaves the slot and
   keeps them on the Hall card, so the end screen, the Vault and the share all
   say what the engine said. The ribbon is the headline of the end screen,
   above the verdict. The life card is the thing that is shared: its `text`,
   and where the browser can share a picture, the card drawn at 540 by 756.
   EVERY FIGURE ON IT IS C.lifeCard's: the six tiles are `stats`, the lines
   are `facts`. A career finished before ribbons has neither, and its end
   screen and its share are the ones it had. */
function ribbonHtml(rb, id){
  if (!rb) return '';
  return '<div class="cr-rib"' + (id ? ' id="' + id + '"' : '') + ' data-rib="' + esc(rb.id) + '"><span class="cr-rib-k">' + K.iconHtml('medal', 2) + 'Your ribbon</span>'
    + '<b class="cr-rib-n">' + esc(rb.name) + '</b><span class="cr-rib-l">' + esc(rb.line) + '</span></div>';
}
function lifeYears(lc){ return lc.from ? (lc.from === lc.to ? String(lc.from) : lc.from + '-' + lc.to) : ''; }
function lifeCardHtml(lc, id){
  if (!lc) return '';
  var sub = ['#' + lc.num, lc.pos, lifeYears(lc), lc.last ? (E.TEAM_NAMES && E.TEAM_NAMES[lc.last]) || lc.last : ''].filter(Boolean).join(' · ');
  return '<section class="cr-lc" id="' + id + '" aria-label="The life card">'
    + '<div class="cr-lc-top"><span>Run The Floor</span><span>A life</span></div>'
    + '<div class="cr-lc-rib" data-rib="' + esc(lc.ribbon.id) + '"><b>' + esc(lc.ribbon.name) + '</b><span>' + esc(lc.ribbon.line) + '</span></div>'
    + '<h3 class="cr-lc-n">' + esc(lc.name) + '</h3><p class="cr-lc-sub">' + esc(sub) + '</p>'
    + '<p class="cr-lc-v">' + esc(lc.verdict) + '</p>'
    + (lc.stats.length ? '<div class="cr-lc-stats">' + lc.stats.map(function(x){ return '<div><b>' + esc(x.v) + '</b><span>' + esc(x.k) + '</span></div>'; }).join('') + '</div>' : '')
    + (lc.facts.length ? '<ul class="cr-lc-facts">' + lc.facts.map(function(t){ return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '')
    + '</section>';
}
function lifeShareText(lc){ return lc.text + '\nLive your own NBA life: ' + P.SHARE_URL; }
/* The life card as a picture: the same card, in the kit's colours. */
function drawLife(card){
  var lc = card.lc, B = window.RTF_BALLER;
  var W = 540, H = 756, cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  var x = cv.getContext('2d');
  var gone = !!card.died;
  var edge = gone ? '#8f9bb8' : '#ffd166';
  x.fillStyle = '#0a0d18'; x.fillRect(0, 0, W, H);
  x.fillStyle = edge; x.fillRect(12, 12, W - 24, H - 24);
  x.fillStyle = '#111629'; x.fillRect(20, 20, W - 40, H - 40);
  var g = x.createLinearGradient(0, 20, 0, 300);
  g.addColorStop(0, gone ? '#2b3242' : card.c1 || '#2b3242'); g.addColorStop(1, '#111629');
  x.fillStyle = g; x.fillRect(20, 20, W - 40, 280);
  x.textAlign = 'center';
  x.fillStyle = edge; x.font = '14px "Press Start 2P", monospace';
  x.fillText('RUN THE FLOOR · A LIFE', W / 2, 54);
  if (B && card.look) {
    var lid = ident(card), fig = B.canvas(lid.look, { c1: lid.c1, c2: lid.c2, num: lid.num, age: lid.age, pose: 'suit', scale: 3 });
    x.imageSmoothingEnabled = false;
    x.drawImage(fig, (W - fig.width) / 2, 70);
  }
  /* THE WEIGHT IS ITS OWN ARGUMENT (2026-12-21). Lines in Archivo passed
     '600 17px "Archivo", ...' as the face, so the font was built as
     "17px 600 17px ..." which a canvas refuses, and the line kept the 40px
     Anton set before it: the ribbon's line ran off both edges of every shared
     life card. */
  var fit = function(t, max, size, face, wt){ var n = size; do { x.font = (wt ? wt + ' ' : '') + n + 'px ' + face; n -= 1; } while (x.measureText(t).width > max && n > 9); };
  /* the ribbon: a band with notched ends */
  var ry = 276, rh = 62;
  x.fillStyle = gone ? '#3a4366' : '#b3261e';
  x.beginPath(); x.moveTo(28, ry); x.lineTo(W - 28, ry); x.lineTo(W - 46, ry + rh / 2); x.lineTo(W - 28, ry + rh); x.lineTo(28, ry + rh); x.lineTo(46, ry + rh / 2); x.closePath(); x.fill();
  x.fillStyle = '#fff';
  fit(String(lc.ribbon.name).toUpperCase(), W - 140, 40, '"Anton", Impact, sans-serif');
  x.fillText(String(lc.ribbon.name).toUpperCase(), W / 2, ry + 45);
  x.fillStyle = '#d9dcef'; fit(lc.ribbon.line, W - 80, 17, '"Archivo", system-ui, sans-serif', 600); x.fillText(lc.ribbon.line, W / 2, ry + rh + 26);
  x.fillStyle = '#eef2f9';
  fit(String(lc.name).toUpperCase(), W - 80, 42, '"Anton", Impact, sans-serif');
  x.fillText(String(lc.name).toUpperCase(), W / 2, 416);
  x.fillStyle = '#b8c3e6'; x.font = '600 16px "Archivo", system-ui, sans-serif';
  x.fillText([ident(card).numText, lc.pos, lifeYears(lc), lc.verdict].filter(Boolean).join(' · '), W / 2, 442);
  var y = 462;
  if (lc.stats.length) {
    var cw = (W - 80) / 3;
    lc.stats.forEach(function(c, k){
      var cx = 40 + cw * (k % 3), cy = y + Math.floor(k / 3) * 62;
      x.fillStyle = '#18203a'; x.fillRect(cx + 4, cy, cw - 8, 56);
      x.fillStyle = '#eef2f9'; fit(c.v, cw - 24, 16, '"Press Start 2P", monospace');
      x.fillText(c.v, cx + cw / 2, cy + 28);
      x.fillStyle = '#8fa0d6'; x.font = '800 11px "Archivo", system-ui, sans-serif';
      x.fillText(String(c.k).toUpperCase(), cx + cw / 2, cy + 46);
    });
    y += 62 * Math.ceil(lc.stats.length / 3);
  }
  y += 22;
  x.fillStyle = '#eef2f9';
  lc.facts.forEach(function(t){ fit(t, W - 90, 16, '"Archivo", system-ui, sans-serif', 600); x.fillText(t, W / 2, y); y += 23; });
  x.fillStyle = '#8fa0d6'; x.font = '12px "Press Start 2P", monospace';
  x.fillText(String(P.SHARE_URL || 'runthe.gg/hoops').replace(/^https?:\/\//, '').replace(/\/$/, ''), W / 2, 726);
  return cv;
}
function shareLife(card){
  var text = lifeShareText(card.lc);
  var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  ready.then(function(){
    var cv = null;
    try { cv = drawLife(card); } catch (e) { if (window.console) console.error('life card failed to draw', e); }
    if (!cv || !cv.toBlob || !P.shareImage) { P.shareText(text); return; }
    cv.toBlob(function(blob){ P.shareImage(text, blob); }, 'image/png');
  });
}
/* The Hall card on the shelf is a copy once the slot has been reloaded: what
   the end screen changes on a card (a new ribbon after the rest of a life)
   is written to both, and to the Vault. */
function syncCard(card){
  var st = store(), id = cardId(card);
  (st.hof || []).forEach(function(c){ if (c !== card && cardId(c) === id) { c.ribbon = card.ribbon; c.lc = card.lc; c.later = card.later; } });
  (st.arc || []).forEach(function(a){ if (a.id === id) a.rib = card.ribbon ? card.ribbon.id : null; });
  var fresh = vaultAdd(st, card);
  if (fresh.length) card.found = (card.found || []).concat(fresh);
}
/* THE RIBBON SHELF: all of them, the ones this account has ended a life with
   lit, the rest named and dark. A found ribbon is a Vault key (b:id), kept
   the way an ending is. */
function ribbonShelf(st){
  var keys = C.RIBBON_KEYS || [];
  if (!keys.length) return '';
  var have = keys.filter(function(k){ return st.vault['b:' + k]; });
  var ids = have.concat(keys.filter(function(k){ return !st.vault['b:' + k]; }));
  return '<section class="cr-ribshelf" id="cr-ribshelf" aria-label="Ribbons"><div class="cr-ribhead"><h3 class="cr-shn">Ribbons</h3><b class="cr-shc" id="cr-rib-n">' + have.length + ' of ' + keys.length + '</b>'
    + '<span class="cr-vbar cr-shbar" aria-hidden="true"><i style="width:' + Math.round(100 * have.length / keys.length) + '%"></i></span></div>'
    + '<p class="k-small cr-ribsay">Every life ends with one. Live a different life to find another.</p>'
    + '<ul class="cr-vgrid cr-ribgrid">' + ids.map(function(k){
      var got = !!st.vault['b:' + k], r = C.RIBBONS[k];
      return '<li class="' + (got ? 'got' : 'no') + '" data-rib="' + k + '">' + K.iconHtml(got ? 'medal' : 'lock', 2) + '<span class="n">' + esc(r.n) + '</span>'
        + (got ? '<small>' + esc(r.line) + '</small>' : '<span class="sr-only"> (not found yet)</span>') + '</li>';
    }).join('') + '</ul></section>';
}

/* ─── LIFE AFTER BASKETBALL (career/later.js, the BitLife plan, phase 6) ──
   The career ended as it always did and its Hall card is untouched. Behind
   the card the retired man is kept (the slot's `rest`), and "Live the rest of
   his life" opens the years after: C.laterStart once, then C.laterAge, four
   years a press. On the screen: his age, what he is called now and what it
   pays, cash, net worth and health (all C.laterOf's), the press's beats as a
   short feed, and whatever card the years dealt, answered as a card. When it
   ends there is one last page: the engine's last line, the ribbon the whole
   life earned (read again, because money and family move after the whistle)
   and the life card.

   WHERE IT LIVES: its own view behind the end screen, with no tabs. Moves,
   Team and the season mean nothing to a retired man, and the Hall card is
   the door back. Starting it is Pro's (the gate the high school start uses);
   a life already started is never taken away. */
function restOf(card){ var R = store().rest; return R && card && String(R.seed) === cardId(card) ? R : null; }
function laterOffer(card){
  var R = restOf(card), LT = R && C.laterOf ? C.laterOf(R) : null;
  if (card.later) {
    return '<div class="k-panel k-tight cr-ltoffer" id="cr-ltbox"><div class="k-eyebrow">' + K.iconHtml('home', 2) + 'The rest of his life</div>'
      + '<p id="cr-lt-said">' + esc(card.later.line) + '</p><button class="k-btn k-sec k-block" id="cr-later" type="button">Read the last page</button></div>';
  }
  if (!LT || (!LT.can && !LT.on)) return '';
  if (LT.on) {
    return '<div class="k-panel k-tight cr-ltoffer" id="cr-ltbox"><div class="k-eyebrow">' + K.iconHtml('home', 2) + 'After basketball</div>'
      + '<p>Age ' + LT.age + '. ' + esc(LT.title) + '.</p><button class="k-btn k-block" id="cr-later" type="button">Go on with his life</button></div>';
  }
  return '<div class="k-panel k-tight cr-ltoffer" id="cr-ltbox"><div class="k-eyebrow">' + K.iconHtml('home', 2) + 'After basketball</div>'
    + '<p>The playing is over. He is ' + R.age + '. There is a lot of life left.</p>'
    + '<button class="k-btn k-block" id="cr-later" type="button">Live the rest of his life' + (proOpen() ? '' : ' <span class="k-tag k-gold cr-pro">Pro</span>') + '</button></div>';
}
function openLater(card){
  var R = restOf(card);
  if (card.later) { view = 'later'; render(); window.scrollTo(0, 0); return; }
  if (!R || !C.laterOf) return;
  var LT = C.laterOf(R);
  if (!LT.on) {
    if (!LT.can) return;
    /* starting it is Pro's, the gate and the sheet the high school start uses */
    if (!proOpen()) { askPro('career'); return; }
    if (!C.laterStart(R)) return;
    save();
  }
  stage = { beats: [], result: null, draft: null };
  view = 'later';
  ltSub = null;
  K.wipe();
  render();
  window.scrollTo(0, 0);
}
/* A card dealt outside the career shell: on the page, not in the tray. */
function pageCardHtml(c){
  return '<div class="k-panel cr-pgcard" id="cr-pgcard" role="group" aria-labelledby="cr-card-h"><div class="cr-band">' + K.iconHtml(sceneIcon(c.scene || ''), 2) + '<span class="cr-scene">' + esc(c.scene || 'Your call') + '</span>'
    + (c.eyebrow ? '<span class="cr-when">' + esc(String(c.eyebrow).split(' · ')[0]) + '</span>' : '') + '</div>'
    + '<div class="cr-cbody"><h3 class="k-h1" id="cr-card-h" tabindex="-1">' + esc(c.title) + '</h3>' + (c.text ? '<p>' + esc(c.text) + '</p>' : '')
    + '<ol class="k-opts">' + c.options.map(function(o, i){
      return '<li><button type="button" class="k-opt cr-choice" data-i="' + i + '"><span class="k-key" aria-hidden="true">' + (i + 1) + '</span><span><span class="cr-ol">' + esc(o.label) + '</span>' + (o.hint ? '<small>' + esc(o.hint) + '</small>' : '') + '</span></button></li>';
    }).join('') + '</ol></div></div>';
}
function laterTop(card, title){
  return '<div class="cr-top"><div class="cr-topl"><h2 class="k-h1">' + title + '</h2><div class="cr-hud"><b>' + esc(card.name) + '</b><span>' + card.from + '-' + card.to + '</span></div></div><div class="cr-topbtns">'
    + ib('cr-lt-back', 'back', 'His card', { cls: 'cr-back' }) + ib('cr-home', 'home', 'Home', { attr: 'aria-label="Home"' }) + '</div></div>';
}
function laterView(card){
  if (card.later) return laterEndHtml(card);
  var R = restOf(card), LT = R && C.laterOf(R);
  if (!LT || !LT.on) return finalView(card);
  var c = R.pending[0] || null;
  /* HIS PEOPLE: the career's People screen and person sheet, on the people
     C.peopleOpen lists now (family, friends, a partner, old rivals). A card
     that waits comes first, as on Now. The badge is C.bondsLeft, as on Now. */
  var open = c || !C.peopleOpen ? [] : C.peopleOpen(R);
  if (ltSub === 'people' && !c) {
    return laterTop(card, 'After basketball')
      + '<section class="k-panel cr-sec cr-ltpp" id="cr-ltpp" aria-label="People"><div class="cr-ltpp-h"><h3 class="k-eyebrow">' + K.iconHtml('people', 2) + 'People</h3>'
      + '<button class="k-btn k-sec cr-ltpp-x" id="cr-ltpp-x" type="button">' + K.iconHtml('back', 2) + '<span>His life</span></button></div>'
      + peopleHtml(R, true) + '</section>';
  }
  ltSub = null;
  var pl = open.length ? C.bondsLeft(R) : 0;
  var ppl = open.length ? '<div class="cr-acts cr-life cr-lt-acts"><button class="k-btn k-sec cr-lfbtn" id="cr-lt-people" type="button">' + K.iconHtml('people', 2) + '<span>People</span>'
    + (pl ? '<i aria-label="' + pl + ' left ' + bondThis(R) + '">' + pl + '</i>' : '') + '</button></div>' : '';
  var feed = stage.beats && stage.beats.length ? '<ul class="k-panel k-tight cr-beats cr-lt-feed k-in" id="cr-lt-feed">' + stage.beats.map(beatLi).join('') + '</ul>' : '';
  return laterTop(card, 'After basketball')
    + '<div class="cr-ltgrid"><section class="k-panel cr-lt" id="cr-lt" aria-label="His life now">'
    + '<div class="cr-lt-head"><div class="cr-yr-age cr-lt-age"><small>Age</small><b id="cr-lt-age">' + LT.age + '</b></div>'
    + '<div class="cr-lt-job"><span class="k-eyebrow">' + (LT.years ? LT.years + (LT.years === 1 ? ' year' : ' years') + ' after the game' : 'The first year after the game') + '</span>'
    + '<h3 class="k-h1" id="cr-lt-title">' + esc(LT.title) + '</h3><p><b id="cr-lt-pay">' + esc(money(LT.pay)) + '</b> a year</p>'
    /* his family now, in the engine's line */
    + (LT.life ? '<p class="cr-lt-life" id="cr-lt-life">' + esc(LT.life) + '.</p>' : '') + '</div></div>'
    + '<div class="cr-leg cr-lt-figs"><div><b id="cr-lt-cash">' + esc(money(LT.cash)) + '</b><span>Cash</span></div>'
    + '<div><b id="cr-lt-worth">' + esc(money(LT.worth)) + '</b><span>Net worth</span></div>'
    + '<div class="' + (LT.health < 40 ? 'down' : '') + '"><b id="cr-lt-health">' + LT.health + '</b><span>Health</span></div></div>'
    + '<div class="cr-lt-hp cr-m-health" role="img" aria-label="Health ' + LT.health + ' of 100">' + K.iconHtml('heart', 2) + '<span class="k-pips">' + K.pips(LT.health) + '</span></div>'
    + '</section><div class="cr-lt-main">'
    + (stage.result ? '<div class="k-panel k-receipt cr-result cr-lt-res k-in" aria-live="polite"><div class="cr-you">You: ' + esc(stage.result.label || '') + '</div><p class="k-what">' + esc(stage.result.text || '') + '</p></div>' : '')
    + feed
    + (c ? pageCardHtml(c) : ppl + '<div class="cr-lt-dock"><button class="k-btn k-block k-big cr-age" id="cr-lt-go" type="button"><span class="cr-age-w">' + K.iconHtml('up', 2) + 'Age up</span>'
      + '<small class="cr-age-n" id="cr-lt-next">' + esc(LT.next || C.LATER_STEP + ' years go by') + '</small></button></div>')
    + '</div></div>';
}
/* THE LAST PAGE: the line, the ribbon, the life card. */
function laterEndHtml(card){
  return laterTop(card, 'The end')
    + '<div class="cr-ltend" id="cr-lt-end"><p class="cr-lt-eye">The last page' + (card.later.died ? ' · Age ' + card.later.died : '') + '</p>'
    + '<p class="cr-lt-line" id="cr-lt-line">' + esc(card.later.line) + '</p>'
    + ribbonHtml(card.ribbon, 'cr-lt-rib') + lifeCardHtml(card.lc, 'cr-lt-lc')
    + '<div class="cr-btnrow"><button class="k-btn" id="cr-lt-share" type="button">Share his life</button><button class="k-btn k-sec" id="cr-lt-card" type="button">Back to his card</button></div></div>';
}
var ltSub = null;
function laterPeople(on){
  ltSub = on ? 'people' : null;
  if (stage.at === 'people') stage = { beats: [], result: null, draft: null };
  render();
  window.scrollTo(0, 0);
  var f = $(on ? 'cr-ltpp-x' : 'cr-lt-people'); if (f) f.focus({ preventScroll: true });
}
function laterBack(){ view = null; ltSub = null; stage = { beats: [], result: null, draft: null }; render(); window.scrollTo(0, 0); }
function wireLater(card){
  $('cr-home').onclick = goHome;
  $('cr-lt-back').onclick = laterBack;
  var bc = $('cr-lt-card'); if (bc) bc.onclick = laterBack;
  var sh = $('cr-lt-share'); if (sh) sh.onclick = function(){ shareLife(card); };
  var go = $('cr-lt-go'); if (go) go.onclick = function(){ doLater(card); };
  $('s-car').querySelectorAll('#cr-pgcard .cr-choice').forEach(function(b){ b.onclick = function(){ doLaterChoose(card, +b.getAttribute('data-i')); }; });
  var pp = $('cr-lt-people'); if (pp) pp.onclick = function(){ laterPeople(true); };
  var px = $('cr-ltpp-x'); if (px) px.onclick = function(){ laterPeople(false); };
  $('s-car').querySelectorAll('#cr-ltpp [data-person]').forEach(function(b){ b.onclick = function(){ openPerson(b.getAttribute('data-person')); }; });
}
function laterArm(){
  var els = $('s-car').querySelectorAll('.cr-choice, #cr-lt-go');
  els.forEach(function(b){ b.disabled = true; b.classList.add('cr-arming'); });
  setTimeout(function(){ els.forEach(function(b){ b.disabled = false; b.classList.remove('cr-arming'); }); }, ARM_MS);
}
function doLater(card){
  var R = restOf(card);
  if (!R) return;
  var res = C.laterAge(R);
  if (!res) return;
  stage = { beats: res.beats || [], result: null, draft: null };
  if (res.over) return laterDone(card, R);
  save();
  render();
  window.scrollTo(0, 0);
  laterArm();
}
function doLaterChoose(card, i){
  var R = restOf(card);
  if (!R || !R.pending.length) return;
  var res = C.choose(R, i);
  if (!res) return;
  stage = { beats: [], result: res, draft: null };
  save();
  render();
  window.scrollTo(0, 0);
  laterArm();
}
/* It ended. The line is the engine's; the ribbon and the life card are read
   again off the whole life; the man leaves the slot. */
function laterDone(card, R){
  var LT = C.laterOf(R), st = store();
  card.later = { line: LT.line, died: LT.died, best: LT.best, years: LT.years, feed: (stage.beats || []).map(function(b){ return b.text; }) };
  card.ribbon = C.ribbonOf(R);
  card.lc = C.lifeCard(R);
  syncCard(card);
  st.rest = null;
  ltSub = null;
  stage = { beats: [], result: null, draft: null };
  save();
  K.wipe();
  render();
  window.scrollTo(0, 0);
}

/* ─── CHILDHOOD (career/childhood.js, the BitLife plan, phase 5) ──────────
   "From birth" is the high school start with the engine's cards in front of
   it (start: 'kid'), behind the gate the high school start has. While they
   play there is no app: no bar, no tabs, no meters, no money, no club. A
   child has none of them. Each card is a page of a scrapbook: the age big,
   where it happened, the moment, and the answers, one tap each. What the
   last answer did is the caption on the page before. C.kidOf says how far
   along it is. The last answer hands the same life to the high school game:
   the next paint is the career shell, with his first card as a sophomore.

   WHERE IT LIVES: the career screen itself, before the shell exists. It is
   the same life in the same slot, so a reload lands on the page it was on. */
var KID_ICON = ['sprout', 'ball', 'home', 'shirt', 'paper', 'clip', 'plane', 'people', 'dumbbell'];
function kidView(L){
  var Kd = C.kidOf(L), c = L.pending[0], dots = '';
  for (var i = 0; i < Kd.of; i++) dots += '<i class="' + (i < Kd.i ? 'done' : i === Kd.i ? 'on' : '') + '"></i>';
  var r = stage.result;
  return '<div class="cr-kid" id="cr-kid" data-page="' + Kd.i + '">'
    + '<div class="cr-kid-top"><b class="cr-kid-name">' + esc(L.name) + '</b>' + ib('cr-home', 'home', 'Home', { attr: 'aria-label="Home"' }) + '</div>'
    + '<div class="cr-kid-dots" id="cr-kid-dots" role="img" aria-label="Page ' + (Kd.i + 1) + ' of ' + Kd.of + '">' + dots + '</div>'
    + (r && r.text ? '<p class="cr-kid-then" id="cr-kid-then">' + esc(r.text) + '</p>' : '')
    + '<article class="cr-kid-page' + (Kd.i % 2 ? ' odd' : '') + (REDUCED ? '' : ' k-in') + '" id="cr-kid-page" role="group" aria-labelledby="cr-card-h">'
    + '<div class="cr-kid-head"><div class="cr-kid-age"><small>Age</small><b id="cr-kid-age">' + Kd.age + '</b></div>'
    + '<span class="cr-kid-pic" aria-hidden="true">' + K.iconHtml(KID_ICON[Kd.i % KID_ICON.length], 6) + '</span></div>'
    + '<p class="cr-kid-tag" id="cr-kid-tag">' + esc(c.scene || '') + '</p>'
    + '<h3 class="cr-kid-h" id="cr-card-h" tabindex="-1">' + esc(c.title) + '</h3>' + (c.text ? '<p class="cr-kid-x">' + esc(c.text) + '</p>' : '')
    + '<ol class="cr-kid-opts">' + c.options.map(function(o, i){
      return '<li><button type="button" class="cr-choice cr-kid-o" data-i="' + i + '"' + (i < 9 ? ' aria-keyshortcuts="' + (i + 1) + '"' : '') + '><b>' + esc(o.label) + '</b>' + (o.hint ? '<small>' + esc(o.hint) + '</small>' : '') + '</button></li>';
    }).join('') + '</ol></article></div>';
}
function wireKid(){
  $('cr-home').onclick = goHome;
  $('s-car').querySelectorAll('.cr-kid-o').forEach(function(b){ b.onclick = function(){ doKid(+b.getAttribute('data-i')); }; });
}
function doKid(i){
  var L = store().cur;
  if (!L || L.stage !== 'kid') return;
  var kb = kbd || kbdFocus();
  kbd = false;
  var before = snap(L), res = C.choose(L, i);
  if (!res) return;
  var done = L.stage !== 'kid';
  /* the last page turns into the first screen of the high school game */
  stage = { beats: [], result: res, draft: null, shades: done, out: outcomeOf(L, before, res) };
  save();
  render();
  window.scrollTo(0, 0);
  refocus(kb);
  if (!kb) arm();
}

// ─── the Vault (Phase E) ────────────────────────────────────────────────────

/* The written story, one heading a chapter. */
function storyHtml(story, card){
  if (!story || !story.length) return '';
  /* the chapters the back of the card shows as rows are not told twice */
  var on = backOn(card);
  var list = story.filter(function(x){ return !(on.comps && x.h === BACK_COMPS) && !(on.brands && x.h === BACK_BRANDS); });
  if (!list.length) return '';
  return '<details class="k-panel cr-sec cr-story k-fold"><summary class="k-eyebrow">' + K.iconHtml('clip', 2) + 'Your story<span class="k-foldn">' + list.length + (list.length === 1 ? ' chapter' : ' chapters') + '</span></summary>'
    + list.map(function(x){ return '<h3 class="cr-sub">' + esc(x.h) + '</h3><p>' + esc(x.p) + '</p>'; }).join('') + '</details>';
}
/* THE BACK OF THE CARD. A trading card's back is rows, not prose: the real
   careers his read like, numbered from the closest, and every brand that
   paid for his face, with what it sold, what it paid and when it ran out.
   Names only for the real men. A card finished before these were kept has
   neither, and its story tells them as before. */
var BACK_COMPS = 'Who you were like', BACK_BRANDS = 'Your face sold';
function backOn(card){ return { comps: !!(card && card.comps && card.comps.length), brands: !!(card && card.brands && card.brands.length) }; }
function cardBack(card){
  var on = backOn(card);
  if (!on.comps && !on.brands) return '';
  var head = '<div class="cr-cbhead"><span class="no">#' + esc(String(card.num)) + '</span><b>' + esc(card.name) + '</b><span class="yr">' + esc(card.pos || '') + ' · ' + card.from + '-' + card.to + '</span></div>';
  var comps = on.comps ? '<div class="cr-cbsec"><h3 class="cr-cbh">' + BACK_COMPS + '</h3><ol class="cr-cbcomps" aria-label="' + BACK_COMPS + '">' + card.comps.map(function(n, i){
    return '<li><b class="rk">' + (i + 1) + '</b><span class="nm">' + esc(n) + '</span>' + (i === 0 ? '<i>Closest</i>' : '') + '</li>'; }).join('') + '</ol></div>' : '';
  var brands = on.brands ? '<div class="cr-cbsec"><h3 class="cr-cbh">' + BACK_BRANDS + '</h3><ul class="cr-cbbrands" aria-label="' + BACK_BRANDS + '">' + card.brands.map(function(x){
    return '<li>' + brandMark(x.id) + '<span class="who"><b>' + esc(x.n) + '</b><small>' + esc(dealWhat(x.id)) + '</small></span>'
      + '<span class="v"><b>' + esc(money(x.pay)) + '</b><small>a year</small></span><span class="v"><b>' + esc(seasonTag(x.until)) + '</b><small>final season</small></span></li>'; }).join('') + '</ul></div>' : '';
  return '<section class="k-panel cr-cback" aria-label="The back of the card">' + head + comps + brands + '</section>';
}
/* What this career put in the Vault for the first time. */
function foundHtml(card){
  var f = card.found;
  if (!f || !f.length) return '';
  return '<div class="k-panel k-tight k-gold cr-found"><div class="k-eyebrow">' + K.iconHtml('vault', 2) + 'New in the Vault</div><div class="cr-aw cr-awrow">'
    + f.map(function(k){ return '<span class="k-tag k-gold">' + esc(vaultName(k)) + '</span>'; }).join('') + '</div></div>';
}
function vaultName(k){
  var t = k.slice(0, 1), id = k.slice(2);
  if (t === 't') return (C.HOF_TIERS || {})[id] || id;
  if (t === 'o') return (C.OUTCOMES || {})[id] || id;
  if (t === 's') return (C.SECRETS || {})[id] || id;
  if (t === 'r') return ((C.ROUTES || {})[id] || [id])[0];
  if (t === 'g') return ((C.ORIGINS || {})[id] || { name: id }).name;
  if (t === 'c') return ((C.CHALLENGES || {})[id] || { name: id }).name;
  if (t === 'b') return 'Ribbon: ' + ((C.RIBBONS || {})[id] || { n: id }).n;
  return id;
}
/* The shelves, in the order a career meets them. */
function vaultShelves(){
  var sh = [
    { k: 'g', name: 'Where you came from', ids: C.ORIGIN_KEYS || [] },
    { k: 'r', name: 'The road', ids: Object.keys(C.ROUTES || {}) },
    { k: 't', name: 'The Hall', ids: Object.keys(C.HOF_TIERS || {}) },
    { k: 'o', name: 'Remembered as', ids: Object.keys(C.OUTCOMES || {}) },
    { k: 's', name: 'Secret endings', ids: Object.keys(C.SECRETS || {}), secret: true },
  ];
  if (C.CHALLENGE_KEYS) sh.push({ k: 'c', name: 'Challenges', ids: C.CHALLENGE_KEYS });
  return sh;
}
function vaultCount(st){
  var have = 0, all = 0;
  vaultShelves().forEach(function(s){ s.ids.forEach(function(id){ all++; if (st.vault[s.k + ':' + id]) have++; }); });
  /* the ribbons are their own shelf (ribbonShelf) and count the same */
  (C.RIBBON_KEYS || []).forEach(function(id){ all++; if (st.vault['b:' + id]) have++; });
  return { have: have, all: all };
}
var view = null, vtab = 'endings', vopen = null;
function openVault(){ view = 'vault'; vopen = null; closeOff(); render(); window.scrollTo(0, 0); }
function vaultView(){
  var st = store(), n = vaultCount(st);
  var t = function(id, name){ var on = vtab === id; return '<button class="k-tab" role="tab" aria-selected="' + on + '" data-vtab="' + id + '">' + name + '</button>'; };
  var body = vtab === 'careers' ? careersHtml(st) : vtab === 'family' ? familyHtml(st) : endingsHtml(st);
  return '<div class="cr-top"><div class="cr-topl"><h2 class="k-h1">The Vault</h2><div class="cr-hud"><b>' + Math.round(100 * n.have / Math.max(1, n.all)) + '% found</b><span>Every ending you have reached</span></div></div><div class="cr-topbtns">' + ib('cr-vback', 'back', 'Back', { cls: 'cr-back' }) + ib('cr-home', 'home', 'Home', { attr: 'aria-label="Home"' }) + '</div></div>'
    + '<div class="k-panel k-tight cr-vsum"><span class="k-num">' + n.have + '</span><span>of ' + n.all + ' found</span>'
    + '<span class="cr-vbar" aria-hidden="true"><i style="width:' + Math.round(100 * n.have / Math.max(1, n.all)) + '%"></i></span>'
    + '<span class="k-small">' + st.arc.length + (st.arc.length === 1 ? ' career played' : ' careers played') + '</span></div>'
    + '<div class="k-panel cr-sec"><div class="k-tabs cr-tabs" role="tablist">' + t('endings', 'Endings') + t('careers', 'Careers') + t('family', 'Family') + '</div>'
    + '<div role="tabpanel">' + body + '</div></div>';
}
function endingsHtml(st){
  return ribbonShelf(st) + vaultShelves().map(function(sh){
    var have = sh.ids.filter(function(id){ return st.vault[sh.k + ':' + id]; }).length;
    /* A shelf is a fold with its own bar: open while it has something on it
       or is short, so the first look is what you found, not a wall of locks. */
    var open = have > 0 || (sh.ids.length <= 10 && !sh.secret);
    /* What you found comes first on its shelf. */
    var ids = sh.ids.filter(function(id){ return st.vault[sh.k + ':' + id]; }).concat(sh.ids.filter(function(id){ return !st.vault[sh.k + ':' + id]; }));
    return '<details class="cr-shelf"' + (open ? ' open' : '') + '><summary><span class="cr-shn">' + esc(sh.name) + '</span><span class="cr-shc">' + have + ' / ' + sh.ids.length + '</span>'
      + '<span class="cr-vbar cr-shbar" aria-hidden="true"><i style="width:' + Math.round(100 * have / Math.max(1, sh.ids.length)) + '%"></i></span></summary><ul class="cr-vgrid">' + ids.map(function(id){
      var got = !!st.vault[sh.k + ':' + id], nm = vaultName(sh.k + ':' + id);
      return '<li class="' + (got ? 'got' : 'no') + '">' + K.iconHtml(got ? (sh.k === 's' ? 'star' : 'check') : 'lock', 1)
        + '<span>' + (got || !sh.secret ? esc(nm) : 'Secret') + '</span>' + (got ? '' : '<span class="sr-only"> (not found yet)</span>') + '</li>';
    }).join('') + '</ul></details>';
  }).join('');
}
function fullCard(id){ var h = store().hof || []; for (var i = 0; i < h.length; i++) if (cardId(h[i]) === id) return h[i]; return null; }
function arcEntry(id){ var a = store().arc || []; for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i]; return null; }
function careersHtml(st){
  if (!st.arc.length) return '<p class="k-small">No finished careers yet. Every one you play ends up here.</p>';
  if (vopen) {
    var a = arcEntry(vopen);
    if (a) {
      var c = fullCard(a.id);
      return '<button class="k-btn k-quiet" id="cr-vlist" type="button">All careers</button>' + entryHtml(a, true)
        + (canFather(a) ? '<button class="k-btn k-sec k-block cr-sonbtn" data-son="' + esc(a.id) + '" type="button">' + K.iconHtml('tree', 2) + ' Play as his son' + (proOpen() ? '' : ' <span class="k-tag k-gold cr-pro">Pro</span>') + '</button>' : '')
        + (c ? cardBack(c) : '') + (c && c.story ? storyHtml(c.story, c) : '<p class="k-small">The full story is kept for your last twenty careers.</p>');
    }
  }
  return '<ul class="cr-arc">' + st.arc.map(function(a){ return '<li>' + entryHtml(a, false) + '</li>'; }).join('') + '</ul>';
}
function entryHtml(a, big){
  var B = window.RTF_BALLER;
  var pic = B && a.look ? face(ident(a), { pose: a.rings ? 'trophy' : 'suit', scale: big ? 2 : 1, still: true }) : '';
  var inner = '<span class="cr-apic">' + pic + '</span><span class="cr-awho"><b>' + esc(a.name) + '</b>'
    + '<small>' + a.from + '-' + a.to + ' · ' + a.pts.toLocaleString('en-US') + ' pts' + (a.rings ? ' · ' + a.rings + (a.rings === 1 ? ' ring' : ' rings') : '') + '</small>'
    + '<small>' + (a.rib && C.RIBBONS && C.RIBBONS[a.rib] ? esc(C.RIBBONS[a.rib].n) + ' · ' : '') + esc(a.verdict) + (a.gen > 1 ? ' · Generation ' + a.gen : '') + '</small></span>';
  return big ? '<div class="cr-aentry big">' + inner + '</div>' : '<button class="cr-aentry" type="button" data-arc="' + esc(a.id) + '">' + inner + '</button>';
}
/* THE FAMILY TREE is Run The Floor Pro's. A family is every career linked by
   `parent`, drawn from the oldest down; a career with no son yet is a tree of
   one and is not drawn, because a tree of one is the careers list. */
function familyHtml(st){
  if (!proOpen()) {
    return '<div class="cr-lockbox">' + K.iconHtml('lock', 3) + '<p><b>The family tree is Pro.</b> When a career ends, play as his son. He starts years later, in the league his father left, with his father\'s points to chase.</p>'
      + '<button class="k-btn" id="cr-fampro" type="button">Get Run The Floor Pro</button></div>';
  }
  var by = {}, ids = {};
  st.arc.forEach(function(a){ ids[a.id] = a; });
  st.arc.forEach(function(a){ if (a.parent && ids[a.parent]) (by[a.parent] = by[a.parent] || []).push(a); });
  var roots = st.arc.filter(function(a){ return (!a.parent || !ids[a.parent]) && by[a.id]; });
  if (!roots.length) return '<p class="k-small">No families yet. Finish a career, then press Play as your son.</p>';
  var node = function(a){
    var kids = (by[a.id] || []).slice().sort(function(x, y){ return x.from - y.from; });
    return '<li>' + entryHtml(a, false) + (kids.length ? '<ul>' + kids.map(node).join('') + '</ul>' : '') + '</li>';
  };
  return roots.map(function(r){ return '<ul class="cr-tree">' + node(r) + '</ul>'; }).join('');
}
function wireVault(){
  var root = $('s-car');
  $('cr-home').onclick = goHome;
  $('cr-vback').onclick = function(){ view = null; render(); window.scrollTo(0, 0); };
  root.querySelectorAll('[data-vtab]').forEach(function(b){ b.onclick = function(){ vtab = b.getAttribute('data-vtab'); vopen = null; render(); var t = root.querySelector('[data-vtab="' + vtab + '"]'); if (t) t.focus(); }; });
  root.querySelectorAll('[data-arc]').forEach(function(b){ b.onclick = function(){ vtab = 'careers'; vopen = b.getAttribute('data-arc'); render(); window.scrollTo(0, 0); }; });
  root.querySelectorAll('[data-son]').forEach(function(b){ b.onclick = function(){ var id = b.getAttribute('data-son'); startSon(fullCard(id) || arcEntry(id)); }; });
  var l = $('cr-vlist'); if (l) l.onclick = function(){ vopen = null; render(); };
  var fp = $('cr-fampro'); if (fp) fp.onclick = function(){ askPro('family'); };
}
/* Play as his son: the builder, with the father on it. Pro, asked first. A
   full Hall card carries the league he left; an older entry starts the son
   in a league played forward from the data's own year. */
/* A son is the son of a former pro, so his father has to have played, and
   he has to have had a son. A card filed before sons were counted reads its
   life line, which names the kids; without kids there is no son. */
function sonsIn(c){
  if (!c) return 0;
  if (typeof c.sons === 'number') return c.sons;
  var m = /(\d+) (?:son|kid)/.exec(c.life || '');
  return m ? +m[1] : 0;
}
function canFather(c){ return !!c && ((c.totals ? c.totals.seasons : c.seasons) || 0) > 0 && sonsIn(c) > 0; }
function startSon(c){
  if (!canFather(c)) return;
  if (!proOpen()) { askPro('family'); return; }
  var a = c.totals ? compact(c) : c;
  var seed = String(Math.floor(Math.random() * 1e9));
  var B = window.RTF_BALLER;
  var look = B ? B.lookFor(seed) : {};
  if (a.look) { look.skin = a.look.skin; look.hc = a.look.hc; }
  var last = String(a.name).trim().split(/\s+/).slice(-1)[0];
  form = { seed: seed, name: C.randomName(seed).split(' ')[0] + ' ' + last, num: Math.floor(Math.random() * 100), pos: a.pos || 'SF', arch: C.archesFor(a.pos || 'SF')[0], bg: 'oad', ht: C.POS_SIZE[a.pos || 'SF'].mid, wt: C.wtFor(C.POS_SIZE[a.pos || 'SF'].mid),
    start: 'hs', origin: '', legend: true, look: look,
    parent: { id: a.id, name: a.name, num: a.num, pos: a.pos, pts: a.pts, seasons: a.seasons, score: a.score, verdict: a.verdict,
      rings: a.rings, star: a.star, hof: a.hof, clubs: a.teams || [], jersey: a.jersey, gen: a.gen || 1, end: a.to, age: a.age },
    parentLeague: c.lg || null };
  var st = store();
  st.last = null; st.rest = null;
  save();
  view = null;
  K.wipe();
  render();
  window.scrollTo(0, 0);
}

// ─── the screen ─────────────────────────────────────────────────────────────

var lastTeam = null;
/* A fact tile's figure is never cut: one too wide for its tile (a debt, a
   long contract) steps down a size at a time until it fits. */
function fitFacts(body){
  [].forEach.call(body.querySelectorAll('.cr-fact b'), function(b){
    for (var px = parseFloat(getComputedStyle(b).fontSize), i = 0; i < 6 && b.scrollWidth > b.clientWidth + 1 && px > 8; i++) { px -= 1; b.style.fontSize = px + 'px'; }
  });
}
/* A toast that would land under a scene, the live board or the year summary
   waits for it to close: three of five welcomes to a new club were drawn
   under a scene and gone before it ended. The first look is a tick after the
   paint, because the press that painted opens its scene or board straight
   after. It waits on nothing a player does, and it is placed when it shows. */
function toastClear(html, cls){
  var n = 0;
  var go = function(){
    var SC = window.RTF_SCENES, tk = document.querySelector('#tkov');
    if (((SC && SC.isOpen && SC.isOpen()) || (tk && !tk.hidden) || yearOpen || outOpen) && n++ < 480) { setTimeout(go, 250); return; }
    if (!onScreen()) return;
    toastLift();
    K.toast(html, cls);
  };
  setTimeout(go, 0);
}
function render(){
  var root = $('s-car');
  if (!root) return;
  var st = store();
  if (!root.querySelector('#cr-body')) {
    root.classList.add('k-root');
    root.innerHTML = '<div id="cr-body"></div><div class="k-scrim" id="cr-sheet" hidden><div class="k-sheet in"></div></div>';
  }
  var body = $('cr-body');
  /* A career saved before rosters rode on the life gets the real ones now,
     as long as it was opened on the same season of data. */
  var lg = league();
  if (st.cur && st.cur.league && !st.cur.league.roster && lg && lg.roster && st.cur.league.latest === lg.latest) {
    st.cur.league.roster = lg.roster;
    if (lg.rs) st.cur.league.rs = lg.rs;
  }
  /* The screen wears the club's colours, and a move to a new one is a wipe
     in the new colours rather than a silent repaint. */
  var col = st.cur ? C.colorsOf(st.cur) : st.last ? { primary: st.last.c1, secondary: st.last.c2 } : null;
  K.theme(root, col ? col.primary : null, col ? col.secondary : null);
  var team = st.cur ? st.cur.team : null;
  if (st.cur && lastTeam && team && team !== lastTeam) { K.wipe(); toastClear(K.iconHtml('home', 2) + '<span>Welcome to the ' + esc(teamName(team)) + '.</span>', 'k-gold'); }
  lastTeam = team;
  /* a different career opens on Now */
  if (st.cur !== lastCur) { lastCur = st.cur; ctab = 'now'; tabMem = {}; tabTrail = []; if (TAB_GROUP[tab] !== 'now') tab = 'log'; }
  /* a childhood has no app around it, and the years after the game have none either */
  var kid = !!st.cur && st.cur.stage === 'kid';
  if (view === 'later' && (st.cur || !st.last)) view = null;
  var app = !!st.cur && view !== 'vault' && !kid;
  root.classList.toggle('cr-app', app);
  root.setAttribute('data-ctab', app ? ctab : '');
  if (app && onScreen()) guard();
  root.classList.toggle('cr-kidmode', kid && view !== 'vault');
  if (view === 'vault') { body.__life = false; body.innerHTML = vaultView(); wireVault(); }
  else if (kid) { body.__life = false; body.innerHTML = kidView(st.cur); wireKid(); }
  else if (view === 'later') { body.__life = false; body.innerHTML = laterView(st.last); if ($('cr-lt-back')) wireLater(st.last); else wireFinal(st.last); }
  else if (st.cur) {
    var d = stage.delta || null;
    stage.delta = null;
    if (d) stage.mark = d;
    patchHtml(body, lifeView(st.cur, d));
    paintShell(st.cur);
    wireLife(st.cur, d);
  }
  else if (st.last) { body.__life = false; body.innerHTML = finalView(st.last); wireFinal(st.last); }
  else { body.__life = false; body.innerHTML = buildView(); wireBuild(); }
  fitFacts(body);
  stickFit();
  /* The chip in the top bar says who you are mid-career and nothing otherwise:
     it sits beside the Career button, and a second "Career" there reads as
     the same button twice. */
  if (P.bar) P.bar(st.cur && !kid ? st.cur.name.split(' ').slice(-1)[0] + ' · ' + C.show(C.ovrOf(st.cur)) : '');
}
/* Going into the career. A card you play, waiting from before a reload, is put
   back on its court (resume, below); the Vault opens over the same screen and
   does not want one. */
function open(){ if (enter()) resume(); }
function enter(){
  if (!league()) { P.toast('The league is still loading.'); return false; }
  S = null;
  view = null;
  stage = { beats: [], result: null, draft: null };
  lastTeam = null;
  ctab = 'now'; tab = 'log'; lastCur = null; tabMem = {}; tabTrail = [];
  P.show('s-car');
  render();
  return true;
}
function goHome(){ closeOff(); unguard(); P.goHome(); }

// ─── the front page ─────────────────────────────────────────────────────────

/* The hero card is static markup in index.html, so the dock can find its
   button at boot. This fills it in: a career in progress says who and where,
   none says what the mode is. */
function renderHero(){
  var st = store(), L = st.cur;
  /* A Hall card from before verdicts were kept has none: read it off the
     score, and say nothing rather than print undefined. */
  function bestVerdict(t){ return t.verdict || (t.score != null && C.verdictOf ? C.verdictOf(t.score) : ''); }
  var cur = $('ch-cur'), say = $('ch-say'), go = $('b-career'), best = $('ch-best'), path = $('ch-path');
  if (!go) return;
  /* The stage stands in the arena the cutscenes use, in the colours of the
     career in progress (or the league's orange). See heroSet. */
  var hero = $('career'), stageEl = $('ch-stage');
  if (hero && stageEl) {
    heroCast(L && !L.retired ? L : null);
    heroSet(L && !L.retired ? L : null);
  }
  if (L && !L.retired && L.stage === 'kid') {
    /* a childhood in progress: who and how old, and nothing a child has not got */
    cur.innerHTML = '<div><b>' + esc(L.name) + '</b><span>Growing up</span><span>Age ' + L.age + '</span></div>';
    cur.hidden = false;
    if (say) say.hidden = true;
    if (path) path.hidden = true;
    go.textContent = 'Continue your career';
  } else if (L && !L.retired) {
    var k = C.colorsOf(L);
    var v = C.view(L);
    var rv = C.roadView(L);
    var where = rv ? rv.what + (rv.level === 'High school' ? ' at ' + rv.where : '') : L.team ? teamName(L.team) : 'Draft prospect';
    var when = L.season ? seasonTag(L.season.year) + ' · ' + L.season.w + '-' + L.season.l : (L.year ? 'Summer of ' + (L.year - 1) : '');
    cur.innerHTML = '<div><b>' + esc(L.name) + '</b><span>' + esc(where) + '</span><span>Age ' + L.age + ' · ' + esc(when) + '</span></div>'
      + '<div class="o"><b>' + C.show(v.ovr) + '</b><span>OVR</span></div>';
    cur.style.setProperty('--c1', k.primary);
    cur.hidden = false;
    if (say) say.hidden = true;
    if (path) path.hidden = true;
    go.textContent = 'Continue your career';
  } else {
    cur.hidden = true;
    if (say) say.hidden = false;
    if (path) path.hidden = false;
    go.textContent = 'Start your career';
  }
  var top = st.hof.slice().sort(function(a, b){ return b.score - a.score; })[0];
  if (best) {
    best.hidden = !top;
    if (top) best.innerHTML = 'Your best: <b>' + esc(top.name) + '</b>' + (bestVerdict(top) ? ', ' + esc(bestVerdict(top)) : '') + '. ' + st.hof.length + (st.hof.length === 1 ? ' career' : ' careers') + ' played.';
  }
  go.disabled = !league();
  go.onclick = open;
  frontActs(L && !L.retired ? L : null, go.disabled);
  /* The card answers a press anywhere on it, the way the puzzle cards do. The
     button stays the one focusable control, so a keyboard and a screen reader
     meet a single door rather than a button nested in a button. */
  if (hero) {
    hero.classList.toggle('live', !go.disabled);
    var chip = $('ch-chip');
    if (chip) chip.textContent = L && !L.retired ? 'Continue' : 'Play';
    hero.onclick = function(e){
      if (go.disabled || (e.target.closest && e.target.closest('button,a,input,select'))) return;
      open();
    };
  }
}

/* NEW CAREER AND DELETE CAREER, ON THE FRONT PAGE (the owner, 2026-12-23: "there
   should be a way on the home page to start a new career or delete the one that
   pops up"). Two quiet buttons under a career in progress (#ch-acts in
   index.html), and neither is there without one.
   ONE CAREER AT A TIME: `cur` is one life in one slot, so a new one takes the
   place of the one on the card. Both buttons therefore lose him, both ask
   first, and both say who. The way to safety is the first button and has the
   focus, so Enter, Escape and a tap outside all keep him.
   WHAT GOES is the career in progress and nothing else. The finished careers
   (hof, arc, the Vault), the coins, the closet, the packs, the badges Floor Rep
   counts, the daily and the streak are other records, and none is written here.
   ON THE ACCOUNT it is the slot's own rule (hoops/cloud.js): a clearing is a
   write like any other, so keep() with nobody in `cur` takes him off every
   device that has not played him further. Deleting the row instead would let a
   second device put him back.
   THE ACCOUNT CAN SAY NO: another device played him further, so its save wins
   and comes back here. Nothing is called deleted until the account has
   answered, and a no is told in the same sheet, over the newer save, with the
   same question once more (`no`). A guest has no account to ask. */
var frontDlg = null;
function frontActs(L, off){
  var box = $('ch-acts'), nw = $('b-newcareer'), del = $('b-delcareer');
  if (!box || !nw || !del) return;
  box.hidden = !L;
  nw.disabled = del.disabled = !!off;
  nw.onclick = function(){ frontAsk(true); };
  del.onclick = function(){ frontAsk(false); };
}
/* who he is, in one line, off the save: the season, his age, his overall */
function frontWho(L){
  if (L.stage === 'kid') return 'Growing up · Age ' + L.age;
  var y = L.season ? L.season.year : L.year;
  return (y ? seasonTag(y) + ' · ' : '') + 'Age ' + L.age + ' · ' + C.show(C.view(L).ovr) + ' OVR';
}
function frontAsk(fresh, no){
  var L = store().cur;
  if (!L || L.retired || !league()) return;
  var seed = String(L.seed), sh = $('rtf-front');
  if (!sh) {
    sh = document.createElement('div');
    sh.className = 'k-scrim k-root'; sh.id = 'rtf-front'; sh.hidden = true;
    sh.innerHTML = '<div class="k-sheet in"></div>';
    document.body.appendChild(sh);
  }
  var h = no ? (fresh ? 'Not replaced' : 'Not deleted') : fresh ? 'Start a new career?' : 'Delete this career?', box = sh.querySelector('.in');
  box.innerHTML = '<h3 class="k-h1">' + h + '</h3>'
    + '<div class="fr-who"><b id="fr-name">' + esc(L.name) + '</b><span id="fr-line">' + esc(frontWho(L)) + '</span></div>'
    + '<div id="fr-say">' + (no ? '<p id="fr-no-why">' + (no === seed ? 'He was played further on another device. This is the newer save.' : 'Another device started a different career. This is it.') + '</p>' : '')
    + (fresh ? '<p>You get one career at a time. A new one replaces ' + esc(L.name) + '.</p>' : '')
    + '<p><b>This cannot be undone.</b> He will not go in your Hall of Fame.</p>'
    + '<p>Your coins, closet, packs, Floor Rep, streak and finished careers stay.</p></div>'
    + '<div class="fr-btns"><button class="k-btn k-sec" id="fr-no" type="button">Keep him</button>'
    + '<button class="k-btn fr-bad" id="fr-yes" type="button">' + (fresh ? 'Replace him' : 'Delete career') + '</button></div>';
  box.setAttribute('aria-describedby', 'fr-name fr-line fr-say');
  $('fr-no').onclick = function(){ if (frontDlg) frontDlg.close(); };
  $('fr-yes').onclick = function(){
    /* A pull or another tab can put a different man on the card while this is
       open. What was asked about is what goes, or nothing does. */
    if (!onScreen()) S = null;
    var st = store(), him = st.cur && !st.cur.retired && String(st.cur.seed) === seed;
    if (him) {
      st.cur = null;
      if (fresh) { st.last = null; st.rest = null; form = null; }
      var said = keep(true);
      if (said && said.then) {
        var free = frontHold(fresh);
        said.then(function(res){ free(); frontDone(fresh, seed, res); }, function(){ free(); frontDone(fresh, seed, null); });
        return;
      }
    }
    frontDone(fresh, him ? seed : null, him ? { ok: true } : null);
  };
  frontDlg = K.dialog(sh, { label: h, onClose: function(){ frontDlg = null; } });
}
/* The answer is on its way: the sheet stays, and no key or tap does anything
   until it lands. The transport gives up on its own, so this always ends. */
function frontHold(fresh){
  var box = $('rtf-front').querySelector('.in'), yes = $('fr-yes');
  var stop = function(e){ e.preventDefault(); e.stopPropagation(); };
  yes.textContent = fresh ? 'Replacing' : 'Deleting';
  yes.disabled = $('fr-no').disabled = true;
  box.setAttribute('aria-busy', 'true');
  box.setAttribute('tabindex', '-1');
  box.focus({ preventScroll: true });
  window.addEventListener('keydown', stop, true);
  window.addEventListener('click', stop, true);
  return function(){
    window.removeEventListener('keydown', stop, true);
    window.removeEventListener('click', stop, true);
    box.removeAttribute('aria-busy');
  };
}
/* What happened, read off the save as it now stands: a refused write has
   already put the account's newer one in its place. `seed` is null when the
   man asked about was not on the card any more. */
function frontDone(fresh, seed, res){
  S = null;
  var L = store().cur, still = !!L && !L.retired, late = !!res && res.ok === false;
  if (frontDlg) frontDlg.close();
  if (seed && !still && !late && fresh) {
    open(); window.scrollTo(0, 0);
    if (!res) P.toast('Your account did not answer. He could come back.');
    return;
  }
  renderHero();
  /* what else on the front page draws him: the daily strip and the Floor Pass */
  try { if (window.RTF_DAILY_UI) window.RTF_DAILY_UI.render(); } catch (e) {}
  try { if (window.RTF_PASS_UI) window.RTF_PASS_UI.render(); } catch (e) {}
  if (seed && still) {
    /* the sheet hands focus back to the button that asks the same thing */
    $(fresh ? 'b-newcareer' : 'b-delcareer').focus({ preventScroll: true });
    frontAsk(fresh, String(L.seed) === seed ? seed : 'other');
    return;
  }
  P.toast(!seed ? 'That career has changed. Nothing was deleted.' : late ? 'That career is already over on your account.'
    : res ? 'Career deleted.' : 'Deleted here. Your account did not answer.');
  var go = $('b-career');
  if (go) go.focus({ preventScroll: true });
}

/* THE CAST ON THE FRONT PAGE'S STAGE. In the middle, yours: the career in
   progress, or the look a new career would start from (one per visit, so the
   builder opens on the man the page showed). He dribbles, through baller.js's
   live loop. Either side, a player somebody else could build, in another
   club's colours and another body, swapped for a new one every few seconds.
   Nobody here is a real person: every look is generated.

   A side figure is two still frames swapped by baller.js's breath timer,
   never a second live loop. The next look is painted in an idle moment
   before it is shown, so a swap never stalls a frame while somebody scrolls,
   and nothing is painted while the front page is not on screen. */
var CAST_CLUBS = ['BOS', 'LAL', 'GSW', 'MIA', 'CHI', 'NYK', 'DEN', 'PHO', 'MIL', 'OKC', 'DAL', 'SAS', 'TOR', 'MEM', 'MIN', 'IND', 'CLE', 'ORL', 'SAC', 'ATL', 'NOP', 'POR', 'UTA', 'DET', 'HOU', 'CHO', 'WAS', 'BRK', 'PHI', 'LAC'];
var CAST_HT = [[72, 185], [75, 200], [78, 215], [80, 230], [83, 245], [86, 265]];
var cast = { key: null, n: 0, timer: null, next: null };
function heroLook(L){
  if (L) return lookOf(L);
  return Object.assign({}, window.RTF_BALLER.lookFor(heroSeed()), { ht: 79, wt: 215 });
}
function heroSeed(){ return heroLook.seed || (heroLook.seed = String(Math.floor(Math.random() * 1e9))); }
/* THE FRONT PAGE CAST IS TRACED FINE. A figure is 64 cells tall and shown
   here at 160 to 320 CSS pixels, so a trace of one fine pixel a cell (what a
   scale of 5 falls back to in baller.js resFor) is blown up to 9 device
   pixels a cell on a phone and reads as a blurry mosaic. Each figure is
   traced at the finest resolution (up to 4 a cell) that lands every fine
   pixel on whole device pixels at the size its box is drawn, so the pixel
   look stays and the lines are one sharp device step.
   A fine trace costs a phone a few hundred milliseconds, so the page first
   draws the coarse figure at once and swaps the fine one in at the next idle
   moment (cast.fine); nothing waits on it. */
function heroRes(cssH){
  var d = (cssH / 64) * (window.devicePixelRatio || 1);
  for (var r = 4; r >= 2; r--) { var k = d / r; if (Math.abs(k - Math.round(k)) < 0.01 && Math.round(k) <= 3) return r; }
  return 4;
}
function heroBoxH(sel, fallback){
  var el = document.querySelector('#ch-cast ' + sel + ' .rtf-baller');
  var h = el ? el.getBoundingClientRect().height : 0;
  if (h) return h;
  var w = window.innerWidth, t = window.innerHeight;
  if (w >= 920) return fallback[2];
  return t < 700 ? fallback[1] : fallback[0];
}
function castSpec(n){
  var B = window.RTF_BALLER;
  var h = B.hash('cast:' + n + ':' + (cast.salt || (cast.salt = Math.random()))), club = CAST_CLUBS[h % CAST_CLUBS.length];
  var col = E && E.teamColors ? E.teamColors(club) : ['#334', '#ccd'];
  var sz = CAST_HT[(h >>> 8) % CAST_HT.length];
  var look = Object.assign({}, B.lookFor('cast' + n + ':' + h), { ht: sz[0], wt: sz[1] });
  var r = cast.fine ? heroRes(heroBoxH('.ch-p.s', [160, 128, 256])) : 2;
  /* scale = res keeps baller.js canvas() on whole fine pixels */
  var o = { c1: col[0], c2: col[1], num: (h >>> 12) % 55, pose: 'stand', scale: r, res: r, frame: 0 };
  /* the man on the right is painted facing in. He was the other picture flipped
     over, number and all, so a 38 read as a word */
  if (n % 2) o.yaw = -35;
  return { look: look, o: o, flat: true };
}
function castFig(f){
  var B = window.RTF_BALLER, a = B.url(f.look, f.o), b = B.url(f.look, Object.assign({}, f.o, { frame: 1 }));
  return '<img class="rtf-baller" src="' + a + '" data-b0="' + a + '" data-b1="' + b + '" width="176" height="256" alt="" draggable="false">';
}
/* THE CAST IS PAINTED BY THE WORKERS (2026-12-23). Three men at the fine trace
   were painted on the main thread the moment Start was up, and another each
   time a side man changed: a slow phone froze for a second and a half, and
   again every few seconds. Now they are asked for ahead (B.ahead) and put on
   the stage when they are all in, all three at once as before. */
function castAhead(list, done){
  var B = window.RTF_BALLER, left = list.length;
  if (!B.ahead) return done();
  list.forEach(function(f){ B.ahead(f.look, f.o, function(){ if (--left === 0) done(); }, f.flat); });
}
/* the man who walks on next, painted while nothing else is happening */
function castNext(n){
  var ric = window.requestIdleCallback || function(f){ return setTimeout(f, 200); };
  ric(function(){ var f = castSpec(n); castAhead([f], function(){ cast.next = castFig(f); }); });
}
function castOnScreen(){ var h = document.getElementById('s-home'); return h && h.classList.contains('active') && !document.hidden; }
function castTick(){
  if (!castOnScreen()) return;
  var B = window.RTF_BALLER;
  var side = cast.n % 2 ? 'r' : 'l', el = document.querySelector('#ch-cast .ch-p.' + side);
  if (!el || !cast.next) return;
  var html = cast.next; cast.next = null;
  el.classList.add('swap');
  setTimeout(function(){ el.innerHTML = html; el.classList.remove('swap'); }, 450);
  cast.n++;
  castNext(cast.n + 2);
}
function heroCast(L){
  var B = window.RTF_BALLER, box = $('ch-cast');
  if (!B || !box) return;
  var look = heroLook(L), k = L ? C.colorsOf(L) : { primary: '#ff7a1a', secondary: '#1d1f2b' };
  var res = cast.fine ? heroRes(heroBoxH('.ch-p.c', [192, 160, 320])) : 1;
  cast.L = L;
  var key = JSON.stringify([look, k.primary, k.secondary, L ? L.num : 0, L && window.RTF_WARD && window.RTF_WARD.idleOf ? window.RTF_WARD.idleOf('court') : '', res]);
  if (cast.key === key) return;
  cast.key = key;
  /* he does his own idle on the front page: the one he wears on court.
     scale = res, as in castFig. Under reduced motion he is a still, painted
     by baller.js canvas(), and a scale of 5 over a trace of 3 or 4 is not a
     whole number of pixels a fine pixel: every edge came out half clear, and
     he was see-through. The stylesheet sets the size he is shown at. */
  var mo = L ? dressed({ c1: k.primary, c2: k.secondary, num: L.num, age: L.age, pose: 'ball', scale: res, res: res }) : { c1: k.primary, c2: k.secondary, num: 23, age: 20, pose: 'ball', scale: res, res: res };
  if (L && window.RTF_WARD && window.RTF_WARD.idle) mo = window.RTF_WARD.idle(mo, 'court');
  var l = castSpec(0), r = castSpec(1);
  castAhead([{ look: look, o: mo }, l, r], function(){
    if (cast.key === key) castPut(box, B.img(look, mo), l, r);
  });
}
function castPut(box, mid, l, r){
  box.innerHTML = '<div class="ch-p s l">' + castFig(l) + '</div><div class="ch-p c">' + mid + '</div><div class="ch-p s r">' + castFig(r) + '</div>';
  cast.n = 0;
  /* the arena is traced from where the middle man's feet are (heroPlan) */
  if (heroStageOk()) heroSet(cast.L);
  var ric0 = window.requestIdleCallback || function(f){ return setTimeout(f, 200); };
  if (!cast.fine && !cast.fineAsked) { cast.fineAsked = true; ric0(function(){ cast.fine = true; if (castOnScreen()) heroCast(cast.L); }); }
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  if (reduce || cast.timer) return;
  castNext(2);
  cast.timer = setInterval(castTick, 3400);
}

/* THE FRONT PAGE STANDS IN THE ARENA. The stage behind the cast is the 3D
   arena the cutscenes use (stage3d.js BUILD.arena: maple that recedes, the
   ribbon board, tiers of people rising into the dark, the rig's light),
   traced from the camera the men are drawn with, so the floor runs back the
   way their feet do. The camera is pinned so the room's main spot lands under
   the middle man's feet. A career in progress stands in his own club's
   colours, and a high school career in the gym; none stands in the league's
   orange.

   IT NEVER COSTS START. stage3d.js is one of the scripts loaded after Start is
   ready (check-home 7), and the trace waits for an idle moment on top of
   that: a coarse one first (a cell a pixel, a few frames), then the fine one,
   both in 12 ms slices across frames (stage3d draw), cached for the visit.
   Until it lands, the card shows the arena the stylesheet paints (index.html,
   .ch-stage), so it is never a flat fill. Nothing is traced while the front
   page is off screen. A page whose stage3d.js is missing or stale keeps the
   flat kit room it had before. */
var HERO_COST = 90000;
var heroArena = { key: null, stop: null, want: null };
function heroStageOk(){ var S = window.RTF_STAGE; return S && S.API_VERSION >= 1 && S.build && S.draw && S.frame && S.project ? S : null; }
function heroPlan(stageEl, S){
  var fig = stageEl.querySelector('.ch-p.c .rtf-baller');
  var W = stageEl.clientWidth, H = stageEl.clientHeight;
  if (!fig || !W || !H) return null;
  var fr = fig.getBoundingClientRect(), sr = stageEl.getBoundingClientRect();
  if (!fr.height || !sr.width) return null;
  /* a cell is the middle man's: his 64 rows over the height he is drawn at */
  var k = fr.height / 64, dpr = window.devicePixelRatio || 1, cw = Math.ceil(W / k), ch = Math.ceil(H / k);
  /* the fine trace: the most fine pixels a cell that land on whole device
     pixels and stay under the budget, else a cell a pixel */
  var kd = k * dpr, r = 1;
  for (var q = 3; q >= 2; q--) if (Math.abs(kd / q - Math.round(kd / q)) < 0.02 && cw * ch * q * q <= HERO_COST) { r = q; break; }
  return { k: k, cw: cw, ch: ch, r: r,
    /* where his feet are, in cells from the stage's top left */
    fx: (fr.left - sr.left) / k + S.FOOT_X, fy: (fr.top - sr.top) / k + S.FOOT_Y };
}
function heroFlat(stageEl, L, hk){
  var art = K.room(L ? stageKind(L) : 'nba', 132, 80, { c1: hk.primary, c2: hk.secondary, spotAt: 0.5, seed: 'hero' });
  var set = stageEl.querySelector('.ch-set');
  if (!set) { set = document.createElement('div'); set.className = 'ch-set'; stageEl.insertBefore(set, stageEl.firstChild); }
  if (set.getAttribute('data-src') !== art.url) { set.innerHTML = '<img src="' + art.url + '" alt="" draggable="false">'; set.setAttribute('data-src', art.url); }
}
function heroSet(L){
  var stageEl = $('ch-stage');
  if (!stageEl) return;
  var hk = L ? C.colorsOf(L) : { primary: '#ff7a1a', secondary: '#ffd166' };
  var S = heroStageOk();
  if (!S) { heroFlat(stageEl, L, hk); return; }
  heroArena.want = L;
  if (heroSet.queued) return;
  heroSet.queued = true;
  var ric = window.requestIdleCallback || function(f){ return setTimeout(f, 120); };
  ric(function(){ heroSet.queued = false; heroTrace(heroArena.want); }, { timeout: 1500 });
}
function heroTrace(L){
  var stageEl = $('ch-stage'), S = heroStageOk();
  if (!stageEl || !S || !castOnScreen()) return;
  var pl = heroPlan(stageEl, S);
  if (!pl) return;
  var hk = L ? C.colorsOf(L) : { primary: '#ff7a1a', secondary: '#ffd166' };
  var kind = L ? stageKind(L) : 'nba', room = kind === 'hs' ? 'gym' : 'arena';
  var spec = S.build(room, { c1: hk.primary, c2: hk.secondary, kind: kind, board: '', nick: '', loud: false, tex: '' });
  if (!spec) return;
  var c0 = S.frame(spec, pl.cw, pl.ch), p = S.project(c0, spec.spots.main);
  var cam = { ox: c0.ox + (pl.fx - p[0]), oy: c0.oy + (pl.fy - p[1]) };
  var key = spec.key + '@' + pl.cw + 'x' + pl.ch + 'x' + pl.r + '@' + cam.ox.toFixed(2) + ',' + cam.oy.toFixed(2);
  if (heroArena.key === key) return;
  heroArena.key = key;
  if (heroArena.stop) heroArena.stop();
  var set = stageEl.querySelector('.ch-set');
  if (!set) { set = document.createElement('div'); set.className = 'ch-set'; stageEl.insertBefore(set, stageEl.firstChild); }
  var t0 = window.performance ? performance.now() : 0;
  stageEl.setAttribute('data-trace-at', String(Math.round(t0)));
  var fine = false;
  var put = function(out, isFine){
    if (heroArena.key !== key || (fine && !isFine)) return;
    if (isFine) fine = true;
    var box = set.querySelector('.ch-3d');
    if (!box) {
      set.innerHTML = '<div class="ch-3d"></div>';
      box = set.firstChild;
      set.removeAttribute('data-src');
    }
    box.style.width = pl.cw * pl.k + 'px'; box.style.height = pl.ch * pl.k + 'px';
    [['st-back', out.back], ['st-glow', out.glow]].forEach(function(a){
      var el = box.querySelector('.' + a[0]);
      if (el !== a[1]) { a[1].className = a[0]; if (el) box.replaceChild(a[1], el); else box.appendChild(a[1]); }
    });
    set.classList.add('a3');
    stageEl.classList.add('lit');
    stageEl.setAttribute('data-res', String(out.res));
    /* check-home 9 reads the room and the camera back, to find his feet on its spot */
    stageEl._hero = { spec: spec, cam: cam, k: pl.k, cw: pl.cw, ch: pl.ch };
    if (isFine) stageEl.setAttribute('data-fine', '1');
    if (t0) stageEl.setAttribute('data-trace-ms', String(Math.round(performance.now() - t0)));
  };
  stageEl.removeAttribute('data-fine');
  /* the coarse one first, then the fine one over it; a cached fine one comes back at once */
  heroArena.stop = S.draw(spec, pl.cw, pl.ch, pl.r, function(out){ put(out, true); }, cam);
  if (pl.r > 1 && !fine) S.draw(spec, pl.cw, pl.ch, 1, function(out){ put(out, false); }, cam);
}
/* a resize that changes the stage's grid (a phone turned, a window dragged
   across 920) traces again, once it has settled */
window.addEventListener('resize', function(){
  clearTimeout(heroSet.rs);
  heroSet.rs = setTimeout(function(){ if (castOnScreen() && heroStageOk()) heroSet(heroArena.want); }, 250);
});

window.RTF_CAREER_UI = {
  rivalLine: rivalLine,
  open: open,
  renderHero: renderHero,
  reload: reload,
  /* For the page's dock and for check-career.mjs. */
  KEY: KEY,
  state: function(){ return store(); },
  /* check-career.mjs only: draw a given press's aftermath over the card on
     top and scroll the way a real press does, so the fold can be asked about
     the tallest receipt rather than whichever one a random career deals. */
  paintPress: function(st){ stage = st; render(); scrollStage(); },
  boardIds: boardIds,
  /* the player the front page shows (the career in progress, or the look a
     new one starts from), for screens that dress him: the Floor Pass hero */
  me: function(){ var L = store().cur; L = L && !L.retired ? L : null; var k = L ? C.colorsOf(L) : { primary: '#ff7a1a', secondary: '#1d1f2b' }; return { look: heroLook(L), c1: k.primary, c2: k.secondary, num: L ? L.num : 23 }; },
  /* WHO THE PLAYER CARD IS (hoops/card-ui.js): the career in progress, or
     the newest finished one, as the small shape 140 publishes. Null before
     the account has ever made a player: a card is never a random stranger. */
  cardPlayer: function(){
    var st = store(), L = st.cur && !st.cur.retired ? st.cur : null, h = (st.hof || [])[0];
    var p = null;
    var src = L || (h && h.look ? h : null), id = src ? ident(src) : null;
    if (id) p = { look: id.look, name: id.name, num: id.num, pos: id.pos, c1: id.c1, c2: id.c2 };
    if (!p) return null;
    p.name = C.boardName(p.name) ? p.name : (C.cleanName(p.name) || null);
    return p;
  },
  /* the player card's Change button: the Look sheet, on a slot. Mid career
     only, because the sheet dresses the man in the career on screen. */
  openLocker: openLocker,
  openCloset: function(ctx, slot){
    if (!store().cur || store().cur.retired) return false;
    if (window.RTF_CLOSET && window.RTF_CLOSET.focus) window.RTF_CLOSET.focus(ctx, slot);
    if (!onScreen()) enter();
    openLook(ctx || 'street');
    return true;
  },
  /* what the account has done, for the card's back: careers, the best legacy,
     rings, MVPs and All-Star nods, off the Hall cards the account keeps */
  cardStats: function(){
    var st = store(), hof = st.hof || [], n = function(c, k){ var a = (c.awards || []).filter(function(x){ return x.k === k; })[0]; return a ? a.n : 0; };
    var o = { careers: hof.length + (st.cur && !st.cur.retired ? 1 : 0), best: 0, rings: 0, mvp: 0, star: 0 };
    hof.forEach(function(c){ o.best = Math.max(o.best, +c.score || 0); o.rings += n(c, 'champ'); o.mvp += n(c, 'mvp'); o.star += n(c, 'star'); });
    return o;
  },
  /* check-career.mjs only: the road the start button would play, which the
     builder deliberately never shows. */
  previewRoad: function(){ return form && form.start !== 'hs' && form.start !== 'kid' && C.roadStory ? C.roadStory(preview()) : []; },
  openVault: function(){ enter(); openVault(); },
  /* check-career.mjs only: the share card for the Hall card on screen. */
  drawCard: function(){ var l = store().last; return l ? drawCard(l) : null; },
  /* check-career only: who the player is, from the one source, for the
     career in progress or the newest card */
  ident: function(which){ var st = store(), src = which === 'last' ? st.last : st.cur; if (!src) return null; var i = ident(src); return { key: i.key, name: i.name, num: i.num, numText: i.numText, pos: i.pos, c1: i.c1, c2: i.c2, ovr: i.ovr, club: i.club }; },
  /* check-career.mjs only: the life card as it is shared, and a finished
     life put on the end screen the way a press that ended it does. */
  drawLife: function(){ var l = store().last; return l && l.lc ? drawLife(l) : null; },
  lifeShareText: function(){ var l = store().last; return l && l.lc ? lifeShareText(l.lc) : null; },
  finish: function(){ if (store().cur) finish(); },
  /* modes-ui.js calls this when Pro arrives or goes, so the builder redraws. */
  proChanged: function(){ if (onScreen() && !store().cur && !store().last) { if (form && (form.start === 'hs' || form.start === 'kid') && !proOpen()) form.start = 'gen'; render(); } },
};

/* ?go=career: THE "CONTINUE CAREER" SHORTCUT (the app icon's long press, the
   owner's batch 6). It opens the saved career the way the front page's
   Continue button does, and nothing else: with no career in progress, or a
   finished one, the page stays where a normal open lands. It opens no guide.
   The query is taken off once read, so a reload or Back lands on the front
   page like any other visit. */
function goLink(){
  if (!/[?&]go=career(?:&|$)/.test(location.search || '')) return false;
  try {
    var q = location.search.replace(/([?&])go=career(?=&|$)&?/, '$1').replace(/[?&]$/, '');
    history.replaceState(null, '', location.pathname + q + location.hash);
  } catch (e) {}
  var L = store().cur;
  if (!L || L.retired || onScreen()) return false;
  open();
  return true;
}

function boot(){
  var a = P.auth && P.auth();
  if (a && a.onChange && !boot.wired) { boot.wired = true; a.onChange(claimGuests); claimGuests(); }
  renderHero();
  if (!league()) { setTimeout(boot, 250); return; }
  renderHero();
  goLink();
}
boot();
/* THE INSTALLED APP (batch 6). The service worker (hoops/sw.js) makes the game
   open like an app and open with no signal. It is registered here, on the
   game's own page and nowhere else, scoped to hoops/. A page served without a
   secure origin cannot register one, and nothing changes there.
   NO INSTALL PROMPT BY ITSELF (the owner's call): the browser's own offer is
   held back, and nothing in the game asks. A player installs from the
   browser's menu. Run The Floor is unlaunched, and asking would be launching. */
(function(){
  if (typeof window === 'undefined') return;
  window.addEventListener('beforeinstallprompt', function(e){ e.preventDefault(); heldInstall = e; });
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  if (!/\/hoops\/(index\.html)?$/.test(location.pathname)) return;
  var go = function(){ try { navigator.serviceWorker.register('sw.js', { scope: './', updateViaCache: 'none' }).catch(function(){}); } catch (e) {} };
  if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
})();
/* the top bar's coin pill opens the locker, which only now exists */
if (window.RTF_PAGE && window.RTF_PAGE.coins) window.RTF_PAGE.coins();
})();
