/* Season 2 of the Tour Pass (Hallows & Harvest), Season 3 (Winter Wonderlinks), and every season after them.
 *
 *   (nohup python3 -m http.server 8099 &)
 *   node golf/check-pass-season.mjs
 *
 * The reward tables were written for Season 1 and nothing said which season they belonged to, so on
 * Oct 5 the game would have served Season 1 again: the Beach Shades and the Floppy Hat, and the
 * "one-season-only" Tour Pass Plate and Champion Aura handed to the same buyers a second time. Nothing
 * throws when that happens. What breaks is a promise, and the only person who notices is a paying player.
 *
 * So this holds the season table to what the pass sells:
 *
 *   VALUE      every pack, shard and spin Season 1 paid is still paid, at the same tier, and no tier
 *              pays fewer coins. The one exception is a Pro pack a season names in `swap` (owner, Oct
 *              2026): it is traded for that tier's exclusive, so the tier must carry one, and it keeps
 *              its spin and shard. Seasons 2 and 3 swap exactly tiers 10, 45, 48 and 53.
 *   EXCLUSIVE  every item on a season's track is on that track only: price 0, in no pack pool, in no
 *              drop, on no other season, carrying no stat boost, and never offered for coins.
 *   DRAWN      every item actually renders. A hat id with no sprite silently falls back to the plain
 *              cap, which is a reward that looks like nothing.
 *   CALENDAR   October sells the Spooky pack, November the Harvest pack, December the Winter pack, and
 *              the Tour Pass's seasonal packs follow the month. In a month with no seasonal pack (January,
 *              in Season 3) the pass's own packs are Tour packs and a saved seasonal credit opens as the
 *              plain Seasonal Pack, at Tour odds, so nothing is ever a pack nobody can open.
 *   SEASONAL PACKS copy the Summer pack's price, odds and pity exactly (the ladder is not re-tuned).
 *   LAUNCH     the launch popup sells the pass (the owner, 2026-12-04): on the season's first visit everybody who has
 *              played a round sees it (the owner, 2026-12-08: never a new player's first screen), with Buy first (the price read from TOURPASS), then the track, then Let's
 *              play, then a "Don't show me this again" box. Unticked, it comes back 24 hours later and not before.
 *              Ticked, never again that season, while the next season still announces itself. A pass owner sees no buy
 *              button and no repeat. It never opens over another sheet. Checkout is stubbed: nothing goes out.
 *              In a winter season Buy is dressed for Christmas (the owner: "Don't do gold"), and its lights hold still
 *              under reduced motion.
 *   MOUNTAIN   the Tour Pass page (the owner, 2026-12-23: "i love the mountain"): one trail of sixty tiers, no page
 *              scroll on a desktop, and ONE action button on the first screen at every size. Claim takes a reward in
 *              one tap; with nothing to claim it says "Play Now for more rewards" and closes the pass; without the
 *              pass it says "Get the Tour Pass" with TOURPASS's price. The offer's coins and packs are TOURPASS's own
 *              and the home pass card's, never a sum. A tapped reward goes on the panel's golfer. Nothing overlaps,
 *              every target is 44px, and no sheet opens by itself.
 *   COUNTDOWN  the next season's countdown on the First Tee home shows in a season's last 14 days, only when the
 *              next season is written, names its number and nothing it holds, opens the Tour Pass, and leaves
 *              on its own at Eastern midnight.
 *
 * The date is moved with Playwright's clock, so passSeason() and dropLive() read it exactly as they read a
 * real one. The instrumented copy is golf/__test_pass.html, removed in a finally.
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const HOST = process.env.HOST || 'http://localhost:8099';
const SRC = ROOT + '/golf/index.html';
const PROBE = ROOT + '/golf/__test_pass.html';

let bad = 0;
const ok = (n, p, x) => { if (!p) bad++;
  console.log((p ? '  ok   ' : ' FAIL  ') + n + (x !== undefined ? '   ' + JSON.stringify(x).slice(0, 260) : '')); };
const V4 = (t) => { let x = 0; for (let i = 1; i <= t; i++) x += 95 + 2 * (i - 1) + 0.38 * (i - 1) * (i - 1); return Math.round(x); }, V4_60 = V4(60);
const head = (t) => console.log('\n' + t + '\n' + '-'.repeat(t.length));

const HOOK = `
window.__P = {
  signIn(){ sbUser={id:'pass-rig', email:'rig@example.com'}; window._PACKSTEST=true;
    var never=function(){ return {then:function(){ return this; }, catch:function(){ return this; }}; };
    sb={ from:function(){ return {select:function(){ return {eq:function(){ return {limit:never}; }, order:function(){ return {limit:never}; }, limit:never}; }}; }, rpc:never, functions:{invoke:never} };
    _walletCache={paid:0, lifePurchased:0, lifeGranted:0, tokens:0, passActive:true, passPeriod:'S'+passSeason().n};
    try{ cloudPush=function(){}; }catch(e){} },
  season(){ return passSeason(); },
  swap(n){ return ((PASS_SEASONS[n]||{}).swap||{}); },
  tables(){ var out={};
    [1,2,3,4].forEach(function(n){ var L={free:[],prem:[]};
      for(var t=1;t<=PASS_TIERS;t++){ L.free.push(passTierReward(t,'free',n)); L.prem.push(passTierReward(t,'prem',n)); }
      out[n]=L; });
    out.base={free:[],prem:[]};
    for(var t=1;t<=PASS_TIERS;t++){ out.base.free.push(passBaseReward(t,'free')); out.base.prem.push(passBaseReward(t,'prem')); }
    return out; },
  items(){ var out=[];
    Object.keys(PASS_SEASONS).forEach(function(n){ var d=PASS_SEASONS[n], lanes=d.legacy?(d.excl||{}):{prem:d.items};
      ['free','prem'].forEach(function(lane){ var m=lanes[lane]||{}; Object.keys(m).forEach(function(t){ out.push({season:+n,lane:lane,tier:+t,cat:m[t].cat,id:m[t].id,name:m[t].name});
        if(m[t].also) out.push({season:+n,lane:lane,tier:+t,cat:m[t].also.cat,id:m[t].also.id,name:m[t].also.name}); }); }); });
    return out; },
  audit(cat,id){
    var listed=(cosmeticItems(cat)||[]).some(function(o){ return o.id===id; });
    var drawn=false;
    if(cat==='hw') drawn=!!PXG_HATS[id]; else if(cat==='ew') drawn=!!PXG_EYEWEAR[id];
    else if(cat==='club') drawn=!!(PXG_CLUBS[id]&&PXG_CLUB_PAL[id]&&CLUBS_BY[id]); else if(cat==='top') drawn=!!(PXG_TOPS[id]&&PXG_TOP_PAL[id]);
    else if(cat==='cleats') drawn=!!(PXG_CLEATS[id]&&PXG_CLEATS_PAL[id]); else if(cat==='leg') drawn=!!(PXG_LEGS[id]&&PXG_LEG_PAL[id]);
    else if(cat==='ball') drawn=!!(PXG_BALL[id]&&PXG_BALL_PAL[id]); else if(cat==='pat') drawn=!!PXPAT_BY[id];
    else if(cat==='fx') drawn=!!PXFX_BY[id]; else if(cat==='body') drawn=!!BODY_SKINS[id]; else if(cat==='plate') drawn=!!PLATE_STYLE[id]; else if(cat==='cardbg') drawn=!!CARDBG_ART[id];
    var inPool=packPool().some(function(e){ return e.cat===cat && e.id===id; });
    var inDrop=!!DROP_BY_ITEM[cat+'|'+id], reward=cosRewardOnly(cat,id), boost=!!COS_BOOST[cosKey(cat,id)];
    return {listed:listed, drawn:drawn, base:cosmeticPriceBase(cat,id), price:cosmeticPrice(cat,id), packOnly:cosPackOnly(cat,id),
      inPool:inPool, inDrop:inDrop, reward:reward, boost:boost, buy:cosBuy(cat,id).msg}; },
  /* the rendered golfer really differs from the plain one, so the item is on the sprite and not a fallback */
  worn(cat,id){ var lk=(COS_CATS.find(function(c){ return c.k===cat; })||{}).lookKey; if(!lk) return null;
    if(cat==='plate'||cat==='cardbg') return null;
    var plain=Object.assign({},DEFLOOK), on=Object.assign({},DEFLOOK); on[lk]=id; if(cat==='hw') on.cap=true;
    if(cat==='fx') return !!PXFX_PARTS[id] || !!PXFX_BY[id];
    var a=pxGolferCanvas(plain).toDataURL(), b=pxGolferCanvas(on).toDataURL(); return a!==b; },
  bg(id){ var cv=pxCardBgCanvas(id), x=cv.getContext('2d'), d=x.getImageData(0,0,cv.width,cv.height).data, cols=new Set();
    for(var i=0;i<d.length;i+=16) cols.add(d[i]+','+d[i+1]+','+d[i+2]); return cols.size; },
  tile(cat,id,store){ S.overlay=store?'shop':null; var o=(cosmeticItems(cat)||[]).find(function(x){ return x.id===id; })||{id:id,name:id};
    var h=cosTileHTML(cat,o); S.overlay=null; return h; },
  packs(){ var out={}; ['summer','spooky','harvest','winter','tour'].forEach(function(k){ var p=PACK_TYPES[k]; out[k]=p?{price:p.price,odds:p.odds,pityEpic:p.pityEpic,pityLeg:p.pityLeg,bias:p.dropBias||0,drop:p.dropId||null,art:!!PACK_PAL_OVR[k]}:null; }); return out; },
  calendar(){ return {live:packTierList(), passTier:passPackTier(), opensAs:packType('seasonal').id, drop:(liveThemedDrop()||{}).id||null, theme:passThemeNow(), season:passSeason().n,
    winterInPool:packPool().some(function(e){ return e.cat==='hw'&&e.id==='elf'; }),
    harvestInPool:packPool().some(function(e){ return e.cat==='hw'&&e.id==='turkey'; }),
    spookyInPool:packPool().some(function(e){ return e.cat==='hw'&&e.id==='witch'; })}; },
  drops(){ return DROPS.filter(function(d){ return d.id==='spooky'||d.id==='harvest'; }).map(function(d){
    var r=DROP_REWARDS[d.id]||{};
    return {id:d.id, window:d.window, items:d.items.map(function(ci){ return {cat:ci[0],id:ci[1],base:cosmeticPriceBase(ci[0],ci[1]),listed:(cosmeticItems(ci[0])||[]).some(function(o){return o.id===ci[1];})}; }),
      reward:(r.items||[]).map(function(it){ return {cat:it.cat,id:it.id,listed:(cosmeticItems(it.cat)||[]).some(function(o){return o.id===it.id;}),bg:!!CARDBG_ART[it.id]}; }), coins:r.coins||0}; }); },
  /* credits are one pool: old per-pack counters fold in, and whatever is in the pool opens as the live pack */
  pool(n){ var p=packState(); p.summerEarned=(p.summerEarned||0)+n; packSave(p);
    var before=packCredits('seasonal'), m1=mergeSeasonalCredits(), m2=mergeSeasonalCredits();
    grantFreePack(1,{tier:'seasonal',silent:true});
    return {before:before, m1:m1, m2:m2, pool:packCredits('seasonal'), asLive:liveSeasonalPackId()?packCredits(liveSeasonalPackId()):null,
      live:liveSeasonalPackId(), opensAs:packType('seasonal').id}; },
  claimAll(){ var s=passState(); s.xp=passXpForTier(PASS_TIERS); passSave(s); var got=passClaimAll(); var own=coinState().owned;
    var cs=[]; got.forEach(function(r){ [r.cos,r.cos2].forEach(function(c){ if(c) cs.push({cat:c.cat,id:c.id,owned:!!own[cosKey(c.cat,c.id)]}); }); });
    return {n:got.length, cos:cs}; },
  /* the whole page as a player WITHOUT the pass sees it */
  sales(){ var had=_walletCache.passActive; _walletCache.passActive=false;
    var d=document.createElement('div'); document.body.appendChild(d); S.overlay='tourpass'; overlayTourPass(d);
    var t=d.innerText; d.remove(); S.overlay=null; _walletCache.passActive=had; return t; },
  launch(){ var d=document.createElement('div'); document.body.appendChild(d); overlaySeasonLaunch(d); var t=d.innerText.replace(/\\s+/g,' '); var n=d.querySelectorAll('.sl-th').length; d.remove(); return {txt:t, thumbs:n}; },
  launchGate(){ try{ localStorage.removeItem('bag_s2_launch_seen'); localStorage.removeItem('bag_s3_launch_seen'); }catch(e){} return {owed:seasonLaunchOwed(), pending:s1LaunchPending(), key:seasonLaunchKey(passSeason().n)}; },
  /* ---- overtime, stamps, holiday XP, Pass challenges ---- */
  setXp(xp){ var s=passState(); s.xp=xp; passSave(s); return {x:passTierX(xp), t:passTierAt(xp), claim:passClaimable()}; },
  xpAt(t){ return passXpForTierX(t); },
  consts(){ return {tiers:PASS_TIERS, otMax:PASS_OT_MAX, otCost:PASS_OT_COST, stamp:PASS_STAMP_TIER, marks:PASS_MARKS}; },
  histReset(){ try{ localStorage.removeItem(acctKey('bag_passhist')); }catch(e){} return passHist(); },
  hist(){ return passHist(); },
  /* ---- the New Year drop and the Winter Shop (2026-12-04) ---- */
  winterLines(){ var LAD={hw:[1,2,3,4],ew:[1,2,3,4],ball:[1,2,3,4],cleats:[1,2,3,4],club:[1,3,4,5]}, RI={common:0,rare:1,epic:2,legendary:3};
    var passNames={}; Object.keys(PASS_SEASONS).forEach(function(n){ var d=PASS_SEASONS[n], lanes=d.legacy?(d.excl||{}):{prem:d.items};
      ['free','prem'].forEach(function(l){ var m=lanes[l]||{}; Object.keys(m).forEach(function(t){ [m[t],m[t].also].forEach(function(c){ if(c&&c.name) passNames[String(c.name).toLowerCase()]=1; }); }); }); });
    return [['newyear',NEWYEAR_LINE],['wintershop',WINTERSHOP_LINE]].map(function(x){ var d=DROPS.find(function(q){ return q.id===x[0]; });
      return {id:x[0], window:d&&d.window, n:d?d.items.length:0, items:x[1].map(function(o){ var A=window.__P.audit(o.cat,o.id), b=COS_BOOST[cosKey(o.cat,o.id)]||null, pts=0;
        if(b) for(var k in b) pts+=b[k]; var rar=packRarityOf(A.base), want=LAD[o.cat]?LAD[o.cat][RI[rar]]:0;
        return {cat:o.cat,id:o.id,name:o.name,row:o.price,base:A.base,rar:rar,pts:pts,want:want,clubRar:o.cat==='club'?(CLUBS_BY[o.id]||{}).rar:null,
          listed:A.listed,drawn:A.drawn,worn:window.__P.worn(o.cat,o.id),inDrop:DROP_BY_ITEM[o.cat+'|'+o.id]===x[0],
          pass:!!passItemOf(o.cat,o.id), passName:!!passNames[String(o.name).toLowerCase()], packOnly:A.packOnly, reward:A.reward}; })}; }); },
  winterLive(){ var live=DROPS.filter(function(d){ return dropLive(d); }).map(function(d){ return d.id; });
    var pool=packPool(), inPool=function(c,i){ return pool.some(function(e){ return e.cat===c&&e.id===i; }); };
    return {today:todayKey(), newyear:live.indexOf('newyear')>=0, wintershop:live.indexOf('wintershop')>=0,
      nyPool:NEWYEAR_LINE.every(function(o){ return inPool(o.cat,o.id); }), nyNone:NEWYEAR_LINE.every(function(o){ return !inPool(o.cat,o.id); }),
      wsPool:WINTERSHOP_LINE.every(function(o){ return inPool(o.cat,o.id); }), wsNone:WINTERSHOP_LINE.every(function(o){ return !inPool(o.cat,o.id); })}; },
  /* a stale season's state sitting in storage, as a device carries it across a season boundary */
  staleSeason(n, tier){ LS.set(acctKey('bag_tourpass'), {season:n, xp:passXpForTierX(tier), pro:false, curveV:PASS_CURVE_V, claimed:{free:[],prem:[]}});
    var cur=passState(); return {hist:passHist(), now:cur.season, xp:cur.xp}; },
  histFrom(obj){ passHistFromState(obj); return passHist(); },
  mergeHist(a,b){ return mergePassHist(a,b); },
  stamps(){ return {list:passStamps(), code:passStampsCode(), html:passStampsHTML(), decoded:passStampsDecode(passStampsCode()), look:lookForBoard().stamps||null}; },
  card(){ var d=document.createElement('div'); d.innerHTML=playerCardHTML({self:true, name:'Rig', look:S.look||DEFLOOK, rep:'Amateur'}); var st=d.querySelector('.pcstamps'); return st?st.textContent:null; },
  curveNow(){ return PASS_CURVE_V; },
  otherCard(code){ var d=document.createElement('div'); d.innerHTML=playerCardHTML({self:false, uid:'x', name:'Other', look:Object.assign({},DEFLOOK,{stamps:code}), rep:'Amateur'}); var st=d.querySelector('.pcstamps'); return st?st.textContent:null; },
  event(){ return {now:(passEventNow()||{}).id||null, mult:passEventMult(), soon:(passEventSoon(3)||{e:{}}).e.id||null, line:passEventLine().replace(/<[^>]+>/g,''), chip:passEventChip().replace(/<[^>]+>/g,'')}; },
  addXp(n, boost){ try{ var w=wheelState(); w.boostUntil=boost?Date.now()+600000:0; wheelSave(w); }catch(e){}
    var before=passState().xp;
    passAddXp(n); var after=passState().xp; S._passPop=null; return after-before; },
  eventNote(){ var got=[]; var t0=window.toast; window.toast=function(h){ got.push(String(h).replace(/<[^>]+>/g,' ')); };
    try{ Object.keys(localStorage).forEach(function(k){ if(k.indexOf('bag_passev_')>=0) localStorage.removeItem(k); }); }catch(e){}
    maybePassEventNote(); maybePassEventNote(); return new Promise(function(r){ setTimeout(function(){ window.toast=t0; r(got); }, 1700); }); },
  chalReset(){ try{ localStorage.removeItem(acctKey('bag_passchal')); }catch(e){} },
  chal(){ var st=passChalState(); return {theme:(passChalTheme()||{}).name||null, set:passChalSet().map(function(c){ return {id:c.id,grp:c.grp||null,metric:c.metric,target:c.target,xp:c.xp,label:c.label}; }), prog:st.prog, done:st.done, week:st.week, season:st.season}; },
  /* drive a metric through the REAL hook the game calls, and report the Pass XP it paid */
  hit(metric, n){ var t0=window.toast; window.toast=function(){}; var s0=passState().xp;
    if(metric==='dailyUnder'||metric==='packsOpened') passChalProgress(metric,n); else questWeekly(metric,n);
    window.toast=t0; S._passPop=null; return passState().xp-s0; },
  mergeChal(a,b){ return mergePassChal(a,b); },
  /* a tab left open across a season change: the wallet still holds last season's pass */
  stale(){ var w=_walletCache, n=passSeason().n, out={season:n};
    try{ localStorage.removeItem(acctKey('bag_tourpass')); localStorage.removeItem(acctKey('bag_pass')); }catch(e){}
    _walletCache=Object.assign({},w,{passActive:true, passPeriod:'S'+(n-1)});
    out.active=dailyPassActive(); out.pro=passProActive(); var s=passState(); out.mark=!!s.pro; out.markS=s.proS||'';
    out.claimable=passClaimable();
    _walletCache=Object.assign({},w,{passActive:false, passPeriod:''});
    out.hadOldMark=passHadPro(n,{pro:true}); out.hadS1Mark=passHadPro(1,{pro:true}); out.hadNewMark=passHadPro(n,{pro:true,proS:'S'+n});
    // a FREE player's tab left open across the change: runtour_wallet said pass_period S<n-1>, pass_active false
    _walletCache=Object.assign({},w,{passActive:false, passPeriod:'S'+(n-1)}); out.freeStale=passHadPro(n-1,{pro:false});
    _walletCache=Object.assign({},w,{passActive:true, passPeriod:'S'+(n-1)}); out.buyerStale=passHadPro(n-1,{pro:false});
    _walletCache=Object.assign({},w,{passActive:true, passPeriod:'S'+n});
    out.liveActive=dailyPassActive(); var s2=passState(); out.liveMarkS=s2.proS||'';
    out.merged=mergeTourPass({season:n,xp:0,pro:true,curveV:PASS_CURVE_V,claimed:{free:[],prem:[]}}, {season:n,xp:0,pro:true,proS:'S'+n,curveV:PASS_CURVE_V,claimed:{free:[],prem:[]}}).proS;
    _walletCache=w; try{ localStorage.removeItem(acctKey('bag_tourpass')); }catch(e){} return out; },
  /* ---- the Oct 5 gate, saved seasonal packs, season-end settlement ---- */
  gate(){ return {on:passSystemsOn(), chal:passChalSet().length, chalHTML:passChalHTML(), stamps:passStampsHTML({1:40}), code:passStampsCode(),
    spookyLive:packTierLive('spooky'), spookyDrop:!!dropReward(dropById('spooky')), live:liveSeasonalPackId(), tease:PASS_NEXT_TEASE}; },
  savedCard(){ var n=packShopNode(); var c=n.querySelector('[data-savedseasonal]'); return c?c.textContent.replace(/\\s+/g,' '):null; },
  openSaved(){ var before=packCredits('seasonal'), c0=coinBalance(); var t0=window.toast, msg=[]; window.toast=function(h){ msg.push(String(h)); };
    try{ startPackDeal({pack:'seasonal'}); }catch(e){ msg.push('ERR '+e.message); } window.toast=t0;
    var after=packCredits('seasonal'); S.overlay=null; S.packDeal=null; return {before:before, after:after, coins:c0-coinBalance(), msg:msg}; },
  seasonalCredits(n){ var p=packState(); p.seasonalSpent=(p.seasonalEarned||0)+0; p.seasonalEarned=(p.seasonalEarned||0); packSave(p);
    if(n>0) grantFreePack(n,{tier:'seasonal',silent:true}); return packCredits('seasonal'); },
  settleReset(){ S.screen='setup'; ['bag_passprev','bag_passsettled','bag_passsettle_note','bag_pass'].forEach(function(k){ try{ localStorage.removeItem(acctKey(k)); }catch(e){} }); },
  /* off the title screen while rigging: the title's own popup queue settles on its own, and would win the race */
  settleRig(n, tier, free, prem, pro){ S.screen='setup'; S.overlay=null; LS.set(acctKey('bag_tourpass'), {season:n, xp:passXpForTier(tier), pro:!!pro, curveV:PASS_CURVE_V, claimed:{free:free||[], prem:prem||[]}});
    passState(); return passArchive(); },
  passBought(n){ LS.set(acctKey('bag_pass'), {claimed:'S'+n}); },
  settle(){ var c0=coinBalance(); var paid=passSettle(); var out={}; Object.keys(paid).forEach(function(k){ out[k]=paid[k].length; });
    return {paid:out, coins:coinBalance()-c0, ledger:passSettled()}; },
  expect(n, from, to, lane){ var c=0; for(var t=from;t<=to;t++){ c+=(passTierReward(t,lane,n).coins||0); } return c; },
  settleNote(){ S.screen='title'; S.overlay=null; maybePassSettleNote(); var ov=S.overlay, sum=S.passClaimSummary;
    var d=document.createElement('div'); if(ov==='passclaim'){ overlayPassClaim(d); } var t=d.textContent.replace(/\\s+/g,' ');
    S.overlay=null; S.passClaimSummary=null; return {ov:ov, settled:sum&&sum.settled, n:sum&&sum.n, txt:t}; },
  mergeArchive(a,b){ return mergePassArchive(a,b); },
  mergeSettled(a,b){ return mergePassSettled(a,b); },
  archiveFrom(obj){ passArchiveNote(obj); return passArchive(); },

  homeCard(){ return tourPassCard().textContent.replace(/\\s+/g,' '); },
  chalHTML(){ return passChalHTML().replace(/<[^>]+>/g,' ').replace(/\\s+/g,' '); },
  board(){ var n=challengesNode(); return n?n.textContent.replace(/\\s+/g,' '):''; },
  trackPage(){ var d=document.createElement('div'); document.body.appendChild(d); S.overlay='tourpass'; overlayTourPass(d);
    var q=function(x){ var e=d.querySelector(x); return e?e.textContent.replace(/\\s+/g,' '):null; };
    // the sheets open from their buttons; a season without one of them has no button for it
    var on=0, sheet=function(id){ var b=d.querySelector('[data-sheet="'+id+'"]'); if(!b) return null; b.click(); var e=d.querySelector('.tpm-s-'+id), t=e?e.textContent.replace(/\\s+/g,' '):null; if(id==='ot') on=d.querySelectorAll('.tpm-otm.on').length; var x=d.querySelector('[data-shut]'); if(x) x.click(); return t; };
    var ring=d.querySelector('.tpm-ring'), sb=d.querySelector('[data-sheet="stamp"]');
    var out={head:ring.textContent+' '+ring.getAttribute('aria-label'), xp:q('.tpm-xp'), ev:q('.tpm-ev'), auto:d.querySelectorAll('.tpm-sheet').length, chal:sheet('chal'), stamps:sheet('stamp'), ot:sheet('ot'), otOn:on, stampTag:!!sb&&/tier 30/.test(sb.textContent+' '+(sb.getAttribute('aria-label')||''))};
    d.remove(); S.overlay=null; return out; },
  /* the next season's countdown on the First Tee home: what it says, where it sits, what it opens */
  cd(){ S.overlay=null; S.ftSheetOpen=false; S.screen='title'; render(); var e=document.querySelector('.ft-cd'); if(!e) return null;
    var r=e.getBoundingClientRect(), box=function(q){ var x=document.querySelector(q); if(!x) return null; var b=x.getBoundingClientRect(); return {t:b.top,b:b.bottom,l:b.left,r:b.right}; };
    return {txt:e.innerText.replace(/\\s+/g,' ').trim(), aria:e.getAttribute('aria-label'), tag:e.tagName, acc:e.style.getPropertyValue('--acc').trim(),
      want:(PASS_SEASONS[passSeason().n+1]||{}).accent||null, inRcol:!!e.closest('.ft-rcol'), inTee:!!e.closest('.ft-tee'),
      afterCard:!!(e.previousElementSibling&&e.previousElementSibling.classList.contains('ft-tdpass')), inBar:!!(e.parentElement&&e.parentElement.classList.contains('ft-today')),
      box:{t:r.top,b:r.bottom,l:r.left,r:r.right}, vw:innerWidth, vh:innerHeight, fig:box('.ft-fig'), doors:[].map.call(document.querySelectorAll('.ft-door'),function(d){ var b=d.getBoundingClientRect(); return {t:b.top,b:b.bottom,l:b.left,r:b.right}; })}; },
  cdOpen(){ var e=document.querySelector('.ft-cd'); if(!e) return null; e.click(); var o=S.overlay; S.overlay=null; render(); return o; },
  cdSecret(n){ var d=PASS_SEASONS[n]||{}, out=[]; if(d.name) out.push(d.name);
    window.__P.items().forEach(function(i){ if(i.season===n && i.name) out.push(i.name); }); return out; },
  cdNow(){ var e=document.querySelector('.ft-cd'), p=document.querySelector('.ft-today .ft-tdpass .ft-tdk'); return {cd:e?e.innerText.replace(/\\s+/g,' ').trim():null, card:p?p.textContent:null, season:passSeason().n, ov:S.overlay}; },
  /* ---- the launch popup that sells the pass ---- */
  lpReset(fresh){ var n=passSeason().n; [seasonLaunchKey(n), seasonLaunchOffKey(n)].forEach(function(k){ localStorage.removeItem(k); localStorage.removeItem(acctKey(k)); });
    // a player who has played a round (the popup waits for one); fresh: nothing played on this device
    if(fresh){ localStorage.removeItem('bag_played1'); localStorage.removeItem('bag_putt_seen'); } else LS.set('bag_played1',true);
    // off the title while rigging, or the title's own popup timer opens it first
    S._loginPending=false; S._slOff=false; S.overlay=null; S.screen='setup'; render(); return n; },
  lpAs(who){ try{ _sbAuthKnown=true; }catch(e){} window.__lpCalls=[];
    var never=function(){ return {then:function(){ return this; }, catch:function(){ return this; }}; };
    sb.functions={ invoke:function(name,a){ window.__lpCalls.push(name+':'+((a&&a.body&&a.body.package_id)||'')); return never(); } };
    sbUser=(who==='guest')?null:{id:'lp-'+who, email:'lp@example.com'};
    _walletCache=(who==='guest'||who==='pending')?null:{paid:0, lifePurchased:0, lifeGranted:0, tokens:0, passActive:who==='own', passPeriod:'S'+passSeason().n};
    return who; },
  lpTry(pre){ S.overlay=pre||null; S.screen='title'; render(); maybeS1LaunchPopup(); var o=document.querySelector('.ov.slov');
    return {ov:S.overlay, up:!!o, season:passSeason().n, pending:s1LaunchPending(),
      btns:o?[].map.call(o.querySelectorAll('.s1wrap button'), function(b){ return b.innerText.replace(/\s+/g,' ').trim(); }):[],
      gold:o?[].map.call(o.querySelectorAll('.s1wrap .s1store'), function(b){ return b.innerText.replace(/\s+/g,' ').trim(); }):[],
      xmas:(function(){ var b=o&&o.querySelector('.sl-buy'); if(!b) return null; var c=getComputedStyle(b), r=b.getBoundingClientRect(), tr=o.querySelector('.sl-track').getBoundingClientRect();
        return {on:b.classList.contains('xmasbuy'), ink:c.color, edge:c.borderTopColor, holly:!!b.querySelector('.xholly'), big:r.width*r.height>tr.width*tr.height, first:r.top<tr.top,
          twinkle:getComputedStyle(b,'::after').animationName}; })(),
      box:o?(o.querySelector('.sl-off')||{innerText:null}).innerText:null, want:'$'+TOURPASS.usd.toFixed(2)}; },
  lpClose(tick, how){ var o=document.querySelector('.ov.slov'); if(!o) return null; if(tick){ var i=o.querySelector('.sl-off input'); i.click(); }
    // a re-render while it is up (the wallet answering) keeps the tick
    render(); o=document.querySelector('.ov.slov');
    o.querySelector(how==='play'?'.play':'.x').click();
    var n=passSeason().n; return {ov:S.overlay, off:LS.get(seasonLaunchOffKey(n),false), offAcct:LS.get(acctKey(seasonLaunchOffKey(n)),false), seen:LS.get(seasonLaunchKey(n),null)}; },
  lpBuy(){ var b=document.querySelector('.ov.slov .sl-buy'); if(!b) return null; b.click(); var r={calls:window.__lpCalls.slice(), ov:S.overlay, mode:S.acctMode}; S.overlay=null; render(); return r; },
  lpTwinkle(){ var b=document.querySelector('.ov.slov .sl-buy'); return b?getComputedStyle(b,'::after').animationName:null; },
  lpPlayed(){ return {played:playedOnce(), flag:LS.get('bag_played1',false), screens:Object.keys(PLAYED_SCREENS).sort().join()}; },
  boostRun(startTier){ var ps=passState(); ps.xp=startTier>0?passXpForTier(startTier)+10:0; passSave(ps);
    localStorage.removeItem(acctKey('bag_pass')); maybePassRewards(); var t1=passTierAt(passState().xp);
    maybePassRewards(); var t2=passTierAt(passState().xp);
    return {n:passSeason().n, bt:passBoostTiers(), b2:passBoostTiers(2), t1:t1, t2:t2}; },
  saleNow(){ return {live:winterSaleLive(), today:todayKey()}; },
  saleTry(cat,id,coins){ var before=coinBalance(); if(coins) addBonusCoins(coins,{silent:true,nolog:true});
    var s=coinState(); delete s.owned[cosKey(cat,id)]; coinSave(s);
    var bal=coinBalance(), want=winterSalePrice(cat,id), full=cosmeticPrice(cat,id), r=cosBuy(cat,id);
    return {ok:r.ok, msg:r.msg||'', paid:bal-coinBalance(), want:want, full:full, open:winterSaleOpen(cat,id), on:winterSaleOn(cat,id), owned:cosOwned(cat,id)}; },
  saleTile(cat,id){ S.overlay='shop'; S.shopSec='drops'; S.shopDrop='wintershop'; render();
    var t=document.querySelector('[data-tile][data-cat="'+cat+'"][data-id="'+id+'"]'); var txt=t?t.textContent.replace(/\s+/g,' ').trim():null;
    if(t) shopTileClick(t); var pv=S.shopPreview?Object.assign({},S.shopPreview):null;
    var card=document.querySelector('#pv-pass'), buy=document.querySelector('#pv-buy');
    var out={tile:txt, pv:pv, passBtn:card?card.innerText.trim():null, buyBtn:!!buy};
    S.shopPreview=null; S.overlay=null; render(); return out; },
  /* the comeback offer (2026-12-10): hist is the server's answer (null: not answered), arc the season archive */
  cbSet(hist, arc){ _passHist=hist; _passHistUid=sbUser?sbUser.id:null; LS.set(acctKey('bag_passprev'), arc||{}); return passComeback(); },
  cbView(){ S.overlay=null; S.screen='title'; render();
    var cb=document.querySelector('.ft-cb'), q=function(x){ var e=cb&&cb.querySelector(x); return e?e.innerText.replace(/\\s+/g,' ').trim():null; };
    var card=cb?{k:q('.ft-cbk'), t:q('.ft-cbt'), s:q('.ft-cbs'), v:q('.ft-cbv'), buy:q('.ft-cbbuy'), thumbs:cb.querySelectorAll('.ft-cbth').length}:null, row=!!document.querySelector('.ft-tdpass');
    var d=document.createElement('div'); document.body.appendChild(d); S.overlay='tourpass'; overlayTourPass(d); var sub=(d.querySelector('.tpm-sub')||{innerText:''}).innerText; d.remove();
    S.overlay=null; var L=window.__P.launch().txt;
    return {card:card, row:row, page:sub, launch:L, offer:puttHost().passOffer()}; },
  cbHide(){ S.overlay=null; S.screen='title'; render(); var x=document.querySelector('.ft-cb .ft-cbx'); if(x) x.click(); var r={card:!!document.querySelector('.ft-cb'), row:!!document.querySelector('.ft-tdpass')}; LS.set(acctKey('bag_cb_hide'),''); return r; },
  cbBuy(){ S.overlay=null; S.screen='title'; render(); window.__lpCalls=[]; var b=document.querySelector('.ft-cb .ft-cbbuy'); if(b) b.click(); return window.__lpCalls.slice(); },
  /* ---- the mountain: a player of each kind, on the real page. It goes straight to the pass: closing an open sheet
     first would step history back over the new one ---- */
  mtAs(who){ S._loginPending=false; S._slOff=false; window.__P.lpAs(who==='guest'?'guest':who==='free'||who==='freeclaim'?'free':'own'); LS.set('bag_played1',true);
    S.screen='protour'; if(who!=='guest'){ var own=who==='claim'||who==='none'||who==='many', T=own?20:7, A=function(n){ return Array.from({length:n},function(_,i){ return i+1; }); }, s=passState();
      s.xp=passXpForTier(T)+100; s.claimed={free:A(who==='freeclaim'?4:T), prem:own?A(who==='none'?T:who==='many'?T-3:T-1):[]}; passSave(s); }
    _tpm=null; S.overlay='tourpass'; render(); return passClaimable(); },
  mt(){ var a=document.querySelector('.ov.tpm .tpm-app'), box=function(e){ var r=e.getBoundingClientRect(); return {l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height}; }, all=function(q){ return [].slice.call(a.querySelectorAll(q)); };
    var go=a.querySelector('.tpm-go,.tpm-buy'), g=box(go), top=document.elementFromPoint((g.l+g.r)/2,(g.t+g.b)/2), map=a.querySelector('.tpm-map');
    var name=function(e){ return (e.className||e.tagName)+':'+(e.dataset.s||e.dataset.sheet||e.textContent.trim().slice(0,14)); }, hit=function(p,q){ return p.l<q.r-.5&&p.r>q.l+.5&&p.t<q.b-.5&&p.b>q.t+.5; };
    var pairs=function(L){ var out=[]; for(var i=0;i<L.length;i++) for(var j=i+1;j<L.length;j++) if(!L[i].contains(L[j])&&!L[j].contains(L[i])&&hit(box(L[i]),box(L[j]))) out.push(name(L[i])+' x '+name(L[j])); return out; };
    var shown=function(e){ var r=e.getBoundingClientRect(), c=getComputedStyle(e); return r.width>0&&c.visibility!=='hidden'&&c.opacity!=='0'; };
    var trail=all('.tpm-n>b,.tpm-m,.tpm-top,.tpm-otb,.tpm-start,.tpm-you,.tpm-topt').filter(shown), chrome=all('.tpm-head button,.tpm-head .tpm-k,.tpm-ttl,.tpm-ring,.tpm-xp,.tpm-ev,.tpm-go,.tpm-buy,.tpm-foot button,.tpm-info,.tpm-perks,.tpm-fine,.arr').filter(shown);
    var pn=box(a.querySelector('.tpm-panel'));
    return {who:who_(), n:all('.tpm-go,.tpm-buy').length, txt:go.textContent.replace(/\\s+/g,' ').trim(), cls:go.className, box:g, vis:g.l>=0&&g.t>=0&&g.r<=innerWidth&&g.b<=innerHeight&&(top===go||go.contains(top)), vw:innerWidth, vh:innerHeight,
      scroll:[document.querySelector('.ov.tpm').scrollHeight-innerHeight, map.scrollHeight-map.clientHeight, a.querySelector('.tpm-panel').scrollHeight-a.querySelector('.tpm-panel').clientHeight], tiers:all('.tpm-n').length, desk:a.classList.contains('dk'),
      small:all('button').filter(shown).filter(function(e){ var r=e.getBoundingClientRect(); return r.width<43.5||r.height<43.5; }).map(name), over:pairs(trail).concat(pairs(chrome)), out:chrome.filter(function(e){ var r=box(e); return r.l<0||r.r>innerWidth||r.t<0||r.b>innerHeight; }).map(name),
      clip:all('.tpm-go,.tpm-buy,.tpm-foot button,.tpm-otb,.tpm-haul b').filter(shown).filter(function(e){ return e.scrollWidth>e.clientWidth+1; }).map(name), sheet:all('.tpm-sheet').length, haul:all('.tpm-haul b').map(function(e){ return e.textContent; }), price:(a.querySelector('.tpm-buy .pr')||{}).textContent||null,
      flag:(a.querySelector('.tpm-start')||{}).textContent||null, yours:all('.tpm-n.yours').length, me:(a.querySelector('.tpm-you')||{}).textContent, text:a.innerText, over60:!!a.querySelector('[data-sheet="ot"]')};
    function who_(){ return S.overlay; } },
  mtOffer(){ var c=ftPassMini(), v=c.querySelector('.ft-tdv'); return {coins:coinFmt(TOURPASS.coins), packs:String(TOURPASS.packs), ex:String(passLootSummary('prem').cos.length), usd:'$'+TOURPASS.usd.toFixed(2), home:v?v.textContent:''}; },
  mtGo(){ document.querySelector('.ov.tpm .tpm-go,.ov.tpm .tpm-buy').click(); return {ov:S.overlay, up:document.querySelectorAll('.ov.tpm').length, scr:S.screen, claimable:passClaimable(), calls:(window.__lpCalls||[]).slice(), mode:S.acctMode, sum:S.passClaimSummary?S.passClaimSummary.n:0}; },
  /* what the panel's golfer has on: the look the page asked for, and the picture that came of it */
  mtTry(t){ var f0=pxFigureHTML, seen=[]; pxFigureHTML=function(l,h){ seen.push(l); return f0(l,h); }; document.querySelector('.ov.tpm .tpm-m[data-s="'+t+'"]').click(); pxFigureHTML=f0; var c=passTierReward(t,'prem').cos, k=COS_CATS.find(function(x){ return x.k===c.cat; }).lookKey, a=document.querySelector('.ov.tpm');
    return {worn:seen.length>0&&seen[seen.length-1][k]===c.id, mine:(S.look||DEFLOOK)[k]===c.id, name:(a.querySelector('.tpm-nm')||{}).textContent, want:c.name, lanes:a.querySelectorAll('.tpm-lanes>div').length, sel:a.querySelectorAll('.tpm-m.sel').length, fig:!!a.querySelector('.tpm-mir .fig img')}; },
  lpSeenTrue(){ LS.set(seasonLaunchKey(passSeason().n), true); },
  lpSeason4(on){ if(on){ window.__s4=PASS_SEASONS[4]; PASS_SEASONS[4]=Object.assign({}, PASS_SEASONS[3]); } else { if(window.__s4) PASS_SEASONS[4]=window.__s4; else delete PASS_SEASONS[4]; } return !!PASS_SEASONS[4]; },
  levelUp(fromTier, toTier){ var s=passState(); s.xp=passXpForTierX(toTier); passSave(s);
    S._passPop={xp0:passXpForTierX(fromTier), tier0:fromTier}; S.overlay=null; S.screen='title';
    var pend=passLevelPending(); flushPassLevel(); var pl=S.passLevel;
    var d=document.createElement('div'); document.body.appendChild(d); S.overlay='passlevel'; overlayPassLevel(d);
    var t=d.textContent.replace(/\\s+/g,' '); d.remove(); S.overlay=null; S.passLevel=null; return {pend:pend, tier1:pl&&pl.tier1, txt:t}; },
};`;

const src = fs.readFileSync(SRC, 'utf8');
const re = /<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g; let m, best = null;
while ((m = re.exec(src))) { if (!best || m[1].length > best[1].length) best = m; }
const at = best.index + best[0].length - '</script>'.length;
fs.writeFileSync(PROBE, src.slice(0, at) + '\n' + HOOK + '\n' + src.slice(at));

const b = await chromium.launch();
try {
  const page = await b.newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  // no live Supabase: its client, loading a moment after the rig signs in, signed the rig back out about one run in three
  await page.route(/supabase|googlesyndication|google-analytics|googletagmanager|jsdelivr/, r => r.abort());
  await page.addInitScript(() => { try { localStorage.setItem('bag_tour_done', 'true'); } catch (e) {} });
  // Noon Eastern on Oct 10: inside Season 2 and inside the Spooky Season drop.
  await page.clock.setSystemTime(new Date('2026-10-10T16:00:00Z'));
  await page.goto(HOST + '/golf/__test_pass.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction('!!window.__P', null, { timeout: 20000 });
  await page.evaluate(() => window.__P.signIn());
  const E = (f, ...a) => page.evaluate(([f, a]) => window.__P[f](...a), [f, a]);

  head('the calendar');
  const ssn = await E('season');
  ok('Oct 10 2026 is Season 2', ssn.n === 2, ssn);

  const T = await E('tables');
  const sum = (L, k) => L.reduce((a, r) => a + (k === 'coins' ? (r.coins || 0) : 0), 0);
  // the swapped tiers, and what each pays in place of its pack (owner)
  const SWAPPED = { 2: '10:club/broomstick,45:top/shacket,48:cleats/hayride+spin,53:club/pitchfork',
                    3: '10:club/icicle,45:top/skijacket,48:cleats/snowboots+spin,53:club/iceaxe' };
  const CAP = { 2: ['pumpkinhead', 'wisp', 'the Pumpkin Head skin and the Will-o\'-Wisp Aura'], 3: ['snowgolfer', 'aurora', 'the Snowman skin and the Northern Lights Aura'] };
  for (const N of [2, 3]) {
  head(`value: Season ${N} is never a worse pass than Season 1`);
  const SW = await E('swap', N);
  ok(`Season ${N} swaps exactly Pro tiers 10, 45, 48 and 53 (owner)`, JSON.stringify(SW) === JSON.stringify({ prem: [10, 45, 48, 53] }), SW);
  for (const lane of ['free', 'prem']) {
    const s1 = T[1][lane], s2 = T[N][lane];
    ok(`${lane}: Season 1 is the base table exactly as shipped`, JSON.stringify(s1) === JSON.stringify(T.base[lane]));
    const moved = [];
    for (let i = 0; i < s1.length; i++) {
      const a = s1[i], z = s2[i];
      // Season 2 may ADD a pack where Season 1 had only a cosmetic; it may never change or drop one,
      // except a Pro pack it SWAPS for that tier's exclusive.
      const swapped = (SW[lane] || []).includes(i + 1);
      if (swapped) { if (z.pack || !z.cos) moved.push(i + 1); else if (JSON.stringify(a.shard || null) !== JSON.stringify(z.shard || null) || JSON.stringify(a.spin || null) !== JSON.stringify(z.spin || null) || (z.coins || 0) < (a.coins || 0)) moved.push(i + 1); continue; }
      if ((a.pack && JSON.stringify(a.pack) !== JSON.stringify(z.pack || null)) || JSON.stringify(a.shard || null) !== JSON.stringify(z.shard || null)
        || JSON.stringify(a.spin || null) !== JSON.stringify(z.spin || null) || (z.coins || 0) < (a.coins || 0)) moved.push(i + 1);
    }
    ok(`${lane}: every pack, shard and spin is where Season 1 put it (or swapped for an exclusive), and no tier pays fewer coins`, !moved.length, moved);
    if (lane === 'prem') {
      const sw = (SW.prem || []).map(t => t + ':' + (s2[t - 1].cos ? s2[t - 1].cos.cat + '/' + s2[t - 1].cos.id : 'none') + (s2[t - 1].pack ? '+pack' : '') + (s2[t - 1].spin ? '+spin' : ''));
      ok('prem: each swapped tier pays its exclusive instead of the pack, and 48 keeps its spin', sw.join(',') === SWAPPED[N], sw);
    }
    const added = s2.map((z, i) => (!s1[i].pack && z.pack) ? (i + 1) + ':' + z.pack.tier : null).filter(Boolean);
    if (lane === 'free') ok('free: the two tiers Season 1 spent on cosmetics pay a seasonal pack instead', added.join(',') === '15:seasonal,35:seasonal', added);
    else ok('prem: no pack is added on the Pro lane', !added.length, added);
    const c1 = sum(s1, 'coins'), c2 = sum(s2, 'coins');
    ok(`${lane}: Season ${N} coins ${c2.toLocaleString()} >= Season 1 ${c1.toLocaleString()}`, c2 >= c1);
    for (let M = 1; M < N; M++) {
      const prev = new Set(T[M][lane].filter(r => r.cos).map(r => r.cos.cat + '|' + r.cos.id));
      const repeat = s2.filter(r => r.cos && prev.has(r.cos.cat + '|' + r.cos.id)).map(r => r.cos.id);
      ok(`${lane}: no Season ${M} cosmetic comes back in Season ${N}`, !repeat.length, repeat);
    }
    if (N === 3) ok(`${lane}: a season nobody has authored (Season 4) pays no cosmetics at all`, !T[4][lane].some(r => r.cos));
  }
  ok(`free: Season ${N} gives no season items away on the free lane`, !T[N].free.some(r => r.cos), T[N].free.filter(r => r.cos).map(r => r.cos.id));
  const n2 = T[N].free.filter(r => r.cos).length + T[N].prem.filter(r => r.cos).length + T[N].prem.filter(r => r.cos2).length;
  const n1 = T[1].free.filter(r => r.cos).length + T[1].prem.filter(r => r.cos).length;
  ok(`Season ${N} has more cosmetics than Season 1 (${n2} against ${n1})`, n2 > n1);
  if (N === 3) ok('Season 3 has as many exclusives as Season 2 (owner: 22)', n2 === 22, n2);
  ok('the Pro capstone at tier 60 is a cosmetic', !!T[N].prem[59].cos, T[N].prem[59].cos);
  ok(`and it is two: ${CAP[N][2]}`, T[N].prem[59].cos && T[N].prem[59].cos.id === CAP[N][0] && T[N].prem[59].cos2 && T[N].prem[59].cos2.id === CAP[N][1], [T[N].prem[59].cos, T[N].prem[59].cos2]);
  }

  head('exclusive: every pass item is on one track and nowhere else');
  const items = await E('items');
  const seen = {};
  items.forEach(i => { const k = i.cat + '|' + i.id; seen[k] = (seen[k] || 0) + 1; });
  ok('no item is on two seasons', Object.values(seen).every(v => v === 1), Object.keys(seen).filter(k => seen[k] > 1));
  for (const it of items) {
    const a = await E('audit', it.cat, it.id);
    const good = a.listed && a.drawn && a.base === 0 && a.price === 0 && !a.packOnly && !a.inPool && !a.inDrop && !a.reward && !a.boost;
    ok(`S${it.season} ${it.lane} T${it.tier} ${it.cat}:${it.id}`, good, good ? undefined : a);
    if (it.season >= 2) {
      const w = await E('worn', it.cat, it.id);
      if (w !== null) ok(`  and it changes the golfer it is put on`, w === true);
      if (it.cat === 'cardbg') { const c = await E('bg', it.id); ok(`  and the backdrop renders (${c} colours)`, c > 40); }
    }
  }

  head('the store: a pass item is a locked tile, never a 0-coin buy');
  const tWisp = await E('tile', 'fx', 'wisp', true);
  ok('Season 2 capstone shows where it is earned', /Season 2 Tour Pass · Pro tier 60/.test(tWisp), tWisp.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 160));
  ok('...with no price on it', !/data-kind="cos"/.test(tWisp));
  const tCrown = await E('tile', 'fx', 'passcrown', true);
  ok('a past season\'s exclusive is gone from the store', tCrown === '');
  ok('and nothing of Season 3 shows before it starts (no teaser)', (await E('tile', 'fx', 'aurora', true)) === '' && (await E('tile', 'hw', 'earmuffs', true)) === '');
  const tCandy = await E('tile', 'pat', 'candycorn', false);
  ok('the closet shows the same locked tile, not a buy', /Season 2 Tour Pass · Pro tier 3/.test(tCandy));

  head('seasonal packs copy Summer Smash exactly');
  const P = await E('packs');
  for (const k of ['spooky', 'harvest', 'winter']) {
    const a = P[k], s = P.summer;
    ok(`${k}: price, odds, pity and bias equal Summer's`, !!a && a.price === s.price && JSON.stringify(a.odds) === JSON.stringify(s.odds)
      && a.pityEpic === s.pityEpic && a.pityLeg === s.pityLeg && a.bias === s.bias, a);
    ok(`${k}: and its odds equal the Tour pack's, so the pool is never worth less than a Tour pack`, JSON.stringify(a.odds) === JSON.stringify(P.tour.odds) && a.pityEpic === P.tour.pityEpic && a.pityLeg === P.tour.pityLeg);
    ok(`${k}: has its own pack art`, a.art);
  }

  head('drops and their rewards');
  for (const d of await E('drops')) {
    ok(`${d.id}: every item exists and is priced`, d.items.every(i => i.listed && i.base > 0), d.items.filter(i => !(i.listed && i.base > 0)));
    ok(`${d.id}: completing it pays a listed backdrop and coins`, d.reward.every(r => r.listed) && d.reward.some(r => r.bg) && d.coins > 0, d.reward);
  }

  head('October');
  let C = await E('calendar');
  ok('the Spooky pack is on sale and the Harvest pack is not', C.live.includes('spooky') && !C.live.includes('harvest'), C.live);
  ok('the Tour Pass hands out seasonal packs, and they open as Spooky packs', C.passTier === 'seasonal' && C.opensAs === 'spooky', C);
  ok('Harvest items are not in packs yet', !C.harvestInPool && C.spookyInPool);

  head('November');
  await page.clock.setSystemTime(new Date('2026-11-12T16:00:00Z'));
  C = await E('calendar');
  ok('the Harvest pack is on sale and the Spooky pack is not', C.live.includes('harvest') && !C.live.includes('spooky'), C.live);
  ok('the same seasonal credit opens as a Harvest pack now', C.passTier === 'seasonal' && C.opensAs === 'harvest', C);
  ok('Harvest items are in packs, Spooky items are not', C.harvestInPool && !C.spookyInPool);
  ok('still Season 2', (await E('season')).n === 2);

  head('December, the last three days of the season');
  await page.clock.setSystemTime(new Date('2026-12-02T16:00:00Z'));
  C = await E('calendar');
  ok('the Winter pack takes over, so the season never runs without a seasonal pack', C.live.includes('winter') && !C.live.includes('harvest') && C.opensAs === 'winter', C);
  ok('Dec 2 is still Season 2, in its harvest dress', C.season === 2 && C.theme === 'harvest', C);

  head('Season 3 on the calendar: December, then January');
  await page.clock.setSystemTime(new Date('2026-12-04T16:00:00Z'));
  C = await E('calendar');
  ok('Dec 4 is Season 3, in its winter dress', C.season === 3 && C.theme === 'frost', C);
  ok('the pass\'s packs are seasonal credits, and they open as Winter packs', C.passTier === 'seasonal' && C.opensAs === 'winter' && C.winterInPool, C);
  await page.clock.setSystemTime(new Date('2026-12-31T16:00:00Z'));
  C = await E('calendar');
  ok('Dec 31 is still in the winter dress, and the Winter pack is still on sale', C.theme === 'frost' && C.live.includes('winter'), C);
  await page.clock.setSystemTime(new Date('2027-01-10T16:00:00Z'));
  C = await E('calendar');
  ok('January is still Season 3, in the same winter dress', C.season === 3 && C.theme === 'frost', C);
  ok('no seasonal pack is on sale in January, and Winter items are out of packs', !C.live.some(k => ['summer', 'spooky', 'harvest', 'winter'].includes(k)) && !C.winterInPool, C.live);
  ok('so the pass hands out Tour packs, and a saved seasonal credit opens as the plain Seasonal Pack (owner: accepted)', C.passTier === 'tour' && C.opensAs === 'seasonal', C);
  await page.clock.setSystemTime(new Date('2027-02-01T16:00:00Z'));
  C = await E('calendar');
  ok('Feb 1 is Season 3\'s last day, still in the winter dress', C.season === 3 && C.theme === 'frost', C);
  await page.clock.setSystemTime(new Date('2027-02-02T16:00:00Z'));
  C = await E('calendar');
  ok('Feb 2 is Season 4, which nobody has dressed yet', C.season === 4 && C.theme === null, C);
  await page.clock.setSystemTime(new Date('2026-12-02T16:00:00Z'));

  head('seasonal credits are one pool that follows the store');
  const R = await E('pool', 2);
  ok('two old Summer credits fold into the pool, once', R.m1 === 2 && R.m2 === 0 && R.pool === R.before + 3, R);
  ok('in December the pool is what the Winter card offers free', R.live === 'winter' && R.asLive === R.pool, R);
  await page.clock.setSystemTime(new Date('2026-09-20T16:00:00Z'));
  const R2 = await E('pool', 0);
  ok('in a month with no seasonal pack the credits are kept, under a plain name', R2.live === null && R2.pool === R.pool + 1 && R2.opensAs === 'seasonal', R2);
  await page.clock.setSystemTime(new Date('2026-10-10T16:00:00Z'));
  const R3 = await E('pool', 0);
  ok('and they are all on the Spooky card the day it opens', R3.live === 'spooky' && R3.asLive === R3.pool && R3.pool === R2.pool + 1, R3);

  head('the sales pages and the launch popup read the Season 2 table');
  await page.clock.setSystemTime(new Date('2026-10-10T16:00:00Z'));
  const sales = await E('sales');
  ok('the page sells the Season 2 capstone, and the button says Get the Tour Pass', /Will-o'-Wisp Aura/.test(sales) && /Pumpkin Head/i.test(sales.replace(/\s+/g, ' ')) && /Get the Tour Pass/i.test(sales) && !/Go\s*Pro\b/i.test(sales), sales.replace(/\s+/g, ' ').slice(0, 260));
  ok('...and not Season 1\'s', !/Champion Aura|Summer Smash/.test(sales));
  const L = await E('launch');
  ok('the launch popup says Season 2 and shows the exclusives', /season 2 is here/i.test(L.txt) && L.thumbs >= 6, L);
  ok('...and lists what is new about the track, from the live constants', /NEW THIS SEASON/i.test(L.txt) && /tier 90/.test(L.txt) && /tier 30/.test(L.txt) && /Halloween and Thanksgiving/.test(L.txt), L.txt.slice(L.txt.search(/NEW THIS SEASON/i), L.txt.search(/NEW THIS SEASON/i) + 400));
  const G = await E('launchGate');
  ok('it is owed once, under its own flag', G.owed && G.key === 'bag_s2_launch_seen', G);

  head('...and on Dec 4 they read the Season 3 table');
  await page.clock.setSystemTime(new Date('2026-12-10T16:00:00Z'));
  const sales3 = await E('sales');
  ok('the page sells the Season 3 capstone, and the button says Get the Tour Pass', /Northern\s+Lights Aura/.test(sales3) && /Snowman/i.test(sales3) && /Get the Tour Pass/i.test(sales3) && !/Go\s*Pro\b/i.test(sales3), sales3.replace(/\s+/g, ' ').slice(0, 260));
  ok('...and not Season 2\'s', !/Will-o'-Wisp|Pumpkin Head/.test(sales3));
  const L3 = await E('launch');
  ok('the launch popup says Season 3 and shows the exclusives', /season 3 is here/i.test(L3.txt) && L3.thumbs >= 6 && /Snowman/.test(L3.txt), L3.txt.slice(0, 300));
  ok('...and its Double XP weekends are Christmas and New Year', /Christmas and New Year/.test(L3.txt), L3.txt.slice(L3.txt.search(/NEW THIS SEASON/i), L3.txt.search(/NEW THIS SEASON/i) + 400));
  const G3 = await E('launchGate');
  ok('it is owed once, under its own flag', G3.owed && G3.key === 'bag_s3_launch_seen', G3);
  await E('signIn');   // the wallet as it reads in Season 3: the pass bought this season
  const CL3 = await E('claimAll');
  ok(`all ${CL3.n} Season 3 rewards claim, and every cosmetic lands in the closet`, CL3.cos.length === 22 && CL3.cos.every(c => c.owned), CL3.cos.filter(c => !c.owned));
  await page.clock.setSystemTime(new Date('2026-10-10T16:00:00Z'));
  await E('signIn');

  head('claiming the whole track');
  const CL = await E('claimAll');
  ok(`all ${CL.n} rewards claim, and every cosmetic lands in the closet`, CL.cos.length === 22 && CL.cos.every(c => c.owned), CL.cos.filter(c => !c.owned));

  const at = async (iso) => { await page.clock.setSystemTime(new Date(iso)); };

  head('overtime: the track keeps counting past 60, and pays nothing but a mark');
  await at('2026-10-10T16:00:00Z');
  await E('addXp', 0, false);   // clear any wheel boost left by the harness
  const K = await E('consts'), cap = await E('xpAt', 60);
  ok('overtime runs 61 to 90 at a flat cost', K.otMax === 90 && K.otCost > 0 && (await E('xpAt', 61)) - cap === K.otCost, K);
  let X = await E('setXp', cap);
  ok('tier 60 is tier 60 on both counts', X.x === 60 && X.t === 60, X);
  const claim60 = X.claim;
  X = await E('setXp', cap + K.otCost - 1);
  ok('one XP short of overtime tier 61 is still 60', X.x === 60, X);
  X = await E('setXp', cap + K.otCost);
  ok('overtime tier 61, while the reward tier stays 60', X.x === 61 && X.t === 60, X);
  X = await E('setXp', (await E('xpAt', 90)) + 999999);
  ok('overtime stops at 90', X.x === 90 && X.t === 60, X);
  ok('overtime adds nothing to claim', X.claim === claim60, { at60: claim60, at90: X.claim });
  await E('setXp', await E('xpAt', 75));
  let TP = await E('trackPage');
  ok('the header counts overtime', /^75 Overtime tier 75 of 90$/.test(TP.head) && TP.auto === 0, TP.head);
  ok('the overtime panel lights one mark at 75', TP.otOn === 1 && /TIER 70/.test(TP.ot), TP.ot);
  let LU = await E('levelUp', 60, 71);
  ok('crossing 70 is a level-up moment', LU.pend && LU.tier1 === 71 && /Overtime tier 71 reached/.test(LU.txt), LU.txt.slice(0, 200));
  ok('...that names the prestige mark', /★ Prestige mark on your Season 2 stamp/.test(LU.txt), LU.txt.slice(0, 400));
  ok('...and sends you to the track, with nothing to collect', /View the Track/.test(LU.txt) && !/Collect in the Tour Pass/.test(LU.txt));
  LU = await E('levelUp', 58, 62);
  ok('a climb through 60 lists the real tiers, then the overtime ones', /T59/.test(LU.txt) && /T60/.test(LU.txt) && /Overtime tiers 61 to 62 of 90/.test(LU.txt) && !/T61/.test(LU.txt), LU.txt.slice(0, 400));

  head('season stamps: tier 30 keeps a stamp for good');
  await E('setXp', await E('xpAt', 29));
  await E('histReset');   // after the move: setXp reads the old state first, and that read records its tier
  await E('trackPage');
  let H = await E('hist');
  ok('tier 29 is recorded, and is not a stamp', H['2'] === 29 && (await E('stamps')).list.length === 0, H);
  ok('no stamp, no stamp strip on the card', (await E('card')) === null);
  let tp29 = await E('trackPage');
  ok('the track says what the stamp needs', /Reach tier 30 to keep a Season 2 stamp/.test(tp29.stamps) && tp29.stampTag, tp29.stamps);
  const got = await E('addXp', (await E('xpAt', 31)) - (await E('xpAt', 29)), false);
  H = await E('hist');
  ok('earning XP records the new best tier by itself', H['2'] === 31 && got > 0, H);
  let ST = await E('stamps');
  ok('tier 31 is a Season 2 stamp', ST.list.length === 1 && ST.list[0].n === 2 && ST.list[0].marks === 0, ST.list);
  ok('the card carries it', (await E('card')) === 'S2', await E('card'));
  ok('the board look carries it for other players', ST.look === ST.code && ST.code === '2:31', ST);
  // Season 1 is kept even though its state is about to be thrown away.
  await E('histReset');
  let SS = await E('staleSeason', 1, 35);
  ok('a Season 1 track still on the device on Oct 5 becomes a Season 1 stamp', SS.hist['1'] === 35 && SS.now === 2 && SS.xp === 0, SS);
  await E('histReset');
  SS = await E('staleSeason', 1, 20);
  ok('tier 20 in Season 1 is recorded and earns nothing', SS.hist['1'] === 20 && (await E('stamps')).list.length === 0, SS.hist);
  H = await E('histFrom', { season: 1, xp: await E('xpAt', 72), curveV: await E('curveNow') });
  ok('a Season 1 track arriving from the cloud counts too, overtime included', H['1'] === 72, H);
  H = await E('histFrom', { season: 1, xp: 10, curveV: 4 });
  ok('a smaller one never lowers it', H['1'] === 72, H);
  ok('the merge keeps each season\'s best and drops junk', JSON.stringify(await E('mergeHist', { 1: 35, 2: 10 }, { 1: 20, 2: 44, x: 5, 3: 400 })) === JSON.stringify({ 1: 35, 2: 44, 3: 90 }), await E('mergeHist', { 1: 35, 2: 10 }, { 1: 20, 2: 44, x: 5, 3: 400 }));
  ok('Season 1 at 72 shows one mark', (await E('card')) === 'S1★', await E('card'));
  // a real Season 1 track in the cloud is on the v4 curve, and its overtime has to survive the v5 conversion
  await E('histReset');
  H = await E('histFrom', { season: 1, xp: V4_60 + 12 * 1500, curveV: 4 });
  ok('a v4 Season 1 track at overtime tier 72 still reads 72 on the current curve', H['1'] === 72, H);
  await E('histReset');
  H = await E('histFrom', { season: 1, xp: V4(35) + 20, curveV: 4 });
  ok('a v4 Season 1 track at tier 35 still reads 35 on the current curve', H['1'] === 35, H);
  await E('histReset');
  H = await E('histFrom', { season: 1, xp: Math.round(300 * 60 + 10.1 * 1770) + 12 * 1500, curveV: 5 });
  ok('a v5 Season 1 track (overtime 1,500 a tier) at tier 72 still reads 72', H['1'] === 72, H);
  await E('histFrom', { season: 1, xp: V4_60 + 12 * 1500, curveV: 4 });
  ok('another player\'s stamps come off their look', (await E('otherCard', '1:35,2:90')) === 'S1S2★★★', await E('otherCard', '1:35,2:90'));
  ok('a garbled look shows nothing rather than breaking the card', (await E('otherCard', 'nonsense')) === null);

  head('holiday XP: Halloween and Thanksgiving weekends');
  await E('setXp', await E('xpAt', 20));
  await at('2026-10-10T16:00:00Z');
  let EV = await E('event');
  ok('Oct 10 is an ordinary day', EV.now === null && EV.mult === 1 && EV.soon === null && EV.line === '', EV);
  ok('an ordinary day pays ordinary XP', (await E('addXp', 100, false)) === 100);
  await at('2026-10-28T16:00:00Z');
  EV = await E('event');
  ok('two days out, the track says it is coming', EV.now === null && EV.soon === 'halloween' && /starts in 2 days/.test(EV.line), EV);
  await at('2026-10-29T16:00:00Z');
  ok('...and tomorrow the day before', /starts tomorrow/.test((await E('event')).line));
  await at('2026-10-31T16:00:00Z');
  EV = await E('event');
  ok('Halloween is double Pass XP', EV.now === 'halloween' && EV.mult === 2 && /2× Pass XP/.test(EV.chip), EV);
  ok('an award pays double', (await E('addXp', 100, false)) === 200);
  ok('a Prize Wheel boost stacks with it, so a boost won that weekend is not wasted', (await E('addXp', 100, true)) === 400);
  await E('addXp', 0, false);
  const note = await E('eventNote');
  ok('the weekend is announced once, with the day it ends', note.length === 1 && /Halloween Weekend/.test(note[0]) && /Sunday/.test(note[0]), note);
  TP = await E('trackPage');
  ok('the track says so', /Halloween Weekend/.test(TP.ev || '') && /2 days left/.test(TP.ev || ''), TP.ev);
  ok('the home screen\'s Tour Pass card wears the chip', /2× Pass XP/.test(await E('homeCard')), await E('homeCard'));
  await at('2026-11-02T04:30:00Z');   // 11:30pm ET Sunday Nov 1
  ok('it runs to the end of Sunday Eastern', (await E('event')).now === 'halloween');
  await at('2026-11-02T16:00:00Z');
  ok('Monday is ordinary again', (await E('event')).now === null && (await E('addXp', 100, false)) === 100);
  await at('2026-11-26T16:00:00Z');
  EV = await E('event');
  ok('Thanksgiving is double Pass XP', EV.now === 'thanksgiving' && EV.mult === 2, EV);
  await at('2026-11-30T16:00:00Z');
  ok('the Monday after is ordinary', (await E('event')).now === null);
  await at('2026-12-10T16:00:00Z');
  ok('an ordinary December day in Season 3', (await E('event')).now === null && (await E('season')).n === 3);
  await at('2026-12-23T16:00:00Z');
  ok('the day before Christmas Weekend, the track says it is coming', (await E('event')).soon === 'christmas' && /starts tomorrow/.test((await E('event')).line));
  for (const [d, id] of [['2026-12-24', 'christmas'], ['2026-12-27', 'christmas'], ['2026-12-31', 'newyear'], ['2027-01-03', 'newyear']]) {
    await at(d + 'T16:00:00Z'); EV = await E('event');
    ok(`${d} is double Pass XP (${id})`, EV.now === id && EV.mult === 2, EV);
  }
  await at('2026-12-28T16:00:00Z');
  ok('the Monday between them is ordinary', (await E('event')).now === null);
  await at('2027-01-04T16:00:00Z');
  ok('and so is the Monday after New Year', (await E('event')).now === null && (await E('addXp', 100, false)) === 100);
  await at('2027-02-06T16:00:00Z');
  ok('Season 4 has no events until somebody writes them', (await E('event')).now === null && (await E('season')).n === 4);

  head('Pass challenges: three a week, Pass XP only');
  await at('2026-10-10T16:00:00Z');
  await E('setXp', await E('xpAt', 20));
  await E('chalReset');
  let CH = await E('chal');
  ok('three challenges, one from each group', CH.set.length === 3 && ['daily', 'career', 'extra'].every(g => CH.set.some(c => c.grp === g)) && CH.theme === null, CH.set);
  ok('each pays 300 Pass XP', CH.set.every(c => c.xp === 300));
  const c0 = CH.set[0];
  ok('short of the target pays nothing', (await E('hit', c0.metric, c0.target - 1)) === 0);
  ok('reaching it through the game\'s own hook pays once', (await E('hit', c0.metric, 1)) === 300);
  ok('...and never twice', (await E('hit', c0.metric, 5)) === 0);
  const other = ['dailyPlays', 'dailyBeats', 'dailyUnder', 'seasonsDone', 'tourneysWon', 'majorsWon', 'h2hMatches', 'h2hWins', 'packsOpened'].find(m => !CH.set.some(c => c.metric === m));
  ok('a metric not in this week\'s set pays nothing', (await E('hit', other, 50)) === 0, other);
  const txt = await E('chalHTML');
  ok('the panel shows progress and says it is Pass XP only', /1\/3/.test(txt) && /Pass XP only/.test(txt) && /Thursday/.test(txt), txt.slice(0, 200));
  const board = await E('board');
  ok('the Challenges board lists them under the weekly ones', board.indexOf('Weekly Challenges') >= 0 && board.indexOf('Pass Challenges') > board.indexOf('Weekly Challenges'), board.slice(0, 120));
  const weeks = new Set();
  for (const d of ['2026-10-08', '2026-10-15', '2026-10-22', '2026-11-12', '2026-11-19']) { await at(d + 'T16:00:00Z'); weeks.add((await E('chal')).set.map(c => c.id).join(',')); }
  ok('the set changes from week to week', weeks.size >= 3, [...weeks]);
  await at('2026-10-31T16:00:00Z');
  CH = await E('chal');
  ok('Halloween Week is its own themed set', CH.theme === 'Halloween Week' && CH.set.length === 3 && CH.set.every(c => c.xp === 450), CH.set.map(c => c.label));
  const packC = CH.set.find(c => c.metric === 'packsOpened');
  ok('opening packs completes the trick-or-treat challenge, doubled by the weekend', !!packC && (await E('hit', 'packsOpened', packC.target)) === 900);
  await at('2026-11-04T16:00:00Z');
  ok('the theme runs the whole challenge week, to Wednesday', (await E('chal')).theme === 'Halloween Week');
  await at('2026-11-05T16:00:00Z');
  ok('and Thursday is an ordinary week', (await E('chal')).theme === null);
  await at('2026-11-26T16:00:00Z');
  ok('Thanksgiving Week is themed too', (await E('chal')).theme === 'Thanksgiving Week');
  await at('2026-12-24T16:00:00Z');
  CH = await E('chal');
  ok('Christmas Week is a themed set in Season 3', CH.theme === 'Christmas Week' && CH.set.length === 3 && CH.set.every(c => c.xp === 450), CH.set.map(c => c.label));
  await at('2026-12-30T16:00:00Z');
  ok('...to Wednesday Dec 30', (await E('chal')).theme === 'Christmas Week');
  await at('2026-12-31T16:00:00Z');
  ok('New Year Week takes over on Thursday Dec 31', (await E('chal')).theme === 'New Year Week');
  await at('2027-01-07T16:00:00Z');
  ok('and Jan 7 is an ordinary week', (await E('chal')).theme === null);
  await at('2026-10-04T16:00:00Z');
  await E('chalReset'); await E('hit', 'dailyPlays', 2);
  const s1w = await E('chal');
  await at('2026-10-05T16:00:00Z');
  const s2w = await E('chal');
  ok('a week split by the season boundary starts fresh on Oct 5', s1w.season === 1 && s2w.season === 2 && s1w.week === s2w.week && Object.keys(s2w.prog).length === 0, { s1: s1w.prog, s2: s2w.prog });
  const MC = await E('mergeChal', { week: 5, season: 2, prog: { a: 1, b: 4 }, done: { x: 1 } }, { week: 5, season: 2, prog: { a: 3 }, done: { y: 1 } });
  ok('two devices in one week merge to the most of each', MC.prog.a === 3 && MC.prog.b === 4 && MC.done.x && MC.done.y, MC);
  ok('a newer week wins outright', (await E('mergeChal', { week: 5, season: 2, prog: { a: 9 }, done: {} }, { week: 6, season: 2, prog: {}, done: {} })).week === 6);
  ok('a newer season wins even with an older-looking week', (await E('mergeChal', { week: 9, season: 1, prog: {}, done: {} }, { week: 8, season: 2, prog: {}, done: {} })).season === 2);
  await at('2026-10-10T16:00:00Z');

  head('the Oct 5 gate: deployed early, nothing of Season 2 shows in Season 1');
  await at('2026-10-03T16:00:00Z');
  let G2 = await E('gate');
  ok('Oct 3 is Season 1 and the systems are off', !G2.on && (await E('season')).n === 1, G2);
  ok('no Pass challenges, no stamps on show', G2.chal === 0 && G2.chalHTML === '' && G2.stamps === '' && G2.code === '', G2);
  ok('the Spooky drop is live but its new pack and its new reward wait for the season', !G2.spookyLive && !G2.spookyDrop && G2.live === null, G2);
  ok('the next-season teaser is off', G2.tease === false);
  await E('histReset');
  await E('setXp', (await E('xpAt', 60)) + 20000);
  TP = await E('trackPage');
  ok('a Season 1 player past tier 60 still reads 60/60, with no overtime panel', /^60 Tier 60 of 60$/.test(TP.head) && TP.ot === null && TP.chal === null && TP.stamps === null, TP);
  LU = await E('levelUp', 58, 70);
  ok('and a level-up stops at 60', LU.tier1 === 60 && !/Overtime/.test(LU.txt), LU.tier1);
  H = await E('hist');
  ok('...while the record underneath already keeps Season 1\'s real best, overtime included', H['1'] >= 70, H);
  await at('2026-10-05T04:30:00Z');   // 12:30am Eastern, Oct 5
  G2 = await E('gate');
  ok('at 12:30am Eastern on Oct 5 it is all on', G2.on && G2.chal === 3 && G2.spookyLive && G2.spookyDrop && G2.live === 'spooky', G2);

  head('saved seasonal packs open in any month, and cannot be bought out of season');
  await at('2026-09-20T16:00:00Z');
  await E('seasonalCredits', 2);
  let SC = await E('savedCard');
  ok('September shows the saved packs as a card you can open', !!SC && /2 left/.test(SC) && /still open/.test(SC), SC);
  let OP = await E('openSaved');
  ok('opening one spends a saved pack and no coins', OP.before === 2 && OP.after === 1 && OP.coins === 0 && !OP.msg.some(m => /out of season/.test(m)), OP);
  await E('seasonalCredits', 0);
  OP = await E('openSaved');
  ok('with none saved, nothing opens and nothing is charged', OP.after === 0 && OP.coins === 0 && OP.msg.some(m => /out of season/.test(m)), OP);
  ok('and the card is gone', (await E('savedCard')) === null);
  await at('2026-10-10T16:00:00Z');
  await E('seasonalCredits', 1);
  ok('in October a saved pack is on the Spooky card, not a card of its own', (await E('savedCard')) === null && (await E('calendar')).opensAs === 'spooky');
  await E('seasonalCredits', 0);

  head('season end: reached, unclaimed tiers are delivered');
  await at('2026-10-06T16:00:00Z');
  await E('settleReset');
  let AR = await E('settleRig', 1, 25, [1, 2, 3, 4, 5], [], false);
  ok('the finished Season 1 track is archived before Season 2 replaces it', AR['1'] && AR['1'].claimed.free.length === 5, AR['1']);
  let ST2 = await E('settle');
  const freeCoins = await E('expect', 1, 6, 25, 'free');
  ok('a free player gets tiers 6 to 25 of the free lane, and nothing on the Pro lane', ST2.paid['1'] === 20 && ST2.ledger['1'].free.length === 20 && ST2.ledger['1'].prem.length === 0, ST2);
  ok(`...which is the free lane's coins exactly (${freeCoins.toLocaleString()})`, ST2.coins === freeCoins, { got: ST2.coins, want: freeCoins });
  let NT = await E('settleNote');
  ok('the home screen says what was delivered, once', NT.ov === 'passclaim' && NT.settled.join() === '1' && NT.n === 20 && /Season 1 rewards delivered/.test(NT.txt) && /never claimed/.test(NT.txt), NT);
  ok('...and not again', (await E('settleNote')).ov === null);
  ok('settling twice pays nothing', Object.keys((await E('settle')).paid).length === 0);
  await E('passBought', 1);
  ST2 = await E('settle');
  ok('once the account shows it had the Season 1 pass, the Pro lane follows: tiers 1 to 25', ST2.paid['1'] === 25 && ST2.ledger['1'].prem.length === 25, ST2.paid);
  ok('a tier past the one reached is never paid', !ST2.ledger['1'].free.includes(26) && !ST2.ledger['1'].prem.includes(26));
  await E('settleReset');
  await E('settleRig', 1, 10, [1, 2, 3], [1, 2, 3], true);
  ST2 = await E('settle');
  ok('a season marked as having Pro settles both lanes at once, skipping what was claimed', ST2.paid['1'] === 14 && !ST2.ledger['1'].free.includes(3) && ST2.ledger['1'].prem.length === 7, ST2);
  // a device that never saw Season 1 locally: its track arrives from the cloud
  await E('settleReset');
  AR = await E('archiveFrom', { season: 1, xp: V4(12) + 5, curveV: 4, claimed: { free: [1], prem: [] } });
  ok('a Season 1 track that arrives in a cloud pull is archived too', AR['1'] && (await E('settle')).paid['1'] === 11);
  ok('an in-progress season is never archived', !(await E('archiveFrom', { season: 2, xp: 999, curveV: 4 }))['2']);
  const MA = await E('mergeArchive', { 1: { season: 1, xp: 100, pro: false, curveV: 4, claimed: { free: [1, 2], prem: [] } } }, { 1: { season: 1, xp: 300, pro: true, curveV: 4, claimed: { free: [3], prem: [1] } } });
  ok('two devices\' archives merge to the most of each', MA['1'].xp === 300 && MA['1'].pro && MA['1'].claimed.free.join() === '1,2,3' && MA['1'].claimed.prem.join() === '1', MA);
  const ML = await E('mergeSettled', { 1: { free: [1, 2], prem: [] } }, { 1: { free: [2, 3], prem: [4] }, x: { free: [9] } });
  ok('the ledger merges as a union, so no device pays a tier twice', JSON.stringify(ML) === JSON.stringify({ 1: { free: [1, 2, 3], prem: [4] } }), ML);
  await E('settleReset');

  head('a season change under an open tab: last season\'s pass is not this season\'s');
  await at('2026-10-06T16:00:00Z');
  const STW = await E('stale');
  ok('a wallet still holding the Season 1 pass reads as no pass in Season 2', STW.season === 2 && STW.active === false && STW.pro === false, STW);
  ok('...so the Season 2 track is not marked Pro', STW.mark === false && STW.markS === '', STW);
  ok('a bare Pro mark on a Season 2+ track no longer settles the Pro lane', STW.hadOldMark === false && STW.hadNewMark === true, STW);
  ok('...while Season 1 still settles off the mark it always had', STW.hadS1Mark === true, STW);
  ok('a Season 2 buyer is Pro and the track is stamped with the season', STW.liveActive === true && STW.liveMarkS === 'S2', STW);
  ok('the cloud merge carries the season stamp', STW.merged === 'S2', STW);
  ok('a free player\'s stale wallet is not proof of last season\'s Pro (pass_period is the season read, not bought)', STW.freeStale === false, STW);
  ok('...while a stale wallet that says the pass was active still is', STW.buyerStale === true, STW);

  head('the next season\'s countdown on the First Tee home');
  // Season 2's last 14 days are Nov 20 to Dec 3 (Eastern). Season 3 starts at Eastern midnight on Dec 4.
  const secret = (await E('cdSecret', 3)).concat(['Snowman', 'Northern Lights', 'Frost', 'Fireworks', 'Winter Wonderlinks', 'Wonderlinks']);
  ok('Season 3 has a name and items to keep quiet about', secret.length > 6, secret.slice(0, 4));
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const iso of ['2026-11-20T16:00:00Z', '2026-11-28T16:00:00Z', '2026-12-03T16:00:00Z', '2026-12-04T04:30:00Z']) {
    await at(iso);
    const c = await E('cd');
    ok(`${iso}: it shows, and says "Season 3 starts in" with a clock`, !!c && /^Season 3 starts in \d+d \d\dh \d\dm \d\ds$|^Season 3 starts in \d\dh \d\dm \d\ds$/i.test(c.txt), c && c.txt);
    if (!c) continue;
    const said = (c.txt + ' ' + c.aria).toLowerCase(), leak = secret.filter(s => said.includes(s.toLowerCase()));
    ok(`${iso}: it names the number only: no season name, no item`, !leak.length, leak);
  }
  await at('2026-11-28T16:00:00Z');
  let CD = await E('cd');
  ok('the clock counts to Eastern midnight on Dec 4 (5d 13h from noon ET Nov 28)', /5d 1[23]h/.test(CD.txt), CD.txt);
  ok('it is a button in Season 3\'s colour', CD.tag === 'BUTTON' && CD.acc === CD.want && CD.acc === '#5fb0f0', CD);
  ok('desktop: it is the Today bar\'s footer, right under the Tour Pass, in the right column, clear of the golfer', CD.inRcol && CD.inBar && CD.afterCard && CD.fig && (CD.box.r < CD.fig.l || CD.box.l > CD.fig.r || CD.box.b < CD.fig.t), CD);
  ok('desktop: on screen, and over no door', CD.box.b <= CD.vh && CD.box.r <= CD.vw && !CD.doors.some(d => CD.box.t < d.b && CD.box.b > d.t && CD.box.l < d.r && CD.box.r > d.l), CD);
  ok('a tap opens the Tour Pass', (await E('cdOpen')) === 'tourpass');
  for (const [w, h] of [[390, 844], [375, 667]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(150);
    CD = await E('cd');
    await page.waitForTimeout(450);   // the phone home fits itself to the screen after layout
    CD = Object.assign(CD, await page.evaluate(() => { const e = document.querySelector('.ft-cd'), r = e.getBoundingClientRect();
      return { box: { t: r.top, b: r.bottom, l: r.left, r: r.right }, doors: [...document.querySelectorAll('.ft-door')].map(d => { const b = d.getBoundingClientRect(); return { t: b.top, b: b.bottom, l: b.left, r: b.right }; }) }; }));
    ok(`${w}x${h}: the Today bar's footer under the Tour Pass, on the tee, inside the screen, over no door`, CD.inTee && CD.inBar && CD.afterCard && CD.box.l >= 0 && CD.box.r <= w && CD.box.b <= h
      && !CD.doors.some(d => CD.box.t < d.b && CD.box.b > d.t && CD.box.l < d.r && CD.box.r > d.l), CD);
    ok(`${w}x${h}: a tap opens the Tour Pass`, (await E('cdOpen')) === 'tourpass');
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const [iso, why] of [['2026-11-19T16:00:00Z', 'Nov 19, 15 days out'], ['2026-11-20T04:30:00Z', '11:30pm ET Nov 19'], ['2026-12-04T05:30:00Z', '12:30am ET Dec 4: Season 3 has started'],
    ['2026-12-10T16:00:00Z', 'Dec 10, early in Season 3'], ['2027-01-25T16:00:00Z', 'Jan 25, Season 3\'s last 14 days, Season 4 unwritten'], ['2027-02-01T16:00:00Z', 'Feb 1, Season 3\'s last day, Season 4 unwritten'],
    ['2027-02-10T16:00:00Z', 'Feb 10, Season 4']]) {
    await at(iso);
    ok(`gone on ${why}`, (await E('cd')) === null);
  }
  // a home left open across the turnover: the clock runs out and the countdown takes itself off
  // (Season 3's launch popup is marked seen for this one, so the home is left to redraw itself)
  await page.evaluate(() => localStorage.setItem('bag_s3_launch_seen', 'true'));
  await at('2026-12-04T04:59:57Z');
  ok('3 seconds before Eastern midnight it is on screen', !!(await E('cd')));
  await page.waitForTimeout(1700);
  ok('...and still counting a second before', (await E('cdNow')).cd !== null);
  await page.waitForTimeout(3800);
  let AFT = await E('cdNow');
  ok('...and when the clock runs out it leaves on its own, and the home redraws as Season 3', AFT.cd === null && AFT.season === 3 && AFT.ov === null && /Season 3/.test(AFT.card || ''), AFT);
  // with the launch popup still owed, it is the popup that takes over (its own code, untouched)
  await page.evaluate(() => { localStorage.removeItem('bag_s3_launch_seen'); LS.set('bag_played1', true); });   // a player who has played a round
  await at('2026-12-04T04:59:58Z');
  ok('a second run at the turnover, popup owed: on screen first', !!(await E('cd')));
  await page.waitForTimeout(4500);
  AFT = await E('cdNow');
  ok('...then gone, and Season 3\'s launch popup is up', AFT.cd === null && AFT.season === 3 && AFT.ov === 'seasonlaunch', AFT);
  await page.evaluate(() => { S.overlay = null; });
  await at('2026-10-10T16:00:00Z');

  head('the New Year drop and the Winter Shop: priced by the ladder, drawn, and on no Tour Pass');
  for (const L of await E('winterLines')) {
    ok(L.id + ': a drop, its window and every item', !!L.window && L.n === L.items.length && L.n === (L.id === 'newyear' ? 8 : 21), { window: L.window, n: L.n });
    for (const it of L.items) {
      const tag = L.id + ' ' + it.cat + ':' + it.id;
      ok(tag + ' is listed, drawn and worn', it.listed && it.drawn && it.worn !== false, it);
      ok(tag + ' is priced from its row, ' + it.rar, it.base === it.row && it.base > 0 && it.packOnly && !it.reward, it);
      ok(tag + ' carries its ladder power (' + it.want + ')', it.pts === it.want && (it.cat !== 'club' || it.clubRar === it.rar), it);
      ok(tag + ' is in its own drop and on no Tour Pass', it.inDrop && !it.pass && !it.passName, it);
    }
  }
  head('the windows, either side of Eastern midnight (the New Year drop wraps the year)');
  const WIN = [
    ['2026-12-04T04:59:00Z', false, false, 'Dec 3, 11:59 pm ET'], ['2026-12-04T05:01:00Z', false, true, 'Dec 4, 12:01 am ET'],
    ['2026-12-10T16:00:00Z', false, true, 'Dec 10'],
    ['2026-12-31T04:59:00Z', false, true, 'Dec 30, 11:59 pm ET'], ['2026-12-31T05:01:00Z', true, true, 'Dec 31, 12:01 am ET'],
    ['2027-01-01T16:00:00Z', true, true, 'Jan 1'], ['2027-01-04T04:59:00Z', true, true, 'Jan 3, 11:59 pm ET'],
    ['2027-01-04T05:01:00Z', false, true, 'Jan 4, 12:01 am ET'], ['2027-01-20T16:00:00Z', false, true, 'Jan 20'],
    ['2027-02-02T04:59:00Z', false, true, 'Feb 1, 11:59 pm ET'], ['2027-02-02T05:01:00Z', false, false, 'Feb 2, 12:01 am ET'],
    ['2027-06-15T16:00:00Z', false, false, 'June'], ['2027-12-04T05:01:00Z', false, true, 'Dec 4 next year'],
    ['2027-12-31T05:01:00Z', true, true, 'Dec 31 next year'] ];
  for (const [iso, ny, ws, lab] of WIN) {
    await at(iso); const w = await E('winterLive');
    ok(lab + ': New Year ' + (ny ? 'live' : 'shut') + ', Winter Shop ' + (ws ? 'live' : 'shut') + ', and the packs follow',
      w.newyear === ny && w.wintershop === ws && (ny ? w.nyPool : w.nyNone) && (ws ? w.wsPool : w.wsNone), w);
  }
  await at('2026-10-10T16:00:00Z');
  head('the launch popup sells the pass: first visit, every 24 hours, the box, owners');
  {
    const T0 = Date.parse('2026-12-05T17:00:00Z'), H = 3600 * 1000, go = async (ms) => page.clock.setSystemTime(new Date(T0 + ms));
    // closing a sheet steps history back a moment later; let that land before the next step opens one
    const settle = () => page.waitForTimeout(700);
    for (const who of ['guest', 'free']) {
      // a first round first (the owner, 2026-12-08): a player who has not played yet never sees it
      await go(0); await E('lpAs', who); await E('lpReset', true); await settle();
      const F0 = await E('lpTry'), D0 = await E('lpPlayed');
      ok(`${who}: no round played yet, so the first visit stays on the home`, !F0.up && F0.ov === null && !F0.pending && !D0.played, { F0, D0 });
      ok(`${who}: a round counts once it ends (a daily, a match, a round's summary, a career season)`,
        D0.screens === 'careerend,circuitend,dailyresult,h2hresult,season,summary', D0.screens);
      await go(0); const n = await E('lpReset'); await settle();
      const P = await E('lpTry');
      // a guest's button says what it does; a buyer's carries the buy now boost (passBoostTiers, Season 3: tier 20)
      const buy = who === 'guest' ? 'Sign in to get the Tour Pass' : `Buy now, start at tier 20 · ${P.want}`;
      ok(`${who}: the first visit of Season ${n} opens it`, P.up && P.ov === 'seasonlaunch' && n === 3, P);
      ok(`${who}: ${who === 'guest' ? 'Sign in' : 'Buy (' + P.want + ', read from TOURPASS)'}, then the track, then Let's play, then the box`, P.btns.length === 3 && P.btns[0].toLowerCase() === buy.toLowerCase()
        && /^See the Season 3 track/i.test(P.btns[1]) && /^Let's play$/i.test(P.btns[2]) && /^Don't show me this again$/.test(P.box || ''), { btns: P.btns, box: P.box });
      ok(`${who}: Buy is dressed for Christmas, not gold: white type, a deep green edge, a holly sprig, first and the biggest button`,
        P.gold.length === 0 && P.xmas && P.xmas.on && P.xmas.ink === 'rgb(255, 255, 255)' && P.xmas.edge === 'rgb(27, 106, 58)' && P.xmas.holly && P.xmas.big && P.xmas.first, { gold: P.gold, x: P.xmas });
      if (who === 'free') {   // a 1280x720 laptop: Buy, the track, Let's play and the box all on the first screen (the owner's call, 2026-12-05)
        const vp = page.viewportSize(); await page.setViewportSize({ width: 1280, height: 720 }); await page.waitForTimeout(150);
        const F = await page.evaluate(() => { const o = document.querySelector('.ov.slov'), r = s => o.querySelector(s).getBoundingClientRect().bottom; return { vh: innerHeight, buy: r('.sl-buy'), play: r('.play'), box: r('.sl-off') }; });
        ok(`${who}: on a 1280x720 laptop Buy, Let's play and the box are all on screen with no scrolling`, F.buy <= F.vh && F.play <= F.vh && F.box <= F.vh, F);
        await page.setViewportSize(vp); await page.waitForTimeout(150);
      }
      const tw = await E('lpTwinkle'); await page.emulateMedia({ reducedMotion: 'reduce' }); const still = await E('lpTwinkle'); await page.emulateMedia({ reducedMotion: 'no-preference' });
      ok(`${who}: its lights twinkle, and hold still under reduced motion`, tw === 'xmasTwinkle' && still === 'none', { tw, still });
      const C = await E('lpClose', false, 'play'); await settle();
      ok(`${who}: closed without the box, nothing is turned off`, C.ov === null && !C.off && C.seen && Math.abs(C.seen.at - T0) < 5000, C);
      for (const [ms, why] of [[0, 'straight after'], [2 * H, '2 hours later'], [23 * H + 59 * 60000, '23h59m later']]) { await go(ms); const R = await E('lpTry');
        ok(`${who}: not back ${why}`, !R.up && R.ov === null && !R.pending, R); }
      await go(24 * H + 60000); let R = await E('lpTry');
      ok(`${who}: back 24 hours later, still selling`, R.up && R.btns[0].toLowerCase() === buy.toLowerCase(), R.btns);
      await E('lpClose', false); await settle();
      await go(48 * H + 120000); R = await E('lpTry');
      ok(`${who}: and again 24 hours after that`, R.up, R.ov);
      const B = await E('lpBuy'); await settle();
      ok(`${who}: Buy ${who === 'guest' ? 'opens the sign in sheet and no checkout' : 'starts the pass checkout (stubbed)'}`,
        who === 'guest' ? (B.ov === 'account' && B.mode === 'signup' && B.calls.length === 0) : B.calls.join() === 'create-checkout:tourpass', B);
      // the box, ticked
      await go(0); await E('lpReset'); await settle(); await E('lpTry');
      const X = await E('lpClose', true); await settle();
      ok(`${who}: ticked, it is off for Season 3 on the device${who === 'guest' ? '' : ' and the account'}`, X.off === true && X.offAcct === true, X);
      for (const [ms, why] of [[25 * H, 'a day later'], [9 * 24 * H, 'nine days later']]) { await go(ms); const Q = await E('lpTry');
        ok(`${who}: ticked, not back ${why}`, !Q.up && !Q.pending, Q.ov); }
    }
    // the next season still announces itself (Season 4 is not written yet, so it is lent Season 3's words here)
    await page.clock.setSystemTime(new Date('2027-02-03T17:00:00Z')); await E('lpAs', 'free'); await E('lpSeason4', true);
    let S4 = await E('lpTry');
    ok('the box ticked in Season 3 does not silence Season 4', S4.up && S4.season === 4 && /^Buy the Season 4 Tour Pass/i.test(S4.btns[0]), { season: S4.season, b: S4.btns[0] });
    await E('lpClose', false); await settle(); await E('lpSeason4', false);
    // an owner
    await go(0); await E('lpAs', 'own'); await E('lpReset'); await settle();
    let O = await E('lpTry');
    ok('an owner: it announces the season, with no buy button and no box', O.up && !O.btns.some((b) => /buy/i.test(b)) && O.box === null && O.gold.length === 1 && /track/i.test(O.gold[0]), O.btns);
    await E('lpClose', false); await settle();
    await go(25 * H); O = await E('lpTry');
    ok('an owner: no repeat a day later', !O.up && !O.pending, O.ov);
    // signed in, the wallet not answered yet: no buy button for somebody who may own it, and no repeat
    await go(0); await E('lpAs', 'pending'); await E('lpReset'); await settle();
    O = await E('lpTry');
    ok('wallet not loaded: the first visit shows, with no buy button yet', O.up && !O.btns.some((b) => /buy/i.test(b)), O.btns);
    await E('lpClose', false); await settle(); await go(25 * H); O = await E('lpTry');
    ok('wallet not loaded: no repeat until it answers', !O.up, O.ov);
    // never over another sheet; the login bonus waits for it
    await go(0); await E('lpAs', 'free'); await E('lpReset'); await settle();
    for (const pre of ['login', 'account', 'shop']) { const L = await E('lpTry', pre);
      ok(`not over the ${pre} sheet: the ${pre} sheet stays, the popup waits`, L.ov === pre && !L.up && L.pending, L); }
    const L2 = await E('lpTry');
    ok('...and it opens once the screen is clear', L2.up, L2.ov);
    await E('lpClose', false); await settle();
    // a seen flag from before the repeat existed (`true`) is counted from its first read
    await go(0); await E('lpReset'); await settle(); await E('lpSeenTrue');
    let Q = await E('lpTry'); await go(23 * H); const Q2 = await E('lpTry'); await go(24 * H + 60000); const Q3 = await E('lpTry');
    ok('an old seen flag: not straight away, not at 23 hours, back at 24', !Q.up && !Q2.up && Q3.up, [Q.up, Q2.up, Q3.up]);
    await E('lpClose', true); await settle();
    await page.evaluate(() => { S.overlay = null; });
    await page.clock.setSystemTime(new Date('2026-10-10T16:00:00Z'));
    await E('signIn');
  }

  head('the Season 3 buy now boost and the Winter Shop pass sale (the owner, 2026-12-08)');
  {
    await page.clock.setSystemTime(new Date('2026-12-08T17:00:00Z')); await E('lpAs', 'own');
    let R = await E('boostRun', 4);
    ok('Season 3 boosts to tier 20 and Season 2 had none', R.n === 3 && R.bt === 20 && R.b2 === 0, R);
    ok('a buyer on tier 4 lands on tier 20, once (a second run changes nothing)', R.t1 === 20 && R.t2 === 20, R);
    R = await E('boostRun', 31);
    ok('a buyer past tier 20 keeps every point', R.t1 === 31 && R.t2 === 31, R);
    for (const [iso, live, lab] of [['2026-12-04T05:01:00Z', true, 'Dec 4, 12:01 am ET'], ['2026-12-08T17:00:00Z', true, 'Dec 8'],
      ['2026-12-26T04:59:00Z', true, 'Dec 25, 11:59 pm ET'], ['2026-12-26T05:01:00Z', false, 'Dec 26, 12:01 am ET'], ['2026-12-03T17:00:00Z', false, 'Dec 3'], ['2027-01-10T17:00:00Z', false, 'Jan 10']]) {
      await page.clock.setSystemTime(new Date(iso)); const L = await E('saleNow');
      ok(`${lab}: the sale is ${live ? 'on' : 'off'}`, L.live === live, L);
    }
    await page.clock.setSystemTime(new Date('2026-12-08T17:00:00Z'));
    let B = await E('saleTry', 'hw', 'icecrown', 2000000);
    ok('a pass holder buys a Winter Shop piece outright, 25% off its coin price, rounded to 500', B.ok && B.owned && B.paid === B.want && B.want === Math.round(B.full * 0.75 / 500) * 500 && B.want < B.full, B);
    B = await E('saleTry', 'hw', 'turkey', 0);
    ok('...and only a Winter Shop piece: another pack exclusive stays packs only', !B.ok && !B.on && /Pack exclusive/.test(B.msg), B);
    let T = await E('saleTile', 'hw', 'penguinhood');
    ok('a holder\'s tile shows the sale price and opens a Buy card at it', /25% off/.test(T.tile || '') && T.pv && T.pv.price === (await E('saleTry', 'hw', 'penguinhood', 0)).want && T.buyBtn, T);
    await E('lpAs', 'free');
    B = await E('saleTry', 'hw', 'icecrown', 2000000);
    ok('a player without the pass cannot buy it, and is told it is a pack exclusive', !B.ok && B.on && !B.open && /Pack exclusive/.test(B.msg), B);
    T = await E('saleTile', 'hw', 'icecrown');
    ok('...but the tile says the pass gets 25% off, and its card sells the pass', /25% off/.test(T.tile || '') && !/Packs/.test(T.tile || '') && /^Get the Tour Pass · \$14\.99$/i.test(T.passBtn || '') && !T.buyBtn, T);
    await page.clock.setSystemTime(new Date('2026-12-26T17:00:00Z')); await E('lpAs', 'own');
    B = await E('saleTry', 'hw', 'icecrown', 2000000);
    ok('Dec 26: the sale is over, even for a holder', !B.ok && !B.on, B);
    await page.clock.setSystemTime(new Date('2026-10-10T16:00:00Z')); await E('signIn');
  }

  head('the comeback offer: a player who had an earlier pass is welcomed back (the owner, 2026-12-10)');
  {
    await page.clock.setSystemTime(new Date('2026-12-08T17:00:00Z'));
    const WB = (n) => `Welcome back. You had the Season ${n} pass.`;
    await E('lpAs', 'free');
    let n = await E('cbSet', ['S1'], {}), V = await E('cbView');
    ok('a Season 1 buyer without Season 3 gets a welcome back card of its own on the home', n === 1 && V.card && V.card.k === 'WELCOME BACK' && /^You had the Season 1 pass$/i.test(V.card.t)
      && V.card.s === 'Season 3 is Winter Wonderlinks. Start at tier 20.' && V.card.thumbs === 6 && /^22 exclusives · 30,000 coins · 2 packs · \d+ days? left$/.test(V.card.v), V.card);
    ok('...with Buy first (the price read from TOURPASS), standing in for the plain pass row', /Buy now, start at tier 20 · \$14\.99/.test(V.card.buy) && !V.row, { buy: V.card.buy, row: V.row });
    const calls = await E('cbBuy');
    ok('...and Buy goes to the pass checkout', calls.length === 1 && /tourpass/.test(calls[0]), calls);
    const H = await E('cbHide');
    ok('the x puts it away for the season, and the pass row comes back', !H.card && H.row, H);
    ok('...on the pass page and on the season popup', V.page.includes(WB(1)) && V.launch.includes(WB(1)), { page: V.page.slice(0, 120), launch: V.launch.slice(0, 200) });
    ok('Putt Putt is offered the pass at the checkout\'s price, with the tier 20 head start', V.offer && V.offer.offer === 'buy' && V.offer.usd === 14.99 && V.offer.boost === 20 && V.offer.back === 1, V.offer);
    n = await E('cbSet', ['S1', 'S2'], {});
    ok('a buyer of both seasons is greeted with the latest', n === 2, n);
    n = await E('cbSet', null, { 1: { season: 1, xp: 900, pro: true, proS: '', claimed: { free: [], prem: [] } } });
    ok('before the server answers, the season archive\'s Pro mark stands in', n === 1, n);
    n = await E('cbSet', null, { 1: { season: 1, xp: 900, pro: false, proS: '', claimed: { free: [], prem: [] } } });
    ok('...and a free player\'s archive is not a buyer', n === 0, n);
    n = await E('cbSet', [], {}); V = await E('cbView');
    ok('a player who never bought sees nothing new', n === 0 && V.card === null && V.row && !V.page.includes('Welcome back') && !V.launch.includes('Welcome back') && V.offer && V.offer.back === 0, { n, V: V.card });
    n = await E('cbSet', ['S3'], {});
    ok('this season\'s own row is not a comeback', n === 0, n);
    await E('lpAs', 'own'); n = await E('cbSet', ['S1', 'S3'], {}); V = await E('cbView');
    ok('an owner of this season\'s pass is never sold to', n === 0 && V.card === null && V.offer === null, { n, offer: V.offer });
    await E('lpAs', 'guest'); n = await E('cbSet', ['S1'], {});
    ok('a guest is never greeted (the account has not answered)', n === 0, n);
    await E('lpAs', 'free'); await E('cbSet', [], {});
    await page.clock.setSystemTime(new Date('2026-10-10T16:00:00Z')); await E('signIn');
  }

  head('the mountain: one button on the first screen, at every size and for every player');
  {
    await page.clock.setSystemTime(new Date('2026-12-23T17:00:00Z'));   // the day with the most on it: the sale, Christmas, and the Double XP line
    const SIZES = [[390, 844], [375, 667], [360, 640], [1440, 900], [1920, 1080], [1280, 720], [844, 390]];   // the last is a phone on its side
    const WANT = { claim: /^Claim Tier 20 · 1 reward ready$/, many: /^Claim all 3 rewards ready$/, none: /^Play Now for more rewards$/, free: /^Get the Tour Pass\s?Start at tier 20 today\$14\.99$/, freeclaim: /^Get the Tour Pass\s?Start at tier 20 today\$14\.99$/, guest: /^Sign in to Get the Tour Pass\$14\.99$/ };
    const settle = () => page.waitForTimeout(500);
    const O = await E('mtOffer');
    for (const [w, h] of SIZES) { await page.setViewportSize({ width: w, height: h });
      for (const who of Object.keys(WANT)) {
        await E('mtAs', who); await settle();
        const M = await E('mt'), sell = /free|guest/.test(who), tag = `${w}x${h} ${who}`;
        ok(`${tag}: one action button, on the first screen, saying what it does`, M.n === 1 && M.vis && WANT[who].test(M.txt), { txt: M.txt, box: M.box });
        ok(`${tag}: gold only to claim${sell ? ', Christmas red to buy' : ''}`, sell ? /xmasbuy/.test(M.cls) && !/tpm-go/.test(M.cls) : /tpm-go/.test(M.cls) && /play/.test(M.cls) === (who === 'none'), M.cls);
        ok(`${tag}: ${M.desk ? 'no scrolling at all' : 'only the trail scrolls'}, all ${M.tiers} tiers on it, and no sheet opened itself`, M.scroll[0] <= 0 && M.scroll[2] <= 0 && (M.desk ? M.scroll[1] <= 0 : M.scroll[1] > 0) && M.desk === (w >= 900) && M.tiers === 60 && M.sheet === 0, M.scroll);
        ok(`${tag}: every target is 44px, nothing overlaps, runs off the screen or is cut short`, !M.small.length && !M.over.length && !M.out.length && !M.clip.length, { small: M.small.slice(0, 4), over: M.over.slice(0, 6), out: M.out, clip: M.clip });
        if (sell) { ok(`${tag}: the offer is the game's own numbers, the home card's (${O.home})`, M.haul.join('|') === [O.ex, O.coins, O.packs].join('|') && M.price === O.usd && O.home.includes(`${O.coins} coins · ${O.packs} packs`) && new RegExp(`${O.ex} [a-z ]*exclusives`).test(O.home), { haul: M.haul, O });
          ok(`${tag}: the head start is painted, with its flag`, M.flag === 'Start here today' && M.yours === (who === 'guest' ? 20 : 13), { flag: M.flag, yours: M.yours });
          ok(`${tag}: no "Go Pro", and no summed coins`, !/go pro\b/i.test(M.text) && !/46,050/.test(M.text)); }
        else ok(`${tag}: nothing is sold to an owner`, M.price === null && M.flag === null && M.yours === 0, M.price);
        ok(`${tag}: overtime has its button at the summit`, M.over60);
      } }
    for (const [w, h] of [[390, 844], [1440, 900]]) { await page.setViewportSize({ width: w, height: h });
      await E('mtAs', 'claim'); await settle();
      let R = await E('mtGo'); await settle();
      ok(`${w}x${h}: one tap claims it and stays on the pass`, R.claimable === 0 && R.ov === 'tourpass', R);
      let M = await E('mt');
      ok(`${w}x${h}: ...and the button turns into Play Now`, WANT.none.test(M.txt), M.txt);
      R = await E('mtGo'); await settle();
      ok(`${w}x${h}: Play Now closes the pass, back to the screen it was opened from`, R.ov === null && R.scr === 'protour' && R.up === 0, R);
      await E('mtAs', 'many'); await settle(); R = await E('mtGo'); await settle();
      ok(`${w}x${h}: Claim all takes the three and shows them`, R.claimable === 0 && R.ov === 'passclaim' && R.sum === 3, R);
      await E('mtAs', 'free'); await settle();
      for (const t of [3, 13, 45]) { const T = await E('mtTry', t); ok(`${w}x${h}: tapping tier ${t} puts the ${T.want} on the golfer, with both lanes' rewards`, T.worn && !T.mine && T.name === T.want && T.lanes === 2 && T.sel === 1 && T.fig, T); }
      M = await E('mt'); ok(`${w}x${h}: ...and Get the Tour Pass has not moved off the screen`, M.vis && WANT.free.test(M.txt) && !M.over.length, { over: M.over, txt: M.txt });
      R = await E('mtGo'); ok(`${w}x${h}: it starts the pass checkout (stubbed)`, R.calls.join() === 'create-checkout:tourpass', R.calls);
      await E('mtAs', 'freeclaim'); await settle(); await page.click('.tpm-foot [data-claimall]'); await settle();
      ok(`${w}x${h}: a free player's waiting rewards are one tap too`, (await page.evaluate(() => passClaimable())) === 0);
      await E('mtAs', 'guest'); await settle(); R = await E('mtGo'); await settle();
      ok(`${w}x${h}: a guest's button opens sign in, and no checkout`, R.ov === 'account' && R.mode === 'signin' && R.calls.length === 0, R);
    }
    // the keyboard: the trail is one stop, the arrows walk it, Escape shuts a sheet and then the pass
    await E('mtAs', 'none'); await settle();
    const stops = await page.evaluate(() => document.querySelectorAll('.tpm-map [tabindex="0"]').length);
    await page.focus('.tpm-n[tabindex="0"]'); const t0 = await page.evaluate(() => +document.activeElement.dataset.s);
    await page.keyboard.press('ArrowRight'); await page.keyboard.press('PageUp');
    const t1 = await page.evaluate(() => ({ t: +document.activeElement.dataset.s, k: document.querySelector('.tpm-tag').textContent }));
    ok('keyboard: one stop on the trail, and the arrows walk it', stops === 1 && t1.t === t0 + 11 && t1.k === 'Tier ' + t1.t, { stops, t0, t1 });
    await page.click('[data-sheet="how"]'); const s1 = await page.evaluate(() => ({ n: document.querySelectorAll('.tpm-sheet').length, f: document.activeElement.hasAttribute('data-shut') }));
    await page.keyboard.press('Escape'); const s2 = await page.evaluate(() => ({ n: document.querySelectorAll('.tpm-sheet').length, ov: S.overlay, f: document.activeElement.dataset.sheet }));
    await page.keyboard.press('Escape'); await settle(); const s3 = await page.evaluate(() => S.overlay);
    ok('keyboard: the ? opens how it works, Escape shuts it, and a second Escape closes the pass', s1.n === 1 && s1.f && s2.n === 0 && s2.ov === 'tourpass' && s2.f === 'how' && s3 === null, { s1, s2, s3 });
    // reduced motion, and a season with no scene of its own
    await page.emulateMedia({ reducedMotion: 'reduce' }); await E('mtAs', 'claim'); await settle();
    const still = await page.evaluate(() => [...document.querySelectorAll('.ov.tpm *')].filter((e) => e.offsetParent && !e.closest('.pxfxwrap')).flatMap((e) => [getComputedStyle(e), getComputedStyle(e, '::after')].filter((c) => c.animationName !== 'none' && parseFloat(c.animationDuration) > 0.1).map(() => e.className)).slice(0, 5));
    ok('reduced motion: nothing on the page moves by itself', !still.length, still); await page.emulateMedia({ reducedMotion: 'no-preference' });
    for (const [iso, n] of [['2026-10-10T16:00:00Z', 2], ['2027-02-10T17:00:00Z', 4]]) { await page.clock.setSystemTime(new Date(iso)); for (const [w, h] of [[390, 844], [1440, 900]]) { await page.setViewportSize({ width: w, height: h }); await E('mtAs', 'free'); await settle(); const M = await E('mt');
      ok(`Season ${n} at ${w}x${h} falls back to the plain mountain and still sells the pass`, M.vis && /^Get the Tour Pass/.test(M.txt) && M.tiers === 60 && !M.over.length && M.flag === null && !(await page.$('.tpm .tpd-fr')), { txt: M.txt, over: M.over.slice(0, 5) }); } }
    await page.evaluate(() => { S.overlay = null; S.screen = 'title'; render(); });
  }

  head('page errors');
  ok('none', errs.length === 0, errs.slice(0, 3));
} finally {
  await b.close();
  try { fs.unlinkSync(PROBE); } catch (e) {}
}
console.log(bad ? `\n${bad} FAILED` : '\nall passed');
process.exit(bad ? 1 : 0);
