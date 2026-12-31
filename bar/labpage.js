/* Run The Pub: ORIGINALS ON THE PAGE. The page of the menu a drink of your own is made on, the close look you make it in, its questions, its name, the notebook,
 * the four critics' cards and the small tokens that hop to the jar while you serve. The rules are `lab.js`, and this sends commands and draws what they did.
 * Its own file: it comes with the rest of the shop, or before the first look inside for a pub that has a drink of its own. `lent` is the night and the page's helpers.
 *
 * Nothing here opens by itself. The way in is the menu, or the test corner on the back counter. */
import { late } from './late.js?v=7';
import { command, cashNow, crewStats, nameOk, cleanName, lineOpen, glassFor, rackSize, menuOf, shopNow } from './sim.js?v=141';
const R = await late('./lab.js?v=24');

const SV = (d, w = 1.8) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
/* one colour and one picture a stat, everywhere: a cherry, an eye, a flame, a twist of lemon */
export const STAT = {
  taste: ['Taste', '#ff7a6b', SV('<circle cx="8" cy="16.500" r="4.200"/><circle cx="16" cy="17.500" r="3.600"/><path d="M8 12.300C9 8 12 5 16.500 3.500M16 14c0-4 0-7 .500-10.500"/>')],
  looks: ['Looks', '#6fc3ff', SV('<path d="M2.500 12C6 6.500 18 6.500 21.500 12 18 17.500 6 17.500 2.500 12z"/><circle cx="12" cy="12" r="3"/>')],
  kick: ['Kick', '#ffa53d', SV('<path d="M12 21c4 0 6.500-2.600 6.500-6.200 0-4.300-4-5.800-4.500-11.300-3 1.500-4 4.500-3.500 7C8.500 10 8 8.500 8 7.500 6 9.500 5.500 12 5.500 14.800 5.500 18.400 8 21 12 21z"/>')],
  twist: ['Twist', '#f3dc4a', SV('<path d="M5 5c5-3 9 0 7 4s-7 4-5 8 8 4 12 1"/><path d="M8.500 6.500c2-.8 3.200.2 2.400 2"/>')],
};
const WAY = { bright: 'Bright', garden: 'Garden', tropical: 'Tropical', sweet: 'Sweet', bitter: 'Bitter', spiced: 'Spiced', smoky: 'Smoky', midnight: 'Midnight' };
const WAY_ART = {
  bright: SV('<circle cx="12" cy="12" r="4"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2 2M16.400 16.400l2 2M18.400 5.600l-2 2M7.600 16.400l-2 2"/>'), garden: SV('<path d="M12 21V11M12 13C7 13 5 10 5 6c5 0 7 3 7 7zM12 11c0-4 2-6 7-7 0 5-2 7-7 7z"/>'),
  tropical: SV('<path d="M11 21c1-5 1-8 0-12M11 9C8 5 5 5 3 7M11 9c0-4 3-6 6-5M11 9c4-2 7 0 8 3M11 9C7 9 5 11 5 14"/>'), sweet: SV('<path d="M12 20S4 15.500 4 9.500A4 4 0 0 1 12 8a4 4 0 0 1 8 1.500C20 15.500 12 20 12 20z"/>'),
  bitter: SV('<path d="M4 8c3-3 5 3 8 0s5 3 8 0M4 14c3-3 5 3 8 0s5 3 8 0"/>'), spiced: SV('<path d="M12 3l2 6 6 .500-5 3.500 2 6-5-3.500L7 19l2-6-5-3.500L10 9z"/>'),
  smoky: SV('<path d="M7 21c-3-4 3-6 0-10s2-5 1-8M13 21c-3-4 3-6 0-10s2-5 1-8M19 21c-3-4 3-6 0-10"/>'), midnight: SV('<path d="M19 14.500A8 8 0 1 1 9.500 5a6.500 6.500 0 0 0 9.500 9.500z"/>'),
};
const GLASS = {
  rocks: ['Rocks', SV('<path d="M5 6h14l-1.200 13H6.200zM5.600 12h12.800"/>')], tall: ['Tall', SV('<path d="M7.500 3h9l-1 18h-7zM8 9h8"/>')], mug: ['Copper mug', SV('<path d="M5 6h11v13H5zM16 9h3.500v7H16"/>')],
  martini: ['Martini', SV('<path d="M3.500 4h17L12 13zM12 13v7M8 20.500h8"/>')], coupe: ['Coupe', SV('<path d="M4 5h16c0 5-4 7-8 7S4 10 4 5zM12 12v8M8 20.500h8"/>')], wine: ['Wine', SV('<path d="M7 3h10c1 6-1 10-5 10S6 9 7 3zM12 13v7M8.500 20.500h7"/>')],
};
const TRIM = {
  lime: ['Lime wheel', '<circle cx="12" cy="12" r="8" fill="#a8d860" stroke="#4f9a3a" stroke-width="2"/><path d="M12 5v14M5.900 8.500l12.200 7M18.100 8.500l-12.200 7" stroke="#eaf6c8" stroke-width="1.300"/>'], lemon: ['Lemon twist', '<path d="M6 4c8-2 12 4 6 8s-4 9 6 8" fill="none" stroke="#f6d23a" stroke-width="3.600" stroke-linecap="round"/>'],
  orange: ['Orange peel', '<path d="M5 16C5 8 11 4 19 6" fill="none" stroke="#f08a24" stroke-width="6" stroke-linecap="round"/><path d="M6 16C6 9 12 6 18 7" fill="none" stroke="#ffd9a0" stroke-width="1.500"/>'], cherry: ['Cherry', '<circle cx="11" cy="16" r="5" fill="#b0182a"/><path d="M11.500 11C12 7 14 4.500 17 3" fill="none" stroke="#6a8a3a" stroke-width="1.800"/>'],
  mint: ['Mint sprig', '<path d="M12 21V8" stroke="#4a8a3a" stroke-width="1.600"/><path d="M12 12C6 12 5 8 5 5c5 0 7 3 7 7zM12 10c0-5 3-6 7-7 0 5-2 7-7 7zM12 17c-4 0-6-2-6-4 3-1 6 0 6 4zM12 17c0-4 3-5 6-4 0 2-2 4-6 4z" fill="#5fb04a"/>'], salt: ['Salt rim', '<ellipse cx="12" cy="9" rx="8.500" ry="3.500" fill="none" stroke="#fbfaf4" stroke-width="3.200" stroke-dasharray="1.500 1"/><path d="M4 10l2 10h12l2-10" fill="none" stroke="#b8c4cc" stroke-width="1.500"/>'],
  cinnamon: ['Cinnamon stick', '<path d="M5 20L17 4M8.500 21L20 6" stroke="#9a5628" stroke-width="3.600" stroke-linecap="round"/>'], coffee: ['Coffee beans', '<g fill="#5a3018"><ellipse cx="8" cy="9" rx="3" ry="4.200" transform="rotate(30 8 9)"/><ellipse cx="16" cy="10" rx="3" ry="4.200" transform="rotate(-20 16 10)"/><ellipse cx="12" cy="17" rx="3" ry="4.200" transform="rotate(80 12 17)"/></g>'],
};
/* the recipe book on its shelf: a leather cover with brass corners, a ribbon, the pages down the side */
const BOOK = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M10 8h27v33H10z" fill="#f4e6c4" stroke="#b9a070"/><path d="M36 10v29M34 9v31" stroke="#cdb685" stroke-width=".8"/><path d="M7 6.500A2.500 2.500 0 0 1 9.500 4H33v36H9.500A2.500 2.500 0 0 1 7 37.500z" fill="#8a3426" stroke="#4a1810" stroke-width="1.200"/><path d="M7 6.500A2.500 2.500 0 0 1 9.500 4H12v36H9.500A2.500 2.500 0 0 1 7 37.500z" fill="#6e261b"/><path d="M33 4v6l-6-6zM33 40v-6l-6 6z" fill="#e0b04a"/><path d="M17 14h11l-5.500 6.500zM22.500 20.500v5M19.500 26h6" fill="none" stroke="#f3d48a" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"/><path d="M27 40v6l-2-1.800L23 46v-6z" fill="#d8402f"/></svg>';
const trimArt = (k) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + TRIM[k][1] + '</svg>';
const WORD = { great: 'Great', good: 'Good', fine: 'Fine', odd: 'Odd' };
const HARD = { 2: 'Quick', 3: 'Steady hands', 4: 'A handful' };

/* NAMES TO START FROM, ten a direction: a list and not a generator, so none can come out wrong. `bar/test/lab.test.mjs` holds each to the filter and its length */
export const NAMES = {
  bright: ['First Light', 'Marmalade Sky', 'Window Seat', 'Clean Sheets', 'Early Bus', 'Sunday Best', 'New Shoes', 'Morning Paper', 'Tin Kettle', 'Kite String'],
  garden: ['Back Gate', 'Wet Grass', 'Potting Shed', 'Damp Socks', 'Rain Barrel', 'Green Thumbs', 'Bee Line', 'Under the Elm', 'Snail Post', 'Washing Line'],
  tropical: ['Hot Pavement', 'Loud Shirt', 'Lost Luggage', 'Borrowed Boat', 'Sand in It', 'Wrong Airport', 'Palm Reader', 'Shoes Off', 'Two Weeks Off', 'Paper Parasol'],
  sweet: ['Second Helping', 'Warm Spoon', 'Pudding First', 'Jam Jar Lid', 'Soft Landing', 'Birthday Socks', 'The Last Bun', 'Dot\'s Advice', 'Extra Custard', 'Penny Sweets'],
  bitter: ['Cold Shoulder', 'Long Memory', 'Sharp Elbows', 'Rent Day', 'Old Grudge', 'Fair Warning', 'Black Umbrella', 'The Other Shoe', 'Ruth\'s Headline', 'Tight Collar'],
  spiced: ['Warm Pockets', 'Wool Coat', 'Market Day', 'Loose Change', 'Red Scarf', 'Kettle Corner', 'Good Gossip', 'Winter Hours', 'Bonfire Coat', 'Grandad\'s Chair'],
  smoky: ['Low Embers', 'Hank\'s Coat', 'Chimney Sweep', 'Ash on Tuesday', 'Burnt Letter', 'Slow Smoke', 'Struck Match', 'Campfire Lie', 'Smoke on Sill', 'Singed Eyebrow'],
  midnight: ['Closing Time', 'Stool Two', 'Last Bus', 'Lamp Post', 'Quiet Booth', 'Late Edition', 'No Taxis', 'Owl Shift', 'Door Ajar', 'One More Song'],
};
/* what a stranger says over a thimble of it */
export const SIPS = {
  taste: ['Ooh. What\'s in that?', 'That\'s lovely, that is.', 'I\'d have a whole one.'], looks: ['Look at the color of it.', 'Too pretty to drink. Nearly.', 'Hold it up to the lamp.'],
  kick: ['Oof. There it is.', 'That\'ll wake the dog.', 'It says hello, that one.'], twist: ['Never had that before.', 'That\'s a funny one. Good funny.', 'Where did you learn that?'],
};
/* THE FOUR CRITICS, all made up: a face, their paper, what they want, and three lines for a low, a middling and a high score. A low one is always about the glass */
export const CRITICS = {
  hettie: { name: 'Hettie Plumb', paper: 'The Sunday Sip', wants: 'Comfort', art: '<circle cx="24" cy="27" r="13" fill="#f2c9a1"/><path d="M10 24C10 8 38 8 38 24z" fill="#a8483a"/><path d="M9 25h30" stroke="#f3e3c8" stroke-width="5" stroke-linecap="round"/><circle cx="24" cy="9" r="4" fill="#f3e3c8"/><circle cx="18.500" cy="29" r="4.500" fill="#fff6e0" stroke="#4a3020" stroke-width="1.800"/><circle cx="29.500" cy="29" r="4.500" fill="#fff6e0" stroke="#4a3020" stroke-width="1.800"/><circle cx="18.500" cy="29.500" r="1.500" fill="#3a2416"/><circle cx="29.500" cy="29.500" r="1.500" fill="#3a2416"/><path d="M19 36c3 2.500 7 2.500 10 0" stroke="#8a3a2a" stroke-width="1.800" fill="none" stroke-linecap="round"/>',
    says: [['Bless you for trying. I finished it. Slowly.', 'It needs a hug. So did I, after.', 'Like a coat with one sleeve. Nearly warm.'], ['A nice glass for a wet Tuesday.', 'Good company. Not a love letter yet.', 'I\'d have it again. With a biscuit.'], ['I rang my sister. She\'s on the train.', 'Put this on my tab and my gravestone.', 'It was like coming in from the rain.']] },
  barnaby: { name: 'Barnaby Stokes', paper: 'Fair Measure', wants: 'His money\'s worth', art: '<path d="M4 48C6 36 14 35 24 35s18 1 20 13z" fill="#4a4a3a"/><circle cx="24" cy="23" r="13" fill="#e6b48a"/><path d="M11 20C11 8 37 8 37 20c-3-5-23-5-26 0z" fill="#8a8478"/><path d="M15 28c4-3 14-3 18 0-3 4-15 4-18 0z" fill="#8a8478"/><circle cx="19" cy="22" r="1.600" fill="#2a1a10"/><circle cx="29" cy="22" r="1.600" fill="#2a1a10"/><path d="M15.500 18.500l6 1M32.500 18.500l-6 1" stroke="#6a6458" stroke-width="2" stroke-linecap="round"/><path d="M38 33l5-13" stroke="#f0c040" stroke-width="3" stroke-linecap="round"/>',
    says: [['It\'s wet. That\'s all I\'ve got.', 'My tea had more to say.', 'Short drink. Long face.'], ['Fair drink. Fair glass. Fair enough.', 'Does the job. Goes home.', 'I\'ve paid more for less.'], ['I paid for two. I\'m not a man who does that.', 'Full marks. Don\'t tell the others I smiled.', 'Worth the bus fare. Both ways.']] },
  odette: { name: 'Odette Vale', paper: 'The Good Glass', wants: 'Beauty', art: '<path d="M8 40C6 14 14 6 24 6s18 8 16 34c-5 2-8-2-8-8H16c0 6-3 10-8 8z" fill="#c8ccd4"/><path d="M24 12c8 0 11 7 11 14s-5 13-11 13-11-6-11-13 3-14 11-14z" fill="#f0cdb0"/><path d="M12 22C14 10 34 10 36 22 30 17 20 17 12 22z" fill="#dfe3ea"/><path d="M17 26c2-1.500 4-1.500 5.500 0M25.500 26c2-1.500 4-1.500 5.500 0" stroke="#3a2a3a" stroke-width="1.900" fill="none" stroke-linecap="round"/><path d="M21 33.500c2-1.500 4-1.500 6 0-2 2-4 2-6 0z" fill="#a81c3a"/>',
    says: [['Somebody dressed it in the dark.', 'The glass and the drink haven\'t met.', 'It arrived. That\'s all I can say for it.'], ['Pretty. It knows it, a little.', 'Good bones. Give it a better hat.', 'I looked twice. The second time was kinder.'], ['I didn\'t want to drink it. Then I did. Then I sighed.', 'Hold it to the lamp. There. That\'s the review.', 'I\'ve asked someone to paint it.']] },
  iggy: { name: 'Iggy Thorn', paper: 'Strange Sips', wants: 'A surprise', art: '<path d="M8 22L4 14l8 1-1-9 8 5 5-9 4 9 8-5-1 9 8-1-4 8z" fill="#3a9a8a"/><circle cx="24" cy="26" r="13" fill="#c98a5a"/><path d="M12 22c4-6 20-6 24 0z" fill="#3a9a8a"/><circle cx="18.500" cy="26" r="3.400" fill="#fff"/><circle cx="29.500" cy="26" r="2.600" fill="#fff"/><circle cx="19" cy="26" r="1.700" fill="#1a1a1a"/><circle cx="29.200" cy="26" r="1.400" fill="#1a1a1a"/><path d="M17 33c4 4 11 3 13-1" stroke="#5a2a1a" stroke-width="2" fill="none" stroke-linecap="round"/>',
    says: [['I\'ve had this. You\'ve had this. My dog\'s had this.', 'No notes. That\'s the problem.', 'I fell asleep in the middle of the sip.'], ['Ooh. Nearly weird. Go on, be weird.', 'One foot off the path. Try both.', 'It winked at me. I want it to shout.'], ['I don\'t know what happened and I want it again.', 'Stop the tape. No. Start the tape!', 'My socks match now. Explain that.']] },
};
/* why a score is what it is, from the keys the rules left (`judge` in lab.js) */
export const WHY = { cosy: 'Loves this flavor.', oddbad: 'Odd mixes worry her.', cheap: 'A fair price won him over.', dear: 'It cost more than the listed price.', dressed: 'Right glass. Right garnish.', bare: 'Wrong glass. Wrong garnish.', new: 'A new spirit and flavor together.', copy: 'It\'s been done before.', odd: 'Loves an odd mix.', cup: 'The pour was spot on.', cupbad: 'The pour was off.', pair: 'These two belong together.', pairbad: 'Those two don\'t get along.', tech: 'Made the right way.', techbad: 'Made the wrong way.', secret: 'It shouldn\'t work. It\'s brilliant.', beat: 'Better than the first. That never happens.', short: 'The first one was better.' };
/* THE LADDER, four rungs, all made up: what you are, who says so, and the card that tells you. `{n}` is the drink. The numbers are `CONFIG.originals.fame` */
const FI = (d) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
export const RUNGS = [null,
  { name: 'Neighborhood favorite', prize: '', art: FI('<path d="M4 4.500l15-1.500 1.500 17L6 21.500z" fill="#f6ecd2" stroke="#8a6a3a" stroke-width="1.200" stroke-linejoin="round"/><path d="M7 8.500l9.500-.9M8.500 17.500l8.500-.8M8.300 15.300l5-.5" stroke="#5a4a38" stroke-width="1.500" stroke-linecap="round"/><path d="M7.600 11l4.500-.4.300 2.600-4.500.4z" fill="#c98a4a"/><circle cx="12" cy="4" r="2.100" fill="#d8402f"/>'),
    head: '{n} is a neighborhood favorite!', body: 'The whole street\'s talking.', up: ' The clipping\'s going up on your wall.', on: 'The clipping\'s on your wall.' },
  { name: 'Best in the city', prize: '', art: FI('<ellipse cx="12" cy="6" rx="7.500" ry="2.800" fill="#f0a468" stroke="#8a4420" stroke-width="1.200"/><path d="M4.500 6v2c0 1.500 3.400 2.800 7.500 2.800s7.500-1.300 7.500-2.800V6" fill="#c8693a" stroke="#8a4420" stroke-width="1.200"/><path d="M8 11l-2.500 10M16 11l2.500 10M12 11v9M6.500 17h11" stroke="#c8693a" stroke-width="2" stroke-linecap="round"/>'),
    head: '{n} is the best in the city!', body: 'People are crossing town for it.', up: ' The plaque\'s going up on your wall.', on: 'The plaque\'s on your wall.' },
  { name: 'State pick', prize: '', art: FI('<path d="M8 13l-3 9 4-1.500L11 24l1-8zM16 13l3 9-4-1.500L13 24l-1-8z" fill="#2f5fa8"/><circle cx="12" cy="9" r="8" fill="#3f7fd0" stroke="#24457a" stroke-width="1.200"/><circle cx="12" cy="9" r="5.300" fill="#f6ecd2"/><path d="M10.500 13.500L11.400 5h1.200l.9 8.500z" fill="#5a5148"/>'),
    head: '{n} is a state pick!', body: 'Folks are driving in with a map.', up: ' The ribbon\'s going up on your plaque.', on: 'The ribbon\'s on your plaque.' },
  { name: 'Nationally recognized', prize: 'the brass lantern', art: FI('<path d="M9 4.500a3 3 0 0 1 6 0" fill="none" stroke="#b07a1e" stroke-width="1.500"/><path d="M7 7.500l2-3h6l2 3z" fill="#e8b23c" stroke="#8a5f16" stroke-width="1"/><path d="M7.500 7.500h9v10.500h-9z" fill="#ffdf8a" stroke="#b07a1e" stroke-width="1.400"/><path d="M12 9.500c2.300 2.600 2.600 4 1.800 5.500a2.200 2.200 0 0 1-3.600 0c-.8-1.500-.5-2.900 1.800-5.500z" fill="#ff8a2a"/><path d="M6 18h12v2.500H6z" fill="#e8b23c" stroke="#8a5f16" stroke-width="1"/>'),
    head: '{n} wins the brass lantern!', body: 'One drink in the whole country, and it came out of your pub! The lantern\'s going up on your wall, and it never goes out.' },
];
export const critic = (i) => CRITICS[R.CRITICS[i][0]];
const band = (n) => (n <= 4 ? 0 : n <= 7 ? 1 : 2);

const CSS = String.raw`
#deco .og{display:flex;flex-direction:column;gap:12px;padding:4px 2px 10px;font-size:15px;line-height:1.4;color:inherit}
.og *{box-sizing:border-box}.og h4{margin:6px 0 0!important}.og p{margin:0}
.og .box{border:1.5px solid color-mix(in srgb,currentColor 34%,transparent);border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:11px}
.og .row{display:flex;align-items:center;gap:12px}.og .row>span{flex:1;min-width:0}.og b.t{display:block;font:900 20px/1.15 Fraunces,Georgia,serif}
.og button{font:800 15px/1.25 Figtree,system-ui,sans-serif;color:inherit;text-align:left;border:1.5px solid color-mix(in srgb,currentColor 40%,transparent);background:color-mix(in srgb,currentColor 6%,transparent);border-radius:12px;min-height:48px;padding:9px 13px;cursor:pointer}
.og button small{display:block;font-weight:600;font-size:14px;opacity:.88;margin-top:1px}.og button:active{scale:.98}.og button[aria-disabled]{opacity:.55;cursor:default}
.og button.go,#mk .go{background:linear-gradient(180deg,#ffd27a,#f0a030);color:#2a1408;border:0;text-align:center;font-weight:900;font-size:17px;min-height:52px;border-radius:999px;box-shadow:0 3px 0 #a5661a,0 6px 14px rgba(0,0,0,.35)}
#mk .go[aria-disabled]{background:#6a5644;color:#e8d8c0;box-shadow:none}
.og button.on{border-color:#e0962a;box-shadow:inset 0 0 0 1.5px #e0962a}.og .two{display:grid;grid-template-columns:1fr 1fr;gap:8px}.og .link{text-align:center}
.og .jar{flex:none;width:56px;height:74px}
.stats{display:grid;gap:7px}.stats div{display:grid;grid-template-columns:22px 56px 1fr 38px;align-items:center;gap:8px;font-weight:800}.stats svg{width:22px;height:22px}.stats u{height:11px;border-radius:6px;background:color-mix(in srgb,currentColor 16%,transparent);overflow:hidden}.stats u s{display:block;height:100%;border-radius:6px;background:var(--c);transition:width .5s}.stats em{font-style:normal;text-align:right;font-variant-numeric:tabular-nums}
#deco.mcd .stats svg,.og .ic svg{stroke-width:2.2}
.og input{width:100%;min-height:50px;border-radius:12px;border:1.5px solid color-mix(in srgb,currentColor 50%,transparent);background:rgba(255,255,255,.92);color:#2a1608;font:900 20px Fraunces,Georgia,serif;padding:8px 13px}
.og .no{color:#c22a18;font-weight:800}#deco.mck .og .no{color:#ff9d8a}
.og .names{display:flex;flex-wrap:wrap;gap:8px}.og .names button{min-height:44px;padding:8px 12px}
/* MAKING ONE: the pour's own close look with a panel on it */
#mk{position:fixed;inset:0;z-index:11;pointer-events:none;opacity:0;visibility:hidden;color:#fff3df;font-family:Figtree,system-ui,sans-serif}
#mk.on{opacity:1;visibility:visible;transition:opacity .2s}
#mk button{font-family:inherit;color:inherit;cursor:pointer}
#mkP{position:absolute;left:0;right:0;bottom:0;height:min(58%,540px);pointer-events:auto;display:flex;flex-direction:column;gap:8px;padding:10px 12px calc(var(--sb,0px) + 12px);background:linear-gradient(180deg,rgba(46,30,22,.95),rgba(24,15,11,.98));border-top:1px solid rgba(255,220,170,.2);border-radius:22px 22px 0 0;box-shadow:0 -10px 30px rgba(0,0,0,.45)}
#mkT{position:absolute;left:0;right:0;top:0;padding:calc(var(--st,0px) + 12px) 66px 16px;background:linear-gradient(180deg,rgba(20,10,8,.85),rgba(20,10,8,.55) 70%,transparent);text-align:center;text-shadow:0 2px 8px #000}#mkT b{display:block;font:900 22px/1.15 Fraunces,Georgia,serif}#mkT span{display:block;font-weight:700;font-size:15px;color:#ffe2b0;margin-top:3px;text-wrap:balance}
#mkX{position:absolute;right:12px;top:calc(var(--st,0px) + 10px);width:46px;height:46px;border-radius:50%;border:0;background:rgba(36,22,16,.92);box-shadow:inset 0 0 0 1.5px #e3b468;pointer-events:auto;font-size:22px;font-weight:900}
#mkS{display:flex;gap:6px;flex:none}#mkS button{flex:1 1 auto;min-height:44px;min-width:46px;border:0;border-radius:12px;background:rgba(255,243,223,.09);font-weight:800;font-size:13px;padding:5px 2px;color:#f3dfc0;white-space:nowrap}#mkS button.on{background:rgba(255,200,110,.24);box-shadow:inset 0 0 0 1.5px #e0b060;color:#ffe2b0}#mkS button.done::after{content:" ✓";color:#8ee6a8}
#mkB{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;display:grid;grid-template-columns:repeat(4,1fr);gap:7px;align-content:start;padding:2px}
#mkB>p{grid-column:1/-1;margin:2px 2px 0;font-weight:700;font-size:15px;color:#f3dfc0}#mkB>h5{grid-column:1/-1;margin:4px 2px 0;font:900 15px Figtree,system-ui,sans-serif;color:#ffd98f}
#mkB.more{-webkit-mask-image:linear-gradient(#000 calc(100% - 44px),rgba(0,0,0,.12));mask-image:linear-gradient(#000 calc(100% - 44px),rgba(0,0,0,.12))}
#mkB button{min-height:var(--rh,66px);min-width:0;border:0;border-radius:13px;background:rgba(255,243,223,.08);box-shadow:inset 0 0 0 1.5px rgba(255,243,223,.14);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:5px 3px;font-weight:800;font-size:13px;line-height:1.1;position:relative}
#mkB button svg{width:30px;height:30px}#mkB button.on{background:rgba(255,190,90,.25);box-shadow:inset 0 0 0 2px #ffb43d}#mkB button[aria-disabled]{opacity:.45}#mkB button kbd{display:none}
#mkB .mark{position:absolute;right:5px;top:3px;font-weight:900;font-size:15px}.mark.u{color:#8ee6a8}.mark.d{color:#ff9d8a}
#mkB .warn{color:#ffcf7a}
#mkF{flex:none;display:flex;align-items:center;gap:10px}#mkF span{flex:1;min-width:0;font-weight:700;font-size:14px;line-height:1.25}#mkF span b{color:#ffd98f}#mkF .go{border:0;padding:0 22px;min-width:150px}
body.making #top,body.making #decoTabs,body.making #endNight,body.making #goal,body.making #askQ,body.making #chips,body.making #deco,body.making #dogSay{visibility:hidden!important;pointer-events:none!important}
@media (orientation:landscape){
  #mkP{left:auto;top:0;height:auto;width:min(56vw,620px);border-radius:22px 0 0 22px;border-top:0;padding:10px calc(12px + env(safe-area-inset-right,0px)) calc(var(--sb,0px) + 10px) 12px}
  #mkT{right:min(56vw,620px);padding:12px 14px 14px 66px}#mkX{right:auto;left:calc(10px + env(safe-area-inset-left,0px))}
}
@media (orientation:landscape) and (max-height:520px){#mkS button{min-height:44px;font-size:13px}#mkP{gap:6px}#mkB button{min-height:var(--rh,60px)}#mkF .go{min-height:46px}#mkT b{font-size:18px}#mkT span{font-size:13px}}
@media (min-width:1100px) and (min-height:700px){#mkP{width:min(46vw,680px);padding:26px 26px 26px;gap:16px;justify-content:center}#mkB{flex:0 1 auto;max-height:62vh;gap:11px}#mkB button{min-height:96px;font-size:16px}#mkB button svg{width:42px;height:42px}#mkB button kbd{display:block;position:absolute;left:7px;top:5px;font:800 15px Figtree,system-ui;color:#e9c98f;border:0;background:none}
  #mkS button{font-size:16px;min-height:52px}#mkT{right:min(46vw,680px);padding:44px 90px 24px}#mkT b{font-size:32px}#mkT span{font-size:18px}#mkF span{font-size:17px}#mkB>p,#mkB>h5{font-size:17px}#mkX{left:24px;top:24px}
  .stats em,.stats div,.og button small{font-size:16px}#deco .og{font-size:16px}}
/* THE FOUR CARDS on the night card. They turn one by one */
#resCards h4{margin:14px 0 8px}#resCards .four{display:grid;grid-template-columns:repeat(2,1fr);gap:9px}
#resCards button{position:relative;display:block;width:100%;min-height:172px;border:0;background:none;padding:0;color:#2a1608;perspective:700px;cursor:pointer;font-family:Figtree,system-ui,sans-serif}
#resCards .in{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .55s cubic-bezier(.3,.8,.3,1);transform:rotateY(180deg)}#resCards .up .in{transform:none}
#resCards .f,#resCards .k{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:13px;box-shadow:0 3px 9px rgba(0,0,0,.4)}
#resCards .k{transform:rotateY(180deg);background:repeating-linear-gradient(45deg,#7a2430 0 9px,#8c2f3b 9px 18px);box-shadow:inset 0 0 0 4px #f3e3c8,0 3px 9px rgba(0,0,0,.4)}
#resCards .f{background:linear-gradient(180deg,#fbf2dd,#efe0c0);padding:9px 10px;display:flex;flex-direction:column;gap:5px;text-align:left;overflow:auto}
#resCards .h{display:flex;gap:7px;align-items:center}#resCards .h svg{width:40px;height:40px;flex:none}#resCards .h span{flex:1;min-width:0;font-weight:900;font-size:14px;line-height:1.12}#resCards .h small{display:block;font:italic 400 13px/1.15 Georgia,serif}#resCards .h em{font:900 32px/1 Fraunces,Georgia,serif;color:#8c2414;font-style:normal}
#resCards .q{font:italic 400 15px/1.28 Georgia,serif}#resCards .y{font-weight:700;font-size:14px;line-height:1.25}
#resCards .sum{margin:10px 2px 0;font-weight:800;font-size:16px;text-align:center;line-height:1.35;color:#fff3df}#resCards .sum small{display:block;font-weight:600;font-size:14px;opacity:.9;margin-top:2px}
@media (min-width:900px){#resCards .h span{font-size:16px}#resCards .h small,#resCards .y,#resCards .sum small{font-size:15px}#resCards .q{font-size:16px}#resCards .sum{font-size:18px}#resCards button{min-height:190px}}
@media (prefers-reduced-motion:reduce){#resCards .in{transform:none!important;transition:none}#mk,.stats u s{transition:none!important}}
/* THE LADDER on its page, and the card for a rung on the night card */
.og .rungs{display:flex;gap:6px;align-items:center}.og .rungs i{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:color-mix(in srgb,currentColor 9%,transparent);box-shadow:inset 0 0 0 1.5px color-mix(in srgb,currentColor 28%,transparent)}.og .rungs svg{width:27px;height:27px;opacity:.28;filter:grayscale(1)}
.og .rungs i.got{background:#fff3d4;box-shadow:inset 0 0 0 2px #e0962a,0 2px 5px rgba(0,0,0,.25)}.og .rungs i.got svg{opacity:1;filter:none}.og .rungs u{flex:1;height:3px;border-radius:2px;max-width:34px;background:color-mix(in srgb,currentColor 24%,transparent)}.og .rungs u.got{background:#e0962a}
.og .want{list-style:none;margin:0;padding:0;display:grid;gap:5px}.og .want li{display:grid;grid-template-columns:22px 1fr auto;gap:8px;align-items:baseline;font-weight:700}.og .want li::before{content:"○";font-weight:900;text-align:center}.og .want li.ok::before{content:"✓";color:#2c9a50}#deco.mck .og .want li.ok::before{color:#7fe0a0}.og .want em{font-style:normal;font-weight:600;opacity:.88;text-align:right}
.og .bk{display:flex;align-items:center;gap:13px;min-height:72px}.og .bk svg{flex:none;width:52px;height:52px}.og .bk span{flex:1;min-width:0}.og .bk b{display:block;font:900 20px/1.15 Fraunces,Georgia,serif}
#resCards .wg{display:flex;align-items:center;gap:13px;margin:12px 0 0;padding:13px 14px;border-radius:16px;color:#2a1608;background:linear-gradient(180deg,#fdf3da,#f0dcb0);box-shadow:inset 0 0 0 2px #d9a24a,0 3px 10px rgba(0,0,0,.4)}
#resCards .wg svg{flex:none;width:52px;height:52px}#resCards .wg small{display:block;font:800 14px/1.2 Figtree,system-ui,sans-serif;color:#8a4a12}#resCards .wg b{display:block;font:900 20px/1.15 Fraunces,Georgia,serif;margin:2px 0 4px;text-wrap:balance}#resCards .wg p{margin:0;color:#3a2412;font:600 15px/1.32 Figtree,system-ui,sans-serif}
#resCards .wg.top{flex-direction:column;text-align:center;padding:20px 18px 18px;color:#fff3df;background:radial-gradient(circle at 50% 24%,#8a5414 0,#4a2a10 46%,#2a170c 100%);box-shadow:inset 0 0 0 3px #ffcf6a,0 0 34px rgba(255,170,60,.5)}
#resCards .wg.top svg{width:104px;height:104px;filter:drop-shadow(0 0 16px #ffb040)}#resCards .wg.top small{color:#ffd98f;font-size:16px}#resCards .wg.top b{font-size:28px;color:#ffe9b8}#resCards .wg.top p{font-size:16px;color:#ffeccb}#resCards .wg span{white-space:nowrap}
@media (max-height:520px){#resCards .wg.top{flex-direction:row;text-align:left;padding:14px 16px}#resCards .wg.top svg{width:66px;height:66px}#resCards .wg.top b{font-size:22px}}
@media (min-width:900px){#resCards .wg small{font-size:16px}#resCards .wg b{font-size:23px}#resCards .wg p{font-size:17px}#resCards .wg.top b{font-size:34px}}
/* a token hopping to the jar */
.tok{position:fixed;z-index:5;pointer-events:none;display:flex;align-items:center;gap:3px;font:900 16px Figtree,system-ui,sans-serif;color:#1c100a;background:var(--c);border-radius:999px;padding:3px 9px 3px 5px;box-shadow:0 2px 7px rgba(0,0,0,.5),inset 0 0 0 1.5px rgba(255,255,255,.5);white-space:nowrap}.tok svg{width:20px;height:20px}
#decoTabs button.due::after{content:"";position:absolute;top:5px;right:calc(50% - 22px);width:11px;height:11px;border-radius:50%;background:#ff7a4a;box-shadow:0 0 0 2px #2a170c}
#decoTabs button{position:relative}
`;

export function createLabpage(lent) {
  const { $, CONFIG, money, ingArt, drinkArt, renderer, sound, tint, over } = lent, O = CONFIG.originals;
  late('./lantern.js?v=19');   // here before a win can need it
  let show = null; late('./making.js?v=1').then((M) => { show = M.createMaking(lent, { part: (k, i) => k === 'flavors' ? [WAY[i] + ' flavor', WAY_ART[i]] : k === 'glasses' ? GLASS[i] : k === 'garnish' && TRIM[i] ? [TRIM[i][0], trimArt(i)] : null, drink: inWorks }); });   // the making of it, watched
  const css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css);
  const el = document.createElement('div'); el.className = 'og';
  const mk = document.createElement('div'); mk.id = 'mk'; mk.setAttribute('role', 'dialog'); mk.setAttribute('aria-label', 'Create your own drink');
  mk.innerHTML = '<div id="mkT"><b></b><span></span></div><button id="mkX" aria-label="Close">✕</button><div id="mkP"><div id="mkS" role="group" aria-label="Steps"></div><div id="mkB"></div><div id="mkF"><span aria-live="polite"></span><button class="go"></button></div></div>';
  document.body.appendChild(mk);
  const S = () => lent.S, L = () => S().lab || { n: 0, d: [] }, esc = (t) => String(t).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
  const nm = (id) => CONFIG.ingredients[id].name, low = (id) => nm(id).toLowerCase(), an = lent.an;
  const lines = Object.keys(CONFIG.menu.lines).filter(l => /shaker|rail/.test(CONFIG.menu.lines[l])), LINE = { mix0: 'Rail 1', mix1: 'Rail 2', ck0: 'Cocktail 1', ck1: 'Cocktail 2' };
  const calling = (p) => 'The ' + WAY[p.t].toLowerCase() + ' ' + low(p.b) + ' one';
  const known = (p) => p && p.k === 'c' && WAY[p.t] && CONFIG.ingredients[p.b] && R.SPIRITS[p.b] && Array.isArray(p.i) && p.i.every(i => R.PARTNERS[i]) && Array.isArray(p.x);
  const progress = (p) => p.n >= R.nightsOf(CONFIG, p) ? 'Ready to name!' : p.n ? p.n + ' of ' + R.nightsOf(CONFIG, p) + ' rounds of work done.' : 'Nobody has started on it yet.';
  /* one line about it, for the room and the menu */
  const line = () => { const p = L().p; return !p ? '' : !known(p) ? 'Something new is in the works.' : calling(p) + '. ' + progress(p); };
  /* before you open, the night all this waits for is tonight */
  const open_ = () => S().phase === 'open', next = () => (open_() ? 'tonight' : 'tomorrow'), nextNo = () => S().no + (open_() ? 0 : 1);
  const can = () => (S().rules > 8 ? S().no >= O.from : !!(S().built.mixers || S().built.cocktails));
  const waits = () => shopNow(S()) && (R.asking(S(), CONFIG) > 0 || R.ready(S(), CONFIG) || !R.craftNot(S(), CONFIG));

  /* ---------------------------------------------------------------- the page */
  let view = 'home', typed = null, sugg = 0, refused = '', lineSel = null, sure = false, due = 0;
  const later = (ms = 160) => { clearTimeout(due); due = setTimeout(() => lent.render(), ms); };
  const send = (...c) => { command(lent.S, ...c); later(); };
  const jar = (col, k) => '<svg class="jar" viewBox="0 0 56 74" aria-hidden="true"><path d="M10 12h36v50a8 8 0 0 1-8 8H18a8 8 0 0 1-8-8z" fill="rgba(210,230,240,.2)" stroke="currentColor" stroke-width="2"/><path d="M12.500 ' + (67 - 50 * k) + 'h31V62a6 6 0 0 1-6 6h-19a6 6 0 0 1-6-6z" fill="' + col + '"/><rect x="8" y="4" width="40" height="9" rx="3" fill="#c99a5a" stroke="currentColor" stroke-width="1.500"/></svg>';
  const stats = (x) => '<div class="stats">' + R.STATS.map((k, i) => '<div style="--c:' + STAT[k][1] + '">' + STAT[k][2] + '<span>' + STAT[k][0] + '</span><u><s style="width:' + Math.round(Math.min(100, 103 * x[i] / (x[i] + 50))) + '%"></s></u><em>' + x[i] + '</em></div>').join('') + '</div>';
  const recipeLine = (i) => i.map(([id, n]) => nm(id) + ' ' + n).join(', ');
  const called = (d) => { const r = R.rateOf(CONFIG, d, nextNo()); return r > 0.055 ? 'Famous' : r > 0.029 ? 'Popular' : r > 0.012 ? 'Known' : 'Quiet'; };
  /* the words of question `k` on a drink: [head, line, [[answer, label, what it does]]]. The session asks it too (session.js) */
  function asked(k, p = L().p) {
    const four = R.recipeOf(p).length === 4, Q = k === 1 ? ['First taste', 'You try a spoonful. What does it need?', [['push', 'Push the kick', 'More Kick, a little less Taste. One more part of ' + low(p.b) + '.'], ['smooth', 'Smooth it out', 'More Taste, less Kick. One more part of its biggest mix-in.'], ['leave', 'Leave it', 'It\'s good as it is.']]]
      : ['Last touch', 'One more round. How does it end?', [['dress', 'Dress it up', 'Much more Looks.'], ['odd', 'Try something odd', 'Much more Twist, a little less Taste.'], ['simple', 'Keep it simple', 'A little more Taste.' + (four ? ' The smallest pour goes.' : '')]]];
    return Q;
  }
  /* what a session needs to know of the drink it is on */
  const inWorks = (id) => { const l = L(), q = l.q && l.q.id === id ? 'q' : '', p = q ? l.q : l.p; return !p ? {} : { ink: known(p) ? renderer.ink(tint(R.recipeOf(p))) : null, ask: (k) => asked(k, p), advise: (k, a) => { command(lent.S, 'advise', k, a); later(); return lent.S.lw; } }; };
  /* the session just run, watched: as soon as the rules have done it, which is a moment after they are told */
  const watch = (ran, n = 0) => { if (ran()) { if (!show || !show.session(null, () => later(0))) later(0); } else if (n < 60) setTimeout(() => watch(ran, n + 1), 40); };
  function question(k) {
    const Q = asked(k);
    return '<div class="box" data-q="' + k + '"><b class="t">' + Q[0] + '</b><p>' + Q[1] + '</p>' + Q[2].map(([id, t, s]) => '<button data-advise="' + k + ':' + id + '">' + t + '<small>' + s + '</small></button>').join('') + '<p>You can skip this one. It\'ll stay as it is.</p></div>';
  }
  const houses = () => { const H = S().layout.house || {}; return Object.keys(H).filter(l => L().d.some(d => d.id === H[l]) && lineOpen(CONFIG, S().built, l)).slice(0, O.menu); };
  /* how many it can sell at once, and when that grows */
  const cap = () => R.capOf(S(), CONFIG), many = (n) => (n === 1 ? 'one' : n) + ' of your own drinks';
  const capSays = () => { const n = cap(), k = O.menuBy.findIndex((m, i) => i >= S().chapter && Math.min(m, O.menu) > n); return 'You can sell ' + many(n) + ' at a time' + (k < 0 ? '.' : ' until Chapter ' + (k + 1) + '.'); };
  /* WHERE IT STANDS: the four medals, and what the next one asks, from the very numbers the rules ask */
  const ladder = (k) => '<div class="rungs" role="img" aria-label="' + (k ? RUNGS[k].name + '. Award ' + k + ' of 4' : 'No awards yet') + '">' + [1, 2, 3, 4].map(i => (i > 1 ? '<u class="' + (i <= k ? 'got' : '') + '"></u>' : '') + '<i class="' + (i <= k ? 'got' : '') + '">' + RUNGS[i].art + '</i>').join('') + '</div>';
  const ASK = {
    score: (h, n) => [n + ' of 40 from the critics', h ? 'Got ' + h : 'Not in yet'], sold: (h, n) => [n + ' sold', h + ' so far'], pf: (h, n) => [n + ' perfect pours by you', h + ' so far'], on: (h, n) => [n + ' nights on the menu', h + ' so far'],
    low: (h, n) => ['No critic under ' + n, h ? 'Lowest was ' + h : 'Not in yet'], new: (h, n, d) => ['Your first ' + low(d.b) + ' winner', h ? 'Yes' : nm(d.b) + ' won already'],
  };
  function stands(d) {
    const k = R.rungOf(d); if (k === 4) return ladder(4) + '<p>It won on night ' + d.fa + '. The lantern\'s on your wall for good.</p>';
    const T = R.totalOf(d), asks = R.asksOf(CONFIG, L(), d, k + 1), n = O.fame.rungs[k][5], ok = asks.every(a => a[1] >= a[2]), when = R.listOn(CONFIG, k + 1, nextNo()), stuck = T && asks.some(a => /score|low|new/.test(a[0]) && a[1] < a[2]);
    const off = !houses().some(h => S().layout.house[h] === d.id);
    return ladder(k) + (k ? '<p>' + RUNGS[k].on + '</p>' : '') + '<b class="t">' + (k ? 'Next up: ' : 'First up: ') + RUNGS[k + 1].name + '</b>' + (RUNGS[k + 1].prize ? '<p>It wins ' + RUNGS[k + 1].prize + '.</p>' : '') + '<ul class="want">' + asks.map(([w, h, q]) => { const [a, b] = ASK[w](h, q, d); return '<li class="' + (h >= q ? 'ok' : '') + '"><span>' + a + '</span><em>' + b + '</em></li>'; }).join('') + '</ul>'
      + (off && T && !stuck ? '<p>Only a drink on the menu that night can win.</p>' : stuck ? '<p>' + (asks.some(a => a[0] === 'new' && !a[1]) ? 'Each spirit can win once. Try a different one.' : 'Critics only score a drink once. Make a better one to go further.') + '</p>' : n > 1 ? '<p>' + (ok ? 'It\'s got everything! ' : '') + 'One drink gets picked every ' + n + ' nights. The next pick is night ' + when + '.</p>' : ok && !d.on ? '' : ok ? '<p>It should get there ' + (open_() ? 'tonight' : 'tomorrow night') + '.</p>' : '');
  }
  function launchBox(p) {
    const i = R.recipeOf(p), ids = i.slice(1).map(q => q[0]), three = [0, 1, 2].map(k => NAMES[p.t][(sugg * 3 + k + p.id.slice(1) * 3) % NAMES[p.t].length]), M = menuOf(CONFIG, S().layout), not = (l) => R.lineNot(S(), CONFIG, ids, p.g, l);
    const open = lines.filter(l => not(l) !== 'closed'); if (!lineSel || not(lineSel)) lineSel = open.filter(l => !not(l)).sort((a, b) => (CONFIG.menu.lines[a] === 'rail') - (CONFIG.menu.lines[b] === 'rail') || (houses().includes(b) - houses().includes(a)) || (b > a ? 1 : -1))[0] || null;
    const why = { rail: 'The rail takes two mix-ins at most, in a tall glass, a rocks glass or a mug.', full: capSays() + ' Swap one out instead.' };
    const full = S().rules < 8 && L().d.length >= R.KEEP;   // a night begun before the book was for good
    return '<div class="box"><b class="t">Name your drink</b><input id="ogName" aria-label="Drink name" autocomplete="off" maxlength="' + CONFIG.prices.nameMax + '" placeholder="' + esc(three[0]) + '" value="' + esc(typed || '') + '"><p class="no" role="alert"' + (refused ? '' : ' hidden') + '>' + refused + '</p>'
      + '<div class="names">' + three.map(n => '<button data-name="' + esc(n) + '">' + esc(n) + '</button>').join('') + '<button data-more>More names</button></div>'
      + '<b class="t">Pick its spot</b>' + open.filter(l => not(l) !== 'rail').sort((a, b) => !!not(a) - !!not(b)).map(l => { const w = not(l), pr = R.PRICES[0][CONFIG.menu.lines[l] === 'rail' ? 2 : 1]; return '<button data-line="' + l + '" class="' + (l === lineSel ? 'on' : '') + '" aria-pressed="' + (l === lineSel) + '"' + (w ? ' aria-disabled="true"' : '') + '>' + LINE[l] + ' · ' + money(pr) + '<small>' + (w ? why[w] || '' : 'Replaces ' + CONFIG.drinks[M[l]].name + '.' + (CONFIG.drinks[M[l]].own ? ' It stays in your recipe book.' : '')) + '</small></button>'; }).join('')
      + (open.some(l => not(l) === 'rail') ? '<p>' + why.rail + '</p>' : '') + (full ? '<p>You can keep ' + R.KEEP + ' drinks tonight. Your lowest score gets dropped.</p>' : '') + '<button class="go" data-launch>Put it on the menu</button><p>Four critics try it ' + next() + '.</p></div>';
  }
  function home() {
    const s = S(), l = L(), p = l.p, out = [];
    /* the newest, before the critics have been: its name can change once more */
    const fresh = R.unnamed(s); if (fresh && !R.ready(s, CONFIG) && CONFIG.drinks[fresh.id]) out.push('<div class="box"><b class="t">' + esc(fresh.nm) + ' is on the menu</b><p>It\'s in your recipe book for good. The critics try it ' + next() + '. You can rename it once before then.</p><input id="ogName" aria-label="Drink name" autocomplete="off" maxlength="' + CONFIG.prices.nameMax + '" value="' + esc(typed == null ? fresh.nm : typed) + '"><p class="no" role="alert"' + (refused ? '' : ' hidden') + '>' + refused + '</p><button data-rename>Rename it</button></div>');
    if (p && known(p)) {
      const i = R.recipeOf(p), ask = R.asking(s, CONFIG), rdy = R.ready(s, CONFIG);
      if (ask) out.push(question(ask)); if (rdy) out.push(launchBox(p));   // what waits on you is first
      out.push('<div class="box"><div class="row">' + jar(tint(i), Math.max(0.05, Math.min(1, p.n / R.nightsOf(CONFIG, p)))) + '<span><b class="t">' + calling(p) + '</b>' + progress(p) + '<br>' + recipeLine(i) + '.</span></div>' + stats(p.x) + '</div>');
      if (!R.craftNot(s, CONFIG)) out.push('<button class="go" data-craft>Work on it now</button>');
      if (!rdy) out.push('<button class="link" data-scrap>' + (sure ? 'Yes, scrap it' : 'Scrap it') + '<small>' + (p.n ? 'You won\'t get your money back.' : 'You get ' + money(Math.floor((p.paid || 0) / 2)) + ' back.') + '</small></button>');
    } else if (p) out.push('<div class="box"><b class="t">Something new is in the works</b><p>Refresh the page to see it.</p></div>');
    else {
      const cost = R.costFor(s, CONFIG), short = cost - cashNow(s);
      out.push('<div class="box"><div class="row">' + jar('#e8a23a', 0.34) + '<span><b class="t">Create your own drink</b>Pick a spirit, some mix-ins and a flavor. It takes your crew ' + O.simple + ' or ' + O.nights + ' rounds of work to get it right.</span></div>'
        + (can() ? '<button class="go" data-make' + (short > 0 ? ' aria-disabled="true"' : '') + '>Create a drink · ' + (cost ? money(cost) : 'Free') + '</button>' + (short > 0 ? '<p>You\'re ' + money(short) + ' short.</p>' : '') : '<p>You can make one from night ' + O.from + '.</p>') + '</div>');
    }
    out.push('<button class="bk" data-view="book">' + BOOK + '<span><b>Recipe book</b>' + (l.d.length ? l.d.length + (l.d.length === 1 ? ' drink. ' : ' drinks. ') : '') + 'Every drink you finish goes in here.</span></button>');
    const H = houses().map(h => [h, l.d.find(o => o.id === s.layout.house[h])]).filter(([, d]) => d !== fresh);
    if (H.length) out.push('<h4>On the menu now</h4><p>' + capSays() + '</p>');
    for (const [h, d] of H) { const T = R.totalOf(d), k = R.rungOf(d); out.push('<div class="box" data-own="' + d.id + '"><div class="row"><i class="pic" style="width:44px;height:44px">' + drinkArt(CONFIG, d.id) + '</i><span><b class="t">' + esc(d.nm) + '</b>' + (k ? RUNGS[k].name + '<br>' : '') + LINE[h] + (T ? ' · ' + T + ' of 40 · ' + called(d) : '') + '<br>' + (d.sold | 0) + ' sold so far.</span></div>' + stands(d) + '<button class="link" data-page="' + d.id + '">See its page in the book</button></div>'); }
    return out.join('');
  }
  /* THE RECIPE BOOK (recipes.js): every drink the pub finished, for good. Asked for with the first look at this page, so it is here before it is tapped */
  let RB = null, rbComing = null;
  const warm = () => (rbComing = rbComing || late('./recipes.js?v=12').then((M) => { RB = M.createRecipes({ ...lent, get S() { return lent.S; }, R, el, STAT, WAY, WAY_ART, GLASS, TRIM, CRITICS, RUNGS, LINE, lines, L, nm, low, esc, recipeLine, stands, houses, cap, capSays, next }); }));
  function toBook(id, b) { const go = () => { view = 'book'; RB.open(id); render(); if (el.parentElement) el.parentElement.scrollTop = 0; }; if (RB) { go(); return Promise.resolve(); } return (b ? lent.wait(b, warm()) : warm()).then(go); }
  function render() {
    const f = el.querySelector('#ogName'), had = f && document.activeElement === f, at = had && f.selectionStart; if (f) typed = f.value;
    warm(); const book = view === 'book' && !!RB; $('deco').classList.toggle('tall', book); el.innerHTML = book ? RB.html() : home();
    const q = el.querySelector('#ogName'); if (q && had) { q.focus({ preventScroll: true }); try { q.setSelectionRange(at, at); } catch (e) {} }
  }
  /* a name we will not put up says so in one line, before it is sent. The rules ask again */
  function nameSays(t, id) { const n = cleanName(t, CONFIG.prices.nameMax).trim(); return !n ? 'Give it a name first.' : !nameOk(t) ? 'You can\'t use that name. Try another.' : R.nameTaken(S(), CONFIG, n, id) ? 'There\'s already a drink called that.' : ''; }
  const refuse = (t) => { refused = t; render(); const f = el.querySelector('#ogName'); if (f) f.focus(); };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.getAttribute('aria-disabled')) return; const q = b.dataset;
    if ('scrap' in q) { if (!sure) { sure = true; render(); return; } sure = false; send('scrap'); return; } sure = false;
    if (view === 'book' && RB && RB.tap(q, b)) return;
    if (q.view === 'book' || q.page) { toBook(q.page, b); return; }
    if (q.view) { view = q.view; render(); el.parentElement.scrollTop = 0; return; }
    if ('make' in q) { open(); return; }
    if ('craft' in q) { sound.tick(); const was = S().lw; send('craft'); watch(() => S().lw !== was); return; }
    if (q.advise) { const [k, a] = q.advise.split(':'); sound.tick(); send('advise', +k, a); watch(() => !S().lw.ask); return; }
    if (q.name) { const f = el.querySelector('#ogName'); f.value = typed = q.name; refused = ''; render(); return; }
    if ('more' in q) { sugg++; render(); return; }
    if (q.line) { lineSel = q.line; render(); return; }
    if ('launch' in q || 'rename' in q) {
      const f = el.querySelector('#ogName'), fresh = 'rename' in q ? R.unnamed(S()) : null, t = f.value || (fresh ? '' : f.placeholder), no = nameSays(t, fresh && fresh.id); if (no) { refuse(no); return; } if (fresh && cleanName(t, CONFIG.prices.nameMax).trim() === fresh.nm) return;
      if (!fresh && !lineSel) return;
      f.blur(); typed = null; refused = ''; command(lent.S, 'launch', t.slice(0, 40), ...(fresh ? [] : [lineSel])); sound.cheer(); setTimeout(() => { lent.named(); lent.render(); if (el.parentElement) el.parentElement.scrollTop = 0; }, 170);
    }
  });
  el.addEventListener('input', (e) => { if (e.target.id !== 'ogName') return; typed = e.target.value; if (refused) { refused = ''; const p = el.querySelector('.no'); if (p) p.hidden = true; } });
  el.addEventListener('keydown', (e) => { if (e.target.id === 'ogName') { e.stopPropagation(); if (e.key === 'Enter') { const b = el.querySelector('[data-launch],[data-rename]'); if (b) b.click(); } } });
  el.addEventListener('pointerdown', (e) => { if (e.target.id === 'ogName') e.stopPropagation(); });

  /* ---------------------------------------------------------------- making one: the empty glass up close, filling in its real proportions as you pick */
  const STEPS = [['spirit', 'Spirit'], ['with', 'Mix-ins'], ['way', 'Flavor'], ['glass', 'Glass'], ['aim', 'Aim']];
  let making = false, up = false, going = 0, step = 0, D = null, fill = 0;
  const fresh = () => ({ b: null, ids: [], t: null, g: 'tall', gl: false, r: null, a: null });
  const why = () => R.whyNot(S(), CONFIG, D.b, D.t, D.ids, D.g, D.r, D.a);
  const maxP = () => (S().built.cocktails ? 3 : 2);
  function open() { if (making) return; D = D || fresh(); if (!S().built.cocktails) D.g = 'tall'; step = 0; making = true; going = 0; draw(); lent.closeShop(); }
  function shut(done) { making = false; going = 1; if (done) D = null; setTimeout(() => lent.openShop(), lent.calm() ? 60 : 420); }
  const parts = () => D && D.b ? R.recipeOf({ b: D.b, i: D.ids, d: [] }) : null;
  const SAY = { spirit: 'Pick a spirit.', partner: 'Pick a mix-in.', way: 'Pick a flavor.', glass: 'Pick a glass.', garnish: 'Pick a garnish.', aim: 'Pick what to aim for.', long: 'No cocktail station yet. Add a juice or a soft drink.', many: 'That\'s too many.', busy: 'One at a time.', early: 'You can make one from night ' + O.from + '.', tech: 'Pick how it\'s made.', follow: 'Change one part of it.' };
  const has = (k, i) => S().rules < 9 || R.openOf(CONFIG, S())[k].includes(i);
  const doneStep = (k) => [!!D.b, D.ids.length > 0, !!D.t, !!D.r && (D.gl || !S().built.cocktails), !!D.a][k];
  function crewSays() {
    if (!D.b || !D.t || !D.ids.length) return '';
    const w = R.matchOf(D.b, D.t, D.ids).word, s = S(), skill = Math.max(0, ...Object.keys(s.hires).filter(k => s.hires[k]).map(k => crewStats(CONFIG, s.crew, k).skill || 0)), any = Object.keys(s.hires).some(k => s.hires[k]);
    return skill >= 7 ? 'The crew says: <b>' + WORD[w] + '</b>. ' : w === 'odd' ? (any ? 'The crew shakes its head. <b>Odd.</b> ' : 'Your gut says no. <b>Odd.</b> ') : any ? 'The crew nods along. ' : 'It could work. ';
  }
  function draw() {
    const c = S().built.cocktails, n = D.ids.length + 1, cost = R.costFor(S(), CONFIG), r = parts(), cl = r && D.ids.length && R.classicOf(CONFIG, r.map(q => q[0]));
    $('mkT').querySelector('b').textContent = D.b ? (D.t ? WAY[D.t] + ' ' + low(D.b) : nm(D.b)) : 'Create your own drink';
    $('mkT').querySelector('span').textContent = r ? recipeLine(r) + (n > 1 ? ' · ' + HARD[n] : '') : 'Pick a spirit to start.';
    $('mkS').innerHTML = STEPS.map(([, t], i) => '<button data-step="' + i + '" class="' + (i === step ? 'on ' : '') + (doneStep(i) ? 'done' : '') + '" aria-pressed="' + (i === step) + '">' + t + '</button>').join('');
    let k = 0; const pick = (attr, art, t, on, off, more = '') => '<button ' + attr + ' class="' + (on ? 'on' : '') + '" aria-pressed="' + !!on + '"' + (off ? ' aria-disabled="true"' : '') + '>' + (++k < 10 ? '<kbd>' + k + '</kbd>' : '') + art + '<span>' + t + '</span>' + more + '</button>';
    const mark = (a, b) => { if (!R.knows(L(), a, b)) return ''; const v = R.lineSays(a, b); return '<i class="mark ' + (v > 0 ? 'u' : v < 0 ? 'd' : '') + '" aria-label="' + (v > 0 ? 'goes well' : v < 0 ? 'clashes' : 'neither') + '">' + (v > 1 ? '✓✓' : v > 0 ? '✓' : v < 0 ? '✕' : '-') + '</i>'; };
    let h = '';
    if (step === 0) h = Object.keys(R.SPIRITS).filter(i => has('spirits', i)).map(i => pick('data-b="' + i + '"', ingArt(CONFIG, i), nm(i), D.b === i)).join('');
    else if (step === 1) h = '<p>' + (c ? 'Pick one to three.' : 'Pick one or two.') + '</p>' + Object.keys(R.PARTNERS).filter(i => has('mixins', i)).map(i => pick('data-i="' + i + '"', ingArt(CONFIG, i), nm(i), D.ids.includes(i), !D.ids.includes(i) && D.ids.length >= maxP(), D.b ? mark(D.b, i) : '')).join('');
    else if (step === 2) h = Object.keys(R.WAYS).filter(i => has('flavors', i)).map(i => pick('data-t="' + i + '"', WAY_ART[i], WAY[i], D.t === i, false, D.b ? mark(D.b, i) : '')).join('') + (D.t ? '<p>' + 'Loved by ' + R.WAYS[D.t][0].map(x => lent.KIND_WORD[x]).join(' and ') + '.</p>' : '');
    else if (step === 3) {
      const M = menuOf(CONFIG, S().layout), rack = glassFor(CONFIG, { kind: 'cocktail', glass: D.g }), sh = lines.filter(l => CONFIG.menu.lines[l] === (c ? 'shaker' : 'rail') && lineOpen(CONFIG, S().built, l)).map(l => CONFIG.drinks[M[l]]).filter(d => d && !d.own && glassFor(CONFIG, d) === rack);
      h = (c ? '<h5>The glass</h5>' + R.GLASSES.filter(g => has('glasses', g)).map(g => pick('data-g="' + g + '"', GLASS[g][1], GLASS[g][0], D.gl && D.g === g)).join('') : '<p>Rail drinks come in a tall glass.</p>') + ((D.gl || !c) && sh.length ? '<p class="warn">Shares ' + rackSize(CONFIG, S().built, rack, S().glassBuy) + ' glasses with the ' + sh.map(d => d.name).join(' and the ') + '.</p>' : '') + '<h5>The garnish</h5>' + Object.keys(R.GARNISH).filter(g => has('garnish', g)).map(g => pick('data-r="' + g + '"', trimArt(g), TRIM[g][0], D.r === g)).join('');
    } else h = '<p>Pick one. Your crew will push it the most.</p>' + R.STATS.map(a => pick('data-a="' + a + '" style="--c:' + STAT[a][1] + '"', '<span style="color:' + STAT[a][1] + '">' + STAT[a][2] + '</span>', STAT[a][0], D.a === a)).join('') + '<p>Hettie wants comfort. Barnaby wants his money\'s worth. Odette wants beauty. Iggy wants a surprise.</p>';
    const top = $('mkB').scrollTop, same = $('mkB').dataset.s === String(step); $('mkB').innerHTML = h; $('mkB').dataset.s = step; fitRows(); $('mkB').scrollTop = same ? top : 0; fades();
    const w = why(), last = !w || w === 'cash', go = $('mkF').querySelector('button');
    $('mkF').querySelector('span').innerHTML = crewSays() + (cl ? 'That\'s just ' + an(CONFIG.drinks[cl].name) + '.' : last ? w === 'cash' ? 'You\'re ' + money(cost - cashNow(S())) + ' short.' : R.nightsOf(CONFIG, { i: D.ids }) + ' nights to make.' : SAY[w] || '');
    go.textContent = last ? cost ? 'Make it · ' + money(cost) : 'Make it. It\'s free!' : 'Next'; go.dataset.do = last ? 'start' : 'next'; if (w === 'cash') go.setAttribute('aria-disabled', 'true'); else go.removeAttribute('aria-disabled');
  }
  /* THERE IS MORE BELOW: a list that is longer than its place fades out at the bottom, until it is at its end. The mix-ins are always cut half way down a row, so it is plain that they go on */
  const fades = () => { const b = $('mkB'); b.classList.toggle('more', b.scrollTop + b.clientHeight < b.scrollHeight - 4); };
  function fitRows() {
    const b = $('mkB'), one = b.querySelector('button'); b.style.removeProperty('--rh'); if (step !== 1 || !one || b.scrollHeight <= b.clientHeight + 4) return;
    const room = b.clientHeight - (one.offsetTop - b.offsetTop), h = one.offsetHeight + 7, n = Math.max(1, Math.floor(room / h - 0.35)); b.style.setProperty('--rh', Math.max(44, room / (n + 0.5) - 7).toFixed(1) + 'px');
  }
  $('mkB').addEventListener('scroll', fades, { passive: true }); addEventListener('resize', () => { if (making) { fitRows(); fades(); } });
  mk.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.getAttribute('aria-disabled') || !making) return; const q = b.dataset;
    if (b.id === 'mkX') { shut(false); return; }
    if (q.step) { step = +q.step; draw(); return; }
    if (q.b) D.b = q.b; else if (q.i) D.ids = D.ids.includes(q.i) ? D.ids.filter(x => x !== q.i) : D.ids.concat(q.i); else if (q.t) D.t = q.t; else if (q.g) { D.g = q.g; D.gl = true; } else if (q.r) D.r = q.r; else if (q.a) D.a = q.a;
    else if (q.do === 'next') { const k = STEPS.findIndex((_, i) => !doneStep(i)); step = k < 0 ? (why() === 'long' ? 1 : step) : k === step ? Math.min(4, step + 1) : k; draw(); return; }
    else if (q.do === 'start' && !why()) { command(lent.S, 'create', 'c', D.b, D.t, D.ids.join('+'), D.g + ':' + D.r + ':' + D.a); sound.cheer(); view = 'home'; shut(true); return; }
    else return;
    sound.tick(); draw();
  });
  addEventListener('keydown', (e) => { if (!making || !up) return; if (e.key === 'Escape') { shut(false); return; } if (/^[1-9]$/.test(e.key)) { const b = [...$('mkB').querySelectorAll('button')][+e.key - 1]; if (b) b.click(); } });
  /* asked every frame, before the room is drawn: the draft in the glass, and the jar in the room */
  function ui(dt, all) {
    const shown = renderer.povShown(), p = L().p, out = {}; if (going && !shown) going = 0;
    const on = making && shown; if (on !== up) { up = on; mk.classList.toggle('on', on); document.body.classList.toggle('making', on); if (on) frame(); } else if (on) frame();
    if (making || going) {
      const r = parts() || [['vodka', 3]], sum = r.reduce((n, q) => n + q[1], 0), full = CONFIG.recipe.line * CONFIG.pour.full, to = D && D.b ? full * Math.min(1, 0.4 + 0.2 * D.ids.length + (D.ids.length ? 0.2 : 0)) : 0;
      fill = lent.calm() ? to : fill + (to - fill) * Math.min(1, dt * 5); const g = D ? D.g : 'rocks';
      CONFIG.drinks.h0 = { name: 'h0' + g, recipe: r, how: R.howOf(r), glass: g, kind: 'cocktail', color: tint(r), own: 1, line: 'none', price: 0 };
      out.mix = { d: 'h0', key: g, parts: r.map(([i, n]) => [i, fill * n / sum]), fill, trim: D && D.r, going: !making };
    } else if (CONFIG.drinks.h0) { delete CONFIG.drinks.h0; fill = 0; }
    if (known(p)) { const c = tint(R.recipeOf(p)); if (jarC !== c) { jarC = c; jarInk = renderer.ink(c); } out.jar = { ink: jarInk, fill: Math.max(0.12, Math.min(1, (p.n + (R.asking(S(), CONFIG) ? 0.5 : 0)) / R.nightsOf(CONFIG, p))) }; }
    /* THE NIGHT IT WINS: what hangs for it waits for the night card to go, then drops onto its hook. The lantern lights, and the room says it once */
    const won = L().d.find(d => R.rungOf(d) === 4 && d.fa === S().no);
    if (won || R.hangs(L(), S().no).includes(0)) { const k = S().seed + ':' + S().no; if (hungFor !== k && S().phase === 'after' && !(S().card && S().picked === null) && lent.clear()) { hungFor = k; if (won) { setTimeout(() => { sound.goal(); sound.cheer(); }, 1100); setTimeout(() => lent.banner('It\'s lit! And it stays lit.', 3200), 3400); } else setTimeout(() => sound.knock(2), 380); } /* the words after the light: they would cover it */ out.lamp = hungFor === k ? 1 : 0; }
    if (show) show.ui(dt, Object.assign(all, out)); return out;
  }
  let hungFor = null;
  let jarC = null, jarInk = null;
  function frame() { const r = $('mkP').getBoundingClientRect(), W = innerWidth, H = innerHeight, t = $('mkT').getBoundingClientRect(); if (r.left > W * 0.2) renderer.povFrame([0, Math.min(0.3, t.bottom / H), r.left / W, 0.97, 1]); else renderer.povFrame([0, t.bottom / H, 1, r.top / H, 1]); }

  /* ---------------------------------------------------------------- the night: a token hops to the jar */
  let flying = 0;
  function token(f, at) {
    const k = STAT[f.text], to = lent.jarAt(); if (!k || flying > 2 || !to) return; flying++;
    const t = document.createElement('i'); t.className = 'tok'; t.setAttribute('aria-hidden', 'true'); t.style.setProperty('--c', k[1]); t.innerHTML = k[2] + '+' + f.v + ' ' + k[0];
    const calm = lent.calm(), from = calm ? to : at, dx = to.x - from.x, dy = to.y - from.y; t.style.left = Math.round(from.x) + 'px'; t.style.top = Math.round(from.y) + 'px'; over.appendChild(t);
    const m = (x, y, s) => 'translate(calc(-50% + ' + x + 'px),calc(-50% + ' + y + 'px)) scale(' + s + ')';
    t.animate(calm ? [{ transform: m(0, -20, 1), opacity: 0 }, { transform: m(0, -20, 1), opacity: 1, offset: 0.2 }, { transform: m(0, -20, 1), opacity: 1, offset: 0.8 }, { transform: m(0, -20, 1), opacity: 0 }]
      : [{ transform: m(0, 0, 0.3), opacity: 0 }, { transform: m(0, -34, 1.1), opacity: 1, offset: 0.16 }, { transform: m(0, -30, 1), opacity: 1, offset: 0.5 }, { transform: m(dx * 0.6, Math.min(-50, dy * 0.6 - 46), 0.9), opacity: 1, offset: 0.78 }, { transform: m(dx, dy, 0.45), opacity: 1, offset: 0.97 }, { transform: m(dx, dy, 0.3), opacity: 0 }],
      { duration: calm ? 1300 : 1500, easing: 'ease-in-out' }).onfinish = () => { t.remove(); flying--; if (!calm) sound.tick(); };
  }
  const sip = (f) => SIPS[f.text][(f.id + S().no) % 3];

  /* ---------------------------------------------------------------- LAUNCH NIGHT on the night card: four cards, face down, that turn one at a time */
  /* what it brings, in the numbers it is played with */
  const gains = (k, d) => { const F = O.fame, i = d.l === 'rail' ? 1 : 0, by = d.w ? F.price[k][i] - F.price[k - 1][i] : 0, on = houses().map(h => L().d.find(o => o.id === S().layout.house[h])).filter(o => o.c), mine = R.callsOf(CONFIG, on.includes(d) ? on : [d], S().no + 1).find(c => c.id === d.id); return ' About ' + Math.round(mine.rate * 100) + ' in 100 orders will ask for it by name.' + (by ? ' The listed price goes up ' + money(by) + '.' : ''); };
  function cards(r) {
    const c = r.lab && r.lab.cards, d = c && L().d.find(o => o.id === c.id), up = (r.lab && r.lab.fame || []).map(u => [u.to, L().d.find(o => o.id === u.id)]).filter(u => u[1] && RUNGS[u[0]]).sort((a, b) => b[0] - a[0]); if (!d && !up.length) return null;
    const box = document.createElement('div'); box.id = 'resCards';
    /* WORD GETS AROUND: a card for each rung somebody climbed tonight, the biggest first */
    const told = up.length ? '<h4>Word gets around</h4>' + up.map(([k, o]) => { const G = RUNGS[k]; return '<div class="wg' + (k === 4 ? ' top' : '') + '" data-rung="' + k + '">' + G.art + '<div><small>' + G.name + (k === 4 ? '!' : '') + '</small><b>' + esc(G.head.replace('{n}', o.nm)).replace('brass lantern', '<span>brass lantern</span>') + '</b><p>' + G.body + (k < 4 && R.hangs(L(), S().no)[k - 1] === 0 && up.find(u => u[0] === k)[1] === o ? G.up : '') + gains(k, o) + '</p></div></div>'; }).join('') : '';
    if (!d) { box.innerHTML = told; return box; }
    const T = c.c.reduce((a, b) => a + b, 0), y = S().lc && S().lc.y || [[], [], [], []], st = S().lc && S().lc.st || [0, 0, 0, 0], first = L().d.filter(o => o.c).length === 1, row = R.rowOf(CONFIG, d), hype = R.rateOf(CONFIG, d, r.no + 1) > 0;
    const say = first && T < 26 ? 'Your first drink! People finished it. That\'s a start.' : T < 20 ? 'Not a hit. You\'ll know more next time.' : T < 26 ? 'Pretty good. People liked it.' : T < 31 ? 'That\'s a really good drink.' : T < 36 ? 'The critics love it!' : 'A masterpiece! They\'re speechless.';
    box.innerHTML = told + '<h4>The critics on ' + esc(d.nm) + '</h4><div class="four">' + c.c.map((n, i) => { const C = critic(i), care = R.CRITICS[i][1], best = [0, 1, 2, 3].sort((a, b) => care[b] - care[a])[0], reason = 'Cares most about ' + STAT[R.STATS[best]][0] + '. Yours was ' + (st[best] >= 7 ? 'strong' : st[best] >= 4.5 ? 'okay' : 'weak') + '. ' + y[i].map(k => WHY[k]).join(' ');
      return '<button data-c="' + i + '" aria-label="' + C.name + ', ' + C.paper + ': ' + n + ' of 10. ' + C.says[band(n)][(+d.id.slice(1) + i) % 3] + '"><span class="in"><span class="k"></span><span class="f"><span class="h"><svg viewBox="0 0 48 48" aria-hidden="true">' + C.art + '</svg><span>' + C.name + '<small>' + C.paper + '</small></span><em>' + n + '</em></span><span class="q">' + C.says[band(n)][(+d.id.slice(1) + i) % 3] + '</span><span class="y" hidden>' + reason + '</span></span></span></button>'; }).join('')
      + '</div><p class="sum">' + T + ' of 40. ' + say + '<small>The listed price is ' + money(row.price) + ' from tomorrow.' + (hype ? ' Some guests will ask for it by name.' : '') + ' Tap a card to see why.</small></p>';
    box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || !b.classList.contains('up')) return; const a = b.querySelector('.q'), w = b.querySelector('.y'); w.hidden = !w.hidden; a.hidden = !w.hidden; });
    return box;
  }
  return { el, render, ui, /* the session just run, watched: `then` runs at its end */ session: (then) => !!show && show.session(null, then), fx: (f) => !!show && show.fx(f), closing: (then) => !!show && show.closing(then), show: () => show, warm, book: toBook, token, sip, cards, line, waits, can, open: () => { view = 'home'; }, making: () => making || !!going, up: () => up, close() { if (making || going) { making = false; going = 0; up = false; mk.classList.remove('on'); document.body.classList.remove('making'); } D = null; typed = null; refused = ''; lineSel = null; view = 'home'; if (RB) RB.open(); },
    cap, capSays, fame: (id) => { const d = L().d.find(o => o.id === id); return d ? RUNGS[R.rungOf(d)] : null; },
    total: (id) => { const d = L().d.find(o => o.id === id); return d ? R.totalOf(d) : 0; }, houses, draft: () => D };
}
