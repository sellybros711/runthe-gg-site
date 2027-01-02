/* The app's settings. The game itself talks to Supabase directly (its own SB_URL in golf/index.html,
   unchanged). Purchases are Apple in-app purchase through RevenueCat (app-shim.js, appBuy).

   REVENUECAT_IOS_KEY is RevenueCat's PUBLIC iOS SDK key (it starts appl_). It is meant to ship inside
   the app, so it is not a secret. Empty until the owner makes the RevenueCat project; with it empty
   every buy button says purchases are coming and nothing is charged.

   PRODUCTS maps the site's own package id to the App Store product id. The ids are fixed once the
   products exist in App Store Connect. What each one grants is the server's (the Apple purchase
   endpoint), never this file's. */
window.RTG_APP = {
  platform: 'ios',
  REVENUECAT_IOS_KEY: '',
  // Native sign in (app-shim.js, signIn). GOOGLE_IOS_CLIENT_ID is the iOS OAuth client from the Google
  // Cloud project behind the site's Google sign in (it ends .apps.googleusercontent.com; not a
  // secret). Empty hides the Google button, as before. Its reversed form is also a URL scheme in
  // ios/App/App/Info.plist. APPLE_SIGNIN turns on Sign in with Apple once the Apple Developer account
  // can sign the app (it needs the Sign in with Apple capability).
  GOOGLE_IOS_CLIENT_ID: '744321797406-4jt7jjmqo70acd2n3d54u84ptovihq5p.apps.googleusercontent.com',
  APPLE_SIGNIN: false,
  PRODUCTS: {
    small:    'gg.runthe.tour.coins.small',     // Small Bucket, consumable
    medium:   'gg.runthe.tour.coins.medium',    // Medium Bucket, consumable
    large:    'gg.runthe.tour.coins.large',     // Large Bucket, consumable
    xl:       'gg.runthe.tour.coins.xl',        // XL Bucket, consumable
    mega:     'gg.runthe.tour.coins.mega',      // Mega Bucket, consumable
    tok1:     'gg.runthe.tour.tokens.1',        // 1 Daily token, consumable
    tok3:     'gg.runthe.tour.tokens.3',        // 3 Daily tokens, consumable
    tok7:     'gg.runthe.tour.tokens.7',        // 7 Daily tokens, consumable
    tok15:    'gg.runthe.tour.tokens.15',       // 15 Daily tokens, consumable
    tourpass: 'gg.runthe.tour.pass.season',     // Tour Pass, non-renewing subscription (one 60 day season)
    nine:     'gg.runthe.tour.lives.9',         // Putt Putt lives: 9, consumable
    three:    'gg.runthe.tour.lives.3'          // Putt Putt lives: 3, consumable
  }
};
