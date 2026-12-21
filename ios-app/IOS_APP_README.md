# Run The Tour for iOS

A Capacitor 9 app that bundles Run The Tour from `golf/`, the Tour side and Putt Putt Tour, and talks
to the same backend as runthe.gg. It opens on the First Tee. App name "Run The Tour", bundle ID
`gg.runthe.tour` (fixed once the app exists in App Store Connect). No signing team is set, so it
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
  Apple in-app purchase, to the same account and wallet. Every buy button in the app calls
  `appBuy(kind, id)` in `web/app-shim.js`; no Stripe checkout runs in the app. Apple in-app purchase
  (RevenueCat) is the next step. Until it lands, `appBuy` only says purchases are coming.
- **Ads.** None. `build-web.mjs` strips the AdSense tag, the ad layer, the page's ad rails and the
  First Tee's ad slot and house ad.
- **Site links.** A link to a site page outside `golf/` (privacy, terms, contact, password reset)
  is pointed at runthe.gg, which opens in Safari.

## What you do by hand later

1. Enroll in the Apple Developer Program, then set your team on the App target (Signing & Capabilities).
2. In App Store Connect, create the app with the bundle ID above.
3. Upload screenshots (6.9 inch and 6.5 inch iPhone at least).
4. App Privacy: declare email address, user ID and gameplay content, linked to the user, for app
   functionality, no tracking. This matches `PrivacyInfo.xcprivacy`.
5. Replace the placeholder icon in `ios/App/App/Assets.xcassets/AppIcon.appiconset/` (1024 x 1024 PNG).
