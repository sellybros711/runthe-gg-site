#!/usr/bin/env node
/*
 * Builds ios-app/ios-web/: the Run The Tour files the iOS app bundles. The source of truth stays
 * in golf/ and assets/. Nothing there is edited. This script copies, then makes the app-only
 * changes on the COPIES, each one asserted so a change on the site that moves the text fails the
 * build loudly instead of shipping a half-patched app.
 *
 *   node ios-app/scripts/build-web.mjs              the app build (TARGET=ios)
 *   cd ios-app && npm run sync                      this, then `npx cap sync ios`
 *
 * The build flag is TARGET. Only TARGET=ios strips the ads, the analytics, Ko-fi and the service
 * worker, and injects the app shell. The website is never built by this script.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(HERE, '..');
const SITE = path.resolve(APP, '..');
const OUT = path.join(APP, 'ios-web');
const TARGET = (process.argv.find(a => a.startsWith('--target=')) || '--target=ios').split('=')[1];
if (TARGET !== 'ios') { console.error('only --target=ios is built here'); process.exit(1); }

// Every file the golf page loads at run time lives in golf/ (relative paths) or in these /assets
// files (absolute paths). Ads, the ad privacy link and the newsletter popup are not copied.
const GOLF_SKIP = [/\.mjs$/, /\.md$/, /\.py$/, /^__/, /-source\.html$/, /^sw\.js$/, /^roster$/, /boosts-baseline\.json$/, /^routes\.(json|lock)$/];
const ASSETS = ['vendor/supabase-js-2.45.4', 'runthegames-icon_192.png'];

function copyDir(src, dst, skip = []) {
  fs.mkdirSync(dst, { recursive: true });
  for (const name of fs.readdirSync(src)) {
    if (skip.some(r => r.test(name))) continue;
    const s = path.join(src, name), d = path.join(dst, name);
    if (fs.statSync(s).isDirectory()) copyDir(s, d, skip); else fs.copyFileSync(s, d);
  }
}
function patch(file, label, from, to, count = 1) {
  let s = fs.readFileSync(file, 'utf8');
  const hits = typeof from === 'string' ? s.split(from).length - 1 : (s.match(new RegExp(from.source, from.flags.includes('g') ? from.flags : from.flags + 'g')) || []).length;
  if (hits !== count) throw new Error(`patch "${label}" in ${path.relative(OUT, file)}: expected ${count} match(es), found ${hits}`);
  s = typeof from === 'string' ? s.split(from).join(to) : s.replace(new RegExp(from.source, from.flags.includes('g') ? from.flags : from.flags + 'g'), to);
  fs.writeFileSync(file, s);
  console.log('  patched:', label);
}

fs.rmSync(OUT, { recursive: true, force: true });
copyDir(path.join(SITE, 'golf'), path.join(OUT, 'golf'), GOLF_SKIP);
for (const a of ASSETS) {
  const s = path.join(SITE, 'assets', a), d = path.join(OUT, 'assets', a);
  if (fs.statSync(s).isDirectory()) copyDir(s, d); else { fs.mkdirSync(path.dirname(d), { recursive: true }); fs.copyFileSync(s, d); }
}
copyDir(path.join(APP, 'web'), path.join(OUT, 'app'));
// Capacitor's own browser bundle, so the shell can reach the native plugins without a bundler
fs.copyFileSync(path.join(APP, 'node_modules/@capacitor/core/dist/capacitor.js'), path.join(OUT, 'app', 'capacitor.js'));
fs.writeFileSync(path.join(OUT, 'index.html'),
  '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
  '<style>html,body{margin:0;background:#0b1f3a}</style><script>location.replace("golf/index.html")</script>\n');

console.log('copied golf/ and assets into', path.relative(SITE, OUT));
const page = path.join(OUT, 'golf', 'index.html');
const putt = path.join(OUT, 'golf', 'putt', 'putt.js');

// 1. Ads and analytics: AdSense, its privacy link script, the ad layer, GA4. The app shows no ads.
patch(page, 'AdSense tag', /<script async src="https:\/\/pagead2\.googlesyndication\.com[^>]*><\/script>\n?/, '');
patch(page, 'ad layer (rtg-ads.js)', /<script src="\/assets\/rtg-ads\.js[^"]*"><\/script>\n?/, '');
patch(page, 'ad privacy link (rtg-privacy.js)', /<script src="\/assets\/rtg-privacy\.js[^"]*"><\/script>\n?/, '');
patch(page, 'GA4 (no gtag.js request)', "window.GA_ID='G-", "window.GA_ID='OFF-");
// The page's own ad slots: the AdSense rails (gadWant) and the First Tee's slot and house ad (ftAd).
patch(page, 'no in-page ad rails', 'function gadWant(spot){', 'function gadWant(spot){ return false;');
// an empty comment, not null: the Pro Tour hub appends it without a check (null broke the hub)
patch(page, 'no First Tee ad or house ad', 'function ftAd(where){', "function ftAd(where){ return document.createComment('no ad');");
patch(page, 'newsletter popup', /<script defer src="\/assets\/newsletter\.js[^"]*"><\/script>\n?/, '');
// 2. Ko-fi and any outside donation link
patch(page, 'Ko-fi button', /<a href="https:\/\/ko-fi\.com\/runthegames"[^>]*>[^<]*<\/a>/, '');
// 3. Browser-only: the service worker (the app's files are already on the device)
patch(page, 'service worker registration', "if('serviceWorker' in navigator){", "if(false){");
// 4. The viewport: no pinch zoom, draw under the notch (the page pads itself with env(safe-area-inset))
patch(page, 'viewport', /<meta name="viewport" content="[^"]*">/, '<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">' +
  // appPrice before any game script draws a price; app-shim.js swaps in Apple's prices once the store answers
  '<script>window.appPrice=function(i){var u=i&&i.usd!=null?i.usd:i&&i.cents!=null?i.cents/100:null;return u==null?\'\':\'\\x24\'+Number(u).toFixed(2);};</script>');
// 5. The app shell, last, so it runs after every deferred game script
patch(page, 'app shell', '</body>', '<link rel="stylesheet" href="/app/app.css">\n<script defer src="/app/capacitor.js"></script>\n<script defer src="/app/app-config.js"></script>\n<script defer src="/app/app-shim.js"></script>\n</body>');

// 5a. The Arcade promo (off on the site today) points at the site, not a page the bundle lacks
patch(page, 'arcade link to the site', "ARCADE_URL='/arcade/'", "ARCADE_URL='https://runthe.gg/arcade/'");

// 5b. Every price on the page is Apple's, in the player's currency (appPrice in app-shim.js). The site
// writes each one as a dollar sign and the package's usd; the counts are asserted, and none may be left.
patch(page, 'prices from the App Store (templates)', /\$\$\{([\w.]+)\.usd\.toFixed\(2\)\}/, '${appPrice($1)}', 11);
patch(page, 'prices from the App Store (strings)', /\$'\+([\w.]+)\.usd\.toFixed\(2\)/, "'+appPrice($1)", 5);
if (/\.usd\.toFixed/.test(fs.readFileSync(page, 'utf8'))) throw new Error('a site price is left on the page (.usd.toFixed)');

// 6. putt.js: the App Store price on the lives button, the app's purchase instead of a checkout, a haptic on the stroke
patch(putt, 'lives label with the App Store price', "function buyLabel(p){ return 'Get ' + p.lives + ' lives · $' + (p.cents / 100).toFixed(2); }",
  "function buyLabel(p){ return 'Get ' + p.lives + ' lives · ' + (window.appPrice ? appPrice(p) : ''); }");
patch(putt, 'lives buy goes to the app store', "if (d && d.url){ location.href = d.url; return; }",
  "if (d && d.app){ bs.forEach(function(x){ x.disabled = false; }); return; } if (d && d.url){ location.href = d.url; return; }");
patch(putt, 'haptic on the stroke', "P.strokes++; P.state = 'roll';",
  "P.strokes++; try{ var hk = hostOf(); hk.haptic && hk.haptic('putt'); }catch(e){} P.state = 'roll';");

// A last sweep: nothing in the bundle may still load an ad or payment page.
const bad = [/pagead2\.googlesyndication/, /ko-fi\.com/, /js\.stripe\.com/, /checkout\.stripe\.com/];
for (const f of [page, putt]) { const s = fs.readFileSync(f, 'utf8'); for (const r of bad) if (r.test(s)) throw new Error(`${path.relative(OUT, f)} still mentions ${r}`); }
console.log('ios-web ready');
