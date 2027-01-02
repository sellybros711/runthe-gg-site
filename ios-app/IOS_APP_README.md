# Putt Putt Tour for iOS

A Capacitor 9 app that bundles Run The Tour from `golf/`, Putt Putt Tour and the Pro Tour, and talks
to the same backend as runthe.gg. Putt Putt is the main game: the app opens on the Putt Putt hub, and
the Pro Tour and the First Tee are in the bottom bar. App name "Putt Putt Tour", bundle ID
`gg.runthe.tour` (the ID is fixed once the app exists in App Store Connect). No signing team is set, so it
builds for the Simulator only.

Everything lives in `ios-app/`. The site's own files are never edited by the app build.

| path | what it is |
|---|---|
| `scripts/build-web.mjs` | copies `golf/` and the few `/assets` files it needs into `ios-web/`, then makes the app-only changes on the copies |
| `web/app-config.js` | the app's settings |
| `web/app-shim.js` | the app shell: every purchase through `appBuy`, haptics, site links to runthe.gg, offline note, account deletion |
| `web/app.css` | app feel (no selection, no bounce), hides Google sign in |
| `ios/App/App/AppViewController.swift` | turns off bounce, pinch zoom and link previews |
| `ios/App/App/PrivacyInfo.xcprivacy` | the privacy manifest |
| `ios-web/` | build output, not committed |

## The first build, in one command

On a Mac with Xcode, from the repo on the `ios-app` branch:

```
cd ios-app
bash scripts/first-build.sh
```

It checks Xcode and Node 24, installs the packages, builds, and opens the app in an iPhone
Simulator. If it stops, it says why, and the whole run is in `ios-app/first-build.log`.

## Rebuild after changing the game

You need a Mac with Xcode 16 or later and Node 24 (the Capacitor 9 CLI refuses older Node).

```
cd ios-app
npm install            # first time only
npm run sync           # build-web.mjs, then npx cap sync ios
npm run open           # opens ios/App/App.xcodeproj in Xcode
```

In Xcode pick an iPhone simulator and press Run. From the command line:

```
cd ios-app/ios/App
xcodebuild -project App.xcodeproj -scheme App -configuration Debug \
  -destination 'generic/platform=iOS Simulator' -derivedDataPath build CODE_SIGNING_ALLOWED=NO build
```

If `build-web.mjs` stops with `patch "...": expected 1 match(es), found 0`, the site's text that
patch looks for has moved. Update that one line in the script. It fails on purpose rather than ship
an app with an ad or a checkout left in.

## Where things live

- **The API.** The game calls Supabase directly (`SB_URL` and the anon key in `golf/index.html`,
  unchanged). Sign in is Supabase email or username plus password. The session is kept in the web
  view's localStorage, not a cookie.
- **Purchases.** Bought on the site goes through Stripe, unchanged. Bought in the app goes through
  Apple in-app purchase, through RevenueCat (`@revenuecat/purchases-capacitor`), to the same account
  and wallet. Every buy button calls `appBuy(kind, id)` in `web/app-shim.js`; no Stripe checkout runs
  in the app. The signed-in Supabase user id is the RevenueCat app user id, and a buy needs sign in.
  The app never grants anything itself: `functions/api/apple/revenuecat.js` credits the account when
  RevenueCat reports the buy, through the same database functions the Stripe webhook uses
  (`supabase/202_runtour_apple_purchases.sql`), and the app re-reads the wallet and lives. Every price on screen is
  Apple's (`appPrice`), in the player's currency. Restore purchases sits next to Delete account.
  With `REVENUECAT_IOS_KEY` empty in `web/app-config.js`, every buy says purchases are coming.
- **Products.** `PRODUCTS` in `web/app-config.js` maps the site's package ids to App Store product
  ids (`gg.runthe.tour.coins.small` and so on). Every one is a consumable except the Tour Pass,
  `gg.runthe.tour.pass.season`, a non-renewing subscription for one 60 day season.
- **Sign in.** Email or username with a password, as on the site. Google and Apple sign in run
  natively (`@capgo/capacitor-social-login`) and hand the ID token to Supabase
  (`signInWithIdToken`), which signs in the same account as the site. Google needs
  `GOOGLE_IOS_CLIENT_ID` in `web/app-config.js`, its reversed form as a URL scheme in
  `ios/App/App/Info.plist`, and the iOS client ID added to Supabase's Google provider (Client IDs).
  Apple needs `APPLE_SIGNIN: true`, the Sign in with Apple capability on the App target, and
  `gg.runthe.tour` in Supabase's Apple provider (Client IDs). With neither set, the app shows
  email sign in only. Only Google and Apple are bundled (`plugins.SocialLogin.providers` in
  `capacitor.config.json`; the plugin's sync hook drops the Facebook SDK).
- **Ads.** None. `build-web.mjs` strips the AdSense tag, the ad layer, the page's ad rails and the
  First Tee's ad slot and house ad.
- **Site links.** A link to a site page outside `golf/` (privacy, terms, contact, password reset)
  is pointed at runthe.gg, which opens in Safari.

### Testing purchases in the Simulator

`ios/App/App/Products.storekit` lists every product at the site's price, so purchases run in the
Simulator with no paid Apple account and no charge. In Xcode: Product, Scheme, Edit Scheme, Run,
Options, StoreKit Configuration, pick `Products.storekit`. RevenueCat still needs its public iOS key
in `web/app-config.js` (a free RevenueCat project, with the same product ids).

## What you do by hand later

1. Enroll in the Apple Developer Program, then set your team on the App target (Signing & Capabilities).
2. In App Store Connect, create the app named Putt Putt Tour with the bundle ID above.
3. Upload screenshots (6.9 inch and 6.5 inch iPhone at least).
4. App Privacy: declare email address, user ID, gameplay content and purchase history, linked to
   the user, for app functionality, no tracking. This matches `PrivacyInfo.xcprivacy`.
5. The icon is golf's own `golf/icon-512.png`, doubled to 1024 (pixel art scales clean). The launch screen is the same green with the icon.
6. In App Store Connect, add every product in `PRODUCTS` (`web/app-config.js`) with the same id and
   the site's price. Join the App Store Small Business Program (Apple keeps 15%, not 30%).
7. Make a RevenueCat project, add the app and the products, and put its public iOS key in
   `REVENUECAT_IOS_KEY`. Add a webhook to `https://runthe.gg/api/apple/revenuecat` with an
   Authorization header, and put the same value in the Cloudflare Pages variable
   `REVENUECAT_WEBHOOK_AUTH` (see `functions/api/apple/revenuecat.js`). Run
   `supabase/202_runtour_apple_purchases.sql` first.
