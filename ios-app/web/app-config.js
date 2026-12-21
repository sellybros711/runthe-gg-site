/* THE ONE PLACE the app's addresses live. The game itself talks to Supabase directly (its own
   SB_URL in golf/index.html, unchanged). WEB_BASE is the website every purchase button opens in
   Safari. STORE_PATHS maps each purchase to the page it opens. */
window.RTG_APP = {
  platform: 'ios',
  WEB_BASE: 'https://runthe.gg',
  STORE_PATHS: {
    lives: '/golf/?app=store&item=putt_lives',
    pass: '/golf/?app=store&item=tourpass',
    coins: '/golf/?app=store&item=coins',
    bundle: '/golf/?app=store&item=bundle',
    other: '/golf/?app=store'
  },
  // Only this App Store storefront (ISO 3166-1 alpha-3) shows purchase buttons. Anything else,
  // or a failed read, hides them all.
  STORE_COUNTRY: 'USA'
};
