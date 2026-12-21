# Putt Putt Tour for iOS

A Capacitor 9 app that bundles the Putt Putt Tour game from `golf/` and talks to the same backend as
runthe.gg. Bundle ID `com.runthegames.putttour`. No signing team is set, so it builds for the
Simulator only.

Everything lives in `ios-app/`. The site's own files are never edited by the app build.

| path | what it is |
|---|---|
| `scripts/build-web.mjs` | copies `golf/` and the few `/assets` files it needs into `ios-web/`, then makes the app-only changes on the copies |
| `web/app-config.js` | **the one config file**: the website address purchases open, each purchase's page, the storefront country |
| `web/app-shim.js` | the app shell: boots into Putt Putt, the purchase gate, haptics, offline note, account deletion |
| `web/app.css` | app feel (no selection, no bounce), hides Google sign in, hides purchase buttons off the US storefront |
| `ios/App/App/StorefrontPlugin.swift` | reads the App Store storefront country (StoreKit `Storefront.current`). No purchase code |
| `ios/App/App/AppViewController.swift` | registers that plugin, turns off bounce, pinch zoom and link previews |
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
  view's localStorage, not a cookie. `WEB_BASE` in `web/app-config.js` is runthe.gg, where every
  purchase button goes.
- **The US storefront gate.** `readStorefront()` in `web/app-shim.js` asks `StorefrontPlugin`. Only
  `USA` shows purchase buttons. Anything else, or no answer, hides every one of them (`app-nostore`
  in `web/app.css`, and the Putt Putt host loses its buy and pass hooks). Gameplay is the same either way.
- **The purchase helper.** `openWebStore(path)` in `web/app-shim.js` opens runthe.gg in Safari
  through `@capacitor/app-launcher`. It is never an in-app browser.

### Testing the gate in the Simulator

A Simulator usually has no storefront, so purchase buttons stay hidden. That is the safe default.
To see the US buttons, add a StoreKit Configuration file in Xcode (File, New, StoreKit
Configuration File), set its storefront to United States, and pick it in the scheme's Run options.
It needs no products.

## What you do by hand later

1. Enroll in the Apple Developer Program, then set your team on the App target (Signing & Capabilities).
2. In App Store Connect, create the app with the bundle ID above.
3. Pricing and Availability: the United States only.
4. Upload screenshots (6.9 inch and 6.5 inch iPhone at least).
5. App Privacy: declare email address, user ID and gameplay content, linked to the user, for app
   functionality, no tracking. This matches `PrivacyInfo.xcprivacy`.
6. Check Apple's current US rules on buttons that link out to web purchases before you submit. They
   changed in 2025 and may need an entitlement. Say in the App Review notes that purchases open
   runthe.gg in Safari, on the US storefront only.
7. Replace the placeholder icon in `ios/App/App/Assets.xcassets/AppIcon.appiconset/` (1024 x 1024 PNG).
